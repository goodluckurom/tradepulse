package server

import (
	"trade-plus/internal/alerts"
	"trade-plus/internal/auth"
	"trade-plus/internal/market"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(s *Server, authHandler *auth.AuthHandler, oauthHandler auth.OAuthService, marketHandler *market.MarketHandler, alertHandler *alerts.AlertHandler) {
	router := s.GetRouter()

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})

	// Public Market Routes
	router.GET("/market/ws", marketHandler.HandleWebSocket)

	// Auth routes
	authGroup := router.Group("/auth")
	{
		authGroup.POST("/register", authHandler.Register)
		authGroup.POST("/login", authHandler.Login)
		authGroup.POST("/verify-otp", authHandler.VerifyOtp)
		authGroup.POST("/resend-otp", authHandler.ResendOtp)
		authGroup.POST("/forgot-password", authHandler.ForgotPassword)
		authGroup.POST("/reset-password", authHandler.ResetPassword)
		authGroup.POST("/refresh-token", authHandler.RefreshToken) // No auth middleware - uses refresh cookie

		// OAuth routes
		authGroup.GET("/:provider", func(c *gin.Context) {
			oauthHandler.BeginOAuth(c)
		})
		authGroup.GET("/:provider/callback", func(c *gin.Context) {
			_, accessToken, refreshToken, err := oauthHandler.CompleteOAuth(c)
			if err != nil {
				c.Redirect(302, oauthHandler.GetFrontendErrorURL()+"?error="+err.Error())
				return
			}

			// Redirect to frontend with tokens as query params
			c.Redirect(302, oauthHandler.GetFrontendSuccessURL()+
				"?access_token="+accessToken+
				"&refresh_token="+refreshToken)
		})
	}

	// Protected routes
	protectedGroup := router.Group("/api")
	protectedGroup.Use(auth.AuthMiddleware(authHandler.GetTokenService()))
	{
		protectedGroup.GET("/profile", authHandler.Profile)
		protectedGroup.POST("/change-password", authHandler.ChangePassword)
		protectedGroup.POST("/logout", authHandler.Logout)
		
		// Alert Routes
		protectedGroup.POST("/alerts", alertHandler.CreateAlert)
		protectedGroup.GET("/alerts", alertHandler.GetAlerts)
		protectedGroup.DELETE("/alerts/:id", alertHandler.DeleteAlert)
	}
}