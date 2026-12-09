// Team review page: sign in, see full reports (with names), confirm/reject, export CSV for UMPD.
// Who can see and change what is enforced by the database (supabase/schema.sql), not by this page.

const sb = USE_DATABASE ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const STATUS_LABELS = {
  pending: "Pending",
  ai_approved: "AI approved",
  ai_rejected: "AI rejected",
  human_confirmed: "Human confirmed",
  human_rejected: "Human rejected",
};
const FILTERS = ["pending", "ai_approved", "ai_rejected", "human_confirmed", "human_rejected", "all"];

let reports = [];
let filter = "pending";

const $ = (id) => document.getElementById(id);

function showError(msg) {
  $("review-error").textContent = msg;
  $("review-error").classList.toggle("hidden", !msg);
}

// Reports are typed by the public, so never put their text into the page as HTML.
function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function mapLink(r) {
  return `https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=19/${r.lat}/${r.lng}`;
}

// ---------- Sign in / out ----------
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  showError("");
  const { error } = await sb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value,
  });
  if (error) showError(`Sign in failed: ${error.message}`);
});

$("sign-out").addEventListener("click", () => sb.auth.signOut());

if (sb) {
  sb.auth.onAuthStateChange((_event, session) => {
    // Run outside the auth callback (supabase-js recommends not awaiting its calls in here)
    setTimeout(() => showSession(session), 0);
  });
} else {
  showError("The database isn't connected (js/config.js is empty), so there's nothing to review.");
}

async function showSession(session) {
  $("login-panel").classList.toggle("hidden", !!session);
  $("review-panel").classList.toggle("hidden", !session);
  if (!session) {
    reports = [];
    $("login-password").value = "";
    return;
  }
  $("review-user").textContent = session.user.email;

  const { data: isTeam, error } = await sb.rpc("is_team_member");
  if (error) return showError(`Couldn't check team membership: ${error.message}`);
  $("not-team").classList.toggle("hidden", isTeam);
  $("review-tools").classList.toggle("hidden", !isTeam);
  if (isTeam) loadAllReports();
}

// ---------- Reports ----------
async function loadAllReports() {
  const { data, error } = await sb.from("reports").select("*").order("submitted_at", { ascending: false });
  if (error) return showError(`Couldn't load reports: ${error.message}`);
  showError("");
  reports = data;
  render();
}

async function setStatus(id, status) {
  const { error } = await sb.from("reports").update({ status }).eq("id", id);
  if (error) return showError(`Couldn't update the report: ${error.message}`);
  loadAllReports(); // reload so reviewed_at comes from the database
}

function visibleReports() {
  return filter === "all" ? reports : reports.filter((r) => r.status === filter);
}

function render() {
  // Filter buttons with counts
  $("review-tools").querySelector(".review-filters").innerHTML = FILTERS.map((f) => {
    const n = f === "all" ? reports.length : reports.filter((r) => r.status === f).length;
    const label = f === "all" ? "All" : STATUS_LABELS[f];
    return `<button type="button" data-filter="${f}" class="${f === filter ? "active" : ""}" aria-pressed="${f === filter}">${label} (${n})</button>`;
  }).join("");

  const list = visibleReports();
  $("review-count").textContent = `${list.length} ${list.length === 1 ? "report" : "reports"} shown, newest first.`;
  $("report-list").innerHTML = list.length ? list.map(reportCard).join("") : `<p class="hint">No reports here.</p>`;
}

function reportCard(r) {
  const row = (label, value) => value ? `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>` : "";
  const reviewed = r.reviewed_at ? `Reviewed ${formatDateTime(r.reviewed_at)}` : "Not reviewed yet";
  const decided = r.status === "human_confirmed" || r.status === "human_rejected";
  return `
    <article class="review-card">
      <header>
        <span class="status-pill status-${r.status}">${STATUS_LABELS[r.status]}</span>
        <span class="hint">Submitted ${formatDateTime(r.submitted_at)} · ${reviewed}</span>
      </header>
      <dl>
        ${row("Name", r.reporter_name)}
        ${row("Vehicle", r.vehicle_type)}
        ${row("Last seen", formatDateTime(r.last_seen))}
        ${row("Discovered missing", formatDateTime(r.discovered))}
        <dt>Location</dt><dd><a href="${mapLink(r)}" target="_blank" rel="noopener">${r.lat.toFixed(5)}, ${r.lng.toFixed(5)} ↗</a></dd>
        ${row("Lock", r.lock_type)}
        ${row("Brand", r.brand)}
        ${row("Serial", r.serial)}
        ${row("Description", r.description)}
      </dl>
      <div class="review-actions">
        ${decided
          ? `<button type="button" class="btn secondary" data-id="${r.id}" data-status="pending">Undo (back to pending)</button>`
          : `<button type="button" class="btn" data-id="${r.id}" data-status="human_confirmed">Confirm</button>
             <button type="button" class="btn secondary" data-id="${r.id}" data-status="human_rejected">Reject</button>`}
      </div>
    </article>`;
}

$("review-tools").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.filter) {
    filter = btn.dataset.filter;
    render();
  } else if (btn.dataset.status) {
    btn.disabled = true;
    setStatus(btn.dataset.id, btn.dataset.status);
  }
});

// ---------- CSV export for UMPD ----------
// Exports the reports currently shown. The status column says "AI approved" vs "Human confirmed" (design 6.3).
$("export-csv").addEventListener("click", () => {
  const columns = [
    ["Report ID", (r) => r.id],
    ["Status", (r) => STATUS_LABELS[r.status]],
    ["Submitted", (r) => r.submitted_at],
    ["Last seen", (r) => r.last_seen],
    ["Discovered missing", (r) => r.discovered],
    ["Vehicle", (r) => r.vehicle_type],
    ["Reporter name", (r) => r.reporter_name],
    ["Latitude", (r) => r.lat],
    ["Longitude", (r) => r.lng],
    ["Map link", (r) => mapLink(r)],
    ["Lock", (r) => r.lock_type],
    ["Brand", (r) => r.brand],
    ["Serial", (r) => r.serial],
    ["Description", (r) => r.description],
    ["Reviewed at", (r) => r.reviewed_at],
  ];
  const cell = (value) => {
    let text = String(value ?? "");
    // Stop Excel from running typed text as a formula (numbers like longitude -76.9 are left alone)
    if (typeof value === "string" && /^[=+\-@]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [columns.map(([name]) => cell(name)).join(",")]
    .concat(visibleReports().map((r) => columns.map(([, get]) => cell(get(r))).join(",")));

  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }); // ﻿: Excel opens UTF-8 right
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `terpbiketrack-${filter}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});
