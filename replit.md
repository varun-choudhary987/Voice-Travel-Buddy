# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI text**: OpenAI gpt-5.2 via Replit AI Integrations (`@workspace/integrations-openai-ai-server`)
- **AI voice**: ElevenLabs TTS (`ELEVEN_API_KEY`)

## Artifacts

### AI Voice Travel Companion (`artifacts/ai-voice-travel`)
- React + Vite frontend at `/`
- Voice input via Web Speech API, AI travel itinerary generation, ElevenLabs voice output
- 4 personality modes: Chill Friend, History Guide, Budget Planner, Local Expert
- Hits `POST /api/chat` on the API server

### API Server (`artifacts/api-server`)
- Express 5 backend
- `POST /api/chat` — accepts `{ message, personality }`, calls OpenAI for itinerary text, calls ElevenLabs TTS, returns `{ text, audioBase64, voiceFailed }`
- ElevenLabs voice logic in `src/lib/voice.ts`
- Chat route in `src/routes/chat.ts`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Environment Variables

- `ELEVEN_API_KEY` — ElevenLabs API key for TTS
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL (auto-configured)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI proxy key (auto-configured)
- `SESSION_SECRET` — session secret

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
