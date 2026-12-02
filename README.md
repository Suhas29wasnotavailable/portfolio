# Suhas Srivathsasa Y — Field Atlas

My portfolio. It is one large sheet instead of a long page: nine plates laid out
three by three, a route drawn through them, and a third axis that dives into each
project, where the project's own mechanism runs in the page.

**Live:** https://suhasy.vercel.app

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-checks, then builds to dist/
```

## Moving around

| | |
|---|---|
| `←` `↑` `↓` `→` | move across the sheet |
| scroll past the end of a plate | follow the route to the next one |
| `1`–`9` | jump to a plate |
| `⌘K` or `/` | command palette |
| click a project | dive into it; `esc` surfaces, `←` `→` step between projects |

Every plate and project has its own URL (`#/experience`, `#/projects/apex`), so any
of them can be linked directly.

```
     A               B            C
1    Home       →    About   →    Experience
                                     ↓
2    GitHub     ←    Skills  ←    Projects ⇣ (dive)
       ↓
3    Certificates →  Artwork →    Contact
```

## Where things live

```
src/
  data/content.ts          every word, link and number on the plates
  data/generated/          built by the scripts below; do not edit by hand
  atlas/                   camera, routing, top bar, minimap, command palette
  plates/                  one file per plate
  projects/registry.ts     project copy, facts, colours
  projects/demos/          the working model for each project
  demos/cpaFeatures.ts     browser port of CodePatternAnalyzer's features
  styles/                  plain CSS: tokens, atlas, plates, project view, demos
scripts/
  sync-github.mjs          refreshes the GitHub snapshot (needs the gh CLI)
  export_cpa_model.py      retrains CodePatternAnalyzer and exports it for the browser
public/assets/             photos, artwork, certificates, résumé, LoreMind recording
```

To change wording, edit `src/data/content.ts` (plates) or
`src/projects/registry.ts` (projects). To replace the résumé, overwrite
`public/assets/resume.pdf`.

## What the project demos actually run

| Project | In the page | Left out |
|---|---|---|
| LoreMind | BM25Okapi over the real 154-chunk corpus, same tokenizer and parameters | dense search, cross-encoder, generation (shown in the recording) |
| PhishSentinel | the deterministic core's content rules and URL checks, same weights | header forensics, the ML classifier, the LLM agents |
| APEX | exact search over one- and two-stop strategies using the fitted parameters | traffic, safety cars, rivals |
| CodePattern Analyzer | the trained MLP, exported and run in JavaScript | the AST features are estimated (no Python parser); predictions match on all 50 training files |
| BLRoad | the offline rule engine with its real scores and hotspot coordinates | Claude's review, OSRM street snapping |
| DNA Evolution Simulator | mutation, motif fitness, environment, selection, crossover | species interactions, dataset founders |
| Cold-Chain Knowledge Graph | the real readings, events and four of the ten queries with their rows | a live SPARQL engine |
| Gauri Khetan | the deployed site in a frame | — |

## Refreshing generated data

```bash
npm run sync:github                         # contribution calendar, repos, languages
python3 scripts/export_cpa_model.py <path-to-CodePatternAnalyzer> src/data/generated/cpa-model.json
```

The GitHub plate also asks a public contributions API for the latest calendar at
runtime and falls back to the bundled snapshot if that fails.

## Type

Instrument Sans (titles and text) and Martian Mono (prompts, labels and code).
Both are bundled, so the site makes no font requests. The title face is set by
four variables at the top of `src/styles/base.css` (`--display`, `--d-weight`,
`--d-stretch`, `--d-track`).
