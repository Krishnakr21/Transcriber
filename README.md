# Transcriber

Turns YouTube videos, Instagram Reels, voice notes and recordings into text with times.
Visitors can search and copy the text, or download it as TXT, Word, PDF, SRT, VTT or Markdown.

## How it works

1. The **website** (Next.js, `frontend/`) sends a link or a file to the API.
2. The **API** (Go and Gin, `backend/main.go`) checks it, counts the daily limit, and puts a job in Redis.
3. The **worker** (Go, `backend/worker/`) makes the transcript and saves it in PostgreSQL:
   - YouTube videos with captions use those captions. This is free and takes a few seconds.
   - Everything else is turned into a small MP3 with ffmpeg and sent to a speech service.
4. The website asks the API every 1.5 seconds until the job is done.

| Folder | What is in it |
|---|---|
| `backend/adapters` | Checks links and uploads, talks to yt-dlp and ffmpeg |
| `backend/transcription` | AssemblyAI, Deepgram, OpenAI and local Whisper |
| `backend/processors` | AI buttons: summary, translation, quiz and more |
| `backend/limits` | Daily limits |
| `frontend/components/tools-config.ts` | Text and settings of every tool page |
| `frontend/lib/site.ts` | Site name, address and contact |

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

## API

| Request | What it does |
|---|---|
| `POST /api/jobs/url` | `{"url", "tool_slug", "options"}`, returns `job_id` |
| `POST /api/jobs/upload` | form with `audio` (up to 25 MB), `tool_slug`, `options` |
| `GET /api/jobs/{job_id}` | status, and the transcript when it is ready |
| `POST /api/ai/transform` | `{"text", "transform_type", "target_lang"}` |
| `GET /api/health` | checks the database and queue |

`options` is `{"diarize": bool, "summarize": bool, "translate_to": "Hindi"}`.

## Tests

```bash
cd backend && go test ./...
cd frontend && npm run lint && npm run build
```

## License

MIT
