package email

import (
	"fmt"
	"time"
)

type EmailData struct {
	Name    string
	OTP     string
	Date    string // Add for showing current date in templates
	AppName string // App name for branding
}

type EmailSender interface {
	SendOtpEmail(to, name, otp string) error
	SendWelcomeEmail(to, name string) error
	Close() // For clean shutdown
}

type emailSender struct {
	service EmailService
	appName string
}

func NewEmailSender(service EmailService) EmailSender {
	return &emailSender{
		service: service,
		appName: "Chestiny", // Set your app name here
	}
}

func (e *emailSender) SendOtpEmail(to, name, otp string) error {
	// Create template data
	data := EmailData{
		Name:    name,
		OTP:     otp,
		Date:    time.Now().Format("January 2, 2006"),
		AppName: e.appName,
	}
	
	// Get service with type assertion
	service, ok := e.service.(*SMTPEmailService)
	if !ok {
		return fmt.Errorf("email service is not of type SMTPEmailService")
	}
	
	// Render the OTP template
	body, err := service.renderTemplate("otp.html", data)
	if err != nil {
		return fmt.Errorf("failed to render OTP email template: %w", err)
	}

	// Send the email
	if err := e.service.SendEmail(to, "Your Verification Code", body); err != nil {
		return fmt.Errorf("failed to send OTP email: %w", err)
	}

	return nil
}

func (e *emailSender) SendWelcomeEmail(to, name string) error {
	// Create template data
	data := EmailData{
		Name:    name,
		Date:    time.Now().Format("January 2, 2006"),
		AppName: e.appName,
	}
	
	// Get service with type assertion
	service, ok := e.service.(*SMTPEmailService)
	if !ok {
		return fmt.Errorf("email service is not of type SMTPEmailService")
	}
	
	// Render the welcome template
	body, err := service.renderTemplate("welcome.html", data)
	if err != nil {
		return fmt.Errorf("failed to render welcome email template: %w", err)
	}

	// Send the email
	if err := e.service.SendEmail(to, "Welcome to "+e.appName+"!", body); err != nil {
		return fmt.Errorf("failed to send welcome email: %w", err)
	}

	return nil
}

func (e *emailSender) Close() {
	if closer, ok := e.service.(interface{ Close() }); ok {
		closer.Close()
	}
}