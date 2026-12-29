// Package config holds the start-up code that the API and the worker share.
package config

import (
	"fmt"
	"os"
	"strings"

	"github.com/go-redis/redis/v8"
)

// NewRedis accepts a redis:// or rediss:// address, or plain host:port.
func NewRedis() (*redis.Client, error) {
	addr := os.Getenv("REDIS_URL")
	if addr == "" {
		addr = "localhost:6379"
	}
	if !strings.Contains(addr, "://") {
		return redis.NewClient(&redis.Options{Addr: addr}), nil
	}
	opt, err := redis.ParseURL(addr)
	if err != nil {
		return nil, fmt.Errorf("REDIS_URL is not valid: %w", err)
	}
	return redis.NewClient(opt), nil
}

// List reads a comma-separated setting.
func List(name string) []string {
	var items []string
	for _, item := range strings.Split(os.Getenv(name), ",") {
		if item = strings.TrimSpace(item); item != "" {
			items = append(items, item)
		}
	}
	return items
}
