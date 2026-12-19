# Srinivasa Ramanujan Conference 2026 — Three-Day Photo Portal

One public website with separate Day 1, Day 2 and Day 3 upload selection, public galleries, Google Drive folders and moderation queues.

## Files
- `Code.gs` — Google Apps Script backend
- `Index.html` — blue-themed responsive frontend
- `README.md` — setup and deployment

## Setup
1. Visit https://script.google.com/ and create a new project.
2. Replace `Code.gs` with the supplied `Code.gs`.
3. Add an HTML file named exactly `Index` and paste `Index.html`.
4. In `setAdminPassword()`, replace the placeholder with a long unique password.
5. Save. Run `setupPortal()` and authorize Google Drive and Sheets permissions.
6. Run `setAdminPassword()` once.
7. Deploy → New deployment → Web app. Execute as **Me** and set access to **Anyone**. Authorize and copy the Web App URL.
8. Test in a signed-out/incognito browser: upload one photo to each day, approve each in Organizer access, and verify each appears only in its own day gallery.

## Drive folders created
- `Day_1_PENDING`, `Day_1_APPROVED`, `Day_1_REJECTED`
- `Day_2_PENDING`, `Day_2_APPROVED`, `Day_2_REJECTED`
- `Day_3_PENDING`, `Day_3_APPROVED`, `Day_3_REJECTED`

A single Google Sheet records each image with its day and moderation status.

## Notes
- Anonymous upload depends on Apps Script deployment policy allowing **Anyone**. Some Workspace administrators disable this.
- Each submission: maximum 5 images; JPG, PNG, WEBP; 8 MB per image.
- Approved images are shared as Anyone-with-link Viewer so they can appear in the public gallery. Pending/rejected photos remain private.
- The admin password is a simple shared-secret login stored as a SHA-256 hash in Script Properties; use a strong unique password and keep the deployment URL private from unwanted audiences. For stronger production security, add Google identity-based admin auth and CAPTCHA/abuse controls.
- Apps Script quotas and Drive limits apply. This starter is suitable for a modest event, not high-volume public file hosting.
- Get contributor permission before public sharing, particularly for identifiable attendees and minors.
