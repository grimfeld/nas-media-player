// Command server runs the nas-media-player HTTP server. It is only wiring;
// the logic lives in internal/server.
package main

import (
	"context"
	"os"
	"os/signal"
	"syscall"

	"github.com/grimfeld/nas-media-player/internal/server"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	code := server.Main(ctx, os.Getenv, os.Stdout)
	stop()
	os.Exit(code)
}
