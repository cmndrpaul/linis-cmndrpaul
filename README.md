# Condo cleaning marketplace

Customers book a condo clean, an admin assigns a cleaner, and the cleaner does the job. Cash only for now.
Built with Next.js, Neon Postgres, Neon Auth and Neon Object Storage. "Linis" is a placeholder name.

- [TODO.md](TODO.md): what isn't done yet
- [AGENTS.md](AGENTS.md): how the code works and its rules, for people and AI tools

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer and access to the Neon project. On Windows, use **Command Prompt**.
Run these inside the project folder, one at a time:

1. `npm install`
2. `npx neon@latest login` (opens your browser)
3. `npx neon@latest env pull --project-id YOUR_PROJECT_ID --branch dev --file .env.local`
   (the ID is in the Neon console, under Settings)
4. `npm run setup:secret`
5. `npm run dev`, then open http://localhost:3000

This uses the `dev` test database. Its accounts and bookings are separate from the live site, so sign up again locally.
To make that local account an admin: `npm run db:make-admin -- you@example.com`, then log out and back in.

Never commit or share `.env.local`. It holds passwords.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app and updates it as you edit |
| `npm run build` then `npm start` | Runs it the way the live site does |
| `npm run typecheck` | Finds code mistakes |
| `npm run db:migrate` | Applies new files in `db/migrations` |
| `npm run db:look` | Lists tables and row counts |
| `npm run db:seed-dev` | Adds made-up buildings for testing |
| `npm run db:make-admin -- EMAIL` | Makes an existing account an admin |
| `npm run db:test` | Checks the booking rules. Needs `TEST_DATABASE_URL` |

The database commands need port 5432. Where only web traffic is allowed, set `DB_OVER_WEBSOCKET=1`.

## Live site

Vercel deploys `main` by itself. It needs the seven variables in `.env.example`, using values from Neon's `production` branch.
`STORAGE_*` are the matching `AWS_*` values (`STORAGE_ENDPOINT` is `AWS_ENDPOINT_URL_S3`).
Database changes are not automatic: apply new migrations to `production` before deploying code that needs them.

Photo sources are in [public/photos/CREDITS.md](public/photos/CREDITS.md).
