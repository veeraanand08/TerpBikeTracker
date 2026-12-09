// Shared settings and helpers used by every page.

// Rough bounding box around the UMD College Park campus: [south, west], [north, east].
const CAMPUS_BOUNDS = [[38.9800, -76.9560], [38.9980, -76.9310]];
const CAMPUS_CENTER = [38.9869, -76.9426];

// Reports must be filed within this many days of discovering the theft.
const MAX_REPORT_AGE_DAYS = 14;

const STORAGE_KEY = "umdTheftReports";

// ---------- Report storage ----------
// With SUPABASE_URL + SUPABASE_ANON_KEY set in js/config.js, reports go to the shared database.
// Without them (test mode), reports are saved only in this browser (localStorage).
const USE_DATABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function supabaseHeaders() {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json",
  };
}

// Reports for the public map. From the database this is the name-free `public_reports` view,
// so these objects only have id, submittedAt, status, location and vehicleType.
async function loadReports() {
  if (USE_DATABASE) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/public_reports?select=*`, { headers: supabaseHeaders() });
    if (!res.ok) throw new Error(`Loading reports failed: HTTP ${res.status}`);
    const rows = await res.json();
    return rows.map((r) => ({
      id: r.id,
      submittedAt: r.submitted_at,
      status: r.status,
      location: { lat: r.lat, lng: r.lng },
      vehicleType: r.vehicle_type,
    }));
  }
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

// Returns true if the report was saved, false if not. Throws an Error with a message for the person
// when the database refuses for a reason they should see (the hourly limit in supabase/schema.sql).
// The database sets id, submitted_at and status itself.
async function saveReport(report) {
  if (USE_DATABASE) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/reports`, {
      method: "POST",
      headers: { ...supabaseHeaders(), Prefer: "return=minimal" }, // the public can't read reports back
      body: JSON.stringify({
        lat: report.location.lat,
        lng: report.location.lng,
        last_seen: report.lastSeen,
        discovered: report.discovered,
        vehicle_type: report.vehicleType,
        reporter_name: report.reporterName,
        lock_type: report.lockType,
        brand: report.brand,
        serial: report.serial,
        description: report.description,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("Saving report failed:", res.status, body);
      if (body.includes("Too many reports")) {
        throw new Error("Too many reports have been sent from this internet connection. Please try again in an hour.");
      }
    }
    return res.ok;
  }
  try {
    const reports = await loadReports();
    reports.push(report);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

function isOnCampus(lat, lng) {
  const [[south, west], [north, east]] = CAMPUS_BOUNDS;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

function addBaseTiles(map) {
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
}

function formatDateTime(iso) {
  return new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}
