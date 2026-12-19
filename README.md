# DPOC Entrance & Admission Portal

A single-page web application for the **Directorate of Protective Operations (DPO)** entrance examination, applicant status tracking, and role-based staff administration.

## Project Structure

```
Dpoc-entrance-admission/
├── index.html          # Main SPA shell (Public Landing, Exam, Status, Staff Dashboard)
├── styles.css          # Intelligence UI theme, animations, particles, responsive layout
├── firebase-config.js  # Firebase SDK v10 initialization (ES Modules via CDN)
├── firebase-auth.js    # Authentication, verification, password reset, role resolution
├── firestore.js        # Database CRUD (Applications, Logs, Banner, Settings, Staff)
├── questions.js        # 25 DPOC questions (18 MCQ + 7 written w/ sentence rules)
├── admin.js            # Staff dashboard, KPI metrics, log inspector, banner editor
├── app.js              # App router, particle canvas, exam engine, validation, UI handlers
├── firestore.rules     # Strict Role-Based Access Control (RBAC) Firestore Security Rules
└── README.md           # Setup & deployment guide
```

## 1. Create & Configure Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Under **Build > Authentication**, enable **Email/Password** sign-in.
3. Under **Build > Firestore Database**, create a database in production mode.
4. Register a **Web App** in Project Settings and copy your `firebaseConfig` object into `firebase-config.js`.

## 2. Deploy Security Rules

1. Go to **Firestore Database > Rules**.
2. Replace the default rules with the contents of `firestore.rules`.
3. Click **Publish**.

## 3. Assign the Owner Role

1. Sign up once through the portal UI (or create a user in **Authentication > Users**) and copy that user's **UID**.
2. In **Firestore Database**, create a collection named `staff`.
3. Add a document with **Document ID** equal to your UID and add the field:
   - `role` (string): `"owner"`
4. Reload the portal and sign in—the **Staff Dashboard** button will appear in the navigation bar.

## 4. Deploy to GitHub Pages

1. Push all 10 files to the root of a GitHub repository.
2. Navigate to **Settings > Pages**.
3. Under **Source**, choose `Deploy from a branch`, select `main` and `/ (root)`, then click **Save**.
4. Your portal will be live at `https://<username>.github.io/<repo-name>/`.
