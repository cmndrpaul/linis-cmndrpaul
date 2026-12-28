# Guide for AI agents and developers

On-demand marketplace for condo cleaning and small home jobs for the Philippines. One Next.js app with three roles: customer, cleaner, admin.
Setup and commands are in [README.md](README.md). Unfinished work is in [TODO.md](TODO.md); keep it current.

## Stack
Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Phosphor icons, Neon Postgres, Neon Auth (Better Auth), Neon Object Storage, `sharp`. Hosted on Vercel.

## Where things are
| Path | What |
|---|---|
| `proxy.ts` | First login gate for private pages |
| `app/auth`, `components/auth.tsx` | Sign-up, login, email code, password reset |
| `app/home`, `components/{app,home,book,bookings,account,units}.tsx` | Customer app, one page with client-side screens |
| `components/profile.tsx`, `app/profile-actions.ts` | Profile page parts for customers, cleaners and admins: edit pop-up, settings, password |
| `components/{account,work,about}.tsx` | Customer profile and notifications, cleaner profile, privacy policy and About |
| `components/frame.tsx` | Side menu on desktop and floating bar on phones, for customers and cleaners |
| `lib/back.ts` | Makes the phone’s back button and swipe work inside the app |
| `lib/alerts.ts`, `components/alerts.tsx`, `app/alert-actions.ts`, `public/sw.js` | Alerts on a device: the first-login question, the switch, saving and showing |
| `lib/push.ts` | Sends alerts from the server |
| `components/pull.tsx` | Pull down at the top to reload, on every signed-in screen |
| `components/split.tsx` | Desktop layout of the welcome, login and sign-up pages. Its sizes are under `.split` in `app/globals.css` |
| `components/crop.tsx` | Move and zoom a profile picture before it uploads |
| `components/{skeleton,empty}.tsx` | Loading shapes and empty lists |
| `app/cleaner`, `components/{cleaner,jobs,schedule,photos}.tsx` | Cleaner application, jobs, schedule, photos |
| `app/admin`, `components/{admin,overview}.tsx` | Admin menu, and the admin's profile with numbers |
| `components/find.tsx`, `app/admin/find-actions.ts` | Find a booking: look one up, cancel it, or find another cleaner |
| `components/{cleaners,services,buildings,editable}.tsx` | Admin cleaners, services and buildings: rows that open to a form, and the add sheets |
| `lib/offers.ts` | Tells cleaners about open jobs, closes requests nobody took, and reminds cleaners to confirm the cash |
| `app/api/{uploads,files}` | Photo upload and private photo viewing |
| `lib/session.ts` | Current user and role checks |
| `lib/customer.ts`, `lib/ops.ts` | Data for the customer, and for cleaners and admins |
| `lib/data.ts` | Shared types, time slots, formatting |
| `lib/prefs.ts`, `lib/i18n.tsx` | Dark mode, language and checklist ticks, saved on the device |
| `lib/taglish.ts` | Taglish texts, for the customer and cleaner apps and their alerts |
| `lib/search.ts` | Service search: hidden keywords made from each job title |
| `lib/styles.ts` | Shared class names: titles, inputs, floating bar |
| `app/opengraph-image.jpg`, `design` | Picture shown when a link is shared (1200 x 630), and the portfolio picture (not used by the app) |
| `db/migrations` | The database schema, in order |

## Rules that must not break
- **Check the role on the server** in every page and server action with `requireRole`. The role comes from our `profiles` table, never from the browser.
- **Check ownership in the SQL** (`where customer_id = ${me.id}`), and validate all input, including ids with `isId`.
- **Prices and durations come from the database.** The browser's total is only compared with it.
- **The database prevents double-booking** of a cleaner or a unit with exclusion constraints. Keep them; turn error `23P01` into a clear message.
- **Extras only go with cleaning.** Services with `takes_extras = false` skip that step, and `createBooking` refuses extras for them.
- **Bookings keep their own price.** Changing a service price never changes existing bookings.
- **Times are Manila time.** Use `at time zone 'Asia/Manila'` in SQL.
- **Photos are private.** Show them only through `app/api/files`, which checks who is asking. Files go in the bucket as WebP; the database keeps only the key. Limits: 5 MB each, 6 before and 6 after per job. Profile pictures are cropped to 512 px.
- **Give every customer notification a `kind`** (`booking`, `progress` or `finish`). Without one it counts as `important` and always arrives. The database skips kinds the customer switched off.
- **After saving notifications, call `alertDevices`** with the booking ids, or they only show inside the app. Only the browsers’ own push services may be saved as a device address.
- **A cleaner can’t change their own name.** The team checked it against their ID.
- **Only approved cleaners can take jobs,** and approving needs both an ID and an NBI clearance. An admin can also reject an application with a reason the applicant sees. A new document sends it back to `pending`. The admin approves the exact documents they saw (`seen`).
- **The first cleaner to tap gets the job.** `takeJob` does it in one update that only works while the booking is still `requested`. Admins don't assign cleaners, so nobody can be favoured.
- **Open jobs show only the building, address, unit size, service, extras, price and time.** The unit number, access notes and customer name reach a cleaner only after they take the job. Leave them out of the query, not just the screen.
- **After a booking becomes open, call `offerJobs`** with its id. It tells every cleaner who is free then.
- **Only the cleaner says the cash arrived.** Admins can see it but not change it. A cleaner who forgets gets one reminder, 30 minutes after the clean.
- **Payment locks a job.** Once the cleaner confirms the cash in the pop-up, no photos can be added. The cleaner can undo a wrong tap for one minute.
- **Never edit a migration that has been applied.** Add the next numbered file.
- **Security headers are in `next.config.ts`.** A new outside script, image or service has to be allowed there first.
- **Limits:** 10 new bookings and 20 units per customer, in `app/home/actions.ts`. Neon Auth limits password tries.
- **Never commit secrets.** `.env*` files stay out of Git. Don't print or paste their values.
- **`dev` is for testing and `production` is live.** Don't change production data or schema without the owner's approval.

## Booking flow
`requested` (open to every cleaner) → `confirmed` (a cleaner took it) → `on_the_way` → `cleaning` → `done`, or `cancelled` before work starts.
A cleaner who gives a job back, or gets suspended, returns it to `requested`. It stays the same booking, and the customer is always told. A cleaner can only take a job that fits fully inside their hours (`cleaner_works` in SQL).
A request that nobody takes within an hour after its start time is cancelled. This and the cash reminder run in `runChecks` when someone opens the app.

## Design
- Yellow (`sun`) for main buttons and the selected tab, mint and sky backgrounds, near-black text. Colours are in `app/globals.css`.
- Dark mode swaps the colour variables, so use names such as `bg-surface`, `text-ink` and `bg-page`, never `bg-white` or a hex colour. Use `text-surface` on ink, leaf or rust, and `text-night` on yellow.
- Customer and cleaner texts go through `t()` from `lib/i18n.tsx`, and new ones need a Taglish line in `lib/taglish.ts`.
- A tap must show at once: mark the new tab first and show a skeleton while the page loads (`useNav` in `components/admin.tsx`).
- Buttons and links shrink while pressed through one rule in `app/globals.css` and a small script in `app/layout.tsx` that marks touches at once, so don't add your own press effect. Use `Ask` in `components/ui.tsx` to confirm before removing something or logging out.
- On the admin's Cleaners, Services and Buildings pages, one row is open at a time (`Fold`) and typed text is kept while it is closed.
- The phone’s back button closes a pop-up, or goes back one screen or step. From a main page (any tab) it leaves the app, so change main pages with `replace`. A new screen, step or pop-up that isn’t a `Sheet` or `Popup` needs `useBack` from `lib/back.ts`, which only hears the button because of a script in `app/layout.tsx`.
- Going back returns to the same scroll position, and opening a page or tab starts at the top. `Screens` in `components/frame.tsx` does this for each screen’s first `overflow-y-auto`.
- Not every job is a clean: write “job” or “booking” in shared texts. The person is still called a cleaner.
- Search keywords come from the job title and are never shown or typed in. Add a line to `RELATED` in `lib/search.ts` only when a new kind of job needs related words.
- The admin adds services with a photo on the Services page. The photo goes to the bucket (`services/`), and everyone who is logged in can see it. The first ten also have a photo in `PHOTOS`, an icon in `components/ui.tsx` and Taglish lines.
- Pulling down stretches only the scrolling part, and headers above it stay. Put `data-still` on a header that is inside it, as on Home. A `fixed` element inside the scrolling part would move too, so draw it on `document.body`, as `FloatingAdd` does.
- Give a long form in a `Sheet` the `keep` prop, so a tap outside can’t lose what was typed.
- Empty lists use `Empty`: one large icon, one small icon, a title and what to do next, in the middle of the space (`emptyPage`, `emptyCard`).
- Signed-in screens fill the window: no phone frame on desktop. Use `sm:wide` for lists and `sm:slim` for reading and forms. The pages before logging in (`Split`) show the form on the left and a photo on the right from 1024 px, and a centred card on tablets.
- Phones and tablets use a floating white glass bar at the bottom: no coloured glass. The yellow highlight covers the icon and its label. On desktop, everyone has a side menu.
- Screens that hold pop-ups use `overflow-clip`, not `overflow-hidden`. Otherwise the whole page jumps when a pop-up opens.
- Hover effects must not flicker between items, so put spacing inside the link, not between links.
- Fonts: Plus Jakarta Sans, except Apple devices, which use their built-in SF Pro and must not download a font.
- Use Phosphor icons and real photos. Animations are short and respect reduced motion.
- Check screens at 320, 360 and 390 px wide. Text must not be cut off.
- Write short, plain messages that say what to do next.

## Easy to get wrong
- Class strings used by server components must be in `lib/styles.ts`. Exports from `"use client"` files break there.
- A deleted account can stay logged in for a few minutes. `currentUser` must not create a profile for it, or a cleaner would come back as a customer.
- Neon Auth's server library renames error codes: an unverified email is `email_not_confirmed`, not `EMAIL_NOT_VERIFIED`.
- `auth.getSession()` can throw in a page when a login has ended or is being renewed. Use `currentUser` from `lib/session.ts`, which handles it.
- The email code screen appears by itself when Neon Auth's "Verify at Sign-up" is on.
- Photos in `public/photos` are WebP in two sizes (`name.webp` at 1000 px, `name-640.webp`), and browsers keep them for a month, so give a changed photo a new name. Private photos take `?w=240` or `?w=640` in lists.
- `authClient()` in `lib/auth/client.ts` downloads a large library. Keep it out of anything that runs when a page opens.
- `vercel.json` runs the server in Singapore, where the database is. Move them together.
- Vercel uses the `AWS_*` names itself, so the live site uses `STORAGE_*`.
- In `lib/storage.ts`, sign the request first and then send it with plain `fetch`. Next.js turns a signed request's body into a stream, which storage refuses.

## Before you finish
Run `npm run typecheck` and `npm run build`. For screen changes, open the app and try the change on a phone-sized window.
There is no automated browser test suite in the project yet. Work on a branch: pushing to `main` updates the live site.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
