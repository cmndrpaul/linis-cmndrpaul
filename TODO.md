# Not done yet

Version 1 works end to end: login, bookings, cleaners taking jobs, cleaner jobs and schedules, photos, ratings and admin pages.
This list is what's left.

## Before real customers
- [ ] **Google login:** add your own Google keys to Neon (`production`), publish the Google app, then test a full login
- [ ] **Password reset:** test the whole flow with a real email on the live site
- [ ] **Domain name:** buy one, connect it to Vercel, and add it to Neon Auth's trusted domains
- [ ] **Emails reach the inbox:** they currently land in spam. Set up a sender on your own domain, such as Brevo
- [ ] **Turn on email verification:** the screen is built. Switch on "Verify at Sign-up" in Neon once emails reach the inbox
- [ ] **Turn off localhost access** in Neon Auth on `production`
- [ ] **Real content:** app name, prices, buildings and gate pass rules. All prices and times are samples, including the new ones for plumbing, aircon, repairs, furniture, sofas and paint
- [ ] **Better post-renovation photo:** the current one is only a power drill
- [ ] **Final logo:** the browser tab icon (`app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`) uses the placeholder broom logo. The link picture (`app/opengraph-image.jpg`) shows it too
- [ ] **Update the live database:** apply `0005` to `0013` from `db/migrations` to `production` before this version goes live
- [ ] **Alert keys:** add `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` to Vercel. Until then, the live site hides alerts
- [ ] **Privacy policy:** a first version is in the app (`components/about.tsx`). Have it checked against the Data Privacy Act, because the app stores IDs and NBI clearances, and add a contact email
- [ ] **Terms of service:** not written yet
- [ ] **Vercel plan:** the free one is for non-commercial use
- [ ] **Test on real phones:** at least one iPhone and one Android. Include the back button and swipe, and alerts: on iPhone they only work after Linis is added to the Home Screen
- [ ] **Check speed and login limits on the live site:** `vercel.json` puts the server in Singapore, next to the database. After going live, test that wrong passwords still get blocked and that one person's tries don't block others. In testing, a login failed once with “We couldn’t log you in” and then worked. If it happens again, look for “Login failed” in the Vercel logs

## Missing features
- [ ] **Tell applicants by email or SMS** when they’re approved or rejected. For now they only see it when they open the app
- [ ] **Alerts for the admin:** customers and cleaners can get alerts on their devices, but the admin only sees new cleaner applications when they open the app
- [ ] **Email or SMS updates,** for people who don’t allow alerts
- [ ] **Read written reviews:** comments are saved, but the admin only sees star ratings
- [ ] **Complaints and support:** no way to report a problem or contact the team in the app
- [ ] **Customer phone number:** cleaners and admins can't call the customer
- [ ] **Hide times when no cleaner is working:** customers can request any open time for now
- [ ] **Edit a saved unit:** units can be added and removed, but not edited
- [ ] **Change the login email:** Neon Auth has this switched off, so the email is locked in Edit profile
- [ ] **Taglish for login, cleaner applications and admin:** these are English only
- [ ] **Delete my account**
- [ ] **Suspending a cleaner during a job:** they can't finish it in the app. The admin sees a warning first, and has to cancel that booking in Find a booking
- [ ] **Cleaners who often give jobs back:** nothing counts or limits this yet
- [ ] **Skills per cleaner:** every approved cleaner sees every job, including plumbing and aircon. Let each one choose what they can do, and check it before approving
- [ ] **Jobs that need a license,** such as electrical work and pest control: left out until the team can check licenses
- [ ] **A real timer:** requests nobody took are cancelled, and cash reminders are sent, when someone next opens the app
- [ ] **Admin reports:** the profile shows this month's numbers only, with no history or export
- [ ] **Taglish for services the admin adds:** their name, description and checklist show as typed
- [ ] **Delete a service:** the admin can hide one, but not delete it
- [ ] **Automated browser tests** saved in the project

## Later ideas
- [ ] Online payments (GCash, Maya, cards) and cleaner payouts
- [ ] Commission and earnings reports
- [ ] Weekly or repeat bookings
- [ ] Favourite cleaners
- [ ] In-app chat
- [ ] Promo codes and referrals
- [ ] Live map
- [ ] Native apps. Linis can already be added to the Home Screen
