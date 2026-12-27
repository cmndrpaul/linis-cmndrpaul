# Guide for AI agents and developers

On-demand condo cleaning marketplace for the Philippines. One Next.js app with three roles: customer, cleaner, admin.
Setup and commands are in [README.md](README.md). Unfinished work is in [TODO.md](TODO.md); keep it current.

## Stack
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Phosphor icons, Neon Postgres, Neon Auth (Better Auth), Neon Object Storage, `sharp`. Hosted on Vercel.

## Where things are
| Path | What |
|---|---|
| `proxy.ts` | First login gate for private pages |
| `app/auth`, `components/auth.tsx` | Sign-up, login, email code, password reset |
| `app/home`, `components/{app,home,book,bookings,account,units}.tsx` | Customer app, one page with client-side screens |
| `app/cleaner`, `components/{cleaner,jobs,schedule,photos}.tsx` | Cleaner application, jobs, schedule, photos |
| `app/admin`, `components/{admin,edit,visible}.tsx` | Bookings, cleaners, services, buildings |
| `app/api/{uploads,files}` | Photo upload and private photo viewing |
| `lib/session.ts` | Current user and role checks |
| `lib/customer.ts`, `lib/ops.ts` | Data for the customer, and for cleaners and admins |
| `lib/data.ts` | Shared types, time slots, formatting |
| `lib/styles.ts` | Shared class names: titles, inputs, floating bar |
| `db/migrations` | The database schema, in order |

## Rules that must not break
- **Check the role on the server** in every page and server action with `requireRole`. The role comes from our `profiles` table, never from the browser.
- **Check ownership in the SQL** (`where customer_id = ${me.id}`), and validate all input, including ids with `isId`.
- **Prices and durations come from the database.** The browser's total is only compared with it.
- **The database prevents double-booking** of a cleaner or a unit with exclusion constraints. Keep them; turn error `23P01` into a clear message.
- **Bookings keep their own price.** Changing a service price never changes existing bookings.
- **Times are Manila time.** Use `at time zone 'Asia/Manila'` in SQL.
- **Photos are private.** Show them only through `app/api/files`, which checks who is asking. Files go in the bucket as WebP; the database keeps only the key. Limits: 5 MB each, 6 before and 6 after per job.
- **Never edit a migration that has been applied.** Add the next numbered file.
- **Never commit secrets.** `.env*` files stay out of Git. Don't print or paste their values.
- **`dev` is for testing and `production` is live.** Don't change production data or schema without the owner's approval.

## Booking flow
`requested` → `confirmed` (admin assigned a cleaner) → `on_the_way` → `cleaning` → `done`, or `cancelled` before work starts.
A cleaner who gives a job back returns it to `requested`. A job can only be assigned when it fits fully inside the cleaner's hours (`cleaner_works` in SQL).

## Design
- Yellow (`sun`) for main buttons and the selected tab, mint and sky backgrounds, near-black text. Colours are in `app/globals.css`.
- Phones and tablets use a floating white glass bar at the bottom: no coloured glass. The yellow highlight covers the icon and its label. On desktop, the admin has a sidebar.
- Hover effects must not flicker between items, so put spacing inside the link, not between links.
- Fonts: Plus Jakarta Sans, except Apple devices, which use their built-in SF Pro and must not download a font.
- Use Phosphor icons and real photos. Animations are short and respect reduced motion.
- Check screens at 320, 360 and 390 px wide. Text must not be cut off.
- Write short, plain messages that say what to do next.

## Easy to get wrong
- Class strings used by server components must be in `lib/styles.ts`. Exports from `"use client"` files break there.
- Neon Auth's server library renames error codes: an unverified email is `email_not_confirmed`, not `EMAIL_NOT_VERIFIED`.
- The email code screen appears by itself when Neon Auth's "Verify at Sign-up" is on.
- Vercel uses the `AWS_*` names itself, so the live site uses `STORAGE_*`.
- In `lib/storage.ts`, sign the request first and then send it with plain `fetch`. Next.js turns a signed request's body into a stream, which storage refuses.

## Before you finish
Run `npm run typecheck` and `npm run build`. For screen changes, open the app and try the change on a phone-sized window.
There is no automated browser test suite in the project yet. Work on a branch: pushing to `main` updates the live site.
