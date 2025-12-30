package auth

import (
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrUserNotFound      = errors.New("user not found")
	ErrEmailExists       = errors.New("email already exists")
	ErrOtpInvalid       = errors.New("invalid or expired OTP")
	ErrOtpAttemptsExceeded = errors.New("maximum OTP attempts reached")
	ErrOtpRateLimited   = errors.New("OTP resend rate limited")
)

type Repository interface {
	CreateUser(user *User) error
	GetUserByEmail(email string) (*User, error)
	GetUserByID(id uuid.UUID) (*User, error)
	UpdateUser(user *User) error
	UpdateUserFieldsByEmail(email string, fields map[string]interface{}) error  
	VerifyOtp(email, otp string) error
	ResetPassword(email, hashedPassword string) error
	IncrementOtpAttempts(email string) error
	ResetOtpAttempts(email string) error
	UpdateLastOtpSentAt(email string) error
	GetOtpAttempts(email string) (int, error)
	GetLastOtpSentAt(email string) (*time.Time, error)
}


type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) Repository {
	return &userRepository{db: db}
}

func (r *userRepository) CreateUser(user *User) error {
	// Check if email already exists
	var existingUser User
	if err := r.db.Where("email = ?", user.Email).First(&existingUser).Error; err == nil {
		return ErrEmailExists
	} else if !errors.Is(err, gorm.ErrRecordNotFound) {
		return err
	}

	return r.db.Create(user).Error
}

func (r *userRepository) GetUserByEmail(email string) (*User, error) {
	var user User
	err := r.db.Where("email = ?", email).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrUserNotFound
	}
	return &user, err
}
func (r *userRepository) GetUserByID(id uuid.UUID) (*User, error) {
	var user User
	err := r.db.First(&user, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrUserNotFound
	}
	return &user, err
}

func (r *userRepository) UpdateUser(user *User) error {
	return r.db.Save(user).Error
}


func (r *userRepository) UpdateUserFieldsByEmail(email string, fields map[string]interface{}) error {
	return r.db.Model(&User{}).
		Where("email = ?", email).
		Updates(fields).
		Error
}

func (r *userRepository) VerifyOtp(email, otp string) error {
	user, err := r.GetUserByEmail(email)
	if err != nil {
		return err
	}

	if user.OtpCode == nil || *user.OtpCode != otp {
		return ErrOtpInvalid
	}

	if user.OtpExpiresAt != nil && user.OtpExpiresAt.Before(time.Now()) {
		return ErrOtpInvalid
	}

	// Clear OTP fields after successful verification
	user.OtpCode = nil
	user.OtpExpiresAt = nil
	user.EmailVerified = true

	return r.UpdateUser(user)
}

func (r *userRepository) ResetPassword(email, hashedPassword string) error {
	user, err := r.GetUserByEmail(email)
	if err != nil {
		return err
	}

	user.Password = &hashedPassword
	user.PasswordChangedAt = new(time.Time)
	*user.PasswordChangedAt = time.Now()
	user.OtpCode = nil
	user.OtpExpiresAt = nil

	return r.UpdateUser(user)
}

func (r *userRepository) IncrementOtpAttempts(email string) error {
	return r.db.Model(&User{}).
		Where("email = ?", email).
		Update("otp_attempts", gorm.Expr("otp_attempts + ?", 1)).
		Error
}

func (r *userRepository) ResetOtpAttempts(email string) error {
	return r.db.Model(&User{}).
		Where("email = ?", email).
		Update("otp_attempts", 0).
		Error
}

func (r *userRepository) UpdateLastOtpSentAt(email string) error {
	now := time.Now()
	return r.db.Model(&User{}).
		Where("email = ?", email).
		Update("last_otp_sent_at", now).
		Error
}

func (r *userRepository) GetOtpAttempts(email string) (int, error) {
	var attempts int
	err := r.db.Model(&User{}).
		Where("email = ?", email).
		Select("otp_attempts").
		Scan(&attempts).
		Error
	return attempts, err
}

type LastOtpSentAtResult struct {
	LastOtpSentAt *time.Time
}

func (r *userRepository) GetLastOtpSentAt(email string) (*time.Time, error) {
	var result LastOtpSentAtResult
	err := r.db.Model(&User{}).
		Where("email = ?", email).
		Select("last_otp_sent_at").
		Scan(&result).
		Error
	return result.LastOtpSentAt, err
}
