package auth

import (
	"errors"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

var (
	ErrInvalidToken = errors.New("invalid token")
	ErrExpiredToken = errors.New("token has expired")
)

type TokenService interface {
	GenerateAccessToken(userID uuid.UUID, email string) (string, int64, error)
	GenerateRefreshToken(userID uuid.UUID) (string, int64, error)
	ValidateAccessToken(tokenString string) (uuid.UUID, string, error)
	ValidateRefreshToken(tokenString string) (uuid.UUID, error)
}

type JWTTokenService struct {
	accessSecret  string
	refreshSecret string
	accessExpiry  time.Duration
	refreshExpiry time.Duration
}

type TokenConfig struct {
	AccessSecret  string
	RefreshSecret string
	AccessExpiry  time.Duration // e.g., 15 * time.Minute
	RefreshExpiry time.Duration // e.g., 7 * 24 * time.Hour
}

func NewJWTTokenService(config TokenConfig) TokenService {
	return &JWTTokenService{
		accessSecret:  config.AccessSecret,
		refreshSecret: config.RefreshSecret,
		accessExpiry:  config.AccessExpiry,
		refreshExpiry: config.RefreshExpiry,
	}
}

// 👇 Both claims use uuid.UUID now
type AccessTokenClaims struct {
	UserID uuid.UUID `json:"user_id"`
	Email  string    `json:"email"`
	jwt.RegisteredClaims
}

type RefreshTokenClaims struct {
	UserID uuid.UUID `json:"user_id"`
	jwt.RegisteredClaims
}

// 👇 Now this accepts uuid.UUID
func (s *JWTTokenService) GenerateAccessToken(userID uuid.UUID, email string) (string, int64, error) {
	expirationTime := time.Now().Add(s.accessExpiry)
	claims := &AccessTokenClaims{
		UserID: userID,
		Email:  email,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    "chestiny-auth",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString([]byte(s.accessSecret))
	if err != nil {
		return "", 0, fmt.Errorf("failed to generate access token: %w", err)
	}

	return tokenString, expirationTime.Unix(), nil
}

// 👇 RefreshToken also accepts uuid.UUID
func (s *JWTTokenService) GenerateRefreshToken(userID uuid.UUID) (string, int64, error) {
	expirationTime := time.Now().Add(s.refreshExpiry)
	claims := &RefreshTokenClaims{
		UserID: userID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    "chestiny-auth",
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, err := token.SignedString([]byte(s.refreshSecret))
	if err != nil {
		return "", 0, fmt.Errorf("failed to generate refresh token: %w", err)
	}

	return tokenString, expirationTime.Unix(), nil
}

// 👇 ValidateAccessToken returns (uuid.UUID, string, error)
func (s *JWTTokenService) ValidateAccessToken(tokenString string) (uuid.UUID, string, error) {
	claims := &AccessTokenClaims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(s.accessSecret), nil
	})

	if err != nil {
		if errors.Is(err, jwt.ErrTokenExpired) {
			return uuid.Nil, "", ErrExpiredToken
		}
		return uuid.Nil, "", ErrInvalidToken
	}

	if !token.Valid {
		return uuid.Nil, "", ErrInvalidToken
	}

	return claims.UserID, claims.Email, nil
}

// 👇 ValidateRefreshToken returns (uuid.UUID, error)
func (s *JWTTokenService) ValidateRefreshToken(tokenString string) (uuid.UUID, error) {
	claims := &RefreshTokenClaims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(s.refreshSecret), nil
	})

	if err != nil {
		if errors.Is(err, jwt.ErrTokenExpired) {
			return uuid.Nil, ErrExpiredToken
		}
		return uuid.Nil, ErrInvalidToken
	}

	if !token.Valid {
		return uuid.Nil, ErrInvalidToken
	}

	return claims.UserID, nil
}
