// Package limits counts daily usage in Redis so one visitor, or a sudden rush,
// cannot run up the bill for the paid transcription and AI services.
package limits

import (
	"context"
	"fmt"
	"os"
	"strconv"
	"time"

	"github.com/go-redis/redis/v8"

	"transcription-hub/apperr"
)

type Rule struct {
	Name          string
	PerClient     int
	Total         int // for all visitors together; 0 means no total limit
	ClientMessage string
}

// Lookups starts any link job. YouTube captions are free, so this one is generous.
func Lookups() Rule {
	return Rule{"lookup", envInt("FREE_LOOKUPS_PER_DAY", 40), 0,
		"You have reached today's limit for links. Please come back tomorrow."}
}

// Transcriptions uses a paid speech-to-text service.
func Transcriptions() Rule {
	return Rule{"transcribe", envInt("FREE_JOBS_PER_DAY", 5), envInt("TOTAL_JOBS_PER_DAY", 200),
		"You have used today's free AI transcriptions. Please come back tomorrow."}
}

// Minutes counts the sound sent to the paid speech service, which charges by
// length. At $0.21 an hour, 300 minutes a day cost about $1.
func Minutes() Rule {
	return Rule{"minutes", envInt("FREE_MINUTES_PER_DAY", 30), envInt("TOTAL_MINUTES_PER_DAY", 300),
		"You have used today's free AI transcriptions. Please come back tomorrow."}
}

// AIActions uses a paid language model.
func AIActions() Rule {
	return Rule{"ai", envInt("FREE_AI_ACTIONS_PER_DAY", 20), envInt("TOTAL_AI_ACTIONS_PER_DAY", 1000),
		"You have used today's free AI actions. Please come back tomorrow."}
}

// Take uses up one unit for client, or returns an error when the limit is reached.
func Take(ctx context.Context, rdb *redis.Client, rule Rule, client string) error {
	return TakeMany(ctx, rdb, rule, client, 1)
}

// TakeMany uses up several units. It refuses only when the limit was already
// reached, so the last recording of the day is never cut off.
func TakeMany(ctx context.Context, rdb *redis.Client, rule Rule, client string, units int64) error {
	n, err := increment(ctx, rdb, rule.Name, client, units)
	if err != nil {
		return err
	}
	if n-units >= int64(rule.PerClient) {
		return apperr.New(rule.ClientMessage)
	}
	if rule.Total > 0 {
		total, err := increment(ctx, rdb, rule.Name, "all", units)
		if err != nil {
			return err
		}
		if total-units >= int64(rule.Total) {
			return apperr.New("The free service is full for today. Please come back tomorrow.")
		}
	}
	return nil
}

func increment(ctx context.Context, rdb *redis.Client, name, client string, units int64) (int64, error) {
	key := fmt.Sprintf("limit:%s:%s:%s", name, time.Now().UTC().Format("2006-01-02"), client)
	pipe := rdb.TxPipeline()
	count := pipe.IncrBy(ctx, key, units)
	pipe.Expire(ctx, key, 25*time.Hour)
	if _, err := pipe.Exec(ctx); err != nil {
		return 0, fmt.Errorf("count usage: %w", err)
	}
	return count.Val(), nil
}

func envInt(name string, fallback int) int {
	if n, err := strconv.Atoi(os.Getenv(name)); err == nil && n > 0 {
		return n
	}
	return fallback
}
