# Not done yet

Version 1 works end to end: login, bookings, assignment, cleaner jobs and schedules, photos, ratings and admin pages.
This list is what's left.

## Before real customers
- [ ] **Google login:** add your own Google keys to Neon (`production`), publish the Google app, then test a full login
- [ ] **Password reset:** test the whole flow with a real email on the live site
- [ ] **Domain name:** buy one, connect it to Vercel, and add it to Neon Auth's trusted domains
- [ ] **Emails reach the inbox:** they currently land in spam. Set up a sender on your own domain, such as Brevo
- [ ] **Turn on email verification:** the screen is built. Switch on "Verify at Sign-up" in Neon once emails reach the inbox
- [ ] **Turn off localhost access** in Neon Auth on `production`
- [ ] **Real content:** app name, prices, buildings and gate pass rules. The starting prices are samples
- [ ] **Better post-renovation photo:** the current one is only a power drill
- [ ] **Final logo:** the browser tab icon (`app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png`) uses the placeholder broom logo
- [ ] **Privacy policy and terms:** the app stores IDs and NBI clearances, so get advice on the Data Privacy Act
- [ ] **Vercel plan:** the free one is for non-commercial use
- [ ] **Test on real phones:** at least one iPhone and one Android

## Missing features
- [ ] **Alerts outside the app** (email, push or SMS). Today, people only see updates when they open it, including the admin for new bookings and cleaners for new jobs
- [ ] **Read written reviews:** comments are saved, but the admin only sees star ratings
- [ ] **Complaints and support:** no way to report a problem or contact the team in the app
- [ ] **Customer phone number:** cleaners and admins can't call the customer
- [ ] **Hide times when no cleaner is working:** customers can request any open time for now
- [ ] **Edit a saved unit, name or photo:** units can be added and removed, but not edited
- [ ] **Delete my account**
- [ ] **Admin search and reports:** each list shows up to 100 bookings, with no search, sales totals or export
- [ ] **Custom service photos:** they are part of the code, so new services can't be added from the admin page
- [ ] **Automated browser tests** saved in the project

## Later ideas
- [ ] Online payments (GCash, Maya, cards) and cleaner payouts
- [ ] Commission and earnings reports
- [ ] Weekly or repeat bookings
- [ ] Favourite cleaners
- [ ] Automatic cleaner matching
- [ ] In-app chat
- [ ] Promo codes and referrals
- [ ] Live map
- [ ] Installable app (PWA), then native apps
