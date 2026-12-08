# Content Studio

Local dashboard for the Explore lessons. You normally start it with
`npm run content:studio`; what it does and how to read it is documented in the
main [README](../../README.md#content-studio-checking-the-lessons-visually).
This file covers the implementation only.

## Shape

- `server.mjs` — dependency-free Node server bound to `127.0.0.1:4317`. Serves
  three files and the JSON API. It never writes to the repository.
- `render.mjs` — turns form input into the TypeScript the lesson files contain
  (`s(...)`, `model(...)`, word rows, a whole lesson). Pure functions.
- `public/` — the page (`index.html`, `app.js`, `style.css`). Vanilla JS, no
  build step, no framework: the studio must keep working while the app itself is
  broken.

## Routes

| Route | Purpose |
| ----- | ------- |
| `GET /api/health` | Liveness check. |
| `GET /api/report` | The content-check JSON (`scripts/content-check.mjs --json`), cached until the next scan. Add `?fresh=1` to rescan first. |
| `GET /api/rescan` | Re-run the audit and return the new report. |
| `GET /api/revision` | Short git revision the report was generated from. |
| `POST /api/draft` | Render a draft. Body: `{ kind: 'sentence' \| 'words' \| 'lesson' \| 'auto', band, ... }`; an `auto` fix also takes `uid`, and either `replaces` (one option) or `fr` (the sentence itself). Returns `{ file, line?, code }`. Never writes. |

A draft is text for a human to paste and review. The API refuses anything it
cannot address precisely: an unknown band, an unknown sentence uid, or an option
that is not one of the sentence's own options.

## Report shape

`/api/report` is the checker's own output, so both tools can never disagree.
On top of `totals` and `issues` it carries:

- `items[]` — one entry per authored sentence: `uid`, `lessonId`, `band`,
  `level`, `fr`, `en`, `key`, `wrong[]`, `alt[]`, `model`, `activities[]`,
  `source {file, line}` and `untaught[]` (the options the audit flagged as
  words the course never teaches, so the UI does not re-derive them),
- `lessons[]` — `id`, `level`, `band`, `title`, `words[]`, used to propose a
  replacement option from the same lesson.
