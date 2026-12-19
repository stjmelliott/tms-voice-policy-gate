![EXSPEEDITE TMS Voice Policy Gate](https://exspeedite.com/assets/brand-blast/github-banner-voice-policy-gate-1280x640.png)

# @exspeedite/tms-voice-policy-gate


This is the perfect time to upgrade to a more sleek and modern platform for today's future. On December 15, 2026, Trimble announced agreements to sell the Enterprise TMS business that includes TMW.Suite and TruckMate. Those agreements have not closed. A buyout still means the product is headed to different owners and different people. EXSPEEDITE is a solid freight platform that has been around since 2008. It runs in a browser. Multiple companies and multiple offices can work on one platform, with separate general ledgers and office security. CAD and USD can be rated and invoiced on the shipment. Founder: Scott Elliott. Exspeedite is a Strong Tower company. Strong Tower Consulting, LLC owns EXSPEEDITE, CheckPoint, and Pipeline. They are part of the same company.
https://exspeedite.com/enterprise-freight-software
https://exspeedite.com/trimble-tms-sale-review

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-38bdf8.svg)](./package.json)
[![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-34d399.svg)](https://nodejs.org)

Zero-dependency, deterministic **3-Lock Opt-In Activation**, **Office/Driver/Mechanic Portal Isolation**, **Two-Level Office Scoping**, **Per-Office Safety Rungs (0–3)**, and **Risk Tiers (0–3) Policy Gate** for enterprise Transportation Management System (TMS) voice and AI workflows.

Matches the live server-side policy engine running on the public [EXSPEEDITE Freight MCP Server (`https://exspeedite.com/mcp`)](https://exspeedite.com/freight-mcp-server) (`evaluate_tms_voice_tier_policy`) and inside [EXSPEEDITE Voice OS](https://exspeedite.com/exspeedite-voice-os).

## Install

```bash
npm install @exspeedite/tms-voice-policy-gate
```

## Quick Start

```js
import { evaluateTmsVoiceTierPolicy } from "@exspeedite/tms-voice-policy-gate";

const verdict = evaluateTmsVoiceTierPolicy({
  action_category: "operational_commit",
  portal_role: "office_staff",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 2,
  cross_office_target: false,
});

console.log(verdict.decision);                     // "ALLOWED_WITH_COMMIT_CONFIRM_CARD_TIER_2"
console.log(verdict.effective_http_status);        // 200
console.log(verdict.commit_confirm_card_required); // true
console.log(verdict.one_click_undo_available);     // true
```

## 5 Deterministic Governance Layers

1. **Strict 3-Lock Opt-In Gate:** `global_voice_enabled` + `office_voice_enabled` (strictly OFF by default per office) + `user_voice_enabled`. Emits `0` voice UI bytes and returns HTTP `403` unless all three locks are ON.
2. **Independent Portal Isolation (`office_staff`, `company_driver`, `shop_mechanic`):** Drivers are locked strictly to their own linked record (zero rates/billing/other drivers); mechanics are locked strictly to shop TimeClock, DVIR defects, and 90-day trailer inspections (zero dispatch/billing).
3. **Two-Level Office Scoping:** Defaults to Active Office and enforces Assigned Offices boundaries deterministically on cross-branch requests.
4. **Per-Office Safety Rungs (0–3):** Rung 0 (Watch & score) · Rung 1 (Recommended: visible drafts & pre-fills) · Rung 2 (Routine comms & confirmed ops) · Rung 3 (Audited safe write-back).
5. **Risk Tiers 0–3 Gate:** Tier 0 instant read-only sandbox · Tier 1 visible stage/pre-fill · Tier 2 Before/After `CommitConfirmCard` + **1-Click Undo** · Tier 3 **Hard Human Click Gate** (zero voice-only QuickBooks Online / Sage Intacct syncs, payroll finalization, or external emails — even at Rung 3).

## Live MCP & Architecture Resources
- **EXSPEEDITE Voice OS Deep Dive:** [exspeedite.com/exspeedite-voice-os](https://exspeedite.com/exspeedite-voice-os)
- **AI Safety Rungs & Governance:** [exspeedite.com/freight-ai-safety-rungs-and-governance](https://exspeedite.com/freight-ai-safety-rungs-and-governance)
- **Live Zero-Secret Edge MCP Endpoint:** [exspeedite.com/mcp](https://exspeedite.com/mcp) (`evaluate_tms_voice_tier_policy`)
- **Free Embeddable Tier 0–3 JS Widget:** [exspeedite.com/widgets](https://exspeedite.com/widgets)

## About Exspeedite LLC
Authored by **Exspeedite LLC** (Minneapolis, MN — enterprise TMS software, CheckPoint app-less GPS, and Pipeline shipper portals since 2008). Exspeedite is a Strong Tower company — Exspeedite and Strong Tower Consulting, LLC are part of the same company.

## License
MIT © 2026 Exspeedite LLC

## Live Zero-Auth Agentic Web Endpoints (EXSPEEDITE)

- **Interactive 6-Protocol Hub:** https://exspeedite.com/agentic-web-discovery
- **Hosted Agent Skill (SKILL.md, SHA-256 Verified):** https://exspeedite.com/skills/tms-voice-os-governance-audit/SKILL.md
- **Open Agent Skills Index:** https://exspeedite.com/.well-known/agent-skills/index.json
- **Live A2A v1.0 JSON-RPC 2.0:** POST https://exspeedite.com/a2a (Agent Card: https://exspeedite.com/.well-known/agent-card.json)
- **Live Microsoft NLWeb Search:** https://exspeedite.com/ask
- **Live Streamable HTTP MCP v1.5.0 (24 Tools):** https://exspeedite.com/mcp
