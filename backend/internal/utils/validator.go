package utils

import (
	"fmt"
	"regexp"
)

type InputValidator interface {
	ValidateEmail(email string) error
	ValidatePassword(password string) error
}

type RegexValidator struct {
	emailRegex    *regexp.Regexp
	passwordRegex *regexp.Regexp
}

func NewRegexValidator() InputValidator {
	return &RegexValidator{
		emailRegex:    regexp.MustCompile(`^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`),
		passwordRegex: regexp.MustCompile(`^.{8,}$`), // At least 8 characters
	}
}

func (v *RegexValidator) ValidateEmail(email string) error {
	if !v.emailRegex.MatchString(email) {
		return fmt.Errorf("invalid email format")
	}
	return nil
}

func (v *RegexValidator) ValidatePassword(password string) error {
	if !v.passwordRegex.MatchString(password) {
		return fmt.Errorf("password must be at least 8 characters long")
	}
	return nil
}