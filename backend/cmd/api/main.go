package main

import (
	"context"
	"log"
	"net/http"
	"os/signal"
	"syscall"
	"time"

	"github.com/joho/godotenv"

	"trade-plus/configs"
	"trade-plus/internal/alerts"
	"trade-plus/internal/auth"
	"trade-plus/internal/database"
	"trade-plus/internal/email"
	"trade-plus/internal/events"
	"trade-plus/internal/market"
	"trade-plus/internal/server"
	"trade-plus/internal/utils"
)


func init() {
	err := godotenv.Load()
	if err != nil {
		log.Println("No .env file found or failed to load .env file")
	}
}

func gracefulShutdown(srv *server.Server, done chan bool) {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	<-ctx.Done()
	log.Println("shutting down gracefully...")
	stop()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("Server forced to shutdown: %v", err)
	}

	log.Println("Server exiting")
	done <- true
}


func main() {
	// Load configuration
	config := configs.LoadConfig()

	// Initialize database
	db, err := database.NewDB(database.DBConfig(config.Database))
	if err != nil {
		log.Fatalf("Failed to initialize database: %v", err)
	}

	// Auto-migrate models
	if err := database.AutoMigrate(db); err != nil {
		log.Fatalf("Failed to auto-migrate database: %v", err)
	}

	// Initialize utilities
	hasher := utils.NewBcryptHasher(config.Auth.BcryptCost)
	otpGenerator := utils.NewSimpleOtpGenerator(6)
	validator := utils.NewRegexValidator()
	rateLimiter := utils.NewLocalRateLimiter()

	// Initialize token service
	tokenService := auth.NewJWTTokenService(auth.TokenConfig{
		AccessSecret:  config.Auth.AccessTokenSecret,
		RefreshSecret: config.Auth.RefreshTokenSecret,
		AccessExpiry:  config.Auth.AccessTokenExpiry,
		RefreshExpiry: config.Auth.RefreshTokenExpiry,
	})

	// Initialize email service
	smtpService := email.NewSMTPEmailService(email.SMTPConfig{
		Host:     config.Email.SMTPHost,
		Port:     config.Email.SMTPPort,
		Username: config.Email.SMTPUsername,
		Password: config.Email.SMTPPassword,
		From:     config.Email.FromEmail,
	}, config.Email.TemplateDir)

	emailSender := email.NewEmailSender(smtpService)

	// Initialize Event Bus
	eventBus := events.NewMemoryEventBus()

	// Initialize Market Provider with Cascading Fallback
	// Order: Binance (best) → CoinCap → Kraken → Mock (offline dev)
	var marketProvider market.MarketProvider
	var providerName string
	
	// === PROVIDER 1: Binance (Primary) ===
	log.Println("🔄 Attempting to connect to Binance Market Data...")
	binanceProvider := market.NewBinanceProvider()
	_, err = binanceProvider.FetchTopPairs(1)
	if err == nil {
		log.Println("✅ Connected to Binance API (Primary Provider)")
		marketProvider = binanceProvider
		providerName = "Binance"
	} else {
		log.Printf("⚠️  Binance unavailable: %v", err)
		
		// === PROVIDER 2: CoinCap (Fallback 1) ===
		log.Println("🔄 Attempting to connect to CoinCap Market Data...")
		coinCapProvider := market.NewCoinCapProvider()
		_, err = coinCapProvider.FetchTopPairs(1)
		if err == nil {
			log.Println("✅ Connected to CoinCap API (Fallback Provider)")
			marketProvider = coinCapProvider
			providerName = "CoinCap"
		} else {
			log.Printf("⚠️  CoinCap unavailable: %v", err)
			
			// === PROVIDER 3: Kraken (Fallback 2) ===
			log.Println("🔄 Attempting to connect to Kraken Market Data...")
			krakenProvider := market.NewKrakenProvider()
			_, err = krakenProvider.FetchTopPairs(1)
			if err == nil {
				log.Println("✅ Connected to Kraken API (Fallback Provider)")
				marketProvider = krakenProvider
				providerName = "Kraken"
			} else {
				log.Printf("⚠️  Kraken unavailable: %v", err)
				
				// === PROVIDER 4: Mock (Offline Development) ===
				log.Println("🔧 All providers failed - Using Mock Data (Offline Mode)")
				marketProvider = market.NewMockProvider()
				providerName = "Mock"
			}
		}
	}
	
	log.Printf("📊 Active Market Provider: %s", providerName)

	// Initialize Market Service with the chosen provider
	marketService := market.NewMarketService(marketProvider, eventBus)
	marketHandler := market.NewMarketHandler(marketService, eventBus)

	// Initialize Alerts module
	alertRepo := alerts.NewAlertRepository(db)
	alertService := alerts.NewAlertService(alertRepo)
	alertHandler := alerts.NewAlertHandler(alertService)

	// WIRING: Subscribe Alert Service to Market Updates
	eventBus.Subscribe(events.TopicMarketUpdate, func(data interface{}) {
		candle, ok := data.(market.Candle)
		if !ok {
			return
		}
		
		// Check for alerts
		triggered, err := alertService.CheckConditions(candle.Symbol, candle.Close)
		if err != nil {
			log.Printf("Error checking alerts: %v", err)
			return
		}

		if len(triggered) > 0 {
			log.Printf("ALERTS TRIGGERED for %s: %d", candle.Symbol, len(triggered))
			// TODO: Publish AlertTriggered event for notifications
			eventBus.Publish(events.TopicAlertTriggered, triggered)
		}
	})

	// Start Ingestion (Background) - Pass empty list to auto-discover top pairs
	if err := marketService.StreamMarketData(nil); err != nil {
		log.Printf("Failed to start market stream: %v", err)
	}

	// Initialize auth repository
	authRepo := auth.NewUserRepository(db)

	// Initialize auth service
	authService := auth.NewAuthService(
		authRepo,
		emailSender,
		hasher,
		otpGenerator,
		tokenService,
		validator,
	)

	// Initialize OAuth service
	oauthService := auth.NewOAuthService(
		authRepo,
		emailSender,
		tokenService,
		auth.OAuthConfig(config.OAuth),
		authService,
	)
	oauthService.SetupOAuthProviders()

	// Initialize auth handler
	authHandler := auth.NewAuthHandler(authService, tokenService, rateLimiter)

	// Initialize server
	srv := server.NewServer(server.ServerConfig{
		Port:            config.Server.Port,
		FrontendBaseURL: config.Server.FrontendBaseURL,
	})

	// Setup routes
	server.SetupRoutes(srv, authHandler, oauthService, marketHandler, alertHandler)

	// Create a done channel to signal when the shutdown is complete
	done := make(chan bool, 1)

	// Run graceful shutdown in a separate goroutine
	go gracefulShutdown(srv, done)

	log.Printf("Server starting on port %s", config.Server.Port)
	if err := srv.Start(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("Failed to start server: %v", err)
	}

	// Wait for the graceful shutdown to complete
	<-done
	log.Println("Graceful shutdown complete.")
}