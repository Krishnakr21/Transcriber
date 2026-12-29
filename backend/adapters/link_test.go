package adapters

import "testing"

func TestParseLink(t *testing.T) {
	const yt = "https://www.youtube.com/watch?v=jNQXAC9IVRw"
	good := []struct{ raw, tool, want string }{
		{"https://www.youtube.com/watch?v=jNQXAC9IVRw&list=PL123&t=4s", "youtube-transcript", yt},
		{" youtu.be/jNQXAC9IVRw?si=abc ", "youtube-transcript", yt},
		{"https://m.youtube.com/shorts/jNQXAC9IVRw", "home", yt},
		{"https://youtube.com/live/jNQXAC9IVRw", "home", yt},
		{"https://www.instagram.com/reels/DAbc_1-x/?igsh=1", "instagram-reel-to-text", "https://www.instagram.com/reel/DAbc_1-x/"},
		{"https://www.instagram.com/some.user/p/DAbc123/", "home", "https://www.instagram.com/p/DAbc123/"},
	}
	for _, c := range good {
		if got, err := ParseLink(c.raw, c.tool); err != nil || got.URL != c.want {
			t.Errorf("ParseLink(%q) = %q, %v; want %q", c.raw, got.URL, err, c.want)
		}
	}

	bad := []struct{ raw, tool string }{
		{"", "home"},
		{"--exec=ls", "home"},
		{"file:///etc/passwd", "home"},
		{"http://169.254.169.254/latest/meta-data", "home"},
		{"https://youtube.com.evil.com/watch?v=jNQXAC9IVRw", "home"},
		{"https://evil.com/?x=youtube.com", "home"},
		{"https://user@youtube.com/watch?v=jNQXAC9IVRw", "home"},
		{"https://www.youtube.com/@channel", "home"},
		{"https://www.youtube.com/watch?v=--exec", "home"},
		{"https://www.instagram.com/share/reel/BAx/", "home"},
		{"https://www.instagram.com/some.user/", "home"},
		{yt, "instagram-reel-to-text"},
		{"https://www.instagram.com/reel/DAbc123/", "youtube-transcript"},
	}
	for _, c := range bad {
		if got, err := ParseLink(c.raw, c.tool); err == nil {
			t.Errorf("ParseLink(%q, %q) = %q; want an error", c.raw, c.tool, got.URL)
		}
	}
}
