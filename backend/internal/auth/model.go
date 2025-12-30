package auth

import (
	"time"

	"github.com/google/uuid"
)

type User struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:uuid_generate_v4()"`
	CreatedAt       time.Time
	UpdatedAt       time.Time
	DeletedAt       *time.Time `gorm:"index"`

	// Authentication fields
	Email           string     `gorm:"uniqueIndex;not null"`
	Password        *string    `gorm:"type:varchar(255)"` // Nullable if OAuth user
	Name            string     `gorm:"type:varchar(100);not null"`
	
	// Verification fields
	EmailVerified   bool       `gorm:"default:false;not null"`
	IsOauth         bool       `gorm:"default:false;not null"`
	
	// OTP fields
	OtpCode         *string    `gorm:"type:varchar(6)"`
	OtpExpiresAt    *time.Time
	OtpAttempts     int        `gorm:"default:0"` // Track OTP attempts
	LastOtpSentAt   *time.Time // Track last OTP sent time
	
	// Security fields
	FailedLoginAttempts int    `gorm:"default:0"`
	AccountLockedUntil *time.Time
	
	// OAuth fields
	Provider        *string    `gorm:"type:varchar(50)"`
	ProviderID      *string    `gorm:"type:varchar(255)"`
	AvatarURL       *string    `gorm:"type:text"`
	
	// Timestamps for specific events
	LastLoginAt     *time.Time
	PasswordChangedAt *time.Time
}



// Request/Response models
type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
	Name     string `json:"name" binding:"required"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type OtpVerifyRequest struct {
	Email string `json:"email" binding:"required,email"`
	Otp   string `json:"otp" binding:"required,len=6"`
}

type ResendOtpRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ForgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	Email       string `json:"email" binding:"required,email"`
	Otp         string `json:"otp" binding:"required,len=6"`
	NewPassword string `json:"new_password" binding:"required,min=8"`
}

type ChangePasswordRequest struct {
	OldPassword string `json:"old_password" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=8"`
}

type TokenResponse struct {
	AccessToken  string `json:"access_token"`
	RefreshToken string `json:"refresh_token"`
	ExpiresIn    int64  `json:"expires_in"`
}

type UserResponse struct {
	ID            uuid.UUID       `json:"id"`
	Email         string     `json:"email"`
	Name          string     `json:"name"`
	EmailVerified bool       `json:"email_verified"`
	AvatarURL     *string    `json:"avatar_url,omitempty"`
	CreatedAt     time.Time  `json:"created_at"`
	LastLoginAt   *time.Time `json:"last_login_at,omitempty"`
}