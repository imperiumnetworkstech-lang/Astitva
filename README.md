# ASTITVA — London Pilot Website

A mobile-first course portal for ASTITVA. After signing in (Google in one tap, or email),
members see **My Learning** with two courses:

1. **7-Day Journey** — four journeys, one per life area (£47 each), built from the ASTITVA
   7-Day Journals: Know Yourself, Build Better Relationships, Find Your Purpose, Live Better,
   Daily. Starting-point check-in, then 7 days, then a closing reflection.
2. **21-Day Alignment Journey** — unlocks once any 7-day journey is complete, then needs
   payment (£47 founding / £147 standard). 21 modules in 4 stages, with the **Digital Life Reset**
   as its daily activities.

Every day follows the same flow: Watch (a video — a placeholder until you add its
link in the admin panel) → Reflect → Practise (+ what did I notice?) → Activities →
Today's Action → Affirm → Evening Reflection, with the Weekly Review on Day 7. **One module per day**: the next opens at local midnight
after the previous one is done. Completing a module keeps a **daily streak**, shown on My
Learning and the profile. Optional 1:1 sessions with Murti over embedded Zoom.

Built with plain HTML/CSS/JS, a small Node.js server (`api/`) and **Firebase** (accounts, emails
and database). Stripe for payments.

## 1. Run it on your computer

Do section 2 once. Then open this folder in VS Code and press **Go Live**. VS Code runs the server quietly in
the background (`.vscode/tasks.json`), and Go Live moves to the real site at `http://localhost:5620`. The first time,
VS Code asks to allow automatic tasks: click **Allow**. It restarts by itself when `.env` changes, and stops
when VS Code closes. It needs [Node.js](https://nodejs.org) 22+.

Without VS Code: double-click `start-astitva.bat`, and `stop-astitva.bat` to stop. `astitva.log` says if a
Firebase step is still missing.

## 2. Firebase

Everything is in the project `astitva-2d979` at https://console.firebase.google.com.

**Step 1: the private key.** Project settings (the gear) → **Service accounts** → **Generate new private
key**. Move the downloaded file (`astitva-2d979-firebase-adminsdk-….json`) into this folder and
rename it to `.firebase-key.json` (with the dot, so VS Code's Go Live can't share it). It gives full control of the database: never share, send or upload it.

**Step 2: sign-in.** Authentication → **Sign-in method**: **Email/Password** and **Google** both on.

**Step 3: who is admin.** Double-click `make-admin.bat`, type the email and a password. It creates the account if
needed and gives it the role `admin`. No restart needed. Log in at http://localhost:5620/admin. Run it again for a
new password or a different admin. It works for the live site too, because both use the same Firebase project.

Email confirmation is **off** for now. Before going live, set `REQUIRE_EMAIL_CONFIRMATION=1` in `.env` and in
Vercel. Without it, whoever signs up first with the email of someone you gave free access gets that access.

**Step 4: lock the database.** Firestore Database → **Rules** → replace everything with the contents of
[firestore.rules](firestore.rules) → **Publish**. The old rules let a member change their own record,
including what they've paid for. The old version of the site (the one that talks to the database from the
browser) stops working once these are published, so do this right after the new version is live, and before
taking real payments.

`js/firebase-config.js` holds the project's public settings (already filled in). Change it only if you
move to a different Firebase project: Project settings → General → Your apps → Config.

### What's in the database

| Collection | What's in it |
|---|---|
| `users` | One record per member: details, streak, journeys, 21-day progress, course answers |
| `grants` | Free access the admin gives, by email |
| `payments` | Every checkout, for everything sold |
| `purchases` | Who can open which video course |
| `courses`, `courseContent` | Video courses: the shop window, and the videos and tasks |
| `videos` | The Google Drive link for each 7-day journey day |
| `bookings` | 1:1 session requests |
| `testimonials` | What members wrote, and whether it's on the homepage |

Passwords are in Firebase Authentication; nobody can read them. Browsers never reach the database.
They call `/api`, and `api/_lib/router.mjs` decides who may do what: anyone, signed-in members, or admins.

### Settings

These go in `.env` on your computer and in Vercel → Settings → **Environment Variables** for the live
site: `FIREBASE_SERVICE_ACCOUNT` (Vercel only), `STRIPE_SECRET_KEY`.
[.env.example](.env.example) explains each one.

## 3. Stripe

1. In Stripe → **Developers → API keys**, copy the **Secret key**. With test mode (a sandbox) on it starts `sk_test_`.
2. Paste it in `.env` after `STRIPE_SECRET_KEY=`, save, and start the site again.
3. Make one practice purchase with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC.
4. For real money, put the `sk_live_` key in Vercel (section 9). Never share it or commit it.

Everything sold goes through `api/_lib/pay.mjs`: the server sets the price, opens Stripe's own payment
page, and asks Stripe whether the money arrived before opening anything. Prices are in £. Without a key,
your own computer shows a "Simulate Successful Payment" button (`ALLOW_TEST_PAYMENTS=1`). That never
works on Vercel; there, buying says online payment isn't switched on yet.

## 4. Add your Zoom link

Open [js/config.js](js/config.js) and replace:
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

Anyone with the role `admin` (section 2, step 3) gets:
- every module of both courses open immediately, no payment needed (for previewing)
- the admin panel at `/admin` (`admin.html`), which opens by itself when an admin logs in. Its sidebar has courses, videos, members, 1:1 sessions, payments, free access, testimonials and settings

### Courses

Admin panel → **Courses** → **New course**: name, description, price (£ or ₹), cover photo, then
lessons. Each lesson has a video link and the tasks to do after watching ("do it and tick" or
"write an answer"). **Save as draft** keeps it private; **Publish course** puts it on `courses.html`.

What stops people opening a course they haven't bought:
- The server leaves the video links and tasks out unless `purchases` has an active record.
- Only an admin, or `pay.mjs` after Stripe confirms the money, can write that record.
- A buyer could still pass on a Google Drive link once they have it. Drive can't prevent that.

You can also give a member a course for free, or remove access, under **Who has access**.
Removing access doesn't refund the payment; do that in Stripe.

### Daily videos

Video files stay in **Google Drive** (free); only the link is saved, in the
`videos` collection. In the admin panel → **Videos**, pick where it plays (the 7-day introduction, a 7-day journey or the 21 days) and the day, paste the link, check the
preview plays, and save.

- Share each video in Drive as **Anyone with the link**, or members will see a "request access" page.
- Anyone who has a video's Drive link can open it, whether or not they've paid.
- Drive isn't a streaming service: it can temporarily block a file that many people watch in a
  short time. If that happens, upload it to YouTube (Unlisted) and paste that link instead.

### Free access for friends

In `admin.html` → **Free access**, enter an email and tick what's free: 7-day
journeys, the 21-day course, 1:1 sessions, and optionally "open the 21 days without finishing
a 7-day journey first". This is saved in `grants`. When that person signs in with that
email, the payment steps are skipped. They still
go one module per day. **Revoke** removes the grant; anything they already started stays open.

## 5a. Homepage testimonials

On Day 21 of the 21-Day Alignment Journey, members write a closing reflection and can tick
"You may share this (first name only)". Nothing goes public automatically:

1. The reflection is saved in `testimonials`, unpublished.
2. In `admin.html` → **Testimonials**, each shareable one has a **Publish to Homepage** button.
   Only the text and first name are shown; **Remove from Homepage** hides it again.
3. The homepage shows the six most recently published. With none published it shows the
   "Yours could be here" placeholder.

## 5b. Pricing model

All prices live in `PRICING` in `js/config.js`:
- Each 7-day journey: **£47** (`PRICING.journey`), paid before the pre-assessment unlocks.
- 21-Day Alignment Journey: **£47 founding / £147 standard** (unchanged from the original pilot).
- 1:1 with Murti: **£247 / 60 minutes** (`PRICING.expertSession`).
- **Free 30-minute taster** for the first 10 people (`PRICING.freeTaster`) — one per account,
  counted from `bookings`. Claimed
  through the same booking flow as the paid session on `expert.html`, just with no payment step.

The homepage deliberately shows no pricing table — price only appears once someone reaches an
actual purchase point (a journey's overview screen, the 21-Day CTA button, or the expert booking
form), per the "build curiosity, not a storefront" direction.

## 5c. Privacy — UK GDPR and India's DPDP Act 2023

- **Consent:** the first time anyone signs in (and whenever `CONSENT_VERSION` in
  `js/config.js` changes) a short notice asks them to agree and confirm they're 18+.
  It's recorded in `users`. Declining signs them out.
- **Rights, self-service** in Profile → *Your data & privacy*: **Download my data** (JSON),
  edit details (correction), **Nominate someone**, and **Delete my account** (withdraws consent
  and erases the profile, progress, reflections and any published testimonial; booking payment
  records are kept with name/contact removed).
- **Privacy Notice** (`privacy.html`) names the Data Fiduciary, the Grievance Officer contact,
  response times and the Data Protection Board of India. Check the company name and the
  Grievance Officer email are right before launch.

## 5d. The Digital Life Reset

Part of the 21-Day Alignment Journey: `reset.html` (21 daily activities, also a step in each day's
module), `reset-assessment.html` (scores on Day 1 and Day 21) and `blueprint.html` (the gift). Anyone who
hasn't got the 21 days sees what it is and how to get it.

- Its words are in `api/_lib/reset-days.mjs` and `api/_lib/reset-assessment.mjs`. The server sends them only
  to people who have the 21 days. Change the wording there.
- Any of its days can be opened, because the material says to go at your own pace.
- Answers are saved **only in the member's browser**, because the material promises that. They are not
  in the database or the admin panel, and they don't follow someone to another device.
- `js/reset-gate.js` decides who gets in, `js/reset-tools.js` holds what people tap and slide each day,
  and `js/reset-shared.js` does the saving.

## 6. Profile photos

Google sign-ins start with their Google profile photo and name automatically.
`profile.html` lets a member replace the photo and edit their name/phone/city/about.
Photos are **resized and compressed client-side to a small JPEG (~320×320) and stored
with the rest of their details in the database**, so no paid file storage is needed.

## 7. 404 page

`404.html` is a branded not-found page, shown for any address that doesn't exist.

## 8. File map

```
index.html         Landing page — positioning, ways in, FAQ
login.html          Sign in — Continue with Google first, email underneath
dashboard.html + js/dashboard.js   My Learning: streak, today's module, the two courses, journey picker
journey.html + js/journey.js       A 7-day journey: preview/buy, check-in, 7 modules, completion
challenge.html + js/challenge.js   The 21-day course: locked -> pay -> 21 modules in 4 stages
js/module-player.js     One module, step by step, with breathing / timer / journal tools
reset.html + js/reset.js           The Digital Life Reset: the journey page and each of its 21 days
reset-assessment.html, blueprint.html   Its Day 1 / Day 21 assessment and its gift (section 5d)
courses.html + js/course-page.js   Courses: the shop, buying, and the lessons with their tasks
js/courses.js           Loading courses and showing prices
js/admin-courses.js     Admin → Courses: the course editor and who has access
api/index.mjs           The server's one address, /api (a Vercel function)
api/_lib/               router (who may do what), auth (login), member, admin, pay, firebase
firestore.rules         Locks the database to browsers. Publish it in Firebase (section 2)
js/firebase-config.js   Which Firebase project this is (public settings)
dev/start.mjs           For your computer only: runs the site
js/api.js               How pages call the server, and the messages for each error
js/videos.js            Daily video links, and which links can be played
js/affirmations.js      I AM – The Power Within: My Learning card, the Affirm step in 7-day modules, full-screen view
js/activity.js          Draws each activity part (circles, choices, now-vs-want tables,
                        tear-it-up page, thought detective, gratitude chest, …)
js/course-logic.js      Shared rules: one module a day, streaks, unlock order, free-access grants
expert.html + js/expert.js         Weekly cohort call + 1:1 sessions with Murti
profile.html + js/profile.js       Photo, streak + activity, details, data download/delete
journeys.html        4 life areas, one 7-day journey each (public)
privacy.html / terms.html          Privacy Notice (UK GDPR + DPDP Act) and Terms
admin.html + js/admin.js           Admin panel: the sidebar and every section except Courses
404.html              Branded not-found page
js/boot.js             Runs first on every page: file:// warning, never-stuck loading screen
asset/area-*.webp       One photo per life area (homepage + Journeys page). To change one, save a new
                       portrait photo (640×860) under the same name. asset/reality.webp is the homepage
                       window photo. All are free Pexels photos.
asset/                 Logo (Astitva logo.jpeg is the original; logo-mark/logo-full .webp,
                       favicon, apple-touch-icon and og-image are generated from it)
css/styles.css          All styling. There is one button, `.btn` (sizes: -sm, -lg, -block); see "The ASTITVA
                       button". `.btn-ghost` is a plain text link for Back/Cancel, not a second button.
js/config.js            Prices, Zoom and Calendly links (nothing secret)
js/journeys-data.js    What visitors see of the 7-day journeys: titles and questions; also life areas and check-ins
js/program-data.js     What visitors see of the 21 days: titles only
api/_lib/journals.mjs, activities.mjs, challenge-days.mjs, reset-days.mjs   The paid lessons. The server sends
                       them only to people who have the course, so never move this text into js/
js/payment.js           Buying anything: Stripe, or the test window on your computer
vercel.json              Zero-config static hosting settings for Vercel
```

## 9. Going live

1. In Vercel → your project → Settings → **Environment Variables**, add
   `FIREBASE_SERVICE_ACCOUNT` (open the key file in Notepad, copy everything, paste) and `STRIPE_SECRET_KEY`.
2. Push to GitHub; Vercel deploys by itself (Framework Preset: **Other**, no build command). If you change a
   setting later, redeploy.
3. In Firebase → Authentication → Settings → **Authorized domains**, add the live address.
   `localhost` is already there; `murtiwebsite.vercel.app` is not, and Google login needs it.
4. Publish the database rules (section 2, step 4).
5. Make the GitHub repository **private**: it contains the paid course text.

Vercel's free Hobby plan is for non-commercial use only. Move to Pro before taking real payments.
Firebase's free plan allows about 50,000 reads and 20,000 writes a day.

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
