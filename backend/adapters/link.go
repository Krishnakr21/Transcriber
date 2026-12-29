package adapters

import (
	"net/url"
	"regexp"
	"strings"

	"transcription-hub/apperr"
)

type Platform string

const (
	PlatformYouTube   Platform = "youtube"
	PlatformInstagram Platform = "instagram"
	PlatformTikTok    Platform = "tiktok"
	PlatformTwitter   Platform = "twitter"
	PlatformFacebook  Platform = "facebook"
)

// Link is a checked link to one public video. URL is rebuilt from the video's
// ID, so nothing else the visitor typed reaches yt-dlp.
type Link struct {
	Platform Platform
	URL      string
}

var (
	youtubeID     = regexp.MustCompile(`^[A-Za-z0-9_-]{11}$`)
	instagramPath = regexp.MustCompile(`^/(?:[A-Za-z0-9_.]+/)?(reel|reels|p|tv)/([A-Za-z0-9_-]+)/?$`)
	tiktokPath    = regexp.MustCompile(`^/(@[A-Za-z0-9_.-]*)/video/(\d{5,25})/?$`)
	tiktokShort   = regexp.MustCompile(`^/(?:t/)?([A-Za-z0-9]{5,20})/?$`)
	twitterPath   = regexp.MustCompile(`^/(?:i/web|i|[A-Za-z0-9_]{1,20})/status/(\d{5,25})(?:/video/\d+)?/?$`)
	facebookReel  = regexp.MustCompile(`^/reel/(\d{5,25})/?$`)
	facebookVideo = regexp.MustCompile(`^/([A-Za-z0-9.-]+)/videos/(?:[^/]+/)?(\d{5,25})/?$`)
	facebookShare = regexp.MustCompile(`^/share/(v|r)/([A-Za-z0-9_-]{5,40})/?$`)
	facebookShort = regexp.MustCompile(`^/([A-Za-z0-9_-]{5,40})/?$`)
	digits        = regexp.MustCompile(`^\d{5,25}$`)
)

var errNotOneVideo = apperr.New("This link doesn't lead to one video. Please open the video and copy its link again.")

// ParseLink accepts only links to one video on the sites we support, and only
// the site the tool is made for.
func ParseLink(raw, toolSlug string) (Link, error) {
	raw = strings.TrimSpace(raw)
	if !strings.Contains(raw, "://") {
		raw = "https://" + raw
	}
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil {
		return Link{}, apperr.New("That doesn't look like a link. Please copy it again.")
	}

	platform, clean := videoURL(strings.ToLower(u.Hostname()), u)
	if platform == "" {
		return Link{}, apperr.New("Only YouTube, Instagram, TikTok, X and Facebook links work here.")
	}
	if want := toolPlatform(toolSlug); want != "" && want != platform {
		return Link{}, apperr.New("This link is from another site. Please choose the right tool for it.")
	}
	if clean == "" {
		return Link{}, errNotOneVideo
	}
	return Link{platform, clean}, nil
}

// videoURL returns the site and the clean address. The address is empty when the
// link is from a site we support but doesn't lead to one video.
func videoURL(host string, u *url.URL) (Platform, string) {
	switch {
	case isHost(host, "youtube.com") || host == "youtu.be":
		if id := youtubeVideoID(host, u); youtubeID.MatchString(id) {
			return PlatformYouTube, "https://www.youtube.com/watch?v=" + id
		}
		return PlatformYouTube, ""

	case isHost(host, "instagram.com"):
		m := instagramPath.FindStringSubmatch(u.Path)
		if m == nil || strings.HasPrefix(u.Path, "/share/") {
			return PlatformInstagram, ""
		}
		kind := m[1]
		if kind == "reels" {
			kind = "reel"
		}
		return PlatformInstagram, "https://www.instagram.com/" + kind + "/" + m[2] + "/"

	case host == "vm.tiktok.com" || host == "vt.tiktok.com":
		if m := tiktokShort.FindStringSubmatch(u.Path); m != nil {
			return PlatformTikTok, "https://" + host + "/" + m[1] + "/"
		}
		return PlatformTikTok, ""

	case isHost(host, "tiktok.com"):
		if m := tiktokPath.FindStringSubmatch(u.Path); m != nil {
			return PlatformTikTok, "https://www.tiktok.com/" + m[1] + "/video/" + m[2]
		}
		if m := tiktokShort.FindStringSubmatch(u.Path); m != nil && strings.HasPrefix(u.Path, "/t/") {
			return PlatformTikTok, "https://www.tiktok.com/t/" + m[1] + "/"
		}
		return PlatformTikTok, ""

	case isHost(host, "x.com") || isHost(host, "twitter.com"):
		if m := twitterPath.FindStringSubmatch(u.Path); m != nil {
			return PlatformTwitter, "https://x.com/i/status/" + m[1]
		}
		return PlatformTwitter, ""

	case host == "fb.watch":
		if m := facebookShort.FindStringSubmatch(u.Path); m != nil {
			return PlatformFacebook, "https://fb.watch/" + m[1] + "/"
		}
		return PlatformFacebook, ""

	case isHost(host, "facebook.com"):
		return PlatformFacebook, facebookURL(u)
	}
	return "", ""
}

func facebookURL(u *url.URL) string {
	const base = "https://www.facebook.com"
	if m := facebookReel.FindStringSubmatch(u.Path); m != nil {
		return base + "/reel/" + m[1]
	}
	if m := facebookVideo.FindStringSubmatch(u.Path); m != nil {
		return base + "/" + m[1] + "/videos/" + m[2] + "/"
	}
	if m := facebookShare.FindStringSubmatch(u.Path); m != nil {
		return base + "/share/" + m[1] + "/" + m[2] + "/"
	}
	if path := strings.TrimSuffix(u.Path, "/"); path == "/watch" || path == "/video.php" {
		if id := u.Query().Get("v"); digits.MatchString(id) {
			return base + "/watch/?v=" + id
		}
	}
	return ""
}

func isHost(host, domain string) bool {
	return host == domain || strings.HasSuffix(host, "."+domain)
}

func youtubeVideoID(host string, u *url.URL) string {
	parts := strings.Split(strings.Trim(u.Path, "/"), "/")
	if host == "youtu.be" {
		return parts[0]
	}
	if parts[0] == "watch" {
		return u.Query().Get("v")
	}
	if len(parts) >= 2 {
		switch parts[0] {
		case "shorts", "live", "embed":
			return parts[1]
		}
	}
	return ""
}

func toolPlatform(toolSlug string) Platform {
	for _, p := range []Platform{PlatformYouTube, PlatformInstagram, PlatformTikTok, PlatformTwitter, PlatformFacebook} {
		if strings.Contains(toolSlug, string(p)) {
			return p
		}
	}
	return ""
}
