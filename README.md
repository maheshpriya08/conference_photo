# Srinivasa Ramanujan Conference 2026 — Vercel + Google Apps Script

Three separate day galleries and upload categories, with private moderation and Google Drive storage.

## 1. Apps Script backend
1. Create/open the Apps Script project and replace its Code.gs with this repository's Code.gs.
2. In setAdminPassword(), replace the placeholder with a long unique secret.
3. Run setupPortal() and authorize Drive/Sheets. Run setAdminPassword() once.
4. Deploy as Web App: Execute as **Me**, access **Anyone**. Copy the deployment URL ending in /exec.
5. If you edit Code.gs later, deploy a new version or update the existing deployment.

## 2. Vercel deployment
1. The deployable static homepage is also stored at `public/index.html` (Vercel serves static assets from `public`).
2. Import this GitHub repository into Vercel.
3. Framework Preset: **Other**. Build command: leave empty. Output directory: leave blank/default.
4. In Vercel → Project → Settings → Environment Variables, add:
   - Name: `APPS_SCRIPT_URL`
   - Value: your Apps Script Web App URL ending in `/exec`
   - Environments: Production, Preview, Development
5. Redeploy after adding the variable.

The frontend calls the same-origin `/api/portal` function. The serverless function proxies requests to Apps Script, avoiding browser cross-origin restrictions.

## Upload handling
- The browser converts selected images to JPEG, resizes the longest edge to at most 1800px, compresses to below 2.4 MB where possible, and submits files one at a time.
- Up to 5 photos can be selected per form submission; the UI sends each as an individual request.
- Approved files are shared as Anyone-with-link Viewer. Pending/rejected photos remain private.
- Apps Script and Vercel quotas apply. Test uploads on your Vercel deployment before distributing the QR code.

## Security
- Public anonymous upload is subject to Apps Script deployment policy.
- Add CAPTCHA / stronger abuse controls before broad public distribution.
- The admin area uses a shared-secret login; use a long unique password and keep it private. For higher-security production use, implement identity-based admin access.
- Obtain contributor permission before publishing identifiable people, especially minors.
