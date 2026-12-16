package server

import "testing"

func TestLoadConfigDefaultsAddr(t *testing.T) {
	cfg := LoadConfig(func(string) string { return "" })
	if cfg.Addr != ":8080" {
		t.Fatalf("Addr = %q, want %q", cfg.Addr, ":8080")
	}
}

func TestLoadConfigReadsNMPAddr(t *testing.T) {
	env := map[string]string{"NMP_ADDR": "127.0.0.1:9999"}
	cfg := LoadConfig(func(k string) string { return env[k] })
	if cfg.Addr != "127.0.0.1:9999" {
		t.Fatalf("Addr = %q, want %q", cfg.Addr, "127.0.0.1:9999")
	}
}
