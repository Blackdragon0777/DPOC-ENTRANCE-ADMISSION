# DPOC | ENTRANCE ADMISSION

A responsive admission portal built with HTML, CSS, JavaScript and Supabase. GitHub Pages hosts the frontend; Supabase provides authentication, database storage, and server-enforced role access.

> This is a community roleplay admissions form, not a real government hiring portal.

## Project files

- `index.html` — applicant form, staff sign-in dialog, administration interface
- `styles.css` — responsive dark agency theme
- `app.js` — form logic, Supabase access, editor, application review, CSV export
- `supabase.sql` — database schema, RLS policies, owner-only staff management RPCs
- `assets/dpoc-banner.png` — place your supplied banner here

## 1. Create Supabase project

1. Create a project at https://supabase.com.
2. Open **Project Settings → API** and copy the Project URL and anon/public key.
3. In `app.js`, replace:
   - `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE`
   - `PASTE_YOUR_SUPABASE_ANON_PUBLIC_KEY_HERE`
4. Open Supabase **SQL Editor**, paste all of `supabase.sql`, and run it.
5. In Supabase **Authentication → URL Configuration**, set Site URL to your GitHub Pages URL, such as `https://blackdragon0777.github.io/DPOC-ENTRANCE-ADMISSION/`. Add that same URL to the Redirect URLs allowlist.
6. Configure email sign-in (OTP/magic link) in Supabase Authentication. Ensure email verification is enabled.

## 2. Owner account

The owner email is `notoriousuno0@gmail.com`. The database auth trigger assigns owner role only when a user signs in using this exact verified email. Sign in through the Staff Sign In button after Supabase setup. Staff allowlist changes can only be performed by owner-only database RPC functions.

Do not share your email sign-in link. Do not put the Supabase service-role key into `app.js`, GitHub, or any browser file. Only the anon/public key belongs in the frontend.

## 3. Add banner image

Create the folder `assets` and place your image there named `dpoc-banner.png`. If the supplied image is JPG, either convert it to PNG or change the image path in `index.html` to `assets/dpoc-banner.jpg`.

## 4. Upload to GitHub and enable Pages

1. Create repository `DPOC-ENTRANCE-ADMISSION` under your GitHub account.
2. Upload the project files and `assets/dpoc-banner.png`.
3. Go to repository **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**.
5. Choose branch `main` and folder `/ (root)`, then Save.
6. Wait for the Pages deployment. URL is typically `https://YOUR-USERNAME.github.io/DPOC-ENTRANCE-ADMISSION/`.
7. Update Supabase Site URL and Redirect URLs to match the final URL.

## Notes / security

- Applicant submissions are not publicly readable; only authorized owner/editors can review them.
- Owner-only staff changes are checked in PostgreSQL, not just hidden in the UI.
- Editors may change the form and review applicants but cannot grant staff privileges.
- Public form insert policy validates basic fields, but a static public site can be targeted by spam. For a production public launch, add Supabase CAPTCHA/Turnstile and rate limiting through a trusted backend or Edge Function.
- GitHub Pages is static hosting; Supabase is needed for sign-in and persistent data.
