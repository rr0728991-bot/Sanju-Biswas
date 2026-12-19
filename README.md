# GSM Tool Database

A responsive dark-theme GSM device reference website with a password-protected admin panel and SQLite database.

## Requirements
- Node.js 18 or newer
- npm

## Run locally
1. Extract this project.
2. In the project folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Change `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

Admin panel: open the homepage and click **Admin Login**. Default username is `admin`; set your own password in `.env` before first run.

## Included
- Public device search by brand, model, chipset and tool
- Brand filter and quick brand chips
- Admin login/logout
- Create, edit and delete device records
- SQLite database auto-created at `data/gsm.db`
- Sample records clearly marked as examples

## Production deployment checklist
- Use HTTPS.
- Set a long random `SESSION_SECRET`.
- Set a strong unique admin password before first launch.
- Set `NODE_ENV=production`.
- Use persistent disk storage for `data/gsm.db`.
- Back up the SQLite database regularly.
- Add rate limiting, CSRF protection, audit logs and automated backups before exposing the admin panel publicly.
- Verify all device/tool compatibility information before publishing it.

## Data accuracy and safety
This starter contains illustrative sample entries only. Do not treat them as verified service instructions. Populate the database with information you have verified for the exact device variant and software version. Do not publish bypass instructions or information intended to access devices without authorization.
