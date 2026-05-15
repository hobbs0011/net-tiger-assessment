# PRTech — Monorepo

This is the single source-of-truth repository for all **PRTech** products, subsidiaries, and systems.

## Umbrella Structure

```
PRTech (umbrella)
├── PRGaming        — interactive & entertainment products
└── PRTraining      — education & professional-development
    └── NET         — Natural English Training (ESL, Vietnam market)
                      · Tiger Assessment · NET-PET-AI · Trial Class
                      · Sales Training (coming soon)
                      · AI Training (coming soon)
```

See [`CANON/SYSTEM/BIBLE-REPO-CONSOLIDATION-MAP.md`](CANON/SYSTEM/BIBLE-REPO-CONSOLIDATION-MAP.md) for the full authoritative map of every asset in this repo.

---

## NET Tiger Assessment

The current active product is the **NET Tiger Assessment** — a bilingual (Vietnamese / English) 5-part diagnostic tool for English learners in Lakeview City and remotely.

Production files live at the repository root for direct deployment:

| File | Purpose |
|------|---------|
| `index.html` | Tiger Assessment — main app |
| `assessment.html` | Assessment entry point |
| `about.html` | Founder & NET-PET-AI page |
| `classroom.html` | Classroom Manager tool |

### OBI Agent Widget

The site ships with **OBI** — a floating bilingual AI assistant widget — included on all pages. Each page loads the shared `assets/css/obi-widget.css` and `assets/js/obi-widget.js`. Only one instance is active at a time (the page currently open in the browser).

---

## Division READMEs

- [PRTech umbrella](PRTech/README.md)
- [PRGaming](PRTech/PRGaming/README.md)
- [PRTraining](PRTech/PRTraining/README.md)
- [NET (ESL subsidiary)](PRTech/PRTraining/NET/README.md)

The site ships with OBI — a floating bilingual AI assistant widget — included on all three pages:

- **`index.html`** (main assessment page & entry point)
- **`about.html`** (founder & NET-PET-AI page)
- **`classroom.html`** (Classroom Manager for teachers)

Each of these pages loads the shared `assets/css/obi-widget.css` and `assets/js/obi-widget.js`. Each page has its own widget instance, but these instances do **not** run concurrently across the site: only the instance on the page currently open in the browser is active at any given time.

The OBI knowledge base covers both student-facing topics (assessment sections, phonics recording, submission) and teacher-facing topics (Notes Checker, Roster, Session Log, Gemini API key setup).

## Site Pages

- **`index.html`** — Main assessment & landing page
- **`about.html`** — Founder bio & NET-PET-AI section
- **`classroom.html`** — Classroom Manager for teachers
