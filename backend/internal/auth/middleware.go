package auth

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
)

func AuthMiddleware(tokenService TokenService) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Debug output to see all cookies
		cookies := c.Request.Cookies()
		fmt.Println("All cookies received:", len(cookies))
		for i, cookie := range cookies {
			fmt.Printf("Cookie %d: Name=%s, Value=%s\n", i, cookie.Name, cookie.Value)
		}

		// Try to get access token from cookie
		tokenString, err := c.Cookie("access_token")
		fmt.Println("Token from cookie:", tokenString)
		if err != nil {
			fmt.Println("Cookie error:", err)
			
			// Fallback to Authorization header
			authHeader := c.GetHeader("Authorization")
			fmt.Println("Authorization header:", authHeader)
			
			if authHeader == "" {
				fmt.Println("No token found in cookie or Authorization header")
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "authorization required"})
				return
			}

			// Expecting "Bearer "
			if len(authHeader) < 7 || authHeader[:7] != "Bearer " {
				fmt.Println("Invalid Authorization format, expected 'Bearer '")
				c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid authorization format"})
				return
			}

			tokenString = authHeader[7:]
			fmt.Println("Token from Authorization header:", tokenString)
		}

		// Validate token
		userID, email, err := tokenService.ValidateAccessToken(tokenString)
		if err != nil {
			fmt.Println("Token validation error:", err)
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid token"})
			return
		}

		fmt.Printf("Token valid! UserID: %s, Email: %s\n", userID, email)

		// Set user ID and email in context
		c.Set("userID", userID)
		c.Set("userEmail", email)

		c.Next()
	}
}