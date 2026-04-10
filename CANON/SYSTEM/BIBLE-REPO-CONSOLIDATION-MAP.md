# BIBLE — Repo Consolidation Map
> **Authority Document** · PRTech Umbrella · Single-Repo Structure  
> Status: Active · Last updated: 2026-04

---

## 0. Purpose

This file is the canonical reference for how **all PRTech products, subsidiaries, and marketing assets** are organized inside this single repository. It exists so every contributor, agent, or collaborator knows exactly where things live, what belongs here, and what belongs in the secondary storage repo (once that migration is mapped and triggered).

> **Rule:** Everything lives here first. Nothing migrates until it has been mapped in this document.

---

## 1. Umbrella — PRTech

**PRTech** is the parent brand and holding structure for all verticals. It owns the brand identity, shared infrastructure, and cross-vertical systems.

```
PRTech/
├── PRGaming/           ← Gaming division
└── PRTraining/         ← Training division
    └── NET/            ← ESL subsidiary (Natural English Training)
```

---

## 2. Vertical Map

### 2.1 PRGaming
| Item | Status | Location |
|------|--------|----------|
| Division README | ✅ Live | `PRTech/PRGaming/README.md` |
| Product assets | 🔜 Pending | `PRTech/PRGaming/assets/` |
| Game builds | 🔜 Pending | `PRTech/PRGaming/builds/` |

PRGaming covers interactive/entertainment products under the PRTech brand. Content and builds to be added as the vertical launches.

---

### 2.2 PRTraining
| Item | Status | Location |
|------|--------|----------|
| Division README | ✅ Live | `PRTech/PRTraining/README.md` |
| NET (ESL) | ✅ Live | `PRTech/PRTraining/NET/` → root files |
| Sales Training | 🔜 Pending | `PRTech/PRTraining/SALES/` |
| AI Training | 🔜 Pending | `PRTech/PRTraining/AI/` |

PRTraining is the education and professional-development arm. It houses three course tracks:
- **NET** — Natural English Training (ESL, Vietnam market, bilingual VI/EN)
- **SALES** — Sales technique and conversion training
- **AI** — AI literacy, prompt engineering, and tool adoption courses

---

### 2.3 NET — ESL Subsidiary
NET is the forward-facing English-language school that lives inside PRTraining. Its digital assets are the founding layer of this repo.

| Asset | Location |
|-------|----------|
| Main assessment app | `index.html` |
| Assessment entry page | `assessment.html` |
| Founder / about page | `about.html` |
| Classroom manager | `classroom.html` |
| Site CSS | `assets/css/site.css` |
| OBI widget CSS | `assets/css/obi-widget.css` |
| Assessment JS | `assets/js/assessment.js` |
| OBI widget JS | `assets/js/obi-widget.js` |
| Brand assets | `assets/brand/` |
| Dossier slides | `assets/dossier/` |
| Founder photo | `assets/about/` |
| Audio media | `*.m4a` (root, to be moved to `/media/`) |
| Brand film | `*.mp4` (root, to be moved to `/media/`) |
| NET subsidiary README | `PRTech/PRTraining/NET/README.md` |

---

## 3. Secondary Storage Repo (Future)

A secondary repo will be provisioned for raw/unprocessed marketing assets and chat logs. **No content migrates there until it has a row in the table below.**

| Asset Category | Mapped? | Migration Target |
|----------------|---------|-----------------|
| Raw chat logs | ❌ No | — |
| Raw marketing renders | ❌ No | — |
| Facebook banner source files | ❌ No | — |
| Video source files | ❌ No | — |

---

## 4. Naming Conventions

| Scope | Convention |
|-------|-----------|
| Division folders | `PascalCase` matching brand name (e.g. `PRGaming`, `PRTraining`) |
| Sub-brand folders | `UPPERCASE` short codes (e.g. `NET`, `SALES`, `AI`) |
| Asset folders | `lowercase-kebab` (e.g. `assets/brand/`, `assets/dossier/`) |
| Canon system docs | `UPPERCASE-WITH-DASHES.md` (e.g. `BIBLE-REPO-CONSOLIDATION-MAP.md`) |

---

## 5. Change Control

Any structural change to this repo must be reflected in this document before or simultaneously with the change. PR descriptions must reference the row in this map that authorized the change.
