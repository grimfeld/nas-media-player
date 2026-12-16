// Package server holds the HTTP server: configuration, routes and lifecycle.
package server

// DefaultAddr is the listen address used when NMP_ADDR is unset.
const DefaultAddr = ":8080"

// Config is the server's runtime configuration.
type Config struct {
	// Addr is the TCP address to listen on, e.g. ":8080".
	Addr string
}

// LoadConfig builds a Config from environment lookups (pass os.Getenv).
func LoadConfig(getenv func(string) string) Config {
	addr := getenv("NMP_ADDR")
	if addr == "" {
		addr = DefaultAddr
	}
	return Config{Addr: addr}
}
