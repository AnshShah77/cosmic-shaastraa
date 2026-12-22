# Cosmic Shaastra

Private single-admin Vedic astrology report workspace.

## Stack
- React + Vite admin interface
- Vercel Node.js serverless API routes
- Navamsha API for D1 Rashi, D9 Navamsha and Vimshottari Dasha calculations
- Private Vercel Blob storage for persisted report JSON
- PDFKit for downloadable report PDFs
- Lahiri / Chitrapaksha ayanamsha

## Production deployment
The Vercel project builds the client workspace with `npm run build`, outputs `client/dist`, and deploys the root `api/` serverless functions in Mumbai (`bom1`).

## Required Vercel environment variables
- `NAVAMSHA_API_KEY` — secret Navamsha credential (server side only)
- `ADMIN_PASSWORD` — initial administrator password
- `SESSION_SECRET` — HMAC signing secret
- `BLOB_READ_WRITE_TOKEN` — created automatically when the private Blob store is connected

Set secrets in Vercel Project Settings → Environment Variables. Never add them to Git.

## Local development
Run the app with Vercel CLI so that API functions and private Blob access are available:
```bash
npm install
npm run build
npx vercel dev
```
The normal Vite dev server only runs the frontend and does not emulate the serverless API routes.

## Birth input requirements
Enter the local birth date and time, birthplace label, latitude, longitude and UTC offset in hours. For example, India uses `5.5`.

## Privacy
Every API route except health checks requires the signed administrator session. Admin sessions are HttpOnly, Secure and SameSite=Strict. Reports are stored in a private Blob store. No payment, customer portal, email or WhatsApp delivery is configured.

## Current scope and limitations
- Calculates and saves D1, D9 and Vimshottari Dasha data from Navamsha.
- Admin can review, approve and download PDF reports.
- The PDF currently presents the calculation output and method metadata; generated interpretive prose and fully localized Hindi/Gujarati PDF typography are not yet implemented.
- Validate chart outputs against trusted Parashari reference software before using for paid or client-facing readings.
