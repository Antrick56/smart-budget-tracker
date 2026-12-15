# Smart Budget Tracker — Branding & Visual Identity Guidelines

**Brand Name:** BudgetTracker — Fintech Suite  
**Design Personality:** Precision Obsidian Fintech — trustworthy, calm under financial scrutiny, crisp hierarchy, zero visual clutter.

---

## 1. Logo & Asset System

Existing curated brand assets in `frontend/public/` and `frontend/public/images/`:
- **Full Wordmark (Dark Surfaces):** `images/budgettracker-logo-wordmark-transparent.png` (preferred for Auth/Landing headers on `#08060D` / `#0D0915`) and `images/budgettracker-logo-wordmark.png`.
- **Full Lockup (Mark + Name):** `images/budgettracker-logo-full-transparent.png` (expanded sidebar header, landing hero/footer).
- **Compact Mark / Collapsed Sidebar Icon:** `images/budgettracker-icon-transparent.png` and `images/budgettracker-symbol-transparent.png` (collapsed `72px` sidebar, mobile compact header).
- **Favicons:** `favicon.ico`, `favicon.png`, `favicon-64.png`.

### Logo Usage Rules
1. Always use `-transparent.png` assets on `#08060D`, `#0D0915`, and `#14101F` containers to avoid rectangular matte edges.
2. Maintain minimum clear space equal to `0.5×` icon height around any lockup.
3. Minimum rendered widths: full wordmark `>= 120px`; compact symbol `28px–36px`.
4. Always provide descriptive `alt="BudgetTracker — Fintech Suite"` on decorative brand links (or `aria-hidden="true"` when adjacent text reads `"BudgetTracker"`).

---

## 2. Color Palette & Contrast System (WCAG 2.1 AA)

Preserve the existing obsidian-violet brand DNA while elevating contrast and separating semantic states clearly:

| Role | Token Name | Hex Value | Contrast on `#14101F` | Usage |
|---|---|---|---|---|
| **Canvas Background** | `dark.main` | `#08060D` | — | Page background, app shell |
| **Chrome / Sidebar** | `dark.secondary` | `#0D0915` | — | Sidebar, Navbar, modal inner inputs |
| **Card Surface** | `dark.card` | `#14101F` | — | KPI cards, tables, modals, panels |
| **Elevated Hover** | `dark.card-hover` | `#1B1429` | — | Row hover, card hover, popovers |
| **Hairline Border** | `dark.border` | `#2A2038` | — | Card outlines, table dividers |
| **Active / Focus Border** | `dark.border-light` | `#4C376B` | — | Active borders, interactive hover borders |
| **Primary Brand Accent** | `brand.purple` | `#8B5CF6` | `5.3:1` | Primary focus rings, active tab underlines, icons |
| **Gradient CTA** | `brand.cta` | `#8B5CF6 -> #DB2777` | `>= 4.6:1` | Primary buttons only (limit `1` gradient CTA per viewport section) |
| **Primary Text** | `text.primary` | `#F8FAFC` | `17.3:1` | Headings, KPI figures, table cell values |
| **Secondary Text** | `text.secondary` | `#B4B4C0` *(upgraded from `#A1A1AA`)* | `8.5:1` | Subtitles, card descriptions, table headers |
| **Muted Label Text** | `text.muted` | `#9494A6` *(upgraded from `#71717A`)* | `5.5:1` | Form helper hints, timestamps, inactive breadcrumbs (**Fixes AA `< 4.5:1` failure of `#71717A`**) |
| **Income / Positive** | `semantic.income` | `#34D399` | `10.1:1` | Credits, surplus, healthy budgets, verified badges |
| **Expense / Danger** | `semantic.expense` | `#FB7185` | `6.6:1` | Debits, overspent caps, tampered/error alerts, destructive actions |
| **Warning / Pending** | `semantic.warning` | `#FBBF24` | `11.1:1` | Approaching budget (`75–89%`), unverified notice, pending state |
| **Info / Analytics** | `semantic.info` | `#22D3EE` | `10.4:1` | Savings rate KPI, charts, informational insights |

---

## 3. Typography & Financial Numerals

- **Primary Sans (`font-sans`):** `'Inter', system-ui, -apple-system, sans-serif` (already loaded in `frontend/index.html`).
- **Monospace / Hash (`font-mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` for transaction hashes (`#txHash`), ledger IDs, and API references.
- **Scale & Hierarchy:**
  - **Page Title (`H1`):** `text-2xl` (`24px`), `font-bold` (`700`), `tracking-tight`, `#F8FAFC`.
  - **Section Title (`H2`):** `text-base`–`text-lg` (`16–18px`), `font-semibold` (`600`), `#F8FAFC`.
  - **KPI Figures:** `text-2xl`–`text-3xl`, `font-bold`, **`tabular-nums`** (mandatory on all amounts, percentages, dates, and table numbers so columns align vertically!).
  - **Form Labels & Table Headers:** `text-xs` (`12px`), `font-semibold`, `tracking-wide`, `#B4B4C0` (`>= 12px`; avoid `9px–10px` micro-text on critical financial statuses).

---

## 4. Visual Restraint & Elevation Principles

1. **Limit Gradient Noise:** Use the purple-to-pink gradient strictly on primary submit/action CTAs and active brand highlights — keep KPI cards, table rows, and modals flat `#14101F` with crisp `1px` `#2A2038` borders.
2. **Chart Palette Discipline:** Restrict multi-series charts to 4 high-contrast tones (`#34D399` Income, `#FB7185` Expense, `#8B5CF6` Primary Breakdown, `#22D3EE` Secondary/Target) plus `#A855F7`, `#FBBF24`, `#EC4899` for donut slices.
3. **Microcopy & Tone:** Objective, concise fintech copy (e.g., *"Verified on-chain proof"* only when configured; *"Local ledger verified (blockchain node unconfigured)"* otherwise — never misstate node status).
