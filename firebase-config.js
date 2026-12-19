// Firebase SDK v10 initialization via ES Modules CDN
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Replace these placeholder values with your Firebase Web App config
const firebaseConfig = {
  apiKey: "AIzaSyB0EvfYsOprWXpffEBOz1LYHyi3QGSBvb0",
  authDomain: "dpo--entrance-admission.firebaseapp.com",
  projectId: "dpo--entrance-admission",
  storageBucket: "dpo--entrance-admission.firebasestorage.app",
  messagingSenderId: "78468370291",
  appId: "1:78468370291:web:acba621622abeb08efbf06",
  measurementId: "G-RV4TG2VZWN"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
