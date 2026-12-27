# Resume Shape Shifter

A JD-to-resume tailoring engine: score your resume against a job description, see the gaps, rewrite bullets truthfully, and export a side-by-side PDF proof.

![Resume Shapeshifter — input step](docs/screenshots/input.png)

## Features

- **Match scoring** — original vs tailored match score with sub-scores (skills, responsibilities, keywords, seniority) and a written rationale.
- **Gap analysis** — missing or weakly represented skills and requirements, each flagged `Do not invent` with a suggested action.
- **Truthful bullet rewrites** — every rewritten bullet keeps a trace back to the original, with a confidence badge, keywords, and a change reason.
- **Guardrails** — deterministic checks flag fabricated employers, degrees, certifications, technologies, and metrics; the review UI highlights them before export.
- **Side-by-side PDF proof** — tailored resume PDF and a comparison PDF (original vs tailored) rendered server-side with Playwright.
- **Input options** — paste text or upload a PDF/DOCX resume; one-click "Load demo (portfolio)" for an offline walkthrough.
- **Works without an API key** — when `GROQ_API_KEY` is unset the app runs in offline mock mode so the full flow can be demoed.

| Analysis | Review |
| --- | --- |
| ![Analysis step](docs/screenshots/analysis.png) | ![Review step](docs/screenshots/review.png) |

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, shadcn/ui, Base UI |
| LLM | Groq via the OpenAI-compatible SDK (`llama-3.3-70b-versatile`) |
| Validation | Zod schemas at every LLM/API boundary |
| Document parsing | `pdf-parse`, `mammoth` (DOCX) |
| PDF export | Playwright (Chromium) + HTML templates |
| State | TanStack Query, session storage, in-memory run store |
| Testing | Vitest, ESLint |

## Setup and run

Requires Node.js 20.9+ (use `nvm use` — see `.nvmrc`) and npm 9+.

```bash
npm install
cp .env.example .env
# set GROQ_API_KEY for live LLM features (optional — mock mode works without it)
npm run pdf:install     # installs Chromium for PDF export (optional for the UI flow)
npm run dev             # http://localhost:3000
```

Then click **Get started** → **Load demo (portfolio)** → **Analyze** → **Generate tailored resume** → **Continue to export**.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server at http://localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Run the production server |
| `npm run lint` | ESLint |
| `npm test` | Vitest schema/unit tests (37 tests) |
| `npm run pdf:install` | Install Chromium for PDF export (Playwright) |

### Tests

```bash
npm test        # 37 tests across 9 suites
npm run lint
npx tsc --noEmit
```

## How it works

```text
Resume + JD
   │
   ▼
parse resume ──► ResumeProfile      parse JD ──► JobDescriptionProfile
   │                   │                                  │
   └────────────┬──────┴──────────────┬───────────────────┘
                ▼                     ▼
        match-engine (score)    gap-engine (missing / weak requirements)
                │                     │
                ▼                     ▼
        original match score     gap analysis + "Do not invent" flags
                │
                ▼
        tailoring-engine ──► rewrites bullets with change reason, keywords, confidence
                │
                ▼
        re-score tailored resume ──► guardrails (fabrication checks) ──► review UI
                │
                ▼
        pdf-generator ──► tailored resume PDF + side-by-side comparison PDF
```

- **No fabrication** — prompts and guardrails keep rewrites traceable to the source resume; new employers, degrees, certifications, technologies, and metrics are flagged.
- **Structured I/O** — every LLM call is validated against a Zod schema; failures surface as warnings, not silent bad data.
- **Routes** — `/tailor` (input) → `/tailor/[runId]/analysis` → `/tailor/[runId]/review` → `/tailor/[runId]/export`.
- **Offline demo mode** — when `GROQ_API_KEY` is missing, `/api/analyze` and `/api/tailor` return the curated mock run (`lib/mock-orchestrator.ts`).

More detail: [architecture](docs/architecture.md) · [problem statement](docs/problemStatement.md) · [demo script](docs/demo-script.md) · [deployment plan](docs/deployment-plan.md) · [edge cases](docs/edge-cases/README.md).

## Project structure

```text
resume-shape-shifter/
├── app/
│   ├── page.tsx                 # Landing page
│   ├── tailor/                  # Input, analysis, review, export pages
│   └── api/                     # analyze, tailor, parse/resume, parse/jd, export/pdf, runs/[id], health
├── components/                  # ScoreCard, GapAnalysisList, SideBySideDiff, PDFExportButton, layout, ui/
├── hooks/                       # useTailoringRun, useExportPdf
├── lib/
│   ├── llm/                     # client, run-prompt, response schemas, normalize, errors, logger
│   ├── pdf/                     # renderer, launch-browser, load-template, build-context, errors
│   ├── guardrails.ts            # deterministic fabrication checks
│   ├── schemas.ts               # Zod domain schemas
│   ├── orchestrator.ts          # analyze → tailor orchestration
│   ├── mock-orchestrator.ts     # offline demo mode
│   ├── run-store.ts, run-storage.ts, rate-limit.ts, document-extract.ts, scoring.ts
├── prompts/                     # resume parser, JD extraction, match scoring, gap analysis, bullet rewriter, final assembly
├── services/                    # resume-parser, jd-parser, match-engine, gap-engine, tailoring-engine, pdf-generator
├── templates/                   # tailored-resume.html, comparison-pdf.html
├── tests/                       # 9 Vitest suites + JSON/text fixtures
├── docs/                        # architecture, plan, demo script, deployment, edge cases, screenshots
├── vercel.json, next.config.ts, vitest.config.ts, eslint.config.mjs
└── .env.example
```

### API

| Route | Purpose |
| --- | --- |
| `POST /api/analyze` | Parse resume + JD, score original match, return gap analysis |
| `POST /api/tailor` | Rewrite bullets, re-score, run guardrails |
| `POST /api/parse/resume`, `/api/parse/jd` | Extract text from uploaded PDF/DOCX or paste |
| `GET /api/runs/[id]` | Fetch a stored run |
| `POST /api/export/pdf` | Render tailored resume or comparison PDF (requires verification flag) |
| `GET /api/health` | LLM + PDF renderer readiness |

## Environment variables

See [`.env.example`](.env.example). Main ones:

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GROQ_API_KEY` | For live LLM | — | Server-side Groq key (never exposed to the client) |
| `GROQ_BASE_URL` | No | `https://api.groq.com/openai/v1` | OpenAI-compatible endpoint |
| `LLM_MODEL` | No | `llama-3.3-70b-versatile` | Groq model for extraction, scoring, and tailoring |
| `MAX_UPLOAD_MB` | No | `5` | Max resume upload size |
| `API_RATE_LIMIT_PER_MIN` | No | `10` | Per-IP limit for tailor/export APIs |
| `PDF_RENDERER` | No | `playwright` | PDF generation backend |

## PDF export notes

PDF generation runs server-side only and needs Chromium (`npm run pdf:install`). On serverless hosts Playwright + Chromium may exceed limits; the export API accepts the full `run` object in the request body so PDFs still work if the in-memory store was cleared. See [docs/deployment-plan.md](docs/deployment-plan.md).

## License

MIT — see [LICENSE](LICENSE).
