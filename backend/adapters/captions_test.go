package adapters

import "testing"

func track(url string) []captionFile { return []captionFile{{"vtt", "no"}, {"json3", url}} }

func TestPickCaptions(t *testing.T) {
	cases := []struct {
		name, url, lang string
		info            VideoInfo
	}{
		{"written, own language", "hi-written", "hi", VideoInfo{Language: "hi",
			Subtitles:         map[string][]captionFile{"en": track("en-written"), "hi": track("hi-written")},
			AutomaticCaptions: map[string][]captionFile{"hi-orig": track("hi-auto")}}},
		{"spoken language beats a written translation", "hi-auto", "hi", VideoInfo{Language: "hi",
			Subtitles:         map[string][]captionFile{"en": track("en-written")},
			AutomaticCaptions: map[string][]captionFile{"en": track("en-translated"), "hi-orig": track("hi-auto"), "hi": track("hi-same")}}},
		{"language not given", "en-auto", "en", VideoInfo{
			AutomaticCaptions: map[string][]captionFile{"de": track("de-translated"), "en-orig": track("en-auto")}}},
		{"only written", "fr-written", "fr", VideoInfo{
			Subtitles: map[string][]captionFile{"fr": track("fr-written"), "live_chat": track("chat")}}},
		{"none", "", "", VideoInfo{}},
	}
	for _, c := range cases {
		if url, lang := pickCaptions(&c.info); url != c.url || lang != c.lang {
			t.Errorf("%s: got %q %q, want %q %q", c.name, url, lang, c.url, c.lang)
		}
	}
}

func TestParseCaptions(t *testing.T) {
	got, err := parseCaptions([]byte(`{"events":[
		{"tStartMs":0,"dDurationMs":5000},
		{"tStartMs":1000,"dDurationMs":4000,"segs":[{"utf8":"hello"},{"utf8":" there\nfriend"}]},
		{"tStartMs":2990,"aAppend":1,"segs":[{"utf8":"\n"}]},
		{"tStartMs":3000,"dDurationMs":1500,"segs":[{"utf8":"bye"}]}]}`))
	if err != nil || len(got) != 2 {
		t.Fatalf("got %v, %v", got, err)
	}
	if got[0].Text != "hello there friend" || got[0].Start != 1 || got[0].End != 3 {
		t.Errorf("first line: %+v", got[0])
	}
	if got[1].Text != "bye" || got[1].End != 4.5 {
		t.Errorf("second line: %+v", got[1])
	}
}
