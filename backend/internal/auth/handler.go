package auth

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"trade-plus/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AuthHandler struct {
	service Service
	token   TokenService
	rateLimiter  utils.RateLimiter 
}

func NewAuthHandler(service Service, token TokenService, rateLimiter utils.RateLimiter) *AuthHandler {
	return &AuthHandler{
		service: service,
		token:   token,
		rateLimiter: rateLimiter,
	}
}

type OtpRequiredError struct {
	Message string
}

func (e *OtpRequiredError) Error() string {
	return e.Message
}

func NewOtpRequiredError(message string) *OtpRequiredError {
	return &OtpRequiredError{Message: message}
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.Register(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success":      true,
		"message":      "Verification code sent. Please verify your email.",
		"otp_required": true,
	})
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	user, err := h.service.Login(req)
	if err != nil {
		// Check if it's an OtpRequiredError
		var otpErr *OtpRequiredError
		if errors.As(err, &otpErr) {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":        otpErr.Error(),
				"otp_required": true, 
			})
			return
		}

		// Regular error
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	// Generate tokens
	accessToken, accessExpiry, err := h.token.GenerateAccessToken(user.ID, user.Email)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate access token"})
		return
	}

	refreshToken, refreshExpiry, err := h.token.GenerateRefreshToken(user.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate refresh token"})
		return
	}

	// Set cookies
	setAuthCookies(c, accessToken, refreshToken, accessExpiry, refreshExpiry)

	// Return success response
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"user": UserResponse{
			ID:            user.ID,
			Email:         user.Email,
			Name:          user.Name,
			EmailVerified: user.EmailVerified,
			AvatarURL:     user.AvatarURL,
			CreatedAt:     user.CreatedAt,
			LastLoginAt:   user.LastLoginAt,
		},
	})
}



func (h *AuthHandler) VerifyOtp(c *gin.Context) {
	var req OtpVerifyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.VerifyOtp(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Email successfully verified.",
	})
}

func (h *AuthHandler) ResendOtp(c *gin.Context) {
	var req ResendOtpRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.ResendOtp(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "OTP has been resent.",
	})
}

func (h *AuthHandler) ForgotPassword(c *gin.Context) {
	var req ForgotPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.ForgotPassword(req); err != nil {
		// Don't reveal if user exists or not
		c.JSON(http.StatusOK, gin.H{
			"success": true,
			"message": "If the email exists, a password reset OTP has been sent.",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "If the email exists, a password reset OTP has been sent.",
	})
}

func (h *AuthHandler) ResetPassword(c *gin.Context) {
	var req ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.ResetPassword(req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Password has been reset successfully.",
	})
}

func (h *AuthHandler) ChangePassword(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var req ChangePasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
		return
	}

	if err := h.service.ChangePassword(userID.(uuid.UUID), req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Password updated successfully.",
	})
}

func (h *AuthHandler) Profile(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	profile, err := h.service.GetUserProfile(userID.(uuid.UUID))
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"user":    profile,
	})
}

func (h *AuthHandler) RefreshToken(c *gin.Context) {
    // Get refresh token from cookie
    refreshToken, err := c.Cookie("refresh_token")
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "refresh token required"})
        return
    }

    // Validate refresh token
    userID, err := h.token.ValidateRefreshToken(refreshToken)
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid refresh token"})
        return
    }

    // Get user profile through the service layer
    profile, err := h.service.GetUserProfile(userID)
    if err != nil {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "user not found"})
        return
    }

    // Generate new access token
    accessToken, accessExpiry, err := h.token.GenerateAccessToken(userID, profile.Email)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to generate access token"})
        return
    }

    // Set access token cookie
    setAccessTokenCookie(c, accessToken, accessExpiry)

    c.JSON(http.StatusOK, gin.H{
        "access_token": accessToken,
        "expires_in":   accessExpiry,
    })
}

func (h *AuthHandler) GetTokenService() TokenService {
    return h.token
}

func (h *AuthHandler) Logout(c *gin.Context) {
	// Clear cookies
	c.SetCookie("access_token", "", -1, "/", "", true, true)
	c.SetCookie("refresh_token", "", -1, "/", "", true, true)

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Successfully logged out",
	})
}


func setAuthCookies(c *gin.Context, accessToken, refreshToken string, accessExpiry, refreshExpiry int64) {
    frontendDomain := c.MustGet("frontendDomain").(string)
    isProduction := gin.Mode() == gin.ReleaseMode

    // 1. Configure security settings
    secure := true // Default to secure (required for SameSite=None)
    httpOnly := true // Recommended for security
    sameSite := http.SameSiteNoneMode // Required for cross-origin

    // 2. Localhost development overrides
    if strings.HasPrefix(frontendDomain, "localhost") {
        secure = false // Allow HTTP in development
        sameSite = http.SameSiteLaxMode // Works better with Chrome
    }

    // 3. Calculate expiration times with validation
    now := time.Now().Unix()
    if accessExpiry <= now {
        accessExpiry = now + 3600 // Default 1 hour if invalid
    }
    if refreshExpiry <= now {
        refreshExpiry = now + 86400 * 7 // Default 7 days if invalid
    }

    accessCookieTime := int(time.Until(time.Unix(accessExpiry, 0)).Seconds())
    refreshCookieTime := int(time.Until(time.Unix(refreshExpiry, 0)).Seconds())

    // 4. Domain handling (critical for production)
    cookieDomain := ""
    if isProduction {
        // For production, use the backend's own domain
        if host := c.Request.Host; host != "" {
            // Handle both with/without port
            if strings.Contains(host, ":") {
                cookieDomain = strings.Split(host, ":")[0]
            } else {
                cookieDomain = host
            }
        }
    }

    // 5. Set cookies
    c.SetSameSite(sameSite)
    c.SetCookie(
        "access_token",
        accessToken,
        accessCookieTime,
        "/",
        cookieDomain,
        secure,
        httpOnly,
    )
    
    c.SetCookie(
        "refresh_token",
        refreshToken,
        refreshCookieTime,
        "/",
        cookieDomain,
        secure,
        httpOnly,
    )

    // 6. Required CORS headers
    origin := c.Request.Header.Get("Origin")
    if origin != "" && (strings.HasPrefix(origin, "http://localhost") || strings.Contains(origin, frontendDomain)) {
        c.Header("Access-Control-Allow-Origin", origin)
    }
    c.Header("Access-Control-Allow-Credentials", "true")
    c.Header("Vary", "Origin")
}

func setAccessTokenCookie(c *gin.Context, token string, expiry int64) {
    setAuthCookies(c, token, "", expiry, 0)
}