# hr-dashboard

The reviewer's side: a list of candidates, the three agent verdicts side by side, and an advance/reject decision. Vite + React + TypeScript + Tailwind v4. It talks only to the n8n webhooks in [../docs/api-contract.md](../docs/api-contract.md) §4.

## Run

```powershell
npm install
npm run dev        # http://localhost:5174
```

Mock and live mode work as in the careers site: copy `.env.example` to `.env.local` and set `VITE_API_MODE=live` to use n8n through the Vite proxy (`/webhook` → `localhost:5678`). Set `VITE_WEBHOOK_PREFIX=/webhook-test` while you use **Listen for test event** in the editor.

In mock mode the data lives in memory: a page reload resets every decision.

## How review works

- **Blind by default.** The list and detail show only the 8-character reference. Name and email come back from the decision endpoint and are shown after the decision is confirmed (contract §4.3).
- **Three verdicts, no combined score.** Hiring manager, HR and team lead are shown as equal cards. Every strength and concern has the CV quote it relies on. There is no average or "AI recommendation"; the person reviewing decides.
- **Disagreement banner** when the highest and lowest score differ by 2 or more (`DISAGREEMENT_SPREAD` in `src/config.ts`). The score line above the cards marks that range in yellow.
- **Unverified quotes.** A point with `verified: false` has a dashed red border and the note "Quote not found in the application". The point stays visible because an invented quote is itself useful information about that verdict.
- **Flags** are explained at the top of the detail: possible prompt injection, identity uncertain, identity mismatch.
- **Decisions are final.** A decision needs advance or reject and a note (1–2000 characters). A dialog asks for confirmation and says that the name will be shown.
- **Unreadable PDFs** (`extraction_failed`): there are no verdicts. The original files open only through **View original CV / cover letter**, after a warning that this reveals the applicant's identity and ends blind review for that candidate. The page then shows "Blind review has ended" for that candidate for the rest of the browser session. See *Known limitations* in the root README.

## Mock candidates

| Ref | What it shows |
|---|---|
| `F17B2D88` | Agents disagree (2 / 3 / 5), and one unverified quote on the team lead card |
| `9F05D3A2` | Prompt injection suspected |
| `A3C91F04` | Strong candidate, agents agree |
| `7E9A3B51` | Identity uncertain |
| `5B8D2E47` | Identity mismatch (CV belongs to someone else) |
| `D41C7E86` | Unreadable PDF: view-original flow, decision without verdicts |
| `B8E40A17` | Job hopper, middling scores |
| `4D2F6C90` | Already decided: name and note visible |
| `0A7E5C39`, `2C6B8F13` | Still being processed |

The mock quotes are taken from the generated test PDFs, so in live mode with the same test data you should see the same quotes verified.

## Layout

| Path | What it is |
|---|---|
| `src/api/` | Contract types, live client, mock and mock data |
| `src/format.ts` | Dates (Europe/Berlin), status labels, score spread |
| `src/components/CandidateList.tsx` | List with filters To review / In progress / Decided / All |
| `src/components/CandidateDetail.tsx` | Detail page, flag notices, disagreement banner, decision record |
| `src/components/ScoreScale.tsx` | The 1–5 line with the three scores |
| `src/components/VerdictCard.tsx` | One agent's verdict |
| `src/components/DecisionPanel.tsx`, `ConfirmDialog.tsx` | Decision form and confirmation |
| `src/components/OriginalFiles.tsx` | View-original flow for unreadable PDFs |

The list refreshes every 15 seconds. The selected candidate is in the URL (`#/c/<candidate_id>`), so a reload keeps it open.

## Not for real use

There is no login. Anyone who can reach port 5174 or the n8n webhooks can read verdicts, make decisions and see names. See *Not production-ready* in the root README for what a real deployment needs.
