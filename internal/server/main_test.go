package server

import (
	"bytes"
	"context"
	"encoding/json"
	"strings"
	"testing"
)

func TestMainReturnsZeroAfterCleanShutdown(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	var out bytes.Buffer
	env := map[string]string{"NMP_ADDR": "127.0.0.1:0"}

	if code := Main(ctx, func(k string) string { return env[k] }, &out); code != 0 {
		t.Fatalf("Main returned %d, want 0; log:\n%s", code, out.String())
	}
	first, _, _ := strings.Cut(out.String(), "\n")
	var rec map[string]any
	if err := json.Unmarshal([]byte(first), &rec); err != nil {
		t.Fatalf("first log line is not JSON: %q", first)
	}
	if rec["msg"] != "listening" {
		t.Fatalf("first log msg = %v, want %q", rec["msg"], "listening")
	}
}

func TestMainReturnsOneWhenServerFails(t *testing.T) {
	var out bytes.Buffer
	env := map[string]string{"NMP_ADDR": "not-an-address"}

	if code := Main(context.Background(), func(k string) string { return env[k] }, &out); code != 1 {
		t.Fatalf("Main returned %d, want 1", code)
	}
	if !strings.Contains(out.String(), `"level":"ERROR"`) {
		t.Fatalf("log has no ERROR record:\n%s", out.String())
	}
}
