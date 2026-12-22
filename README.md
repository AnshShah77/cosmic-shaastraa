# Cosmic Shaastra

Automated Vedic astrology report system based on the Parashari tradition.

## MVP scope
- Single-admin workspace for birth profiles and reports
- English, Hindi and Gujarati report-language options
- Astrology calculation provider adapter (planned; validation required first)
- AI-assisted interpretation from validated chart data (planned)
- PDF generation, admin review and download
- Local-first development; cloud deployment later

## Current status
This repository is an initial demo scaffold. It does **not** yet calculate real horoscopes, call Navamsha API, or call the OpenAI API. The dashboard uses sample data only. Do not use demo output as a real astrology reading.

## Methodology defaults
- Vedic astrology: Parashari
- Ayanamsha: Lahiri / Chitrapaksha
- Initial languages: English, Hindi, Gujarati

## Architecture
```text
React admin UI
    |
Node.js + Express API
    |-- Birth-profile and report workflow
    |-- Astrology provider adapter (Navamsha API, after validation)
    |-- Parashari rules + optional AI interpretation
    |-- PDF renderer
    |
Local database and generated PDF files (planned)
```

## Run locally
Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Frontend: http://localhost:5173  
API health check: http://localhost:4000/api/health

## Repository structure
- `client/` — React + TypeScript admin interface
- `server/` — Node.js + Express + TypeScript API
- `docs/` — architecture and integration notes

## Roadmap
1. Complete profile and report CRUD workflows
2. Add local database persistence and migrations
3. Validate provider calculations against trusted reference software using identical Lahiri settings
4. Implement the astrology provider adapter and tests
5. Add deterministic Parashari interpretation rules and optional structured AI output
6. Generate multilingual PDF reports with admin approval
7. Add tests, security hardening and cloud deployment

## Accuracy and privacy
Verify timezone handling, birthplace coordinates, planetary positions, divisional charts, Dasha dates, API limits, privacy terms and commercial-use rights before using a provider for real reports. Keep calculation facts separate from generated interpretation. Never present mock data as calculated chart data.
