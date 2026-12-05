# Machinery Knowledge Hub Content Verification & Non-Fabrication Policy

## 1. Strict Source & Verification Rules

1. **No Fabricated Manufacturers or Models**: When specific OEM equipment series, maker names, dimensional tolerances, clearances, or service hour intervals are not backed by verified official documentation, `manufacturerId` and `modelSummary` remain unset and the UI displays **"Not yet verified"**.
2. **Educational vs. Official Operating Distinction**: Platform knowledge sections explicitly mark `isGeneralEducational: true` and carry engineering/safety disclaimers clarifying that platform content is educational only and never replaces manufacturer OEM manuals, STCW certification, or classification society inspections.
3. **External Resource Verification**: Submitted external manuals, standards, brochures, or handbooks always enter as `VerificationStatus.PENDING` and `MachineryKnowledgeStatus.UNDER_REVIEW` and appear publicly only after administrator verification (`PATCH /api/v1/machinery/admin/resources/:id/verify`).
4. **Bulk Metadata Governance**: Bulk metadata imports create `DRAFT` shells with explicit `missingFieldsNotes` indicating required technical sections, component tables, or verified source documents before publication review.

## 2. Initial Seeded Coverage (5 Categories, 37 Machinery Profiles)

Seeded idempotently by `packages/database/prisma/machinery-seed.ts` (`pnpm db:seed`):

- **Category A — Marine Propulsion and Engine Systems** (8 items):
  - Main Marine Diesel Engines (`PUBLISHED`)
  - Auxiliary Engines (`PUBLISHED`)
  - Marine Diesel Generators (`PUBLISHED`)
  - Turbochargers (`PUBLISHED`)
  - Fuel Injection Systems (`UNDER_REVIEW`)
  - Engine Cooling Systems (`DRAFT`)
  - Two-Stroke Crosshead Uniflow Marine Diesel Engine (`PUBLISHED` — detailed crosshead kinematics, stuffing box, uniflow exhaust valve, cold corrosion & scavenge fire diagnostics)
  - Controllable Pitch Propeller (CPP) & Stern Tube Seal Assembly (`PUBLISHED` — OD-box hydraulics, combinator curves, stern tube seal header balance)
- **Category B — Marine Auxiliary Machinery** (8 items):
  - Air Compressors (`PUBLISHED`)
  - Refrigeration and Air-Conditioning Systems (`DRAFT`)
  - Centrifugal Pumps (`PUBLISHED`)
  - Hydraulic Power Units (`PUBLISHED`)
  - Oil and Fuel Separators (`UNDER_REVIEW`)
  - Marine Boilers (`PUBLISHED`)
  - Two-Stage 30-Bar Water-Cooled Starting Air Compressor (`PUBLISHED` — stepped pistons, concentric valves, intercooler/aftercooler moisture drain safety)
  - Self-Cleaning Disc-Stack Centrifugal Fuel Oil Purifier (`PUBLISHED` — conical disc stack, gravity disc interface, sliding-bowl desludging, paring disc)
- **Category C — Deck and Cargo-Handling Machinery** (7 items):
  - Hydraulic Deck Cranes (`PUBLISHED`)
  - Mooring Winches (`PUBLISHED`)
  - Windlasses (`UNDER_REVIEW`)
  - Cargo Pumps (`DRAFT`)
  - Shipboard Lifting Equipment (`DRAFT`)
  - Electro-Hydraulic Luffing & Slewing Deck Cargo Crane (`PUBLISHED` — axial piston swashplate pumps, counterbalance valves, LMI & fail-safe disc brake)
  - Combined Hydraulic Anchor Windlass & Constant-Tension Mooring Winch (`PUBLISHED` — gypsy clutch, band brake lining, guillotine chain stopper load transfer)
- **Category D — Marine Safety and Environmental Machinery** (7 items):
  - Ballast Water Treatment Systems (`DRAFT`)
  - Oily Water Separators (`UNDER_REVIEW`)
  - Sewage Treatment Plants (`DRAFT`)
  - Marine Fire-Fighting Systems (`PUBLISHED`)
  - Marine Incinerators (`DRAFT`)
  - Electro-Hydraulic Four-Ram / Rotary-Vane Steering Gear System (`PUBLISHED` — SOLAS redundant power packs, hunting gear nulling, bypass isolating valves)
  - 15-ppm Coalescing Bilge Oily Water Separator (OWS) (`PUBLISHED` — helical low-shear feed, oleophilic coalescer, 15-ppm optical OCM & 3-way valve)
- **Category E — Port, Shipyard, and Industrial Machinery** (7 items):
  - Port Cranes and Material-Handling Machinery (`PUBLISHED`)
  - Tug and Service Craft Propulsion Support Equipment (`DRAFT`)
  - Industrial Pumps and Compressor Stations (`DRAFT`)
  - Dockyard Compressors (`DRAFT`)
  - Marine Workshop Equipment (`DRAFT`)
  - Dry-Dock Dewatering Vertical Mixed-Flow Turbine Pump Station (`PUBLISHED` — anti-vortex intake baffles, cutless-rubber bearings, NPSH stripping handoff)
  - Ship-to-Shore (STS) Container Gantry Drive & Spreader Hydraulic System (`PUBLISHED` — regenerative vector drives, storm rail clamps, 4-corner twistlock landing interlocks)

Seed totals cover **5 Categories (`A`–`E`)**, **37 Machinery Profiles (`25 PUBLISHED`, `12` in `DRAFT`/`UNDER_REVIEW` editorial queue with `missingFieldsNotes`)**, **3 verified `TechnicalLiaison` specialists**, and **6 sample `TechnicalAssistanceRequest`s**.

