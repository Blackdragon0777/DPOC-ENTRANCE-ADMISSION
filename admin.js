import {
  getAllApplications,
  updateApplicationStatus,
  getAuditLogs,
  getBannerSettings,
  saveBannerSettings
} from "./firestore.js";

function formatTimestamp(ts) {
  if (!ts || !ts.toDate) return "—";
  return ts.toDate().toLocaleString();
}

export async function loadAdminDashboard(currentUser, role) {
  document.getElementById("staff-role-badge").textContent = role.toUpperCase();
  await Promise.all([refreshApplications(currentUser), refreshLogs(), refreshBannerEditor()]);
}

async function refreshApplications(currentUser) {
  const apps = await getAllApplications();
  const tbody = document.getElementById("admin-apps-tbody");

  const counts = { total: apps.length, pending: 0, approved: 0, rejected: 0 };
  apps.forEach((a) => {
    if (counts[a.status] !== undefined) counts[a.status] += 1;
  });

  document.getElementById("kpi-total").textContent = counts.total;
  document.getElementById("kpi-pending").textContent = counts.pending;
  document.getElementById("kpi-approved").textContent = counts.approved;
  document.getElementById("kpi-rejected").textContent = counts.rejected;

  if (!apps.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="muted center">No applications found.</td></tr>';
    return;
  }

  tbody.innerHTML = apps
    .map(
      (app) => `
      <tr>
        <td><strong>${escapeHtml(app.candidateName || "Unknown")}</strong><br><span class="muted">${escapeHtml(app.email || "")}</span></td>
        <td>${escapeHtml(app.discordTag || "—")}</td>
        <td>${app.mcqScore ?? 0} / ${app.mcqTotal ?? 18}</td>
        <td><span class="status-pill status-${app.status}">${app.status}</span></td>
        <td>${formatTimestamp(app.submittedAt)}</td>
        <td>
          <button class="btn small secondary action-approve" data-id="${app.id}">Approve</button>
          <button class="btn small secondary action-reject" data-id="${app.id}">Reject</button>
        </td>
      </tr>
    `
    )
    .join("");

  tbody.querySelectorAll(".action-approve").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await updateApplicationStatus(btn.dataset.id, "approved", currentUser.email, "Approved via Staff Dashboard");
      await refreshApplications(currentUser);
      await refreshLogs();
    });
  });

  tbody.querySelectorAll(".action-reject").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await updateApplicationStatus(btn.dataset.id, "rejected", currentUser.email, "Rejected via Staff Dashboard");
      await refreshApplications(currentUser);
      await refreshLogs();
    });
  });
}

async function refreshLogs() {
  const logs = await getAuditLogs(50);
  const tbody = document.getElementById("admin-logs-tbody");
  if (!logs.length) {
    tbody.innerHTML = '<tr><td colspan="4" class="muted center">No audit logs recorded yet.</td></tr>';
    return;
  }
  tbody.innerHTML = logs
    .map(
      (log) => `
      <tr>
        <td>${formatTimestamp(log.timestamp)}</td>
        <td>${escapeHtml(log.actor || "system")}</td>
        <td><strong>${escapeHtml(log.action || "")}</strong></td>
        <td>${escapeHtml(log.details || "")}</td>
      </tr>
    `
    )
    .join("");
}

async function refreshBannerEditor() {
  const banner = await getBannerSettings();
  document.getElementById("banner-input").value = banner.message || "";
  document.getElementById("banner-active").checked = Boolean(banner.active);
}

export function bindAdminControls(currentUserGetter, applyBannerCallback) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.remove("hidden");
    });
  });

  document.getElementById("banner-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const user = currentUserGetter();
    if (!user) return;
    const message = document.getElementById("banner-input").value.trim();
    const active = document.getElementById("banner-active").checked;
    await saveBannerSettings(message, active, user.email);
    applyBannerCallback({ message, active });
    const msgEl = document.getElementById("banner-save-msg");
    msgEl.textContent = "Announcement banner updated.";
    msgEl.classList.remove("hidden");
    setTimeout(() => msgEl.classList.add("hidden"), 3000);
    await refreshLogs();
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}
