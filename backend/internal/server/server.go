package server

import (
	"context"
	"log"
	"net/http"
	"net/url"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

type Server struct {
	httpServer *http.Server
	router     *gin.Engine
}

type ServerConfig struct {
	Port            string
	FrontendBaseURL string
}

func NewServer(config ServerConfig) *Server {
     gin.SetMode(gin.ReleaseMode) //comment out this line to get server logs 
    router := gin.New()

    // Parse domain from FrontendBaseURL
    frontendURL, err := url.Parse(config.FrontendBaseURL)
    if err != nil {
        log.Fatalf("Invalid FRONTEND_BASE_URL: %v", err)
    }
    
    frontendDomain := frontendURL.Hostname()
    if frontendURL.Port() != "" {
        // For local development with ports (e.g., localhost:5173)
        frontendDomain = frontendURL.Host
    }

    // Add frontend domain to context
    router.Use(func(c *gin.Context) {
        c.Set("frontendDomain", frontendDomain)
        c.Next()
    })

    // Configure CORS
    router.Use(cors.New(cors.Config{
        AllowOrigins:     []string{config.FrontendBaseURL},
        AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
        AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
        ExposeHeaders:    []string{"Content-Length", "Set-Cookie"},
        AllowCredentials: true,
        MaxAge:           12 * time.Hour,
    }))

    return &Server{
        httpServer: &http.Server{
            Addr:    ":" + config.Port,
            Handler: router,
        },
        router: router,
    }
}

func (s *Server) Start() error {
	return s.httpServer.ListenAndServe()
}

func (s *Server) Shutdown(ctx context.Context) error {
	return s.httpServer.Shutdown(ctx)
}

func (s *Server) GetRouter() *gin.Engine {
	return s.router
}