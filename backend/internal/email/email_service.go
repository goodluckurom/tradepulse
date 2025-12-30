package email

import (
	"bytes"
	"crypto/tls"
	"fmt"
	"html/template"
	"log"
	"net"
	"net/smtp"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type EmailService interface {
	SendEmail(to, subject, body string) error
	SendEmailAsync(to, subject, body string) // No error return for async
	Close() // For clean shutdown
}

type SMTPConfig struct {
	Host     string
	Port     string
	Username string
	Password string
	From     string
	PoolSize int           // Number of connections to maintain
	Timeout  time.Duration // Operation timeout
}

type SMTPEmailService struct {
	smtpHost     string
	smtpPort     string
	smtpUsername string
	smtpPassword string
	fromEmail    string
	templateDir  string
	logger       *log.Logger
	clientPool   chan *smtp.Client
	poolSize     int
	timeout      time.Duration
	mu           sync.Mutex // For template cache
	templates    map[string]*template.Template
	wg           sync.WaitGroup // Track async operations
}

func NewSMTPEmailService(config SMTPConfig, templateDir string) EmailService {
	logger := log.New(os.Stdout, "[EMAIL] ", log.LstdFlags|log.Lshortfile)
	
	if config.PoolSize <= 0 {
		config.PoolSize = 5 // Default pool size
	}
	
	if config.Timeout <= 0 {
		config.Timeout = 10 * time.Second // Default timeout
	}
	
	// logger.Printf("Initializing SMTP service with config:\nHost: %s\nPort: %s\nUsername: %s\nFrom: %s\nPool Size: %d\nTimeout: %v",
	// 	config.Host, config.Port, config.Username, config.From, config.PoolSize, config.Timeout)
	
	service := &SMTPEmailService{
		smtpHost:     config.Host,
		smtpPort:     config.Port,
		smtpUsername: config.Username,
		smtpPassword: config.Password,
		fromEmail:    config.From,
		templateDir:  templateDir,
		logger:       logger,
		poolSize:     config.PoolSize,
		timeout:      config.Timeout,
		clientPool:   make(chan *smtp.Client, config.PoolSize),
		templates:    make(map[string]*template.Template),
	}
	
	// Initialize pool with at least one connection to verify it works
	conn, err := service.createConnection()
	if err != nil {
		logger.Printf("Warning: Failed to create initial SMTP connection: %v", err)
	} else {
		service.clientPool <- conn
		logger.Printf("Successfully created initial SMTP connection")
		
		// Initialize rest of pool in background
		go service.initializePool()
	}
	
	return service
}

func (s *SMTPEmailService) initializePool() {
	for i := 1; i < s.poolSize; i++ {
		conn, err := s.createConnection()
		if err != nil {
			s.logger.Printf("Failed to create connection for pool: %v", err)
			continue
		}
		s.clientPool <- conn
	}
}

func (s *SMTPEmailService) createConnection() (*smtp.Client, error) {
	
	// Set up auth
	auth := smtp.PlainAuth("", s.smtpUsername, s.smtpPassword, s.smtpHost)
	
	// Connection strategy based on port
	var conn *smtp.Client
	var err error

	if s.smtpPort == "465" {
		// SMTPS (direct TLS) connection
		tlsConfig := &tls.Config{
			ServerName: s.smtpHost,
			MinVersion: tls.VersionTLS12,
		}

		dialer := &net.Dialer{Timeout: s.timeout}
		tlsConn, err := tls.DialWithDialer(dialer, "tcp", s.smtpHost+":465", tlsConfig)
		if err != nil {
			return nil, fmt.Errorf("TLS dial failed: %w", err)
		}

		conn, err = smtp.NewClient(tlsConn, s.smtpHost)
		if err != nil {
			return nil, fmt.Errorf("SMTP client creation failed: %w", err)
		}
	} else {
		// STARTTLS connection (port 587)
		dialer := &net.Dialer{Timeout: s.timeout}
		netConn, err := dialer.Dial("tcp", fmt.Sprintf("%s:%s", s.smtpHost, s.smtpPort))
		if err != nil {
			return nil, fmt.Errorf("TCP dial failed: %w", err)
		}
		
		conn, err = smtp.NewClient(netConn, s.smtpHost)
		if err != nil {
			return nil, fmt.Errorf("SMTP client creation failed: %w", err)
		}

		tlsConfig := &tls.Config{
			ServerName: s.smtpHost,
			MinVersion: tls.VersionTLS12,
		}
		if err = conn.StartTLS(tlsConfig); err != nil {
			conn.Close()
			return nil, fmt.Errorf("STARTTLS failed: %w", err)
		}
	}

	// Authenticate
	if err = conn.Auth(auth); err != nil {
		conn.Close()
		return nil, fmt.Errorf("authentication failed: %w", err)
	}
	
	return conn, nil
}

func (s *SMTPEmailService) getConnection() (*smtp.Client, error) {
	
	// Try to get from pool with timeout
	select {
	case conn := <-s.clientPool:
		// Check if connection is still alive
		if err := conn.Noop(); err != nil {
			conn.Close()
			return s.createConnection()
		}
		return conn, nil
	case <-time.After(2 * time.Second): // Short timeout for getting from pool
		// If pool is empty after timeout, create new connection
		return s.createConnection()
	}
}

func (s *SMTPEmailService) returnConnection(conn *smtp.Client) {
	if conn == nil {
		return
	}
	
	// Check if connection is still valid
	if err := conn.Noop(); err != nil {
		conn.Close()
		return
	}
	
	// Try to put back in pool or close if full
	select {
	case s.clientPool <- conn:
	default:
		conn.Close()
	}
}

func (s *SMTPEmailService) SendEmail(to, subject, body string) error {

	// Get connection
	conn, err := s.getConnection()
	if err != nil {
		return fmt.Errorf("failed to get connection: %w", err)
	}
	
	// Will be returned to pool or closed
	defer s.returnConnection(conn)

	// Reset connection state (important for reusing connections)
	if err = conn.Reset(); err != nil {
		conn.Close() // Close bad connection
		
		// Try with fresh connection
		conn, err = s.createConnection()
		if err != nil {
			return fmt.Errorf("failed to create new connection: %w", err)
		}
		defer s.returnConnection(conn)
	}

	// Set sender
	if err = conn.Mail(s.fromEmail); err != nil {
		return fmt.Errorf("MAIL FROM failed: %w", err)
	}

	// Set recipient
	if err = conn.Rcpt(to); err != nil {
		return fmt.Errorf("RCPT TO failed: %w", err)
	}

	// Send email data
	w, err := conn.Data()
	if err != nil {
		return fmt.Errorf("DATA command failed: %w", err)
	}
	
	// Write email content
	msg := fmt.Sprintf("From: %s\r\n", s.fromEmail) +
		fmt.Sprintf("To: %s\r\n", to) +
		fmt.Sprintf("Subject: %s\r\n", subject) +
		"MIME-Version: 1.0\r\n" +
		"Content-Type: text/html; charset=UTF-8\r\n" +
		"\r\n" + body

	if _, err = fmt.Fprint(w, msg); err != nil {
		w.Close() // Try to close properly
		return fmt.Errorf("message write failed: %w", err)
	}
	
	// Close the DATA command properly
	if err = w.Close(); err != nil {
		return fmt.Errorf("failed to close message: %w", err)
	}

	return nil
}

func (s *SMTPEmailService) SendEmailAsync(to, subject, body string) {
	s.wg.Add(1)
	go func() {
		defer s.wg.Done()
		
		if err := s.SendEmail(to, subject, body); err != nil {
			s.logger.Printf("Async email to %s failed: %v", to, err)
		}
	}()
}

func (s *SMTPEmailService) Close() {
	
	// Wait for any async operations to complete
	s.wg.Wait()
	
	// Close all connections in the pool
	for {
		select {
		case conn := <-s.clientPool:
			if conn != nil {
				conn.Quit()
				conn.Close()
			}
		default:
			return
		}
	}
}

func (s *SMTPEmailService) renderTemplate(templateName string, data interface{}) (string, error) {
	
	// Lock for template cache operations
	s.mu.Lock()
	defer s.mu.Unlock()
	
	// Try to get from cache first
	tmpl, ok := s.templates[templateName]
	if !ok {
		templatePath := filepath.Join(s.templateDir, templateName)
		
		// Check if file exists
		if _, err := os.Stat(templatePath); os.IsNotExist(err) {
			return "", fmt.Errorf("template file not found: %s", templatePath)
		}
		
		// Load and parse template
		var err error
		tmpl, err = template.ParseFiles(templatePath)
		if err != nil {
			return "", fmt.Errorf("failed to parse template: %w", err)
		}
		
		// Cache it for next time
		s.templates[templateName] = tmpl
	}
	
	// Execute template with data
	var buf bytes.Buffer
	if err := tmpl.Execute(&buf, data); err != nil {
		return "", fmt.Errorf("failed to execute template: %w", err)
	}
	
	return buf.String(), nil
}