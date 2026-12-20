# careers-site

The applicant-facing site for Nordwerk Logistics (fictional): one job posting and an apply form. Vite + React + TypeScript + Tailwind v4. It talks only to `POST /webhook/apply` (see [../docs/api-contract.md](../docs/api-contract.md)).

## Run

```powershell
npm install
npm run dev        # http://localhost:5173
```

## Mock or live API

| `VITE_API_MODE` | What happens |
|---|---|
| `mock` (default) | `src/api/mock.ts` fakes n8n in the browser. No n8n needed, nothing is sent anywhere |
| `live` | Real requests to `/webhook/apply`. Vite proxies `/webhook` and `/webhook-test` to n8n on `localhost:5678`, so there's no CORS setup |

Copy `.env.example` to `.env.local` to switch, then restart `npm run dev`. Set `VITE_WEBHOOK_PREFIX=/webhook-test` while you use **Listen for test event** in the n8n editor.

The mock has trigger emails for the error paths:

| Email | Result |
|---|---|
| `invalid@example.test` | 400 with a server-side error on the CV field |
| `fail@example.test` | 500, "Your application was not sent" |
| `slow@example.test` | Success after 4 s, to see the loading state |

## What the form checks before sending

- All fields required. Names up to 100 characters, email up to 254 characters.
- CV and cover letter: PDF only (`.pdf` or `application/pdf`, **and** the file must start with `%PDF-`), up to 5 MB each, checked the moment a file is picked.
- Consent checkbox ticked.

These checks are only there for quick feedback. n8n must repeat every one of them, because anyone can send requests to the webhook without using this form.

## Layout

| Path | What it is |
|---|---|
| `src/api/` | Contract types, live client, mock |
| `src/validation.ts` | Client-side checks |
| `src/job.ts` | Posting content, kept in step with `../test-data/job_posting.md` |
| `src/components/RouteMap.tsx` | The depot-network drawing in the hero |
| `src/components/ApplyForm.tsx`, `FileField.tsx`, `SentPanel.tsx` | Form, PDF picker, confirmation |

The applicant only ever sees the 8-character `short_ref`. The site stores nothing: no localStorage, no cookies, no analytics, and fonts are self-hosted.
