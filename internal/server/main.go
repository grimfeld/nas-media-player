package server

import (
	"context"
	"io"
	"log/slog"
)

// Main is the body of the server command: it loads config from getenv, logs
// JSON to stdout and runs until ctx is cancelled. It returns the process exit
// code: 0 after a clean shutdown, 1 if the server failed.
func Main(ctx context.Context, getenv func(string) string, stdout io.Writer) int {
	logger := slog.New(slog.NewJSONHandler(stdout, nil))
	if err := Run(ctx, LoadConfig(getenv), logger); err != nil {
		logger.Error("server stopped", "err", err)
		return 1
	}
	return 0
}
