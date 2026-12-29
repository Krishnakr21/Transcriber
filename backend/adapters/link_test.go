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
		{"https://www.tiktok.com/@some.user_1/video/6748451240264420610?_r=1&_t=x", "tiktok-transcript", "https://www.tiktok.com/@some.user_1/video/6748451240264420610"},
		{"https://vm.tiktok.com/ZMabc123/", "tiktok-audio-download", "https://vm.tiktok.com/ZMabc123/"},
		{"https://www.tiktok.com/t/ZTabc123/", "home", "https://www.tiktok.com/t/ZTabc123/"},
		{"https://twitter.com/user_1/status/1575560063510810624?s=20", "twitter-video-transcript", "https://x.com/i/status/1575560063510810624"},
		{"https://mobile.x.com/i/web/status/1575560063510810624", "home", "https://x.com/i/status/1575560063510810624"},
		{"https://x.com/user/status/1575560063510810624/video/1", "home", "https://x.com/i/status/1575560063510810624"},
		{"https://m.facebook.com/watch/?v=647537299265662&ref=share", "facebook-video-transcript", "https://www.facebook.com/watch/?v=647537299265662"},
		{"https://www.facebook.com/cnn/videos/some-title/10155529876156509/", "home", "https://www.facebook.com/cnn/videos/10155529876156509/"},
		{"https://www.facebook.com/reel/1195289147628387/?s=1", "home", "https://www.facebook.com/reel/1195289147628387"},
		{"https://www.facebook.com/share/r/1AbCdEfGh/", "home", "https://www.facebook.com/share/r/1AbCdEfGh/"},
		{"https://fb.watch/aBcD1234/", "home", "https://fb.watch/aBcD1234/"},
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
		{"https://evilx.com/a/status/1575560063510810624", "home"},
		{"https://evil.com/?x=youtube.com", "home"},
		{"https://user@youtube.com/watch?v=jNQXAC9IVRw", "home"},
		{"https://www.youtube.com/@channel", "home"},
		{"https://www.youtube.com/watch?v=--exec", "home"},
		{"https://www.instagram.com/share/reel/BAx/", "home"},
		{"https://www.instagram.com/some.user/", "home"},
		{"https://www.tiktok.com/@user", "home"},
		{"https://www.tiktok.com/login", "home"},
		{"https://x.com/some_user", "home"},
		{"https://www.facebook.com/login", "home"},
		{"https://www.facebook.com/watch/?v=../../x", "home"},
		{"https://l.facebook.com/l.php?u=http://169.254.169.254/", "home"},
		{yt, "instagram-reel-to-text"},
		{"https://www.instagram.com/reel/DAbc123/", "youtube-transcript"},
	}
	for _, c := range bad {
		if got, err := ParseLink(c.raw, c.tool); err == nil {
			t.Errorf("ParseLink(%q, %q) = %q; want an error", c.raw, c.tool, got.URL)
		}
	}
}
