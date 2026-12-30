package adapters

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"transcription-hub/apperr"
	"transcription-hub/models"
)

const (
	infoTimeout     = 90 * time.Second
	downloadTimeout = 10 * time.Minute
	captionTimeout  = 30 * time.Second
	maxCaptionBytes = 20 << 20
)

type URLAdapter struct {
	client *http.Client
}

func NewURLAdapter() *URLAdapter {
	transport := http.DefaultTransport.(*http.Transport).Clone()
	if proxy, err := url.Parse(os.Getenv("PROXY_URL")); err == nil && proxy.Host != "" {
		transport.Proxy = http.ProxyURL(proxy)
	} else if hasIPv6() {
		// Captions come from YouTube too. Sites without IPv6 still use IPv4.
		dialer := &net.Dialer{Timeout: 10 * time.Second}
		transport.DialContext = func(ctx context.Context, _, addr string) (net.Conn, error) {
			if conn, err := dialer.DialContext(ctx, "tcp6", addr); err == nil {
				return conn, nil
			}
			return dialer.DialContext(ctx, "tcp4", addr)
		}
	}
	return &URLAdapter{client: &http.Client{Timeout: captionTimeout, Transport: transport}}
}

// hasIPv6 tells whether YouTube can be reached over IPv6. Many homes and servers share
// one IPv4 address, and YouTube then limits all of them together, so IPv6 works better.
var hasIPv6 = sync.OnceValue(func() bool {
	conn, err := net.DialTimeout("tcp6", "www.youtube.com:443", 5*time.Second)
	if err != nil {
		return false
	}
	conn.Close()
	return true
})

type captionFile struct {
	Ext string `json:"ext"`
	URL string `json:"url"`
}

// VideoInfo is the part of yt-dlp's description of a video that we use.
type VideoInfo struct {
	Title             string                   `json:"title"`
	Duration          float64                  `json:"duration"`
	Language          string                   `json:"language"`
	IsLive            bool                     `json:"is_live"`
	Subtitles         map[string][]captionFile `json:"subtitles"`
	AutomaticCaptions map[string][]captionFile `json:"automatic_captions"`
}

// Info looks a video up without downloading it.
func (a *URLAdapter) Info(ctx context.Context, link Link) (*VideoInfo, error) {
	ctx, cancel := context.WithTimeout(ctx, infoTimeout)
	defer cancel()

	out, err := runYtDlp(ctx, link, "--dump-single-json", "--skip-download")
	if err != nil {
		return nil, err
	}
	var info VideoInfo
	if err := json.Unmarshal(out, &info); err != nil {
		return nil, fmt.Errorf("read yt-dlp output: %w", err)
	}
	if info.IsLive {
		return nil, apperr.New("This video is live now. Please try again after the stream ends.")
	}
	return &info, nil
}

// Captions returns the video's own captions, or no segments when it has none.
func (a *URLAdapter) Captions(ctx context.Context, info *VideoInfo) (models.Segments, string, error) {
	fileURL, language := pickCaptions(info)
	if fileURL == "" {
		return nil, "", nil
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fileURL, nil)
	if err != nil {
		return nil, "", err
	}
	resp, err := a.client.Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("get captions: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("get captions: status %d", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, maxCaptionBytes))
	if err != nil {
		return nil, "", fmt.Errorf("get captions: %w", err)
	}
	segments, err := parseCaptions(data)
	return segments, language, err
}

// Download saves the video's sound and returns the file path. Speech needs only a
// small file; a visitor who saves the sound gets the best one.
func (a *URLAdapter) Download(ctx context.Context, link Link, best bool) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, downloadTimeout)
	defer cancel()

	base, err := newTempPath("link", "")
	if err != nil {
		return "", err
	}
	format := "ba[abr<=70]/ba/b"
	if best {
		format = "ba/b"
	}
	_, err = runYtDlp(ctx, link, "-f", format, "--max-filesize", "500M", "-o", base+".%(ext)s")
	files, _ := filepath.Glob(base + ".*")
	if err != nil || len(files) != 1 {
		for _, f := range files {
			os.Remove(f)
		}
		if err == nil {
			err = fmt.Errorf("yt-dlp left %d files", len(files))
		}
		return "", err
	}
	return files[0], nil
}

// pickCaptions prefers captions written by a person in the video's own language,
// then automatic captions in that language, then any written captions. Automatic
// translations are never used.
func pickCaptions(info *VideoInfo) (fileURL, language string) {
	base := func(code string) string { return strings.SplitN(code, "-", 2)[0] }
	find := func(tracks map[string][]captionFile, match func(code string) bool) (string, string) {
		best := ""
		for code := range tracks {
			if code != "live_chat" && match(code) && jsonCaptions(tracks[code]) != "" && (best == "" || code < best) {
				best = code
			}
		}
		if best == "" {
			return "", ""
		}
		return jsonCaptions(tracks[best]), base(best)
	}

	spoken := info.Language
	for code := range info.AutomaticCaptions {
		if spoken == "" && strings.HasSuffix(code, "-orig") {
			spoken = code
		}
	}
	if spoken != "" {
		if u, l := find(info.Subtitles, func(c string) bool { return base(c) == base(spoken) }); u != "" {
			return u, l
		}
	}
	if u, l := find(info.AutomaticCaptions, func(c string) bool { return strings.HasSuffix(c, "-orig") }); u != "" {
		return u, l
	}
	if spoken != "" {
		if u, l := find(info.AutomaticCaptions, func(c string) bool { return c == spoken || c == base(spoken) }); u != "" {
			return u, l
		}
	}
	if u, l := find(info.Subtitles, func(c string) bool { return base(c) == "en" }); u != "" {
		return u, l
	}
	return find(info.Subtitles, func(string) bool { return true })
}

func jsonCaptions(files []captionFile) string {
	for _, f := range files {
		if f.Ext == "json3" {
			return f.URL
		}
	}
	return ""
}

func parseCaptions(data []byte) (models.Segments, error) {
	var doc struct {
		Events []struct {
			Start    float64 `json:"tStartMs"`
			Duration float64 `json:"dDurationMs"`
			Segs     []struct {
				Text string `json:"utf8"`
			} `json:"segs"`
		} `json:"events"`
	}
	if err := json.Unmarshal(data, &doc); err != nil {
		return nil, fmt.Errorf("read captions: %w", err)
	}

	var segments models.Segments
	for _, e := range doc.Events {
		var text strings.Builder
		for _, s := range e.Segs {
			text.WriteString(s.Text)
		}
		line := strings.Join(strings.Fields(text.String()), " ")
		if line == "" {
			continue
		}
		start := e.Start / 1000
		// Automatic captions stay on screen while the next line plays.
		if n := len(segments); n > 0 && segments[n-1].End > start {
			segments[n-1].End = start
		}
		segments = append(segments, models.Segment{Start: start, End: (e.Start + e.Duration) / 1000, Text: line})
	}
	return segments, nil
}

func runYtDlp(ctx context.Context, link Link, args ...string) ([]byte, error) {
	common := []string{"--ignore-config", "--no-playlist", "--no-warnings", "--no-progress", "--socket-timeout", "20"}
	if proxy := os.Getenv("PROXY_URL"); proxy != "" {
		common = append(common, "--proxy", proxy)
	} else if link.Platform == PlatformYouTube && hasIPv6() {
		common = append(common, "-6")
	}
	if cookies := os.Getenv("YTDLP_COOKIES_FILE"); cookies != "" {
		common = append(common, "--cookies", cookies)
	}

	common = append(append(common, args...), "--", link.URL)

	var stdout, stderr bytes.Buffer
	cmd := exec.CommandContext(ctx, "yt-dlp", common...)
	cmd.Stdout, cmd.Stderr = &stdout, &stderr
	if err := cmd.Run(); err != nil {
		return nil, linkError(ctx, fmt.Errorf("yt-dlp: %w: %s", err, strings.TrimSpace(stderr.String())))
	}
	return stdout.Bytes(), nil
}

func linkError(ctx context.Context, err error) error {
	text := strings.ToLower(err.Error())
	has := func(parts ...string) bool {
		for _, p := range parts {
			if strings.Contains(text, p) {
				return true
			}
		}
		return false
	}
	switch {
	case ctx.Err() != nil:
		return apperr.Wrap("This video took too long to load. Please try again.", err)
	case has("not a bot", "too many requests", "http error 429", "ip address is blocked"):
		return apperr.Wrap("The video site is limiting us right now. Please try again in a few minutes.", err)
	case has("private", "login", "log in", "sign in", "empty media response", "members-only", "protected"):
		return apperr.Wrap("This video is private or needs a login. Only public videos work.", err)
	case has("unavailable", "not available", "removed", "http error 404", "no video could be found"):
		return apperr.Wrap("This video isn't available. Please check the link.", err)
	}
	return apperr.Wrap("We couldn't open this link. Please check that the video is public.", err)
}
