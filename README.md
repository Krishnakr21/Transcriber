# Transcriber

Turns videos, voice notes, meetings and speech into text with times. Free for visitors, and made to be paid by ads.

- 26 tools: YouTube, Instagram, TikTok, X and Facebook links, WhatsApp and Telegram voice messages, audio and video files, voice typing, a meeting recorder and more
- 8 languages: English, Hindi, Spanish, Portuguese, French, German, Indonesian and Arabic
- Edit the text, rename speakers, translate it, ask questions about it, or make your own AI buttons
- Download as TXT, Word, PDF, SRT, VTT or Markdown
- A library with folders and search, saved in the visitor's browser
- Can be installed as an app. On Android, voice messages can be shared straight to it.

## How it works

1. The **website** (Next.js, `frontend/`) sends a link or a file to the API.
2. The **API** (Go and Gin, `backend/main.go`) checks it, counts the daily limit, and puts a job in Redis.
3. The **worker** (Go, `backend/worker/`) makes the transcript and saves it in PostgreSQL:
   - YouTube videos with captions use those captions. This is free and takes a few seconds.
   - Everything else is turned into a small MP3 with ffmpeg and sent to a speech service (the first 10 minutes).
4. The website asks the API every 1.5 seconds until the job is done.

Two things run in the visitor's browser and cost nothing: **voice typing**, and **Unlimited**, which
writes recordings of any length with Whisper (`frontend/lib/device/`). It runs in a hidden page with its
own isolation header (`next.config.ts`), so that Chrome and Edge use several processor cores.

| Folder | What is in it |
|---|---|
| `backend/adapters` | Checks links and uploads, talks to yt-dlp and ffmpeg |
| `backend/transcription` | AssemblyAI, Deepgram, OpenAI and local Whisper |
| `backend/processors` | AI buttons: summary, translation, quiz and more |
| `backend/limits` | Daily limits |
| `frontend/lib/tools.ts` | The list of tools and their settings |
| `frontend/lib/i18n/` | All words of the site, one file for each language |
| `frontend/lib/guides.ts` | The guides (English) |
| `frontend/lib/site.ts` | Site name, address, contact, ads and statistics |

## Run it with Docker

Create a file called `.env` next to `docker-compose.yml` with your keys (see `backend/.env.example`), then:

```bash
docker compose up -d --build
```

Open http://localhost:3008. The API is at http://localhost:8000/api/health.

## Run it without Docker

You need Go 1.25+, Node.js 20.9+, ffmpeg, yt-dlp, PostgreSQL and Redis.

```bash
docker compose up -d postgres redis      # or use your own
cp backend/.env.example backend/.env     # then add your keys

cd backend && go run .                   # API
cd backend && go run ./worker            # worker, in a second terminal
cd frontend && npm install && npm run dev  # website, in a third terminal
```

Local Whisper also needs `pip install faster-whisper`. It cannot tell speakers apart.

## Website settings

These are read when the website is built:

| Name | Example |
|---|---|
| `NEXT_PUBLIC_SITE_NAME` | `Transcriber` |
| `NEXT_PUBLIC_SITE_URL` | `https://example.com` |
| `NEXT_PUBLIC_API_BASE_URL` | `https://api.example.com` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | shown in the footer, Privacy and Terms |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | `ca-pub-…`, your AdSense number. Also makes `/ads.txt`. |
| `NEXT_PUBLIC_ADSENSE_SLOT` | number of a "Display ad" unit. Without both, no ads are shown. |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-…`, for Google Analytics |

The audio download pages never show ads, because Google does not allow ads next to such downloads.
In AdSense, keep "Auto ads" off, because they would also appear on those pages, and turn on the consent
message for Europe under "Privacy & messaging".

### Add a language

Copy `frontend/lib/i18n/es.ts`, translate it, add it to `locales.ts` and `index.ts`, and run `npm run check:i18n`.

## API

| Request | What it does |
|---|---|
| `POST /api/jobs/url` | `{"url", "tool_slug", "options"}`, returns `job_id` |
| `POST /api/jobs/upload` | form with `audio` (up to 25 MB), `tool_slug`, `options` |
| `GET /api/jobs/{job_id}` | status, and the transcript when it is ready |
| `GET /api/jobs/{job_id}/audio` | the MP3 of an audio job, for one hour |
| `POST /api/ai/transform` | `{"text", "transform_type", "target_lang", "instruction"}` |
| `GET /api/health` | checks the database and queue |

`options` is `{"diarize": bool, "summarize": bool, "translate_to": "Hindi", "language": "hi", "audio": bool}`.
With `"audio": true` the job makes an MP3 instead of a transcript.

## Tests

```bash
cd backend && go test ./...
cd frontend && npm run lint && npm run check:i18n && npm run build
```

## License

MIT
