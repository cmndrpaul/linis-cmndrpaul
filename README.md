# Condo cleaning marketplace

Next.js, Neon Postgres and Neon Auth. "Linis" is a placeholder name.

## Run it
1. `npm install`
2. `neon link`, pick the project, then `neon checkout dev` (fills `.env.local`)
3. Add `NEON_AUTH_COOKIE_SECRET` to `.env.local` (see `.env.example`)
4. `npm run dev`, then open http://localhost:3000

## Database
- `npm run db:migrate` applies new files in `db/migrations`
- `npm run db:look` lists tables and row counts
- `npm run db:seed-dev` adds made-up buildings for testing
- `npm run db:make-admin -- you@example.com` makes an existing account an admin
- `TEST_DATABASE_URL=... npm run db:test` checks the booking rules

Set `DB_OVER_WEBSOCKET=1` for these where only web traffic is allowed.

## Before launch
- Use your own Google OAuth keys and email sender; Neon's shared ones are for development
- Turn on email verification, and build the code entry screen for it
- Add the live address to Neon Auth's trusted domains
