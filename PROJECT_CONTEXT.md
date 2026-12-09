# UMD Bike & Scooter Theft Reporting App — Project Context

> **Read this first.** This file is the shared memory for our team project. Any teammate or AI assistant (Claude, ChatGPT, etc.) picking up the work should read this whole file before doing anything, and update it before stopping. See [How to use this file](#how-to-use-this-file-for-ai-assistants--teammates).

| | |
|---|---|
| **Course** | ENES256 (Fall 2026), University of Maryland — AI Team Project |
| **Team** | Veera, Carl, Ahmad, Adeyanju |
| **GitHub repo** | https://github.com/veeraanand08/TerpBikeTracker |
| **Live site** | https://veeraanand08.github.io/TerpBikeTracker/ (GitHub Pages from `main`, live since 2026-12-09; updates ~1 min after each push) |
| **Shared portfolio** | Google Drive folder `UMD-Bike-Theft-Project` (link: _add here_) |
| **Current phase** | Phase 3 — Bare-bones website prototype (home, info, report form, campus map) |
| **App name** | TerpBikeTrack |
| **Last updated** | 2026-12-09 |

---

## 1. The problem

Bike and electric scooter theft is a real, year-round problem at the University of Maryland, College Park. Many students depend on micro-mobility to get around campus, but:

- **Official data doesn't show it.** The UMPD Daily Crime and Fire Log uses broad classifications like "theft," so bike and scooter thefts can't be separated from other property crimes.
- **Many thefts go unreported.** Students often feel traditional channels aren't worth it for a "minor" theft, or worry about privacy.
- **Students have no resource** that shows where and when thefts happen, or what they can do to protect themselves.

**Key consequence:** because no existing dataset identifies bike/scooter thefts, **our app's own student reports are the dataset.** We are building a new reporting system, not analyzing an existing one.

## 2. Research question

How can a collaborative human+AI system turn crowdsourced student theft reports into an accurate, trustworthy picture of bike and scooter theft at UMD — one that helps students avoid theft, helps police recover stolen vehicles, and makes reporting fast and worthwhile?

## 3. Goals

### Product goals
1. **Fast reporting.** A student can submit a theft report in **under 60 seconds**.
2. **Theft density map (for students).** An anonymous public map showing where and when thefts happen, so students can make safer parking and locking choices.
3. **Police exports (for UMPD).** A sorted, detailed database of reports that we send to UMPD as exports/reports, to help them recover stolen bikes and scooters.
4. **Monthly theft report (for campus).** A one-page public summary each month — hotspots, times, which lock types failed, and one recommendation — that shows reporters their report made a difference.
5. **Trustworthy data.** Every report is reviewed before it reaches the map or police.

### Project goals (course)
- Build a working prototype and show it in our Progress Reports.
- Use multiple AI systems as teammates (assistant, expert, coach, creative) while humans stay accountable for every decision and output.
- Document our process in the shared portfolio.

### Milestone: Progress Report 1
- Interactive map + reporting form prototype.
- Usability tested with **at least 5 student riders**.
- Report submission timed against the 60-second goal.

## 4. Scope

**In scope**
- Bicycle and electric scooter thefts on the UMD College Park campus.
- Student reporting, review, density map, police exports, monthly summary report.

**Out of scope (for now)**
- Identifying suspects.
- Cross-referencing serial numbers against online marketplaces.
- Route planning / "safe route" navigation.
- Predicting future thefts with a trained model (we don't have enough data).
- Thefts off campus.

> Note: our original proposal listed "recovering stolen bikes" as out of scope. That has changed — police exports are explicitly meant to help recovery, though **we** don't do the recovering.

## 5. Users

| User | What they use | What they need |
|---|---|---|
| **Student who had a theft** | Reporting form, report status | Fast, easy reporting; proof the report went somewhere |
| **Any student rider** | Density map, monthly report | Know where/when thefts happen and how to lock safely |
| **UMPD** | Exports/reports we send them (they do **not** log into the app) | Detailed, sorted, trustworthy reports with owner contact info |
| **Our team (reviewers)** | Review page (`review.html`) | Check every report and confirm or reject it |
| **DOTS / campus decision-makers** | Monthly report | Evidence for racks, lighting, cameras |

## 6. System design (decided)

### 6.1 Report fields

| Field | Required? | Notes |
|---|---|---|
| Location | **Required** | Map pin and/or pick from campus building/rack list |
| Theft time window | **Required** | "Last seen" → "discovered missing", not one exact time |
| Vehicle type | **Required** | Bike, e-scooter (others TBD) |
| Reporter name | **Required** | Tied to the report; **only appears in police exports** |
| Lock type | Optional | e.g., U-lock, cable, chain, none |
| Serial / ID number | Optional | Many students won't know it |
| Photo | Optional | |
| Brand | Optional | |
| Description | Optional | Color, accessories, distinguishing marks |

### 6.2 Privacy rules
- Reporter's **name is never shown on the map** or in the monthly report.
- The map shows only **location** and **time reported** (and possibly vehicle type).
- Names appear **only in exports sent to UMPD**.
- Collect the minimum data needed.

### 6.3 Review pipeline

_Changed 2026-12-09: AI review was removed. Every report is reviewed by a person on the team._

```
Student submits report
        │
        ▼
Automatic checks (form + database) ── reject outright: ► off-campus location
        │                                              ► time in the future
        │                                              ► theft discovered > 2 weeks ago
        ▼
Saved as PENDING ──► appears on the public map (no name), marked "pending review"
        │
        ▼
Team member reviews on review.html
   ┌────┴─────┐
CONFIRMED    REJECTED
   │            │
   ▼            ▼
stays on map   removed from map
in police CSV  (kept in database)
```

**Report statuses:** `pending` → `human_confirmed` ("Confirmed") / `human_rejected` ("Rejected"). The database values keep the `human_` prefix from the original design.

**Rules**
- Reports submitted **more than 2 weeks after the theft** are rejected automatically.
- Duplicates and descriptions that don't match the vehicle are caught by the reviewer (no automatic check).
- Police exports (CSV from `review.html`) show each report's status.
- The **monthly public report counts only confirmed reports.**

### 6.4 Student feedback loop
After submitting, a student should be able to see that their report mattered: its review status, that it was included in a police export, and where it appears on the map. (Design details TBD.)

### 6.5 Monthly theft report
One page, student-friendly:
1. Headline number (confirmed thefts, number shared with UMPD)
2. Top 3 hotspots with time-of-day
3. What failed (lock types involved)
4. One recommendation (e.g., "switch to a U-lock")
5. What happened next (recoveries, campus responses)
6. Anonymous credit to reporters

Safeguards:
- A location needs **≥ 3 confirmed reports** to be called a hotspot.
- Name **racks/parking areas**, never dorms or neighborhoods; never call an area "dangerous."
- Always include: "Based on student reports only. Busy areas may show more reports."
- **Two team members approve** each issue before release.
- A sample issue with synthetic data exists in the portfolio (`04_Prototypes`). It is clearly labeled SYNTHETIC.

## 7. How we build it (process plan)

We work in small phases. Each phase ends with something we can show and test.

| Phase | What | Done when | Status |
|---|---|---|---|
| **0. Research & proposal** | Problem evidence, proposal, AI role trials | Proposal submitted | ✅ Done |
| **1. System design** | Fields, privacy, review pipeline, monthly report concept | Section 6 of this file agreed by team | ✅ Mostly done (see open questions) |
| **2. Repo + tech stack** | Choose stack, create GitHub repo, add this file to it | Repo exists, link added above | ✅ Stack chosen (section 8); repo created and first commit pushed. GitHub Pages still needs turning on |
| **3. Reporting form** | Working form with required/optional fields, map pin, time window | Teammates can submit made-up reports in < 60 s | 🟨 Built (`report.html`); not timed yet |
| **4. Storage** | Database for reports with statuses | Reports persist and can be listed by status | ✅ Live on Supabase (project `tjhbebuqxmknseomnfub`, Canada Central, free plan). Reports save to the shared database; privacy rules tested |
| **5. Review** | Team review page: confirm/reject, police CSV export | Reviewer can sign in, confirm/reject, export | ✅ `review.html` built; AI review dropped 2026-12-09 (see decision log) |
| **6. Density map** | Public anonymous map from approved reports | Map shows synthetic reports correctly, no names | 🟨 Map built (`map.html`): bike parking + theft pins, no names, and a Regular map / Heat map switch. Still shows pending reports (for testing) — should show approved only |
| **7. Police export** | Export (CSV/PDF) with names + status | Export generated from synthetic data | ⬜ |
| **8. Usability testing** | Test with ≥ 5 student riders | Timing + trust/usability feedback recorded | ⬜ (Progress Report 1) |
| **9. Monthly report generator** | Auto-draft monthly report from confirmed reports | Matches safeguards in 6.5 | ⬜ Later |
| **10. Outside feedback** | Show fields + exports to UMPD and DOTS | Feedback recorded in portfolio | ⬜ Ongoing |

### How we work as a human+AI team
- **AI roles:** Assistant (build/organize), Expert (research, check facts), Coach (critique, find gaps/bias), Creative (generate options). Claude is mainly used for code and drafting; ChatGPT mainly for research. Roles can change.
- **Every AI output is reviewed by a human.** Anything touching privacy, safety or campus data is reviewed by two people.
- **Code from AI is run and tested before it's merged.**
- **Citations from AI are opened and checked** before use. Fabricated or unverifiable content is rejected.
- **No real student personal data goes into AI chat tools.** Use synthetic data for development and testing.
- **Synthetic data is always labeled** as synthetic.
- Log significant AI contributions in the portfolio's `06_AI_Log` sheet (date, tool, task, kept/changed/rejected, reviewer).

## 8. Tech stack

**Current prototype (decided 2026-10-30):** a plain static website — HTML, CSS and JavaScript, no build step. Chosen so it runs anywhere (including free GitHub Pages hosting) with nothing to install.

| Part | Now | Planned later |
|---|---|---|
| Pages | `index.html`, `info.html`, `report.html`, `map.html` | Same pages, possibly moved to a framework (e.g., Next.js) if needed |
| Map | Leaflet 1.9.4 + OpenStreetMap tiles + leaflet.heat 0.2.0 for the heat map (all CDN) | Time-of-day filter on the map |
| Bike parking data | Snapshot from OpenStreetMap in `data/bike-parking.json` (231 spots, 2026-10-30) | Refresh with `python scripts/update_bike_parking.py` |
| Report storage | **Supabase** (Postgres), connected via the publishable key in `js/config.js`. Empty keys = test mode (browser localStorage) | Team review page with login |
| Review | Team review page (`review.html`, Supabase Auth login) — no AI review | — |
| Hosting | Local: `python -m http.server 8000` (from the repo folder, then open http://localhost:8000). Online: GitHub Pages from `main` | Vercel if a server is needed |

**Code layout**
```
index.html       home page (has its own inline <style>, does NOT load css/style.css)
info.html  report.html  map.html
crash-animation.html  "report submitted" turtle + bike animation, shown in a frame after a report is sent
css/style.css    site styles for info/report/map (red top bar, header, footer, forms, map)
js/nav.js        phone menu (☰ button); loaded on every page
review.html + js/review.js   team-only review page: sign in (Supabase Auth), confirm/reject, CSV export for UMPD
js/config.js     SUPABASE_URL + SUPABASE_ANON_KEY (empty = test mode, reports saved in this browser only)
js/common.js     shared settings: CAMPUS_BOUNDS, MAX_REPORT_AGE_DAYS (14); loadReports/saveReport (Supabase or localStorage)
js/report.js     form: map pin picker, validation, save
js/map.js        campus map: bike parking layer, theft pins, heat map + view switch
img/logo.svg     old Maryland-flag logo (no longer used; header now draws its own logo inline)
data/bike-parking.json
scripts/update_bike_parking.py
supabase/schema.sql  database for a NEW project: reports table, privacy rules, team_members, name-free public_reports view, review stamps, rate limit
supabase/update_XX_*.sql  changes for an existing project — run each once, in order, in the SQL Editor
README.md        how to run locally + deploy to GitHub Pages
```

**What the form does now**
- Required: map pin (must be inside campus bounds), last seen + discovered missing times, vehicle type, name.
- Optional: lock type, brand, serial, description, photo (photo not saved yet).
- Blocks: missing required fields, off-campus pin, future times, "last seen" after "discovered," discovered > 14 days ago.
- Saves with `status: "pending"`. Since review isn't built, pending reports show on the map labeled "pending review (shown for testing)."

**Working on the code (git)**
- Get the code: `git clone https://github.com/veeraanand08/TerpBikeTracker.git` (teammates need to be added as collaborators under the repo's Settings → Collaborators to push).
- Before you start: `git pull` so you have everyone's latest work.
- When you finish: `git add .` → `git commit -m "what you did"` → `git push`. Include your updates to this file in the same commit.
- Every push to `main` updates the live site (once GitHub Pages is on).
- Test locally before pushing — `main` is what the public sees.

Constraints to keep in mind:
- Must be buildable by a small student team in a semester.
- Prefer free tiers / simple hosting.
- Must work on phones (students report from the rack).

## 9. Open questions

- [ ] How exactly is a "duplicate" defined? (Same location + overlapping time window + same vehicle type/description?)
- [ ] What counts as "on campus" — what boundary do we use?
- [ ] Should unreviewed (pending) reports be on the public map? Right now they are, marked "pending review". Safer: show only confirmed reports, but then the map lags behind until the team reviews.
- [ ] Student feedback loop: how does a student see their report's status (account, email, link)?
- [ ] Who is the monthly report mainly for — students (short, visual) or DOTS/UMPD (data-heavy)? Sample assumed students.
- [ ] How will students find out about the app? No reports = no data.
- [ ] Has UMPD agreed to receive exports? What format do they want?
- [ ] Campus bounds in `js/common.js` are a rough rectangle — replace with the real campus outline?
- [ ] Is 10 reports/hour per connection right? Campus Wi-Fi may put many students behind one address — watch for "Too many reports" complaints.
- [ ] Should students sign in with a UMD email to report? Cuts spam/fake reports, but adds a step and makes reports less anonymous.

## 10. Decision log

| Date | Decision | Why |
|---|---|---|
| 2026-10 | Focus on a reporting app (not heat-mapping only) | We had identified data sources; more manageable start |
| 2026-10 | Student reports are the main dataset, not the UMPD log | UMPD log can't distinguish bike/scooter thefts from other thefts |
| 2026-10 | Name required but only shown in police exports | Police need follow-up; students need privacy on the public map |
| 2026-10 | ~~AI first-pass review;~~ (replaced 2026-12-09, see below) humans review rejections; statuses shown in police exports | Balance speed with accuracy and accountability |
| 2026-10 | Required: location, time window, vehicle type. Everything else optional | Keep reporting under 60 s; many students lack serials/photos |
| 2026-10 | Reports > 2 weeks after theft are rejected | Very old/wide time windows aren't useful; covers e.g. spring break |
| 2026-10 | Add a monthly public theft report | Shows students their reports matter; gives campus actionable evidence |
| 2026-10-30 | Prototype is a plain static website (HTML/CSS/JS + Leaflet), hostable on GitHub Pages | Works with nothing installed, free hosting, fast to iterate |
| 2026-10-30 | Bike parking comes from a saved OpenStreetMap snapshot, not a live query | Live Overpass API took 30–40 s to load |
| 2026-10-30 | App name is **TerpBikeTrack** (GitHub repo: `TerpBikeTracker`) | Team choice; replaces placeholder "TerpTrack" |
| 2026-11-04 | Header styled like umd.edu (red top bar, white bar with logo + nav), but with our own Maryland-flag logo, not the official UMD logo | Looks familiar to UMD students without implying it is an official university site; the UMD logo is trademarked |
| 2026-11-04 | Heat map: 1 report shows faint, 3+ overlapping reports show full red | Matches the "3 reports = hotspot" rule so one report doesn't look like a hotspot |
| 2026-12-09 | Database is **Supabase**; public reads go through a name-free view, the table itself is never publicly readable | Free, works with a static site (no server to run), and makes the "name never on the map" rule enforced by the database, not just the page |
| 2026-12-09 | **No AI review in the app.** Every report is reviewed by the team; statuses are Pending / Confirmed / Rejected | Team choice. The key checks (location, time) are already automatic; removes the privacy problem of sending reports to an AI, plus API cost and a server function. AI is still used by the team for building the project |

## 11. Current status

**Done**
- Proposal (Sections 1–5) and AI Contribution Statement.
- AI role sessions (Assistant, Expert, Coach, Creative) and reflections.
- System design (Section 6).
- Sample monthly report with synthetic data.
- Google Drive portfolio structure.
- Bare-bones website: home, info, report form and campus map (bike parking + theft pins). Tested locally.
- Heat map view on the campus map (switch between Regular map and Heat map). Tested with synthetic reports.
- New look (Adeyanju's `test-ade` branch): redesigned home page and report page, new header, "report submitted" animation. Merged into `main` locally on 2026-12-09, plus fixes: new header on Map + Info pages, working phone menu.
- Shared Supabase database live; team review page (`review.html`) with login + CSV export; hourly rate limit + bot trap. Rate limit and review sign-in checked on the real database 2026-12-09.
- GitHub repo created and code pushed: https://github.com/veeraanand08/TerpBikeTracker

**Next up**

_Built so far (2026-12-09): shared Supabase database (live, privacy rules tested), team review page with login + CSV export for UMPD, hourly rate limit + bot trap. Details: section 8 and `README.md`._

To finish launching:
1. ✅ Pushed + GitHub Pages turned on — site is live (checked 2026-12-09: all pages load, map reads the database, a live test report saved, phone menu works).
2. Home page "3 active reports" card is fixed text from the design, not live data — make it count real reports or reword it.
3. ✅ Confirm on `review.html` checked on the live database (2026-12-09): a confirmed report shows as `human_confirmed` in the public map data. Delete leftover test reports in Table Editor.
4. Add teammates: GitHub collaborators; Supabase dashboard (Project Settings → General → Manage members); review-page logins (`README.md` → "Add a team member").

Before telling students about it:
5. Cloudflare Turnstile human check on the report form (needs a free Cloudflare account).
6. Decide what the public map shows: right now it includes **pending** (unreviewed) reports. Showing only confirmed reports is safer — a one-line change to the `public_reports` view (see open questions).
7. Time the report form with teammates against the 60-second goal.

Later:
8. Optional: automatic duplicate flag (same spot within ~50 m + overlapping time + same vehicle) to help reviewers — a plain rule, no AI.
9. Monthly public theft report, built from human-confirmed reports.
10. "Add to Home Screen" app manifest so it feels like a phone app.
11. Get UMPD's OK on the CSV export format; outreach plan.

## 12. Changelog

| Date | Who (human / AI tool) | What changed |
|---|---|---|
| 2026-10-29 | Veera / Claude | Created this file from proposal + workshop sessions |
| 2026-10-30 | Veera / Claude | Built bare-bones static site (home, info, report, map), README, bike parking snapshot + update script; filled in tech stack, phase status, decisions, open questions |
| 2026-10-30 | Veera / Claude | Renamed app TerpTrack → TerpBikeTrack across site, README and script |
| 2026-10-30 | Veera / Claude | Added GitHub repo + live site links, team list, git workflow; marked Phase 2 done |
| 2026-11-04 | Veera / Claude | New UMD-style header on all pages + Maryland-flag logo (`img/logo.svg`) |
| 2026-11-04 | Veera / Claude | Added heat map view + Regular/Heat map switch to the campus map |
| 2026-12-09 | Veera / Claude | Merged `test-ade` (new home/report design + submit animation) into local `main`; fixed Map/Info headers and phone menu; wrote database plan (Next up #3) and UMD-login open question |
| 2026-12-09 | Veera / Claude | Wrote Supabase database setup (`supabase/schema.sql`) and connected the site (`js/config.js`, `js/common.js`); site stays in test mode until keys are added. Tested with a fake database; SQL not yet run on real Supabase |
| 2026-12-09 | Veera / Claude | Connected live Supabase project (URL + publishable key in `js/config.js`); added missing table grants to `schema.sql`; tested a real submission + 11 privacy/validation attack checks (all blocked) |
| 2026-12-09 | Veera / Claude | Built team review page (`review.html`, `js/review.js`) + CSV export; added review stamps, status-only reviewer edits and hourly rate limit (`update_01_review_and_limits.sql`, also folded into `schema.sql`); bot-trap field on the form |
| 2026-12-09 | Veera / Claude | Ran update_01 on live database (also enabled RLS on `private.submit_log`); confirmed rate limit tells connections apart and review sign-in works; rewrote Next up as a launch checklist |
| 2026-12-09 | Veera / Claude | Removed AI review: AI statuses dropped from database (`update_02_remove_ai_review.sql`), review page (Pending/Confirmed/Rejected), info + home page text; rewrote design 6.3, phase 5, decisions, open questions. update_02 run on live database; map data + read-only view checked |
| 2026-12-09 | Veera / Claude | Site live on GitHub Pages; checked every page, live map, review login, phone menu and a live test report |; Confirm verified on live database

---

## How to use this file (for AI assistants & teammates)

**If you are an AI assistant starting a session:**
1. Read this entire file before writing any code or content.
2. Treat sections 6 (system design) and 10 (decision log) as decided. Don't change them without the human you're working with agreeing; if you think a decision is wrong, raise it as an open question instead.
3. Follow the rules in "How we work as a human+AI team" (section 7). In particular: use synthetic data only, label it as synthetic, and never put real student personal data into prompts.
4. Work on the current phase or the "Next up" list unless the human asks otherwise.
5. Before the session ends, update this file:
   - Phase table status (section 7)
   - Current status / Next up (section 11)
   - Any new decisions (section 10) or open questions (section 9)
   - A changelog line (section 12) with the date, who, and what changed
   - The "Last updated" date at the top
6. Keep this file the single source of truth. If something here conflicts with code or another doc, point it out to the human.

**If you are a teammate:**
- Paste or attach this file at the start of any AI chat so the AI has full context (or give the AI the repo link: https://github.com/veeraanand08/TerpBikeTracker).
- This file lives at the repo root — `git pull` before you start, and commit your updates to it along with your work.
- Keep it short and current. Delete things that are no longer true instead of piling on.
