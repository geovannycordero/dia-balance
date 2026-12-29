# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Node version

Use Node 24 via nvm: `nvm use 24`

## Commands

```bash
# Development
yarn dev                          # Start dev server (http://localhost:3000)
yarn build                        # Generate Prisma client + Next.js build
yarn type-check                   # TypeScript check (no emit)

# Linting & formatting
yarn lint                         # ESLint
yarn lint:fix                     # ESLint --fix + Prettier write
yarn format:check                 # Check formatting only

# Testing
yarn test                         # Run all tests
yarn test:watch                   # Watch mode
yarn test:coverage                # Coverage report
yarn test -- --testPathPattern="src/app/api/actions/__tests__"  # Run a single test file

# Database (requires Docker)
docker-compose up -d              # Start local PostgreSQL
yarn prisma migrate dev --name <name>   # Create + apply migration
yarn prisma migrate deploy        # Apply migrations (prod)
yarn prisma db seed               # Seed with demo data
yarn prisma studio                # GUI browser for DB
```

## Architecture

**Next.js App Router with server/client split**: Every page (`page.tsx`) is a React Server Component that fetches initial data server-side and passes it to a `*Client.tsx` co-located file that handles all interactivity (forms, state, real-time updates). This keeps data fetching on the server while enabling rich client interactions.

**Authentication** (`src/lib/auth.ts`): NextAuth with one credentials provider that checks an emailed 6-digit code, and JWT sessions. `POST /api/sign-in-code` sends the code. In development, verification codes are printed to the console instead of sending emails — no email service needed locally. In production, Resend sends the OTP. Access is gated by `User.isActive`, enforced in the `signIn` callback and `authorize`. `/request-access` creates inactive users; admins listed in `ADMIN_EMAILS` approve them at `/admin`. Requesting access or a code must respond identically for known and unknown emails. `src/proxy.ts` (formerly middleware) protects `/dashboard` and `/analytics` and sends signed-in users from `/` to `/dashboard`.

**Public pages**: Use `PublicPage`/`TextPage` and `pageMetadata()` from `src/lib/site.ts`, which also holds `SITE_URL`. Add new pages to `src/app/sitemap.ts`.

**Flat Action schema**: All health action types (blood glucose, insulin, medication, food, exercise, sleep, symptoms, weight, hydration, blood pressure) are stored in a single `Action` table with nullable type-specific columns. The discriminated union in `src/lib/action-schemas.ts` (Zod) enforces required fields per type at the API boundary.

**API routes** (`src/app/api/`): Protected routes and pages call `getSessionUser()` from `src/lib/session.ts`, which returns `{ id, email }` or `null`. The user ID is attached in the `jwt` callback in `authOptions`.

**User preferences** (`src/lib/user-preferences.ts`): Stored as a JSON blob in `User.preferences`. Controls which action types appear in the logger and which analytics charts are visible. Parsed/validated with Zod on read; falls back to `DEFAULT_PREFERENCES` silently.

**Date handling** (`src/lib/date-utils.ts`): All timestamps stored in UTC in the DB (`@db.Timestamptz`). Client sends local datetime strings; API converts to UTC on write. Display uses the browser's local timezone via `Date` methods.

**Offline support**: Dashboard queues failed action submissions in `localStorage`. The `useOnlineStatus` hook triggers a sync flush when the browser goes back online.

**Testing**: Tests live in `__tests__/` directories next to the routes they cover. `src/__mocks__/next-auth/next.ts` mocks the session for every test that doesn't mock it itself. Tests use Jest + `@testing-library/react`. Coverage is collected only from `src/app/api/**`.

## Path alias

`@/` resolves to `src/` (configured in `tsconfig.json` and `jest.config.js`).

## Environment variables

Copy `.env.example` to `.env`. Key variables:

- `DATABASE_URL` — PostgreSQL connection string (default matches `docker-compose.yml`)
- `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
- `NEXTAUTH_URL` — `http://localhost:3000` for local dev
- `ADMIN_EMAILS` — comma-separated emails allowed to use `/admin` and notified of access requests
- `RESEND_API_KEY` — only required in production; dev uses console logging

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
