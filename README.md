# AI Knowledge Inbox

Save notes and URLs, then ask questions and get answers with cited sources.

## Run it
Needs Node.js 21 or newer.

Terminal 1 (backend):

    cd server
    npm install
    cp .env.example .env    # Windows: copy .env.example .env
    npm run dev

Create `server/.env` in this format (free Google Gemini key from https://aistudio.google.com/apikey):

    PORT=3000
    DB_PATH=./data/inbox.sqlite
    LOG_LEVEL=info
    AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
    AI_API_KEY=your-gemini-api-key-here
    AI_CHAT_MODEL=gemini-3.8-flash
    AI_EMBEDDING_MODEL=gemini-embedding-001

(Or use OpenAI / Ollama — see `server/.env.example` for those blocks.)

Terminal 2 (frontend):

    cd client
    npm install
    npm run dev

Open http://localhost:5173. Tests: `cd server && npm test`.

For free local models, install Ollama, then `ollama pull llama3.2` and `ollama pull nomic-embed-text`.

## Structure

    server/src
      routes/       HTTP only
      services/     chunking, embeddings, URL fetch, search, prompt
      db/           SQLite schema and queries
      middleware/   request logging, error handling
      lib/          logger, errors, validation
    client/src
      api/          one place for HTTP calls
      hooks/        state and async logic
      components/   UI

## Flow
- Ingest: validate → (fetch page) → chunk → embed → save item and chunks in one transaction
- Query: validate → embed question → cosine similarity → top 4 → LLM → answer + sources

## API
| Endpoint | Body | Success |
|---|---|---|
| POST /ingest | `{"type":"note","content":"..."}` or `{"type":"url","url":"..."}` | 201 `{item}` |
| GET /items | none | 200 `{items}` |
| POST /query | `{"question":"..."}` | 200 `{answer, sources}` |

Errors: `{"error":{"code","message","requestId"}}`. 400 bad input, 404 unknown route,
413 body too large, 422 URL could not be read, 502 AI provider failed, 500 unexpected.

## Tradeoffs
- **Chunking:** 800 characters with 150 overlap, cut at paragraph, sentence, then word. Small enough
  for precise retrieval, big enough to keep context. Character-based is simple but only approximates tokens.
- **Vector store:** SQLite with embeddings as JSON and brute-force cosine similarity. No extra service,
  persistent, exact results. Uses the built-in `node:sqlite`, so there is nothing native to compile.
- **Synchronous ingest:** simple and gives immediate errors, but the request waits for fetch and embedding.
- **No score threshold:** good values differ per embedding model, so the prompt tells the LLM to say
  when the answer is not there.

## What breaks at scale
- Every query loads and parses all chunks: memory and latency grow linearly.
- `node:sqlite` is synchronous, so large reads block the event loop.
- Slow fetches and embeddings tie up requests; `/items` has no pagination.

## Production changes
- Postgres + pgvector (or Qdrant) with an ANN index
- Job queue for ingestion with status and retries
- Token-based chunking, hybrid keyword + vector search, reranking, retrieval evals
- Auth, rate limiting, duplicate detection, delete and re-index
- Stronger SSRF defence: the current check resolves DNS before fetching, so DNS rebinding is still
  possible. Route fetches through an egress proxy.

## Limitations
JavaScript-rendered pages and PDFs are not supported. Changing the embedding model hides older
items from search until they are re-ingested.
