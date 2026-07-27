# Multi-Tool Transcription Hub

A Next.js + Go transcription platform with multiple SEO landing pages, all backed by ONE shared transcription engine with pluggable input sources. Each landing page is a thin UI wrapper; the backend doesn't know or care which page a request came from.

## Tech Stack

### Backend
- **Language**: Go 1.21
- **Framework**: Gin (web framework)
- **Database**: PostgreSQL with GORM ORM
- **Queue**: Redis
- **Worker**: Custom Go worker with Redis queue
- **Audio Extraction**: yt-dlp (for URL sources)
- **Transcription**: faster-whisper (base model) OR hosted API (Deepgram/AssemblyAI) - swappable via env var
- **Speaker Diarization**: pyannote-audio (optional)
- **Translation**: OpenAI API
- **Containerization**: Docker

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Components**: Shared reusable components

## Architecture

### Core Architecture Principle
ONE job pipeline, TWO input adapters, THREE optional post-processors:

**Input Adapters** (produce a local audio file path):
1. `url_adapter(url)` - Downloads via yt-dlp, returns audio file path
2. `upload_adapter(file)` - Saves uploaded file directly, returns audio file path

**Post-Processors** (run after base transcription, each optional per job):
1. `diarize(audio_path, transcript)` - Adds speaker labels
2. `translate(transcript, target_lang)` - Returns translated text
3. `summarize(transcript)` - Returns bullet-point summary

## Database Schema

### Tables
- **users**: id, email, password_hash, plan, created_at
- **jobs**: id, user_id (nullable), source_type ('url' | 'upload'), source_ref (url or filename), tool_slug, status, error_message, options (jsonb), created_at, completed_at
- **transcripts**: id, job_id (fk unique), text, language, diarized_text (nullable), translated_text (nullable), translated_lang (nullable), summary (nullable)
- **usage_limits**: id, identifier, identifier_type, usage_date, request_count

## API Endpoints

### POST /api/jobs/url
**Body**: `{ url: string, tool_slug: string, options: { diarize?: bool, translate_to?: string, summarize?: bool } }`

- Validates URL domain matches tool_slug's expected platform
- Enqueues job via url_adapter path
- Returns: `{ job_id, status: 'pending' }`

### POST /api/jobs/upload
**Multipart form**: audio file + `{ tool_slug: string, options: {...} }`

- Validates file type (mp3, wav, m4a, ogg) and size (max 25MB free tier)
- Enqueues job via upload_adapter path
- Returns: `{ job_id, status: 'pending' }`

### GET /api/jobs/{job_id}
- Returns status, and transcript/diarized_text/translated_text/summary once completed

## Worker Pipeline

The worker (`worker/main.go`) processes jobs from the Redis queue:

1. Look up job, run the correct input adapter based on source_type
2. Run base transcription (Whisper or hosted API - behind one function, swappable)
3. Run any requested post-processors from job.options
4. Save all results to transcripts table, mark job completed
5. Delete local audio file in finally block regardless of outcome

## Frontend Structure

### Shared Components
- `<UrlInputTool />` - Takes `toolSlug` and `acceptedSources` props
- `<FileUploadTool />` - Takes `toolSlug` and `acceptedFormats` props
- `<RecordLectureTool />` - Takes `toolSlug` prop, includes MediaRecorder

### Tool Pages
- `/tools/instagram-reel` - Instagram Reel transcription
- `/tools/whatsapp-voice` - WhatsApp voice note transcription
- `/tools/record-lecture` - Lecture recording + transcription
- `/tools` - Index page listing all available tools

### Polling Logic
All pages poll `GET /api/jobs/{job_id}` every 2 seconds to check job status.

## Rate Limiting

5 free jobs/day per IP across ALL tools combined (not per tool) - tracked via usage_limits table keyed by IP, shared across every landing page.

## Setup Instructions

### Prerequisites
- Docker and Docker Compose
- Go 1.21+ (for local development)
- Node.js 18+ (for local development)
- Python 3.8+ (for transcription dependencies)

### Quick Start with Docker

1. **Clone the repository**
```bash
git clone <repository-url>
cd Transcript
```

2. **Configure environment variables**
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and add your API keys:
```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/transcription_hub?sslmode=disable
REDIS_URL=redis://localhost:6379
TRANSCRIPTION_ENGINE=whisper
WHISPER_MODEL=base
DEEPGRAM_API_KEY=
ASSEMBLYAI_API_KEY=
OPENAI_API_KEY=your-openai-api-key-here
PORT=8000
FREE_JOBS_PER_DAY=5
```

3. **Start all services**
```bash
docker-compose up -d
```

This will start:
- PostgreSQL (port 5432)
- Redis (port 6379)
- Backend API (port 8000)
- Worker (processes jobs)
- Frontend (port 3000)

4. **Access the application**
- Frontend: http://localhost:3000
- API: http://localhost:8000
- Tools index: http://localhost:3000/tools

### Local Development

#### Backend Development

1. **Install Go dependencies**
```bash
cd backend
go mod download
```

2. **Install Python dependencies**
```bash
pip3 install faster-whisper yt-dlp
```

3. **Set up database**
```bash
# Start PostgreSQL and Redis with Docker
docker-compose up -d postgres redis

# Run migrations (schema is auto-migrated by GORM)
```

4. **Run the API server**
```bash
cd backend
go run main.go
```

5. **Run the worker** (in a separate terminal)
```bash
cd backend
go run worker/main.go
```

#### Frontend Development

1. **Install dependencies**
```bash
cd frontend
npm install
```

2. **Run the development server**
```bash
npm run dev
```

Access the frontend at http://localhost:3000

### Testing the API

#### Create a URL-based job
```bash
curl -X POST http://localhost:8000/api/jobs/url \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://www.instagram.com/reel/EXAMPLE/",
    "tool_slug": "instagram-reel",
    "options": {
      "diarize": true,
      "summarize": true
    }
  }'
```

#### Create an upload-based job
```bash
curl -X POST http://localhost:8000/api/jobs/upload \
  -F "audio=@/path/to/audio.mp3" \
  -F "tool_slug=whatsapp-voice" \
  -F 'options={"diarize": false, "summarize": true}'
```

#### Check job status
```bash
curl http://localhost:8000/api/jobs/1
```

## Project Structure

```
Transcript/
├── backend/
│   ├── adapters/           # Input adapters
│   │   ├── url_adapter.go
│   │   └── upload_adapter.go
│   ├── database/           # Database connection
│   │   └── database.go
│   ├── migrations/         # SQL migrations
│   │   └── 000001_init_schema.up.sql
│   ├── models/             # Data models
│   │   └── models.go
│   ├── processors/         # Post-processors
│   │   ├── diarize.go
│   │   ├── translate.go
│   │   └── summarize.go
│   ├── routes/             # API routes
│   │   └── jobs.go
│   ├── transcription/      # Transcription engines
│   │   ├── interface.go
│   │   ├── whisper.go
│   │   └── hosted.go
│   ├── worker/             # Worker process
│   │   ├── worker.go
│   │   └── main.go
│   ├── main.go             # API server entry point
│   ├── go.mod
│   ├── go.sum
│   ├── Dockerfile
│   └── Dockerfile.worker
├── frontend/
│   ├── app/
│   │   ├── tools/          # Tool pages
│   │   │   ├── page.tsx    # Tools index
│   │   │   ├── instagram-reel/
│   │   │   │   └── page.tsx
│   │   │   ├── whatsapp-voice/
│   │   │   │   └── page.tsx
│   │   │   └── record-lecture/
│   │   │       └── page.tsx
│   │   └── ...
│   ├── components/         # Shared components
│   │   ├── UrlInputTool.tsx
│   │   ├── FileUploadTool.tsx
│   │   └── RecordLectureTool.tsx
│   ├── Dockerfile
│   ├── package.json
│   └── ...
├── docker-compose.yml
└── README.md
```

## Configuration

### Transcription Engine

Switch between transcription engines via the `TRANSCRIPTION_ENGINE` environment variable:

- `whisper` - Uses local faster-whisper (default)
- `deepgram` - Uses Deepgram API (requires DEEPGRAM_API_KEY)
- `assemblyai` - Uses AssemblyAI API (requires ASSEMBLYAI_API_KEY)

### Post-Processors

- **Speaker Diarization**: Requires pyannote-audio with HuggingFace token
- **Translation**: Requires OPENAI_API_KEY
- **Summarization**: Requires OPENAI_API_KEY

## Deployment

### Production Considerations

1. **Security**
   - Use strong database passwords
   - Enable SSL for database connections
   - Use environment variables for all secrets
   - Implement authentication for user accounts

2. **Scaling**
   - Run multiple worker instances for high throughput
   - Use Redis Cluster for queue scaling
   - Consider using a managed PostgreSQL service

3. **Monitoring**
   - Add logging to worker and API
   - Monitor Redis queue length
   - Track job processing times
   - Set up alerts for failed jobs

4. **Storage**
   - Audio files are deleted after processing
   - Consider using object storage for large deployments
   - Implement cleanup for old completed jobs

## License

MIT

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## Support

For issues and questions, please open an issue on the repository.
<!-- Updated environment configuration docs -->
