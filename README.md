# ASTITVA — London Pilot Website

A mobile-first course portal for ASTITVA. After signing in (Google in one tap, or email),
members see **My Learning** with two courses:

1. **7-Day Journey** — four journeys, one per life area (£47 each), built from the ASTITVA
   7-Day Journals: Know Yourself, Build Better Relationships, Find Your Purpose, Live Better,
   Daily. Starting-point check-in, then 7 days, then a closing reflection.
2. **21-Day Alignment Journey** — unlocks once any 7-day journey is complete, then needs
   payment (£47 founding / £147 standard). 21 modules in 4 stages.

Every day follows the same flow: Watch (a video — a placeholder until you paste the link
into `js/journals-data.js`) → Reflect → Practise (+ what did I notice?) → Activities →
Today's Action → Affirm → Evening Reflection, with the Weekly Review on Day 7. **One module per day**: the next opens at local midnight
after the previous one is done. Completing a module keeps a **daily streak**, shown on My
Learning and the profile. Optional 1:1 sessions with Murti over embedded Zoom.

Built with plain HTML/CSS/JS + Firebase (Auth + Firestore), Razorpay for payments.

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
   (localhost is allowed by default). Without this, **Continue with Google** fails on the live site.
5. Google sign-in is free on the Spark plan. On phones the site tries a popup first and falls
   back to a full-page redirect if the popup is blocked. Inside the Instagram/Facebook app
   browser Google blocks sign-in, so the login page tells people to open it in Chrome/Safari.
6. *Optional — Google One Tap* ("Continue as Priya" card, no popup): copy the **Web client ID**
   from Authentication → Sign-in method → Google → Web SDK configuration into
   `GOOGLE_ONE_TAP_CLIENT_ID` in `js/firebase-config.js`. Leave it empty to keep it off.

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
- every module of both courses open immediately, no payment needed (for previewing)
- access to `/admin.html`, showing all members, streaks, bookings, testimonials and free access

Add more admin emails to that array (and to the matching list in `firestore.rules`) as needed.

### Free access for friends

In `admin.html` → **Free access for friends**, enter an email and tick what's free: 7-day
journeys, the 21-day course, 1:1 sessions, and optionally "open the 21 days without finishing
a 7-day journey first". This writes `grants/{email}`. When that person signs in with that
email (it must be verified, so Google is easiest), the payment steps are skipped. They still
go one module per day. **Revoke** removes the grant; anything they already started stays open.

## 5a. Homepage testimonials

On Day 21 of the 21-Day Alignment Journey, members write a closing reflection and can tick
"You may share this (first name only)". Nothing goes public automatically:

1. The reflection is saved on the member's own `users/{uid}` doc.
2. In `admin.html` → **Testimonials**, each shareable one has a **Publish to Homepage** button.
   Publishing copies the text and the member's first name into the public `testimonials`
   collection; **Remove from Homepage** deletes it again.
3. The homepage shows the six most recently published. With none published it shows the
   "Yours could be here" placeholder.

This needs the `testimonials` rule from [firestore.rules](firestore.rules), so re-publish the
rules (see section 2) after pulling this change.

## 5b. Pricing model

All prices live in `PRICING` in `js/firebase-config.js`:
- Each 7-day journey: **£47** (`PRICING.journey`), paid before the pre-assessment unlocks.
- 21-Day Alignment Journey: **£47 founding / £147 standard** (unchanged from the original pilot).
- 1:1 with Murti: **£247 / 60 minutes** (`PRICING.expertSession`).
- **Free 30-minute taster** for the first 10 people (`PRICING.freeTaster`) — one per account,
  tracked via `meta/freeTaster.seatsTaken` and a `usedFreeTaster` flag on the user doc. Claimed
  through the same booking flow as the paid session on `expert.html`, just with no payment step.

The homepage deliberately shows no pricing table — price only appears once someone reaches an
actual purchase point (a journey's overview screen, the 21-Day CTA button, or the expert booking
form), per the "build curiosity, not a storefront" direction.

## 5c. Privacy — UK GDPR and India's DPDP Act 2023

- **Consent:** the first time anyone signs in (and whenever `CONSENT_VERSION` in
  `js/firebase-config.js` changes) a short notice asks them to agree and confirm they're 18+.
  It's recorded on their user doc as `consent`. Declining signs them out.
- **Rights, self-service** in Profile → *Your data & privacy*: **Download my data** (JSON),
  edit details (correction), **Nominate someone**, and **Delete my account** (withdraws consent
  and erases the profile, progress, reflections and any published testimonial; booking payment
  records are kept with name/contact removed).
- **Privacy Notice** (`privacy.html`) names the Data Fiduciary, the Grievance Officer contact,
  response times and the Data Protection Board of India. Check the company name and the
  Grievance Officer email are right before launch.

## 6. Profile photos

Google sign-ins start with their Google profile photo and name automatically.
`profile.html` lets a member replace the photo and edit their name/phone/city/about.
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
index.html         Landing page — positioning, ways in, FAQ
login.html          Sign in — Continue with Google first, email underneath
dashboard.html + js/dashboard.js   My Learning: streak, today's module, the two courses, journey picker
journey.html + js/journey.js       A 7-day journey: preview/buy, check-in, 7 modules, completion
challenge.html + js/challenge.js   The 21-day course: locked -> pay -> 21 modules in 4 stages
js/module-player.js     One module, step by step, with breathing / timer / journal tools
js/affirmations.js      I AM – The Power Within: My Learning card, the Affirm step in 7-day modules, full-screen view
js/activities-data.js   The 7-day activities: one per life area per day (Self, Relationships,
                        Purpose, Living), shown as the module's Activity step
js/activity.js          Draws each activity part (circles, choices, now-vs-want tables,
                        tear-it-up page, thought detective, gratitude chest, …)
js/course-logic.js      Shared rules: one module a day, streaks, unlock order, free-access grants
expert.html + js/expert.js         Weekly cohort call + 1:1 sessions with Murti
profile.html + js/profile.js       Photo, streak + activity, details, data download/delete
journeys.html        4 life areas, one 7-day journey each (public)
privacy.html / terms.html          Privacy Notice (UK GDPR + DPDP Act) and Terms
admin.html + js/admin.js           Admin: free access, members, bookings, testimonials
404.html              Branded not-found page
js/boot.js             Runs first on every page: file:// warning, never-stuck loading screen
asset/                 Logo (Astitva logo.jpeg is the original; logo-mark/logo-full .webp,
                       favicon, apple-touch-icon and og-image are generated from it)
js/firebase-config.js  All API keys / IDs live here
js/journals-data.js    The four 7-day journeys, from the journals (add each day's video link here)
js/journeys-data.js    Life areas, check-ins, recommendations, and the retired 17-journey catalogue
js/program-data.js     The 21-day course content (FREE_RESET is unused legacy content)
js/payment.js           Razorpay wrapper with built-in test mode
firestore.rules         Security rules — deploy these before going live
vercel.json              Zero-config static hosting settings for Vercel
```

## 9. Deploying to Vercel

This repo is zero-config for Vercel — it's a plain static site (no build step, no
framework), and [vercel.json](vercel.json) is already set up for it.

**Option A — via the Vercel dashboard (easiest):**
1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → pick
   `Avanteia/Astitva`.
2. Framework Preset: **Other**. Leave Build Command and Output Directory blank —
   there's nothing to build; the repo root is served as-is.
3. Click **Deploy**. You'll get a `https://astitva-xxxx.vercel.app` URL within a minute.

**Option B — via the CLI:**
```bash
npm i -g vercel
cd astitva-website
vercel        # first run: link/create the project, deploy a preview
vercel --prod # promote to your production domain
```

**After the first deploy — one required step back in Firebase:**
Firebase Auth blocks sign-in from domains it doesn't know about. Go to
**Firebase Console → Authentication → Settings → Authorized domains** and add your
Vercel domain (e.g. `astitva-xxxx.vercel.app`, and again later if you attach a custom
domain). Without this, signup/login will fail on the live site even though it works on
`localhost`.

Any other static host works too (Firebase Hosting, Netlify, GitHub Pages) — the same
"no build step, just serve the folder" logic applies everywhere.

## 9b. Icons

All icons site-wide are [Bootstrap Icons](https://icons.getbootstrap.com/) (loaded via the
jsDelivr CDN, pinned to `1.11.3`, in every page's `<head>`), not emoji — used as `<i class="bi
bi-icon-name"></i>`. Life-area and pillar icons are stored as icon class names (e.g.
`bi-heart-fill`) in `js/journeys-data.js` and `js/life-assessment-data.js` rather than literal
glyphs, so changing one icon site-wide is a one-line edit. The favicon (an Om emoji as a data-URI
SVG) and the local-`file://` warning banner are the only intentional exceptions — the banner is
dev-only and never seen in a real deployment.

## 10. Compliance notes carried over from the pilot plan

- Copy throughout avoids medical claims ("you could begin to notice", never "cure" or
  "treat") per ASA/CAP rules.
- Every page footer and the signup form link to Privacy Policy and Terms, and flag NHS 111 /
  Samaritans 116 123 for anyone in crisis.
- Checkout terms include the required UK 14-day digital-content cancellation notice.
- No cookies beyond authentication are set; add a consent banner before installing any
  analytics or ad pixel (see Section 4 of `privacy.html`).
