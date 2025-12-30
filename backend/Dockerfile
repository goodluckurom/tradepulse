# Use the official Go image
FROM golang:1.24.1-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy go.mod and go.sum for dependency resolution
COPY go.mod go.sum ./

# Download dependencies
RUN go mod tidy

# Copy the rest of the application into the container
COPY . .

# Build the Go app
RUN go build -tags netgo -ldflags "-s -w" -o app ./cmd/api

# Expose the port on which your app runs (3000)
EXPOSE 3000

# Command to run the built Go application
CMD ["./app"]
