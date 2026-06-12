# Pullvid — frontend

A personal-use, ad-free video downloader. Paste a YouTube or Instagram link, see
the title/thumbnail and a curated list of qualities, click one, and the file
downloads through the browser. One page, zero ads, zero friction.

Built with Next.js (App Router), TypeScript (strict), Tailwind CSS, and
`lucide-react`. It's a pure client-side SPA — all data comes from the external
FastAPI backend; there are no Next.js API routes.

## Getting started

```bash
npm install
cp .env.local.example .env.local   # then edit as needed
npm run dev
```

Open <http://localhost:3000>.

## Configuration

Set these in `.env.local` (see `.env.local.example`):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the FastAPI backend (default `http://localhost:8000`). |
| `NEXT_PUBLIC_MOCK_API` | `1` to run against in-memory fixtures with **no backend**. |

### Mock mode

With `NEXT_PUBLIC_MOCK_API=1` the whole flow works without a backend:

- `getInfo` resolves fixture data after ~800ms (YouTube or Instagram, chosen
  from the pasted link's host).
- `downloadFile` returns a tiny text file after ~2s so the per-button states are
  demoable.
- Append `force-error=CODE` to a link to exercise an error path, e.g.
  `https://youtube.com/watch?v=x&force-error=VIDEO_NOT_FOUND`. Valid codes:
  `INVALID_URL`, `UNSUPPORTED_URL`, `VIDEO_NOT_FOUND`, `LOGIN_REQUIRED`,
  `VIDEO_TOO_LONG`, `RATE_LIMITED`, `EXTRACTION_FAILED`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server. |
| `npm run build` | Production build (strict TypeScript). |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint. |

## Structure

```
src/
├── app/            layout, single page (state machine), globals, icon
├── components/     UrlForm, VideoPreview, FormatList, FormatButton, ErrorBanner
├── lib/            api.ts (typed fetch + mock mode), format.ts (pure helpers)
└── types/          api.ts (mirrors the frozen API contract)
```

The API contract (`/api/info`, `/api/download`, error envelope) is frozen and
shared with the backend — see `frotned.md`.
