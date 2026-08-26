# ASTITVA — London Pilot Website

A full site for the ASTITVA 21-Day Alignment Challenge: free 7-day reset → satisfaction
check → paid 21-day challenge (4 stages, one real day at a time) → optional 1:1 expert
session over embedded Zoom. Built with plain HTML/CSS/JS + Firebase (Auth + Firestore),
Razorpay for payments.

## 1. Run it locally

Firebase's modular SDK uses ES module imports, which browsers block over `file://`.
**Don't double-click index.html** — serve the folder instead:

```bash
npx serve .
```
or, with Python installed:
```bash
python -m http.server 8080
```
Then open the printed `http://localhost:...` URL.

## 2. Firebase console setup (one-time)

Your Firebase project (`astitva-f4ace`) is already wired into
[js/firebase-config.js](js/firebase-config.js). You still need to turn a few things on:

1. **Authentication** → Sign-in method → enable **Email/Password** and **Google**.
2. **Firestore Database** → create a database (production mode is fine).
3. Deploy the security rules in [firestore.rules](firestore.rules):
   - Easiest: Firebase Console → Firestore → Rules tab → paste the file's contents → Publish.
   - Or via CLI: `firebase deploy --only firestore:rules` (requires `firebase init` once).
4. **Authorized domains** (Authentication → Settings) — add your real domain once you deploy
   (localhost is allowed by default).

## 3. Add your Razorpay key

Open [js/firebase-config.js](js/firebase-config.js) and replace:
```js
export const RAZORPAY_KEY_ID = "YOUR_RAZORPAY_KEY_ID";
```
with your live/test **Key ID** from the Razorpay dashboard. Until you do this, checkout runs
in a clearly-labelled **test mode** (a "Simulate Successful Payment" button) so you can click
through the entire flow — enrollment, seat counting, unlocking — before going live.

Two things worth knowing about the current payment flow:
- Razorpay is primarily an India-first gateway. To charge in **GBP** you'll need
  **International Payments** enabled on your Razorpay account (Settings → International).
- The checkout here is **client-only** (no backend order creation or signature
  verification). That's fine for a small pilot, but before scaling up, move order
  creation + payment verification to a small backend (Cloud Function or similar) so a
  payment can't be spoofed by editing client-side JS. This applies to the 21-Day
  Challenge checkout, founding-cohort seat counting, and the expert-session
  `bookings` collection alike.

## 4. Add your Zoom link

Open [js/firebase-config.js](js/firebase-config.js) and replace:
```js
export const ZOOM_JOIN_URL = "https://zoom.us/wc/join/YOUR_MEETING_ID";
export const CALENDLY_URL = "https://calendly.com/YOUR-HANDLE/1-1-session";
```
`ZOOM_JOIN_URL` should be a **Zoom Web Client join link** (Zoom → your meeting → "Copy
Invitation" → look for the `zoom.us/wc/join/...` URL, or use a personal meeting room's web
link). This opens the meeting **inside an iframe on the page itself** — no separate app
window. `CALENDLY_URL` is used on the expert page so people can pick a real time slot for
their 1:1 session.

## 5. Admin access

Anyone whose email is in `ADMIN_EMAILS` (in `js/firebase-config.js`, currently
`avanteiapvtltd@gmail.com`) automatically gets:
- every day of both programs unlocked immediately, no payment needed
- access to `/admin.html`, showing all members, seat counts, and testimonials

Add more admin emails to that array (and to the matching list in `firestore.rules`) as needed.

## 6. Profile photos

`profile.html` lets a member upload a photo and edit their name/phone/city/about.
Photos are **resized and compressed client-side to a small JPEG (~320×320) and stored
as a data URL directly on the Firestore user doc** — deliberately avoiding Firebase
Storage, since Cloud Storage now requires upgrading the project to the Blaze
(pay-as-you-go) plan. This keeps photo upload working on the free Spark plan, at the
cost of a lower-resolution avatar. If you later move to Firebase Storage for
full-resolution photos, swap the upload logic in `js/profile.js` and update
`firestore.rules`/`storage.rules` accordingly.

## 7. 404 page

`404.html` is a branded not-found page. The `serve` package (used for local dev)
automatically shows it for any unmatched route, and most static hosts (Firebase
Hosting, Netlify, GitHub Pages) pick up a root-level `404.html` the same way.

## 8. File map

```
index.html         Landing page — positioning, USP, pricing, FAQ
login.html          Sign up / log in (email+password and Google)
dashboard.html + js/dashboard.js   The app: day-gated program, quizzes, enrollment
expert.html + js/expert.js         Weekly cohort call + paid 1:1 Zoom sessions
profile.html + js/profile.js       Edit name/phone/city/about + photo upload
journeys.html        4 life areas x 17 journeys (informational)
privacy.html / terms.html          UK-compliant legal pages
admin.html + js/admin.js           Admin-only member, booking & testimonial overview
404.html              Branded not-found page
js/firebase-config.js  All API keys / IDs live here
js/program-data.js     All 28 days of content (7 free + 21 challenge)
js/payment.js           Razorpay wrapper with built-in test mode
firestore.rules         Security rules — deploy these before going live
```

## 9. Deploying

Any static host works (Firebase Hosting, Netlify, Vercel, GitHub Pages). With the Firebase
CLI already available:
```bash
firebase init hosting   # point the public directory at this folder
firebase deploy
```

## 10. Compliance notes carried over from the pilot plan

- Copy throughout avoids medical claims ("you could begin to notice", never "cure" or
  "treat") per ASA/CAP rules.
- Every page footer and the signup form link to Privacy Policy and Terms, and flag NHS 111 /
  Samaritans 116 123 for anyone in crisis.
- Checkout terms include the required UK 14-day digital-content cancellation notice.
- No cookies beyond authentication are set; add a consent banner before installing any
  analytics or ad pixel (see Section 4 of `privacy.html`).
