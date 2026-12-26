# ASTITVA — London Pilot Website

A mobile-first course portal for ASTITVA. After signing in (Google in one tap, or email),
members see **My Learning** with two courses:

1. **7-Day Journey** — four journeys, one per life area (£47 each), built from the ASTITVA
   7-Day Journals: Know Yourself, Build Better Relationships, Find Your Purpose, Live Better,
   Daily. Starting-point check-in, then 7 days, then a closing reflection.
2. **21-Day Alignment Journey** — unlocks once any 7-day journey is complete, then needs
   payment (£47 founding / £147 standard). 21 modules in 4 stages.

Every day follows the same flow: Watch (a video — a placeholder until you add its
link in the admin panel) → Reflect → Practise (+ what did I notice?) → Activities →
Today's Action → Affirm → Evening Reflection, with the Weekly Review on Day 7. **One module per day**: the next opens at local midnight
after the previous one is done. Completing a module keeps a **daily streak**, shown on My
Learning and the profile. Optional 1:1 sessions with Murti over embedded Zoom.

Built with plain HTML/CSS/JS, a small Node.js server (`api/`) and a **MySQL** database. Razorpay for payments.

## 1. Run it on your computer

Double-click **`start-astitva.bat`**. It starts the database and the site, then opens
`http://localhost:5620`. Keep its window open while you use the site. (Or run `npm start`.)

VS Code's **Go Live** can show the pages but not log anyone in, because it can't run the server.

The first run also does the setup (`npm run setup`), which needs [Node.js](https://nodejs.org) 22+
and XAMPP installed:
- It creates ASTITVA's own database in the `astitva-mysql` folder in your user folder, on port
  3307. It uses XAMPP's MySQL program but not XAMPP's databases, so other projects aren't touched.
- It writes `.env`, which holds the passwords for this computer. Never share or commit it.

**Make yourself admin:** sign up on the site with your email, then run
`npm run make-admin -- your@email.com`.

To look at the tables, double-click **`see-tables.bat`**. It opens phpMyAdmin at
`http://localhost:5630` (a separate copy, so XAMPP's own phpMyAdmin is unchanged).

To use MySQL Workbench or HeidiSQL: host `127.0.0.1`, port `3307`, user
`astitva`; the password is inside `DATABASE_URL` in `.env`.

## 2. The database

[db/schema.sql](db/schema.sql) is the full list. Starting the site adds any missing tables.

| Table | What's in it |
|---|---|
| `users` | Everyone's account, details, streak, affirmations, consent, and `role` (member/admin) |
| `sessions`, `password_resets`, `login_attempts` | Signing in safely |
| `free_access` | Free access the admin gives by email |
| `payments` | Every checkout, for everything sold |
| `journeys`, `journey_days` | Who owns which 7-day journey, and what they did each day |
| `journey_videos` | The Google Drive link for each day |
| `challenge_members`, `challenge_days` | The 21-day programme |
| `courses`, `lessons`, `lesson_tasks` | Video courses made in the admin panel |
| `course_members`, `lesson_progress` | Who can open a course, and their answers |
| `bookings` | 1:1 session requests |
| `life_assessments` | Life Assessment results |
| `testimonials` | What members wrote, and whether it's on the homepage |

Browsers never talk to MySQL. They call `/api`, and `api/_lib/router.mjs` decides who may do what:
anyone, signed-in members, or admins. Passwords are stored scrambled (scrypt).

### Settings

These go in `.env` on your computer and in Vercel → Settings → **Environment Variables** for the
live site. [.env.example](.env.example) explains each one.

- `DATABASE_URL`, `DATABASE_SSL`: which database to use.
- `GOOGLE_CLIENT_ID`: shows **Continue with Google**. Google Cloud Console → APIs & Services →
  Credentials → your Web client → copy the Client ID, and add the site's address (and
  `http://localhost:5620`) under **Authorized JavaScript origins**. Without it, only email works.
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`: sends "set your password" emails. With Gmail use
  `smtp.gmail.com` and an App Password. Without it, on your computer the link is printed in the
  site's window; on the live site people are asked to write to you.
- `SITE_URL`: the live address, used in those emails.

## 3. Razorpay

Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (Razorpay → Account & Settings → API Keys). Start
with Test Mode keys and make one test purchase before switching to live keys. To charge in £,
Razorpay needs **International Payments** switched on.

Everything sold goes through `api/_lib/pay.mjs`: the server sets the price, creates the order and
asks Razorpay whether the money arrived before opening anything. Without keys, your own computer
shows a "Simulate Successful Payment" button (`ALLOW_TEST_PAYMENTS=1`). That never works on Vercel;
there, buying says online payment isn't switched on yet.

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

Anyone with `role = 'admin'` in the `users` table gets:
- every module of both courses open immediately, no payment needed (for previewing)
- the admin panel at `/admin` (`admin.html`), which opens by itself when an admin logs in. Its sidebar has courses, journey videos, members, 1:1 sessions, payments, free access, testimonials and settings

To add an admin, they sign up first, then you run `npm run make-admin -- their@email.com`.

### Courses

Admin panel → **Courses** → **New course**: name, description, price (£ or ₹), cover photo, then
lessons. Each lesson has a video link and the tasks to do after watching ("do it and tick" or
"write an answer"). **Save as draft** keeps it private; **Publish course** puts it on `courses.html`.

What stops people opening a course they haven't bought:
- The server leaves the video links and tasks out unless `course_members` has an active record.
- Only an admin, or `pay.mjs` after Razorpay confirms the money, can write that record.
- A buyer could still pass on a Google Drive link once they have it. Drive can't prevent that.

You can also give a member a course for free, or remove access, under **Who has access**.
Removing access doesn't refund the payment; do that in Razorpay.

### Daily videos

Video files stay in **Google Drive** (free); only the link is saved, in the
`journey_videos` table. In the admin panel → **Journey videos**, pick the journey and day, paste the link, check the
preview plays, and save.

- Share each video in Drive as **Anyone with the link**, or members will see a "request access" page.
- Anyone who has a video's Drive link can open it, whether or not they've paid.
- Drive isn't a streaming service: it can temporarily block a file that many people watch in a
  short time. If that happens, upload it to YouTube (Unlisted) and paste that link instead.

### Free access for friends

In `admin.html` → **Free access**, enter an email and tick what's free: 7-day
journeys, the 21-day course, 1:1 sessions, and optionally "open the 21 days without finishing
a 7-day journey first". This is saved in `free_access`. When that person signs in with that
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

Three pages: `reset.html` (the 21 days), `reset-assessment.html` (scores on Day 1 and Day 21) and
`blueprint.html` (the gift). They are free, need no account, and any day can be opened.

- Answers are saved **only in the visitor's browser**, because the course promises that. They are not
  in the database or the admin panel, and they don't follow someone to another device.
- Change the wording in `js/reset-data.js` and `js/reset-assessment-data.js`.
- `js/reset-tools.js` holds what people tap and slide each day; `js/reset-shared.js` holds the saving.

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
api/_lib/               router (who may do what), auth (login), member, admin, pay, mail, db
db/schema.sql           The MySQL tables
dev/                    For your computer only: setup, start, make-admin
js/api.js               How pages call the server, and the messages for each error
js/videos.js            Daily video links, and which links can be played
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
js/journals-data.js    The four 7-day journeys, from the journals
js/journeys-data.js    Life areas, check-ins, recommendations, and the retired 17-journey catalogue
js/program-data.js     The 21-day course content (FREE_RESET is unused legacy content)
js/payment.js           Buying anything: Razorpay, or the test window on your computer
vercel.json              Zero-config static hosting settings for Vercel
```

## 9. Going live

Vercel hosts the site and the server, but not MySQL, so the live site needs an online MySQL
database first. The database on your computer can't be reached from the internet.

1. Create a free **TiDB Cloud Starter** database at https://tidbcloud.com (it speaks MySQL). Pick the
   region nearest your visitors and keep the spending limit at 0. Press **Connect**, generate a
   password and copy the connection string.
2. Paste it after `DATABASE_URL=` in `.env.live` (with `DATABASE_SSL=1` below it), then run
   `node --env-file=.env.live dev/schema.mjs` to create the tables.
3. In Vercel → your project → Settings → **Environment Variables**, add the settings from
   section 2. Don't add `ALLOW_TEST_PAYMENTS`. In Settings → Functions, choose the region nearest
   the database.
4. Push to GitHub; Vercel deploys by itself (Framework Preset: **Other**, no build command).
5. Sign up on the live site, then run `node --env-file=.env.live dev/make-admin.mjs your@email.com`.

Vercel's free Hobby plan is for non-commercial use only. Move to Pro before taking real payments.

Accounts and progress from the old Firebase version aren't copied across automatically.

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
