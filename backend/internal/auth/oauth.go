package auth

import (
	"bytes"
	"context"
	"encoding/base32"
	"encoding/gob"
	"errors"
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/sessions"
	"github.com/markbates/goth"
	"github.com/markbates/goth/gothic"
	"github.com/markbates/goth/providers/google"

	"trade-plus/internal/email"
)

type OAuthConfig struct {
	GoogleClientID     string
	GoogleSecret       string
	GoogleCallbackURL  string
	FrontendSuccessURL string
	FrontendErrorURL   string
}

type OAuthService interface {
	SetupOAuthProviders()
	BeginOAuth(c *gin.Context)
	CompleteOAuth(c *gin.Context) (*User, string, string, error)
	GetFrontendSuccessURL() string
	GetFrontendErrorURL() string
}

type oauthService struct {
	repo        Repository
	email       email.EmailSender
	token       TokenService
	config      OAuthConfig
	userService Service
}

func init() {
	gob.Register(map[string]interface{}{})
}

func NewOAuthService(
	repo Repository,
	email email.EmailSender,
	token TokenService,
	config OAuthConfig,
	userService Service,
) OAuthService {
	return &oauthService{
		repo:        repo,
		email:       email,
		token:       token,
		config:      config,
		userService: userService,
	}
}

func (s *oauthService) GetFrontendSuccessURL() string {
	return s.config.FrontendSuccessURL
}

func (s *oauthService) GetFrontendErrorURL() string {
	return s.config.FrontendErrorURL
}

func (s *oauthService) SetupOAuthProviders() {
	store := &CookieStore{
		Key:    "chestiny-oauth-session",
		MaxAge: 86400 * 30, // 30 days
		Secure: true,
	}

	gothic.Store = store

	goth.UseProviders(
		google.New(
			s.config.GoogleClientID,
			s.config.GoogleSecret,
			s.config.GoogleCallbackURL,
			"email", "profile",
		),
	)
}

func (s *oauthService) BeginOAuth(c *gin.Context) {
	provider := c.Param("provider")
	if provider == "" {
		c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "provider is required"})
		return
	}

	c.Request = c.Request.WithContext(context.WithValue(c.Request.Context(), "provider", provider))
	gothic.BeginAuthHandler(c.Writer, c.Request)
}

func (s *oauthService) CompleteOAuth(c *gin.Context) (*User, string, string, error) {
	provider := c.Param("provider")
	if provider == "" {
		return nil, "", "", errors.New("provider is required")
	}

	c.Request = c.Request.WithContext(context.WithValue(c.Request.Context(), "provider", provider))

	user, err := gothic.CompleteUserAuth(c.Writer, c.Request)
	if err != nil {
		return nil, "", "", fmt.Errorf("failed to complete OAuth: %w", err)
	}

	dbUser, err := s.repo.GetUserByEmail(user.Email)
	if err == nil {
		if !dbUser.IsOauth {
			return nil, "", "", fmt.Errorf(
				"email '%s' is already registered with credentials (attempted %s OAuth)",
				user.Email, provider,
			)
		}

		// Generate tokens for existing OAuth user
		accessToken, _, err := s.token.GenerateAccessToken(dbUser.ID, dbUser.Email)
		if err != nil {
			return nil, "", "", fmt.Errorf("failed to generate access token: %w", err)
		}

		refreshToken, _, err := s.token.GenerateRefreshToken(dbUser.ID)
		if err != nil {
			return nil, "", "", fmt.Errorf("failed to generate refresh token: %w", err)
		}

		return dbUser, accessToken, refreshToken, nil
	} else if !errors.Is(err, ErrUserNotFound) {
		return nil, "", "", fmt.Errorf("failed to check user existence: %w", err)
	}

	// If user not found, create a new one
	newUser := &User{
		Email:         user.Email,
		Name:          user.Name,
		EmailVerified: true,
		IsOauth:       true,
		Provider:      &provider,
		ProviderID:    &user.UserID,
		AvatarURL:     &user.AvatarURL,
	}

	if err := s.repo.CreateUser(newUser); err != nil {
		return nil, "", "", fmt.Errorf("failed to create user: %w", err)
	}

	if err := s.email.SendWelcomeEmail(newUser.Email, newUser.Name); err != nil {
		fmt.Printf("failed to send welcome email: %v\n", err)
	}

	accessToken, _, err := s.token.GenerateAccessToken(newUser.ID, newUser.Email)
	if err != nil {
		return nil, "", "", fmt.Errorf("failed to generate access token: %w", err)
	}

	refreshToken, _, err := s.token.GenerateRefreshToken(newUser.ID)
	if err != nil {
		return nil, "", "", fmt.Errorf("failed to generate refresh token: %w", err)
	}

	return newUser, accessToken, refreshToken, nil
}


// CookieStore implementation remains the same as your original
type CookieStore struct {
	Key    string
	MaxAge int
	Secure bool
}

func (c *CookieStore) Get(r *http.Request, name string) (*sessions.Session, error) {
	if s, exists := r.Context().Value(name).(*sessions.Session); exists {
		return s, nil
	}

	cookie, err := r.Cookie(name)
	if err != nil {
		return c.New(r, name)
	}

	session := sessions.NewSession(c, name)
	if err := c.decodeCookie(session, cookie.Value); err != nil {
		return nil, err
	}
	return session, nil
}

func (c *CookieStore) New(r *http.Request, name string) (*sessions.Session, error) {
	session := sessions.NewSession(c, name)
	session.Options = &sessions.Options{
		Path:     "/",
		MaxAge:   c.MaxAge,
		Secure:   c.Secure,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
	return session, nil
}

func (c *CookieStore) Save(r *http.Request, w http.ResponseWriter, session *sessions.Session) error {
	encoded, err := c.encodeCookie(session)
	if err != nil {
		return err
	}

	cookie := &http.Cookie{
		Name:     session.Name(),
		Value:    encoded,
		Path:     "/",
		MaxAge:   c.MaxAge,
		Secure:   c.Secure,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
	http.SetCookie(w, cookie)
	return nil
}

func (c *CookieStore) encodeCookie(s *sessions.Session) (string, error) {
	var buf bytes.Buffer
	enc := gob.NewEncoder(&buf)
	if err := enc.Encode(s.Values); err != nil {
		return "", err
	}
	return base32.StdEncoding.EncodeToString(buf.Bytes()), nil
}

func (c *CookieStore) decodeCookie(s *sessions.Session, val string) error {
	if val == "" {
		return nil
	}
	b, err := base32.StdEncoding.DecodeString(val)
	if err != nil {
		return err
	}
	dec := gob.NewDecoder(bytes.NewBuffer(b))
	return dec.Decode(&s.Values)
}

func (c *CookieStore) Set(w http.ResponseWriter, name string, value string) {
	cookie := &http.Cookie{
		Name:     name,
		Value:    value,
		Path:     "/",
		MaxAge:   c.MaxAge,
		Secure:   c.Secure,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	}
	http.SetCookie(w, cookie)
}

func (c *CookieStore) Delete(w http.ResponseWriter, name string) {
	cookie := &http.Cookie{
		Name:     name,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		Secure:   c.Secure,
		HttpOnly: true,
	}
	http.SetCookie(w, cookie)
}