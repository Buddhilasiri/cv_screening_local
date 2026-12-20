# CV Screening (multi-agent, local)

A portfolio project. Applicants apply on a fictional careers site. n8n stores the PDFs, extracts the text, and has three AI "agents" (hiring manager, HR, team lead) review each CV with a local Ollama model. A human then makes a blind decision in an HR dashboard.

Everything runs on localhost. All names and CVs are fictional.

| Folder | What it is |
|---|---|
| `n8n/` | Docker Compose setup for n8n (the only backend) |
| `docs/` | API contract between the frontends and n8n webhooks |
| `test-data/` | Generator for fictional test CVs and cover letters |
| `careers-site/` | Applicant-facing site (Vite + React + TS + Tailwind) |
| `hr-dashboard/` | Reviewer dashboard (Vite + React + TS + Tailwind) |
| `data/` | Runtime uploads (gitignored) |

Start with [n8n/README.md](n8n/README.md).

## Known limitations

- **Blind review breaks for unreadable applications.** When text can't be extracted from a PDF (status `extraction_failed`, for example a scanned image), there are no redacted text and no agent verdicts. The only way to assess the candidate is to read the original PDF, which shows their name, contact details and often a photo. The HR dashboard therefore keeps the original behind an explicit **View original PDF** button with a warning that it reveals the applicant's identity. Once opened, blind review is broken for that candidate. A real system would fix this with OCR before redaction, or by asking the applicant for a text-based PDF.
- **No auth.** See the next section.

## Not production-ready: what a real deployment would need

This project has no auth and stores everything in plain form, which is acceptable only because it runs on localhost with fake data. Real CVs are personal data under GDPR. A real deployment would need at least:

- **Authentication and authorization**
  - HR dashboard and all `/webhook/candidates*` endpoints: SSO/login plus role checks. Today anyone who can reach the port can read verdicts and reveal names.
  - `/webhook/apply`: rate limiting, CAPTCHA or similar, and server-side file validation (type, size, malware scan).
  - n8n editor: behind SSO, not exposed publicly. Webhooks served under a separate host.
  - TLS everywhere (n8n is plain HTTP here).
- **Encryption at rest**
  - `data/uploads` (the PDFs): encrypted disk or object storage with server-side encryption.
  - The n8n database volume (Data Tables hold extracted CV text, names and emails): encrypted volume or managed Postgres with encryption. Keep `N8N_ENCRYPTION_KEY` in a secret store.
  - Backups encrypted too.
- **Data retention and deletion**
  - A defined retention period (for example, delete rejected applications after 6 months unless the applicant consents to longer) and a scheduled job that deletes PDFs, Data Table rows and execution logs together.
  - A way to handle access and deletion requests from applicants.
  - Execution logs: n8n keeps input/output of every run. Here they are pruned after 7 days. In production, prune aggressively or disable saving successful execution data.
- **Human oversight and documentation**: under the EU AI Act, AI used in recruitment is high-risk. That means logging, transparency to applicants, and a human making the decision (which this design already does).
