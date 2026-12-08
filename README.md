# ScoreHub 🎲

SENG315 Homework II — Group 5. A multiplayer game score service: roll 1, 2 or 3 dice in the
browser, scores travel through a REST API onto a Redis Stream, a worker persists them with
Prisma into PostgreSQL, and per-mode sortable leaderboards show the rankings.

## Architecture

```
Browser UI (Next.js pages)
   -> REST API (Next.js API routes, input validation)
      -> XADD to Redis Stream "score-events"           (202 Accepted)
         -> worker.ts (XREADGROUP consumer group)
            -> Prisma -> PostgreSQL
   <- GET /api/leaderboard (tie-breaking aggregate query)
```

## Team

| Member | Layer |
|---|---|
| Rauf Alkan | API layer |
| Saran Can Sönmez | Messaging layer |
| Emine Erüst | Data layer |

## Run locally

Requirements: Node 22+, Docker Desktop.

```bash
npm install
docker compose up -d          # Postgres (port 5440) + Redis (6379)
# .env: copy .env.example, local values:
#   DATABASE_URL="postgresql://postgres:postgres@localhost:5440/scorehub"
#   REDIS_URL="redis://localhost:6379"
npm run check:redis           # verify streams support
npx prisma migrate dev        # create tables
npm run seed                  # demo players + scores
npm run dev                   # terminal 1: web app on http://localhost:3000
npm run worker                # terminal 2: stream consumer
```

Tests: `npm test` (unit) and `npm run test:worker` (integration, worker must be running).

## Endpoints

| Method & path | Purpose |
|---|---|
| `POST /api/players` | register `{username}` — 201 / 400 / 409 |
| `GET /api/players` | list players |
| `GET /api/players/:id` | profile + last 20 rolls — 404 if unknown |
| `POST /api/scores` | submit `{playerId, mode, points}` → queued on the stream — 202 / 400 / 404 / 503 |
| `GET /api/scores?playerId=&mode=&limit=` | score history with filters |
| `GET /api/leaderboard?mode=&sort=&order=&limit=` | rankings; sort=score\|rolls, order=desc\|asc |

Error shape everywhere: `{ "error": { "code", "message" } }`.

## Deployment (Render + Neon + Redis Cloud)

- Web service — build: `npm install && npx prisma generate && npx prisma migrate deploy && npm run build`, start: `npm start`
- Background worker — build: `npm install && npx prisma generate`, start: `npm run worker:prod`
- Env vars on both: `DATABASE_URL` (Neon), `REDIS_URL` (Redis Cloud)

Deployed URL: https://seng-315-project-hw2.onrender.com
