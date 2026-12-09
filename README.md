# TerpBikeTrack — UMD Bike & Scooter Theft Reporting (Prototype)

ENES256 AI Team Project. A website where UMD students can report bike and scooter thefts and see bike parking and reported thefts on a campus map.

**Start here:** read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for the project goals, design decisions and current status.

## Pages

| Page | File | What it does |
|---|---|---|
| Home | `index.html` | Landing page linking to everything |
| Info | `info.html` | How reporting works, privacy, rules, safety tips |
| Report a Theft | `report.html` | Reporting form with map pin, time window, required/optional fields |
| Campus Map | `map.html` | Bike parking (OpenStreetMap) + reported thefts |

## How it's built

Plain HTML, CSS and JavaScript — no build step, no installs.

- **Map:** [Leaflet](https://leafletjs.com/) with OpenStreetMap tiles and [leaflet.heat](https://github.com/Leaflet/Leaflet.heat) for the heat map (loaded from a CDN)
- **Bike parking:** saved snapshot in `data/bike-parking.json`, from OpenStreetMap. Refresh with `python scripts/update_bike_parking.py`
- **Reports:** a shared [Supabase](https://supabase.com) database (see **Connect the database** below). Until `js/config.js` has the keys, the site runs in **test mode** and saves reports only in your own browser.

```
index.html  info.html  report.html  map.html  crash-animation.html
css/style.css
js/config.js     Supabase URL + public key (empty = test mode)
js/common.js     shared settings (campus bounds, 2-week rule) + save/load reports
js/nav.js        phone menu
js/report.js     reporting form
js/map.js        campus map
data/bike-parking.json
scripts/update_bike_parking.py
supabase/schema.sql   database tables + privacy rules
```

## Run it on your computer

From this folder:

```
python -m http.server 8000
```

Then open http://localhost:8000

## Connect the database (Supabase, free)

1. Make a free account at https://supabase.com → **New project** (any name, e.g. `terpbiketrack`; save the database password somewhere safe).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
3. **Authentication → Sign In / Providers** → turn **off** "Allow new users to sign up" (only the team should ever have logins).
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key into `js/config.js`.
   - The anon key is safe to commit — the rules in `schema.sql` limit it to submitting reports and reading name-free map data.
   - **Never** commit the `service_role` key.
5. Run the site locally, submit a made-up report, and check it shows up in **Table Editor → reports** and on the Campus Map.

Full reports (with names) are only visible in the Supabase dashboard, so only people you invite to the Supabase project can see them.

## Put it online (GitHub Pages, free)

1. Repo: https://github.com/veeraanand08/TerpBikeTracker
2. Push your changes to `main`.
3. In the repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)`** → Save.
4. After a minute the site is live at `https://veeraanand08.github.io/TerpBikeTracker/`.

Every push to `main` updates the live site.

## Prototype limits

- Reports are **not** sent to UMPD.
- The map shows `pending` reports too, so test reports appear before AI review exists.
- AI review, human review queue, police export and monthly report are not built yet.
- Use made-up test data only.
