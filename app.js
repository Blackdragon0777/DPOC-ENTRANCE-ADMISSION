import {
  db,
  watchAuthState,
  signInStaffOrApplicant,
  registerApplicant,
  signOutCurrentUser,
  hasStaffRole
} from "./firebase-auth.js";
import { EXAM_QUESTIONS, validateWrittenAnswer } from "./questions.js";
import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

let session = { user: null, staff: null, role: null };
let pendingAction = null;

const byId = (id) => document.getElementById(id);

function showErrorBanner(msg) {
  const el = byId("bootError");
  if (!el) return;
  el.style.display = "block";
  el.textContent = msg;
}

function showSection(sectionId) {
  ["homeSection", "examSection", "statusSection", "staffSection"].forEach((id) => {
    byId(id)?.classList.toggle("hidden", id !== sectionId);
  });
}

function openAuthModal(nextAction = null) {
  pendingAction = nextAction;
  byId("authMessage").textContent = "";
  byId("authModal")?.classList.remove("hidden");
}

function closeAuthModal() {
  pendingAction = null;
  byId("authModal")?.classList.add("hidden");
}

function renderExam() {
  const container = byId("examContainer");
  if (!container) return;

  container.innerHTML = EXAM_QUESTIONS.map((q, idx) => {
    if (q.type === "mcq") {
      const opts = q.options
        .map(
          (opt, i) => `
          <label class="mcq-option">
            <input type="radio" name="${q.id}" value="${i}" />
            <span>${opt}</span>
          </label>`
        )
        .join("");
      return `<div class="q-card" data-qid="${q.id}"><p><strong>${idx + 1}.</strong> ${q.prompt}</p>${opts}</div>`;
    }

    return `
      <div class="q-card" data-qid="${q.id}">
        <p><strong>${idx + 1}.</strong> ${q.prompt} (${q.minSentences}–${q.maxSentences} sentences)</p>
        <textarea id="written_${q.id}" rows="3" placeholder="Write ${q.minSentences} to ${q.maxSentences} sentences..."></textarea>
        <div class="sentence-status" id="status_${q.id}">0 sentences</div>
      </div>`;
  }).join("");

  EXAM_QUESTIONS.filter((q) => q.type === "written").forEach((q) => {
    const ta = byId(`written_${q.id}`);
    const st = byId(`status_${q.id}`);
    ta?.addEventListener("input", () => {
      const res = validateWrittenAnswer(q, ta.value);
      st.textContent = `${res.sentenceCount} sentences (${res.valid ? "OK" : `need ${res.minSentences}-${res.maxSentences}`})`;
    });
  });
}

async function handleExamSubmit() {
  if (!session.user) {
    openAuthModal("exam");
    return;
  }

  const answers = {};
  let mcqScore = 0;
  let mcqMax = 0;

  for (const q of EXAM_QUESTIONS) {
    if (q.type === "mcq") {
      mcqMax += q.points;
      const checked = document.querySelector(`input[name="${q.id}"]:checked`);
      const val = checked ? Number(checked.value) : null;
      answers[q.id] = val;
      if (val === q.answerIndex) mcqScore += q.points;
    } else {
      const text = byId(`written_${q.id}`)?.value.trim() || "";
      const check = validateWrittenAnswer(q, text);
      if (!check.valid) {
        byId("examResult").textContent = `${q.id} must have ${check.minSentences}-${check.maxSentences} sentences (currently ${check.sentenceCount}).`;
        return;
      }
      answers[q.id] = text;
    }
  }

  try {
    await addDoc(collection(db, "applications"), {
      uid: session.user.uid,
      email: session.user.email,
      status: "pending",
      mcqScore,
      mcqMax,
      answers,
      submittedAt: serverTimestamp()
    });
    await addDoc(collection(db, "logs"), {
      actorUid: session.user.uid,
      actorEmail: session.user.email,
      action: "EXAM_SUBMITTED",
      createdAt: serverTimestamp()
    });
    byId("examResult").textContent = `Submitted. Objective score: ${mcqScore}/${mcqMax}. Status: pending.`;
  } catch (err) {
    showErrorBanner(`Submit failed: ${err.message}`);
  }
}

async function loadStatus() {
  const container = byId("statusContainer");
  if (!container) return;
  if (!session.user) {
    container.textContent = "Sign in to check your application status.";
    return;
  }
  try {
    const q = query(collection(db, "applications"), where("uid", "==", session.user.uid));
    const snap = await getDocs(q);
    if (snap.empty) {
      container.textContent = "No application submitted yet.";
      return;
    }
    container.innerHTML = snap.docs
      .map((d) => {
        const data = d.data();
        return `<div class="status-card">ID: ${d.id} | Status: <strong>${data.status}</strong> | MCQ: ${data.mcqScore ?? 0}/${data.mcqMax ?? 18}</div>`;
      })
      .join("");
  } catch (err) {
    container.textContent = `Unable to load status: ${err.message}`;
  }
}

async function loadStaffConsole() {
  const container = byId("staffContainer");
  if (!container || !hasStaffRole(session.staff)) return;
  try {
    const appsSnap = await getDocs(collection(db, "applications"));
    container.innerHTML = `<p>Role: <strong>${session.staff.role}</strong> | Total Applications: <strong>${appsSnap.size}</strong></p>`;
  } catch (err) {
    container.textContent = `Staff console error: ${err.message}`;
  }
}

async function loadBanner() {
  try {
    const snap = await getDoc(doc(db, "settings", "banner"));
    if (snap.exists() && snap.data().text) {
      byId("bannerText").textContent = snap.data().text;
    }
  } catch {
    // Keep default banner if settings doc isn't created yet
  }
}

function bindEvents() {
  document.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    e.preventDefault();
    const action = target.dataset.action;

    if (action === "signin") {
      openAuthModal(null);
      return;
    }
    if (action === "exam") {
      if (!session.user) return openAuthModal("exam");
      showSection("examSection");
      renderExam();
      return;
    }
    if (action === "status") {
      if (!session.user) return openAuthModal("status");
      showSection("statusSection");
      loadStatus();
      return;
    }
    if (action === "staff") {
      if (!hasStaffRole(session.staff)) return;
      showSection("staffSection");
      loadStaffConsole();
    }
  });

  byId("closeAuthBtn")?.addEventListener("click", closeAuthModal);
  byId("submitExamBtn")?.addEventListener("click", handleExamSubmit);

  byId("authForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = byId("authEmail").value;
    const password = byId("authPassword").value;
    try {
      const res = await signInStaffOrApplicant(email, password);
      session = res;
      const next = pendingAction;
      closeAuthModal();
      if (next === "exam") {
        showSection("examSection");
        renderExam();
      } else if (next === "status") {
        showSection("statusSection");
        loadStatus();
      }
    } catch (err) {
      byId("authMessage").textContent = err.message;
    }
  });

  byId("authRegisterBtn")?.addEventListener("click", async () => {
    const email = byId("authEmail").value;
    const password = byId("authPassword").value;
    if (!email || !password) {
      byId("authMessage").textContent = "Enter email and password first.";
      return;
    }
    try {
      await registerApplicant(email, password);
      byId("authMessage").textContent = "Account created. Check your email to verify, then sign in.";
    } catch (err) {
      byId("authMessage").textContent = err.message;
    }
  });

  byId("signOutBtn")?.addEventListener("click", async () => {
    await signOutCurrentUser();
    closeAuthModal();
    showSection("homeSection");
  });
}

function init() {
  bindEvents();
  loadBanner();

  watchAuthState((nextSession) => {
    session = nextSession;
    const isStaff = hasStaffRole(session.staff);
    byId("navStaffBtn")?.classList.toggle("hidden", !isStaff);
    byId("signOutBtn")?.classList.toggle("hidden", !session.user);
    const signInBtn = byId("signInBtn");
    if (signInBtn) {
      signInBtn.textContent = session.user
        ? (isStaff ? `Staff (${session.staff.role})` : "Account")
        : "Sign In";
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
