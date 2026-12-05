# UI_DESIGN_SYSTEM.md

## Visual Direction

A credible, institutional B2B maritime marketplace aesthetic: disciplined, calm, high-contrast, and information-dense without clutter.

### Colour Palette
- **Primary Deep Navy**: `#0B1F3A` (navigation bar, primary headers, institutional anchors)
- **Ocean Blue Accent**: `#155E95` (primary buttons, active states, links)
- **Maritime Slate / Secondary**: `#1E3A5F` / `#334E68`
- **Ice / Surface Tint**: `#F4F7FA` (page background)
- **Card Surface**: `#FFFFFF` with subtle `#DCE4EE` 1px borders and minimal shadow (`shadow-xs`)
- **Semantic Status Tokens**:
  - Success / Verified / Completed: Emerald (`#0F766E` / `#ECFDF5`)
  - Warning / Pending / Revision: Amber (`#B45309` / `#FFFBEB`)
  - Danger / Rejected / Disputed / Urgent: Crimson (`#B91C1C` / `#FEF2F2`)
  - Neutral / Draft / Closed: Slate (`#475569` / `#F1F5F9`)

### Typography
- Sans-serif system/Inter (`Inter`, `ui-sans-serif`, `system-ui`) for crisp legibility in tables, technical briefs, and forms.
- Tabular numbers (`tabular-nums`) for compensation, dates, and pagination counts.

### Layout & Responsive Rules
- Max container width `1280px` (`max-w-7xl`) with `16px`–`24px` gutters.
- Responsive breakpoints: Mobile (`< 640px`), Tablet (`640px–1024px`), Desktop (`>= 1024px`).
- Dashboard layouts use a collapsible mobile drawer + fixed desktop sidebar (`240px`) + structured header.
- Tables convert cleanly to horizontal-scroll wrappers or stacked cards on mobile.

### Component Standards
- Every async view implements: **Loading** (skeleton/spinner), **Empty** (clear message + next action CTA), **Error** (actionable retry alert), and **Success** feedback (inline banner or toast).
- All form inputs have explicit `<label>`, `htmlFor`, validation error text (`aria-invalid`, `aria-describedby`), and disabled submitting states.
- All buttons and links are real, functional interactions—zero dead buttons or fake stats.
- Persistent disclaimer footer & development-mode demo banner when `NEXT_PUBLIC_SHOW_DEMO_BANNER=true`.

