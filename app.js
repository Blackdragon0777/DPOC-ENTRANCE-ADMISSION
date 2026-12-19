import { subscribeToAuth, loginUser, registerUser, logoutUser, resetPassword } from "./firebase-auth.js";
import { submitApplication, getMyApplications, getBannerSettings } from "./firestore.js";
import { QUESTIONS } from "./questions.js";
import { loadAdminDashboard, bindAdminControls } from "./admin.js";

let currentUser = null;
let currentRole = "guest";
let authMode = "login";

const STAFF_ROLES = new Set(["owner", "admin", "reviewer"]);

function initParticles() {
  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas.getContext("2d");
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  const particles = Array.from({ length: 48 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4,
    r: Math.random() * 2 + 1
  }));

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
}

function showView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  document.querySelectorAll(".nav-btn[data-view]").forEach((b) => b.classList.remove("active"));

  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove("hidden");

  const navBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
  if (navBtn) navBtn.classList.add("active");

  if (viewName === "status") renderStatusView();
  if (viewName === "admin" && STAFF_ROLES.has(currentRole)) {
    loadAdminDashboard(currentUser, currentRole);
  }
}

function applyBanner(banner) {
  const el = document.getElementById("announcement-banner");
  const text = document.getElementById("banner-text");
  if (banner && banner.active && banner.message) {
    text.textContent = banner.message;
    el.classList.remove("hidden");
  } else {
    el.classList.add("hidden");
  }
}

function countSentences(text) {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4).length;
}

function renderQuestions() {
  const container = document.getElementById("questions-container");
  container.innerHTML = QUESTIONS.map((q) => {
    if (q.type === "mcq") {
      return `
        <div class="question-card" data-qid="${q.id}">
          <h4>Q${q.id}. ${q.prompt}</h4>
          ${q.options
            .map(
              (opt, idx) => `
            <label class="option-label">
              <input type="radio" name="q_${q.id}" value="${idx}" />
              <span>${opt}</span>
            </label>
          `
            )
            .join("")}
        </div>
      `;
    }
    return `
      <div class="question-card" data-qid="${q.id}">
        <h4>Q${q.id}. ${q.prompt}</h4>
        <textarea name="q_${q.id}" rows="3" placeholder="Write your response here..."></textarea>
        <div class="sentence-hint">Minimum ${q.minSentences} complete sentences required.</div>
      </div>
    `;
  }).join("");

  container.addEventListener("input", updateExamProgress);
  container.addEventListener("change", updateExamProgress);
}

function updateExamProgress() {
  let answered = 0;
  for (const q of QUESTIONS) {
    if (q.type === "mcq") {
      if (document.querySelector(`input[name="q_${q.id}"]:checked`)) answered++;
    } else {
      const val = document.querySelector(`textarea[name="q_${q.id}"]`).value.trim();
      if (val.length > 0) answered++;
    }
  }
  document.getElementById("exam-progress").textContent = `${answered} / ${QUESTIONS.length} Answered`;
}

async function renderStatusView() {
  const box = document.getElementById("status-content");
  if (!currentUser) {
    box.innerHTML = '<p class="muted">Please sign in to view your application status.</p>';
    return;
  }
  box.innerHTML = '<p class="muted">Loading your applications...</p>';
  try {
    const apps = await getMyApplications(currentUser.uid);
    if (!apps.length) {
      box.innerHTML = '<p class="muted">No applications submitted yet. Complete the Entrance Exam to apply.</p>';
      return;
    }
    box.innerHTML = apps
      .map(
        (a) => `
        <div class="question-card">
          <div class="section-header" style="margin-bottom:8px;">
            <strong>${a.candidateName} (${a.discordTag})</strong>
            <span class="status-pill status-${a.status}">${a.status}</span>
          </div>
          <p class="muted">MCQ Score: ${a.mcqScore} / ${a.mcqTotal}</p>
          ${a.reviewerNotes ? `<p style="margin-top:8px;"><strong>Reviewer Note:</strong> ${a.reviewerNotes}</p>` : ""}
        </div>
      `
      )
      .join("");
  } catch (err) {
    box.innerHTML = `<div class="alert error">Failed to load status: ${err.message}</div>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  initParticles();
  renderQuestions();
  bindAdminControls(() => currentUser, applyBanner);

  try {
    const banner = await getBannerSettings();
    applyBanner(banner);
  } catch {
    // Banner unavailable before Firebase config is set
  }

  document.getElementById("banner-close").addEventListener("click", () => {
    document.getElementById("announcement-banner").classList.add("hidden");
  });

  document.querySelectorAll(".nav-btn[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });

  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.goto));
  });

  document.getElementById("nav-logout").addEventListener("click", async () => {
    await logoutUser();
    showView("landing");
  });

  document.getElementById("refresh-status-btn").addEventListener("click", renderStatusView);

  document.getElementById("toggle-auth-mode").addEventListener("click", () => {
    authMode = authMode === "login" ? "register" : "login";
    document.getElementById("auth-title").textContent = authMode === "login" ? "Portal Sign In" : "Create Account";
    document.getElementById("auth-submit").textContent = authMode === "login" ? "Sign In" : "Register";
    document.getElementById("toggle-auth-mode").textContent =
      authMode === "login" ? "Need an account? Register" : "Already have an account? Sign In";
  });

  document.getElementById("forgot-password-btn").addEventListener("click", async () => {
    const email = document.getElementById("auth-email").value.trim();
    const errEl = document.getElementById("auth-error");
    const okEl = document.getElementById("auth-success");
    errEl.classList.add("hidden");
    okEl.classList.add("hidden");
    if (!email) {
      errEl.textContent = "Enter your email address first.";
      errEl.classList.remove("hidden");
      return;
    }
    try {
      await resetPassword(email);
      okEl.textContent = "Password reset email sent.";
      okEl.classList.remove("hidden");
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });

  document.getElementById("auth-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const errEl = document.getElementById("auth-error");
    const okEl = document.getElementById("auth-success");
    errEl.classList.add("hidden");
    okEl.classList.add("hidden");
    try {
      if (authMode === "login") {
        await loginUser(email, password);
        showView("status");
      } else {
        await registerUser(email, password);
        okEl.textContent = "Account created! Please check your email to verify your address.";
        okEl.classList.remove("hidden");
      }
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });

  document.getElementById("exam-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("exam-error");
    const okEl = document.getElementById("exam-success");
    errEl.classList.add("hidden");
    okEl.classList.add("hidden");

    if (!currentUser) {
      errEl.textContent = "Please sign in before submitting your entrance exam.";
      errEl.classList.remove("hidden");
      return;
    }

    const answers = {};
    let mcqScore = 0;
    let mcqTotal = 0;

    for (const q of QUESTIONS) {
      if (q.type === "mcq") {
        mcqTotal++;
        const selected = document.querySelector(`input[name="q_${q.id}"]:checked`);
        if (!selected) {
          errEl.textContent = `Please answer Question ${q.id}.`;
          errEl.classList.remove("hidden");
          return;
        }
        const val = Number(selected.value);
        answers[`q_${q.id}`] = val;
        if (val === q.correctIndex) mcqScore++;
      } else {
        const val = document.querySelector(`textarea[name="q_${q.id}"]`).value.trim();
        const sentences = countSentences(val);
        if (sentences < q.minSentences) {
          errEl.textContent = `Question ${q.id} requires at least ${q.minSentences} complete sentences (detected ${sentences}).`;
          errEl.classList.remove("hidden");
          return;
        }
        answers[`q_${q.id}`] = val;
      }
    }

    try {
      await submitApplication(currentUser, {
        candidateName: document.getElementById("cand-name").value.trim(),
        discordTag: document.getElementById("cand-discord").value.trim(),
        answers,
        mcqScore,
        mcqTotal
      });
      okEl.textContent = `Examination submitted successfully! Preliminary MCQ score: ${mcqScore}/${mcqTotal}.`;
      okEl.classList.remove("hidden");
      e.target.reset();
      updateExamProgress();
    } catch (err) {
      errEl.textContent = `Submission failed: ${err.message}`;
      errEl.classList.remove("hidden");
    }
  });

  subscribeToAuth((user, role) => {
    currentUser = user;
    currentRole = role;
    const isAuthed = Boolean(user);
    document.getElementById("nav-auth").classList.toggle("hidden", isAuthed);
    document.getElementById("nav-logout").classList.toggle("hidden", !isAuthed);
    document.getElementById("nav-admin").classList.toggle("hidden", !STAFF_ROLES.has(role));
  });
});
