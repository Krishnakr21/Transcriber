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
)

// ParseLink accepts only YouTube and Instagram video links, and only the
// platform the tool is made for.
func ParseLink(raw, toolSlug string) (Link, error) {
	raw = strings.TrimSpace(raw)
	if !strings.Contains(raw, "://") {
		raw = "https://" + raw
	}
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil {
		return Link{}, apperr.New("That doesn't look like a link. Please copy it again.")
	}

	var link Link
	host := strings.ToLower(u.Hostname())
	switch {
	case isHost(host, "youtube.com") || host == "youtu.be":
		id := youtubeVideoID(host, u)
		if !youtubeID.MatchString(id) {
			return Link{}, apperr.New("Please paste the link of one YouTube video, not a channel or playlist.")
		}
		link = Link{PlatformYouTube, "https://www.youtube.com/watch?v=" + id}
	case isHost(host, "instagram.com"):
		m := instagramPath.FindStringSubmatch(u.Path)
		if m == nil || strings.HasPrefix(u.Path, "/share/") {
			return Link{}, apperr.New("Please open the Reel or post in Instagram and copy its link from there.")
		}
		kind := m[1]
		if kind == "reels" {
			kind = "reel"
		}
		link = Link{PlatformInstagram, "https://www.instagram.com/" + kind + "/" + m[2] + "/"}
	default:
		return Link{}, apperr.New("Only YouTube and Instagram links work here.")
	}

	if want := toolPlatform(toolSlug); want != "" && want != link.Platform {
		if want == PlatformYouTube {
			return Link{}, apperr.New("This tool needs a YouTube link.")
		}
		return Link{}, apperr.New("This tool needs an Instagram link.")
	}
	return link, nil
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
	switch {
	case strings.Contains(toolSlug, "youtube"):
		return PlatformYouTube
	case strings.Contains(toolSlug, "instagram"):
		return PlatformInstagram
	}
	return ""
}
