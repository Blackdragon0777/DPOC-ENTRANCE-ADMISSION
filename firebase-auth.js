import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function watchAuthState(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback({ user: null, staff: null, role: null });
      return;
    }
    const staff = await getStaffProfile(user.uid);
    callback({
      user,
      staff,
      role: staff?.role || "applicant"
    });
  });
}

export async function signInStaffOrApplicant(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const staff = await getStaffProfile(cred.user.uid);
  return { user: cred.user, staff, role: staff?.role || "applicant" };
}

export async function registerApplicant(email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function signOutCurrentUser() {
  await signOut(auth);
}

export async function getStaffProfile(uid) {
  if (!uid) return null;
  const snap = await getDoc(doc(db, "staff", uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export function hasStaffRole(staff, allowedRoles = ["owner", "admin", "reviewer"]) {
  return Boolean(staff && allowedRoles.includes(staff.role));
}
