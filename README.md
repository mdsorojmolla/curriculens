# CurricuLens

See which job skills your curriculum misses, and prove it.

CurricuLens compares course learning outcomes with job descriptions, shows the exact source sentences behind every result, and lets a department test a curriculum change before taking it to committee. All bundled data is fictional sample data.

- `npm ci && npm run dev` starts it locally
- `npm test` runs the engine tests and saves the results shown at `/audit`
- `npm run build` type-checks and builds the static site
- `node scripts/verify.mjs <base-url>` checks every feature claim and route in a real browser

The scoring rules (R1 to R10) are in `src/engine`. Only the "hidden match" step uses a machine-learning model, and it runs in the visitor's browser.
