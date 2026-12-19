import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "./firebase-config.js";

export async function submitApplication(user, payload) {
  const docRef = await addDoc(collection(db, "applications"), {
    uid: user.uid,
    email: user.email,
    candidateName: payload.candidateName,
    discordTag: payload.discordTag,
    answers: payload.answers,
    mcqScore: payload.mcqScore,
    mcqTotal: payload.mcqTotal,
    status: "pending",
    reviewerNotes: "",
    submittedAt: serverTimestamp()
  });

  await logAuditEvent(user.email, "APPLICATION_SUBMITTED", `Application ID: ${docRef.id}`);
  return docRef.id;
}

export async function getMyApplications(uid) {
  const q = query(
    collection(db, "applications"),
    where("uid", "==", uid),
    orderBy("submittedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getAllApplications() {
  const q = query(collection(db, "applications"), orderBy("submittedAt", "desc"), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function updateApplicationStatus(appId, status, reviewerEmail, notes = "") {
  await updateDoc(doc(db, "applications", appId), {
    status,
    reviewerNotes: notes,
    reviewedBy: reviewerEmail,
    reviewedAt: serverTimestamp()
  });
  await logAuditEvent(reviewerEmail, `APPLICATION_${status.toUpperCase()}`, `Updated ${appId}`);
}

export async function logAuditEvent(actor, action, details) {
  try {
    await addDoc(collection(db, "logs"), {
      actor,
      action,
      details,
      timestamp: serverTimestamp()
    });
  } catch (err) {
    console.warn("Audit log write skipped:", err.message);
  }
}

export async function getAuditLogs(maxItems = 50) {
  const q = query(collection(db, "logs"), orderBy("timestamp", "desc"), limit(maxItems));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getBannerSettings() {
  const snap = await getDoc(doc(db, "settings", "banner"));
  return snap.exists() ? snap.data() : { active: false, message: "" };
}

export async function saveBannerSettings(message, active, actorEmail) {
  await setDoc(doc(db, "settings", "banner"), {
    message,
    active,
    updatedBy: actorEmail,
    updatedAt: serverTimestamp()
  });
  await logAuditEvent(actorEmail, "BANNER_UPDATED", `Active: ${active} | "${message}"`);
}
