# Cosmic Shaastra architecture

## Workflow
1. Admin enters name, date of birth, time of birth, birthplace and report preferences.
2. The astrology provider adapter sends the birth details to the chosen calculation provider.
3. The application validates timezone, coordinates, planetary positions, divisional charts and Dasha periods.
4. Deterministic Parashari rules and an optional AI layer create interpretations from validated chart facts.
5. The PDF renderer creates the report.
6. The admin reviews, approves and downloads the final PDF.

## Responsibilities
| Component | Responsibility |
| --- | --- |
| React admin UI | Capture profiles, configure reports and show status |
| Node / Express API | Orchestrate workflow and expose endpoints |
| Astrology provider adapter | Isolate vendor-specific API calls and response formats |
| Validation / rules layer | Validate chart facts and apply explicit Parashari rules |
| Interpretation service | Explain facts without changing calculation data |
| PDF renderer | Produce a consistent downloadable report |
| Database / storage | Persist profiles, report metadata and PDFs |

## Navamsha API
Navamsha API is treated as a prospective third-party Vedic astrology calculation service, not the AI writer. Depending on the vendor's actual endpoints, it may provide birth-chart calculations, divisional charts such as D1 / D9 / D10, planetary positions, Dasha periods and transits. Confirm endpoint availability, request fields, response precision, rate limits, privacy policy and commercial-use terms before integration.

## OpenAI API
The OpenAI API is a separate, optional interpretation component. It can write explanations from validated structured chart data and approved rules. It does not replace the astrology calculator. API usage is billed separately from a ChatGPT subscription.

## Validation checklist
- Historical timezone and daylight-saving handling
- Birthplace coordinates and location resolution
- Lahiri / Chitrapaksha ayanamsha setting
- Planetary longitudes, retrograde state and ascendant
- D1, D9 and D10 divisional chart calculations
- Vimshottari Mahadasha / Antardasha dates
- Transit positions and timestamps
- Missing or ambiguous birth-time behaviour
- Provider API terms, privacy, retention and commercial rights

Compare a fixed suite of test profiles against trusted reference software configured identically. Document tolerances and discrepancies. Do not present demo fixtures as real chart calculations.
