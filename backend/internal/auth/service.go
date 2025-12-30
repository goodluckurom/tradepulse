package auth

import (
	"errors"
	"fmt"
	"time"

	"trade-plus/internal/email"
	"trade-plus/internal/utils"

	"github.com/google/uuid"
)

const (
	OtpExpirationMinutes = 15
	MaxOtpAttempts       = 3
	OtpResendCooldown    = 3 * time.Minute
)

type Service interface {
	Register(request RegisterRequest) error
	Login(request LoginRequest) (*User, error)
	VerifyOtp(request OtpVerifyRequest) error
	ResendOtp(request ResendOtpRequest) error
	ForgotPassword(request ForgotPasswordRequest) error
	ResetPassword(request ResetPasswordRequest) error
	ChangePassword(userID uuid.UUID, request ChangePasswordRequest) error
	GetUserProfile(userID uuid.UUID) (*UserResponse, error)
}

type authService struct {
	repo      Repository
	email     email.EmailSender
	hasher    utils.PasswordHasher
	otp       utils.OtpGenerator
	token     TokenService
	validator utils.InputValidator
}

func NewAuthService(
	repo Repository,
	email email.EmailSender,
	hasher utils.PasswordHasher,
	otp utils.OtpGenerator,
	token TokenService,
	validator utils.InputValidator,
) Service {
	return &authService{
		repo:      repo,
		email:     email,
		hasher:    hasher,
		otp:       otp,
		token:     token,
		validator: validator,
	}
}

func (s *authService) Register(request RegisterRequest) error {
	// Validate input
	if err := s.validator.ValidateEmail(request.Email); err != nil {
		return err
	}
	if err := s.validator.ValidatePassword(request.Password); err != nil {
		return err
	}

	// Hash password
	hashedPassword, err := s.hasher.HashPassword(request.Password)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	// Generate OTP
	otpCode := s.otp.GenerateOtp()

	// Create user
	user := &User{
		Email:         request.Email,
		Password:      &hashedPassword,
		Name:          request.Name,
		EmailVerified: false,
		IsOauth:       false,
		OtpCode:       &otpCode,
		OtpExpiresAt:  new(time.Time),
	}
	*user.OtpExpiresAt = time.Now().Add(OtpExpirationMinutes * time.Minute)

	// Save user to database
	if err := s.repo.CreateUser(user); err != nil {
		return err
	}

	// Send OTP email
	if err := s.email.SendOtpEmail(request.Email, request.Name, otpCode); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}

	return nil
}

func (s *authService) Login(request LoginRequest) (*User, error) {
	// Get user from database
	user, err := s.repo.GetUserByEmail(request.Email)
	if err != nil {
		if errors.Is(err, ErrUserNotFound) {
			return nil, fmt.Errorf("user with email %s not found", request.Email)
		}
		return nil, fmt.Errorf("failed to fetch user: %w", err)
	}

	// Check if account is locked
	if user.AccountLockedUntil != nil && user.AccountLockedUntil.After(time.Now()) {
		return nil, fmt.Errorf("account is locked until %v", user.AccountLockedUntil)
	}

	// Handle OAuth users trying to login with password
	if user.IsOauth {
		return nil, fmt.Errorf("this account was created with OAuth. Please login with your provider")
	}

	// Check if email is verified
	if !user.EmailVerified {
		// Resend OTP if not verified
		if err := s.resendOtpLogic(user.Email, user.Name); err != nil {
			return nil, fmt.Errorf("email not verified. Failed to resend OTP: %v", err)
		}
		// Return custom error for OTP requirement
		return nil, NewOtpRequiredError("email not verified. OTP has been resent")
	}

	// Verify password
	if user.Password == nil || !s.hasher.ComparePassword(*user.Password, request.Password) {
		// Increment failed attempts
		user.FailedLoginAttempts++
		if user.FailedLoginAttempts >= 5 {
			lockUntil := time.Now().Add(30 * time.Minute)
			user.AccountLockedUntil = &lockUntil
		}
		s.repo.UpdateUser(user)
		return nil, fmt.Errorf("invalid credentials")
	}

	// Reset failed attempts on successful login
	user.FailedLoginAttempts = 0
	now := time.Now()
	user.LastLoginAt = &now
	if err := s.repo.UpdateUser(user); err != nil {
		return nil, fmt.Errorf("failed to update user: %w", err)
	}

	return user, nil
}



func (s *authService) VerifyOtp(request OtpVerifyRequest) error {
	// Get user attempts first
	attempts, err := s.repo.GetOtpAttempts(request.Email)
	if err != nil {
		return fmt.Errorf("failed to verify OTP: %w", err)
	}

	if attempts >= MaxOtpAttempts {
		return fmt.Errorf("maximum OTP attempts reached. Please request a new OTP")
	}

	// Verify OTP
	err = s.repo.VerifyOtp(request.Email, request.Otp)
	if err != nil {
		// Increment failed attempts
		_ = s.repo.IncrementOtpAttempts(request.Email)
		return fmt.Errorf("invalid OTP: %w", err)
	}

	// Reset attempts on success
	if err := s.repo.ResetOtpAttempts(request.Email); err != nil {
		return fmt.Errorf("failed to reset OTP attempts: %w", err)
	}

	// Get user to send welcome email
	user, err := s.repo.GetUserByEmail(request.Email)
	if err != nil {
		return fmt.Errorf("failed to get user: %w", err)
	}

	// Send welcome email
	if err := s.email.SendWelcomeEmail(user.Email, user.Name); err != nil {
		return fmt.Errorf("failed to send welcome email: %w", err)
	}

	return nil
}

func (s *authService) ResendOtp(request ResendOtpRequest) error {
	// Get user
	user, err := s.repo.GetUserByEmail(request.Email)
	if err != nil {
		return fmt.Errorf("user not found")
	}

	// Check if email is already verified
	if user.EmailVerified {
		return fmt.Errorf("email is already verified")
	}

	// Check rate limiting
	lastSent, err := s.repo.GetLastOtpSentAt(request.Email)
	if err != nil {
		return fmt.Errorf("failed to check OTP resend limit: %w", err)
	}

	if lastSent != nil && time.Since(*lastSent) < OtpResendCooldown {
		return fmt.Errorf("please wait before requesting another OTP")
	}

	// Generate new OTP
	newOtp := s.otp.GenerateOtp()
	expiresAt := time.Now().Add(OtpExpirationMinutes * time.Minute)

	// Update user with new OTP
	user.OtpCode = &newOtp
	user.OtpExpiresAt = &expiresAt
	if err := s.repo.UpdateUser(user); err != nil {
		return fmt.Errorf("failed to update OTP: %w", err)
	}

	// Update last sent time
	if err := s.repo.UpdateLastOtpSentAt(request.Email); err != nil {
		return fmt.Errorf("failed to update OTP sent time: %w", err)
	}

	// Send email
	if err := s.email.SendOtpEmail(user.Email, user.Name, newOtp); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}

	return nil
}

func (s *authService) resendOtpLogic(email, name string) error {
	// Check rate limiting
	lastSent, err := s.repo.GetLastOtpSentAt(email)
	if err != nil {
		return fmt.Errorf("failed to check OTP resend limit: %w", err)
	}

	if lastSent != nil && time.Since(*lastSent) < OtpResendCooldown {
		return fmt.Errorf("please wait before requesting another OTP")
	}

	// Generate new OTP
	newOtp := s.otp.GenerateOtp()
	expiresAt := time.Now().Add(OtpExpirationMinutes * time.Minute)

	// Update user with new OTP
	if err := s.repo.UpdateUserFieldsByEmail(email, map[string]interface{}{
    "otp_code": newOtp,
    "otp_expires_at": expiresAt,
    "last_otp_sent_at": time.Now(),
	}); err != nil {
		return fmt.Errorf("failed to update OTP: %w", err)
	}

	// Update last sent time
	if err := s.repo.UpdateLastOtpSentAt(email); err != nil {
		return fmt.Errorf("failed to update OTP sent time: %w", err)
	}

	// Send email
	if err := s.email.SendOtpEmail(email, name, newOtp); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}

	return nil
}

func (s *authService) ForgotPassword(request ForgotPasswordRequest) error {
	// Get user
	user, err := s.repo.GetUserByEmail(request.Email)
	if err != nil {
		// Don't reveal if user exists or not
		return nil
	}

	// Check if OAuth user
	if user.IsOauth {
		return fmt.Errorf("this account was created with OAuth. Please login with your provider")
	}

	// Generate OTP
	otpCode := s.otp.GenerateOtp()
	expiresAt := time.Now().Add(OtpExpirationMinutes * time.Minute)

	// Update user
	user.OtpCode = &otpCode
	user.OtpExpiresAt = &expiresAt
	if err := s.repo.UpdateUser(user); err != nil {
		return fmt.Errorf("failed to update user: %w", err)
	}

	// Send OTP email
	if err := s.email.SendOtpEmail(user.Email, user.Name, otpCode); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}

	return nil
}

func (s *authService) ResetPassword(request ResetPasswordRequest) error {
	// Verify OTP first
	err := s.repo.VerifyOtp(request.Email, request.Otp)
	if err != nil {
		return fmt.Errorf("invalid OTP: %w", err)
	}

	// Hash new password
	hashedPassword, err := s.hasher.HashPassword(request.NewPassword)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	// Reset password
	if err := s.repo.ResetPassword(request.Email, hashedPassword); err != nil {
		return fmt.Errorf("failed to reset password: %w", err)
	}

	return nil
}

func (s *authService) ChangePassword(userID uuid.UUID, request ChangePasswordRequest) error {
	// Get user
	user, err := s.repo.GetUserByID(userID)
	if err != nil {
		return fmt.Errorf("user not found: %w", err)
	}

	// Check if OAuth user
	if user.IsOauth {
		return fmt.Errorf("this account was created with OAuth. Password change not allowed")
	}

	// Verify old password
	if user.Password == nil || !s.hasher.ComparePassword(*user.Password, request.OldPassword) {
		return fmt.Errorf("invalid old password")
	}

	// Hash new password
	hashedPassword, err := s.hasher.HashPassword(request.NewPassword)
	if err != nil {
		return fmt.Errorf("failed to hash password: %w", err)
	}

	// Update password
	user.Password = &hashedPassword
	now := time.Now()
	user.PasswordChangedAt = &now
	if err := s.repo.UpdateUser(user); err != nil {
		return fmt.Errorf("failed to update password: %w", err)
	}

	return nil
}

func (s *authService) GetUserProfile(userID uuid.UUID) (*UserResponse, error) {
	user, err := s.repo.GetUserByID(userID)
	if err != nil {
		return nil, fmt.Errorf("user not found: %w", err)
	}

	return &UserResponse{
		ID:            user.ID,
		Email:         user.Email,
		Name:          user.Name,
		EmailVerified: user.EmailVerified,
		AvatarURL:     user.AvatarURL,
		CreatedAt:     user.CreatedAt,
		LastLoginAt:   user.LastLoginAt,
	}, nil
}