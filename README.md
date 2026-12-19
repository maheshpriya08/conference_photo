# Srinivasa Ramanujan Conference 2026 — Vercel + Google Apps Script

Three separate day galleries and upload categories, with private moderation and Google Drive storage.

## 1. Apps Script backend
1. Create/open the Apps Script project and replace its Code.gs with this repository's Code.gs.
2. In setAdminPassword(), replace the placeholder with a long unique secret.
3. Run setupPortal() and authorize Drive/Sheets. Run setAdminPassword() once.
4. Deploy as Web App: Execute as **Me**, access **Anyone**. Copy the deployment URL ending in /exec.
5. After any Code.gs change, deploy a new version or edit the existing deployment to use the new version.

## 2. Configure Vercel frontend
1. In index.html, replace PASTE_APPS_SCRIPT_WEB_APP_URL_HERE with the Apps Script /exec URL.
2. Commit and push the files in this repository.
3. Import this repository in Vercel. Framework preset: Other; build command can remain blank; output directory: .

## Notes
- Public uploads are anonymous; current limits are 5 photos per request, 8 MB each, JPG/PNG/WEBP.
- Approved files become Anyone-with-link Viewer. Pending/rejected files remain private.
- Add CAPTCHA / anti-abuse controls before broad public distribution. Apps Script quotas apply.
- The admin area uses a shared secret login; protect the admin password and consider stronger identity-based admin authentication for production.
- Obtain contributor permission before publishing identifiable people, particularly minors.
