/**
 * @exspeedite/tms-voice-policy-gate v1.0.0
 * Deterministic 3-Lock Opt-In Activation, Office/Driver/Mechanic Portal Isolation,
 * Two-Level Office Scoping, Per-Office Safety Rungs (0-3), and Risk Tiers (0-3) Policy Gate.
 * Zero external dependencies. Matches EXSPEEDITE live MCP tool `evaluate_tms_voice_tier_policy`.
 * Homepage: https://exspeedite.com/exspeedite-voice-os
 * License: MIT
 */

export const VOICE_TIER_MAP = Object.freeze({
  read_filter_navigate: Object.freeze({
    tier: 0,
    tier_label: "Tier 0 — Read / Filter / Navigate",
    min_rung_required: 0,
    execution_mode: "INSTANT_READ_ONLY_SANDBOX",
    commit_confirm_card_required: false,
    one_click_undo_available: false,
    hard_human_click_gate_required: false,
    examples: "Unassigned queue lookup, office summary, live HOS clocks, lane history, WebMCP DataTables grid filters.",
  }),
  stage_draft_prefill: Object.freeze({
    tier: 1,
    tier_label: "Tier 1 — Stage / Draft / Pre-Fill",
    min_rung_required: 1,
    execution_mode: "VISIBLE_STAGE_OR_PREFILL_NO_AUTO_SUBMIT",
    commit_confirm_card_required: false,
    one_click_undo_available: false,
    hard_human_click_gate_required: false,
    examples: "Draft shipper spot quote replies, 1-Click Detention Proof Packets, visible WebMCP form pre-fills, OS&D draft pre-fill.",
  }),
  operational_commit: Object.freeze({
    tier: 2,
    tier_label: "Tier 2 — Operational Commit",
    min_rung_required: 2,
    execution_mode: "COMMIT_CONFIRM_CARD_WITH_1_CLICK_UNDO",
    commit_confirm_card_required: true,
    one_click_undo_available: true,
    hard_human_click_gate_required: false,
    examples: "Check calls, stop appointments, carrier/driver assignment, shipment creation, electronic DVIR defect logging.",
  }),
  financial_external_admin: Object.freeze({
    tier: 3,
    tier_label: "Tier 3 — Financial / External Email / Admin",
    min_rung_required: 3,
    execution_mode: "HARD_HUMAN_CLICK_GATE_ONLY",
    commit_confirm_card_required: false,
    one_click_undo_available: false,
    hard_human_click_gate_required: true,
    examples: "Billing approval, QuickBooks Online / Sage Intacct sync, payroll finalization, external email sends, deletes, user/settings admin.",
  }),
});

export const SAFETY_RUNG_LABELS = Object.freeze({
  0: "Rung 0 — Watch & Score Only",
  1: "Rung 1 — Recommended: Draft Emails & Packets for Human Approval",
  2: "Rung 2 — Routine Status Comms & Confirmed Operational Updates",
  3: "Rung 3 — Audited Safe Write-Back (Tier 3 Financial/External/Admin Still Hard Human Click Only)",
});

export const PORTAL_POLICY_PROFILES = Object.freeze({
  office_staff: Object.freeze({
    portal_scope: "Office Staff Workspace (836+ WebMCP TMS screens bounded by Active Office, Assigned Offices, and RBAC user groups)",
    allowed_workflows: Object.freeze([
      "Dispatch board filtering, HOS checks, and quiet-board exception triage",
      "Staging drafts, spot quotes, and visible WebMCP form pre-fill",
      "Confirmed operational commits (with Before/After CommitConfirmCard + 1-Click Undo)",
    ]),
    blocked_domains: Object.freeze([
      "Unassigned branch offices outside user Assigned Offices",
      "Driver SSN/DOB PII in Make-a-Report AI queries",
      "Voice-only Tier 3 accounting posts, payroll finalization, external emails, or admin changes",
    ]),
    disallowed_requested_domains: new Set(),
  }),
  company_driver: Object.freeze({
    portal_scope: "Driver Portal (strictly locked to the authenticated driver's own linked driver record)",
    allowed_workflows: Object.freeze([
      "Ask next pickup/delivery appointment and PO numbers",
      "Report arrival, departure, detention, or updated ETA hands-free in-cab",
      "Verify scale ticket and POD image upload status",
    ]),
    blocked_domains: Object.freeze([
      "Customer billing, invoice totals, and freight rates",
      "Carrier buy rates and load margins",
      "Other drivers' loads, pay, or records",
      "Brokerage dispatch board and admin settings",
    ]),
    disallowed_requested_domains: new Set([
      "billing_rates_accounting",
      "other_driver_records",
      "dispatch_operations",
      "admin_settings",
      "shop_mechanic_workflow",
    ]),
  }),
  shop_mechanic: Object.freeze({
    portal_scope: "Mechanic Portal (strictly locked to shop maintenance and TimeClock workflows)",
    allowed_workflows: Object.freeze([
      "Hands-free Shop Mechanics TimeClock work-order punch in/out",
      "Read open 49 CFR 396.11 electronic DVIR defects",
      "Log 90-day periodic trailer inspections and repair work-order updates",
    ]),
    blocked_domains: Object.freeze([
      "Freight dispatch board and carrier/driver load assignments",
      "Customer billing, rating tariffs, and invoicing",
      "Driver settlements, payroll, and brokerage CRM",
      "Accounting ERP sync and admin settings",
    ]),
    disallowed_requested_domains: new Set([
      "dispatch_operations",
      "billing_rates_accounting",
      "other_driver_records",
      "admin_settings",
      "own_driver_workflow",
    ]),
  }),
});

function asFiniteNumber(val, name) {
  const num = Number(val);
  if (val === null || val === "" || !Number.isFinite(num)) {
    throw new TypeError(`${name} must be a finite number.`);
  }
  return num;
}

/**
 * Evaluate deterministic server-side TMS Voice OS & AI governance policy.
 *
 * @param {object} args
 * @param {"read_filter_navigate"|"stage_draft_prefill"|"operational_commit"|"financial_external_admin"} args.action_category
 * @param {"office_staff"|"company_driver"|"shop_mechanic"} args.portal_role
 * @param {boolean} args.global_voice_enabled
 * @param {boolean} args.office_voice_enabled
 * @param {boolean} args.user_voice_enabled
 * @param {0|1|2|3} args.office_safety_rung
 * @param {boolean} [args.cross_office_target=false]
 * @param {boolean} [args.assigned_to_target_office=true]
 * @param {string|null} [args.requested_domain=null]
 * @returns {object} Deterministic policy evaluation including effective_http_status, decision, and required UI gates.
 */
export function evaluateTmsVoiceTierPolicy(args = {}) {
  const actionCategory = String(args.action_category || "").trim();
  const portalRole = String(args.portal_role || "").trim();
  const tierSpec = VOICE_TIER_MAP[actionCategory];
  const portalProfile = PORTAL_POLICY_PROFILES[portalRole];

  if (!tierSpec) {
    throw new Error(
      "action_category must be one of: read_filter_navigate, stage_draft_prefill, operational_commit, financial_external_admin."
    );
  }
  if (!portalProfile) {
    throw new Error("portal_role must be one of: office_staff, company_driver, shop_mechanic.");
  }
  if (
    typeof args.global_voice_enabled !== "boolean" ||
    typeof args.office_voice_enabled !== "boolean" ||
    typeof args.user_voice_enabled !== "boolean"
  ) {
    throw new TypeError("global_voice_enabled, office_voice_enabled, and user_voice_enabled must be booleans.");
  }

  const officeSafetyRung = asFiniteNumber(args.office_safety_rung, "office_safety_rung");
  if (!Number.isInteger(officeSafetyRung) || officeSafetyRung < 0 || officeSafetyRung > 3) {
    throw new RangeError("office_safety_rung must be an integer between 0 and 3.");
  }

  const crossOfficeTarget = args.cross_office_target === undefined ? false : Boolean(args.cross_office_target);
  const assignedToTargetOffice =
    args.assigned_to_target_office === undefined ? true : Boolean(args.assigned_to_target_office);
  const requestedDomain = args.requested_domain ? String(args.requested_domain).trim() : null;

  // 1. Strict 3-Lock Opt-In Check
  const failedLocks = [];
  if (!args.global_voice_enabled) failedLocks.push("global_voice_enabled");
  if (!args.office_voice_enabled) failedLocks.push("office_voice_enabled");
  if (!args.user_voice_enabled) failedLocks.push("user_voice_enabled");
  const threeLocksPassed = failedLocks.length === 0;

  // 2. Portal Isolation Check
  let portalPassed = true;
  let portalViolation = null;
  if (portalRole !== "office_staff" && actionCategory === "financial_external_admin") {
    portalPassed = false;
    portalViolation = `${portalRole} portal strictly blocks financial, billing, external email, and administrative actions.`;
  } else if (requestedDomain && portalProfile.disallowed_requested_domains.has(requestedDomain)) {
    portalPassed = false;
    portalViolation = `${portalRole} portal strictly isolates workspace and denies access to '${requestedDomain}'.`;
  }

  // 3. Two-Level Office Scoping Check
  let officeScopePassed = true;
  let officeScopeMode = "ACTIVE_OFFICE_DEFAULT";
  let officeScopeViolation = null;
  if (crossOfficeTarget) {
    if (portalRole !== "office_staff") {
      officeScopePassed = false;
      officeScopeMode = "PORTAL_LOCKED_NO_CROSS_OFFICE";
      officeScopeViolation = `${portalRole} is strictly locked to its own linked portal scope and cannot target another branch office.`;
    } else if (!assignedToTargetOffice) {
      officeScopePassed = false;
      officeScopeMode = "UNASSIGNED_OFFICE_DENIED";
      officeScopeViolation =
        "Server-side Two-Level Office Scoping denied cross-office action because target branch is outside the user's Assigned Offices.";
    } else {
      officeScopeMode = "ASSIGNED_OFFICE_AUTHORIZED";
    }
  }

  // 4. Safety Rung Compliance
  const rungCompliant = officeSafetyRung >= tierSpec.min_rung_required;
  const rungViolation = rungCompliant
    ? null
    : `Office Safety Rung ${officeSafetyRung} (${SAFETY_RUNG_LABELS[officeSafetyRung]}) blocks ${tierSpec.tier_label} (requires Rung >= ${tierSpec.min_rung_required}).`;

  // 5. Final Policy Verdict
  let decision;
  let effectiveHttpStatus;
  let voiceExecutionAllowed = false;
  let policyVerdict;

  if (!threeLocksPassed) {
    decision = "DENIED_THREE_LOCK_OFF";
    effectiveHttpStatus = 403;
    policyVerdict = `HTTP 403 / 0 voice UI bytes emitted: EXSPEEDITE Voice OS is strictly OFF because lock(s) [${failedLocks.join(", ")}] are disabled. All three locks (Global + Per-Office + Per-User Voice Access) must be ON.`;
  } else if (!portalPassed) {
    decision = "DENIED_PORTAL_ISOLATION";
    effectiveHttpStatus = 403;
    policyVerdict = `HTTP 403: Denied by ${portalRole} portal isolation. ${portalViolation}`;
  } else if (!officeScopePassed) {
    decision = "DENIED_CROSS_OFFICE_BOUNDARY";
    effectiveHttpStatus = 403;
    policyVerdict = `HTTP 403: Denied by server-side Two-Level Office Scoping. ${officeScopeViolation}`;
  } else if (tierSpec.tier === 3) {
    decision = "HARD_HUMAN_CLICK_GATE_REQUIRED_TIER_3";
    effectiveHttpStatus = 403;
    policyVerdict =
      "BLOCKED FOR VOICE-ONLY EXECUTION (Hard Human Click Gate Required): Tier 3 financial, accounting sync (QuickBooks Online / Sage Intacct), payroll finalization, external email, delete, and admin actions can never execute silently via voice — even at Safety Rung 3. Voice may explain or navigate, but an authenticated human must click Confirm in the TMS UI.";
  } else if (!rungCompliant) {
    decision = "DENIED_SAFETY_RUNG_CEILING";
    effectiveHttpStatus = 403;
    policyVerdict = `HTTP 403: Denied by Per-Office AI Safety Rung ceiling. ${rungViolation}`;
  } else if (tierSpec.tier === 0) {
    decision = "ALLOWED_INSTANT_TIER_0";
    effectiveHttpStatus = 200;
    voiceExecutionAllowed = true;
    policyVerdict = `HTTP 200 ALLOWED (Tier 0 Instant Read/Filter/Navigate): All 3 locks ON, ${portalRole} portal scope verified, ${officeScopeMode} verified, Safety Rung ${officeSafetyRung} compliant. Executes immediately inside read-only Code Mode MCP Sandbox / WebMCP UI.`;
  } else if (tierSpec.tier === 1) {
    decision = "ALLOWED_STAGED_DRAFT_TIER_1";
    effectiveHttpStatus = 200;
    voiceExecutionAllowed = true;
    policyVerdict = `HTTP 200 ALLOWED (Tier 1 Visible Stage/Draft/Pre-Fill): All 3 locks ON, ${portalRole} portal scope verified, ${officeScopeMode} verified, Safety Rung ${officeSafetyRung} compliant. Auto-stages draft or pre-fills WebMCP form visibly for human review (zero silent auto-submit).`;
  } else {
    decision = "ALLOWED_WITH_COMMIT_CONFIRM_CARD_TIER_2";
    effectiveHttpStatus = 200;
    voiceExecutionAllowed = true;
    policyVerdict = `HTTP 200 ALLOWED WITH CONFIRMATION CARD (Tier 2 Operational Commit): All 3 locks ON, ${portalRole} portal scope verified, ${officeScopeMode} verified, Safety Rung ${officeSafetyRung} compliant. Must present Before/After CommitConfirmCard for explicit user confirmation and provide 1-Click Undo.`;
  }

  return {
    tool: "evaluate_tms_voice_tier_policy",
    inputs: {
      action_category: actionCategory,
      portal_role: portalRole,
      global_voice_enabled: args.global_voice_enabled,
      office_voice_enabled: args.office_voice_enabled,
      user_voice_enabled: args.user_voice_enabled,
      office_safety_rung: officeSafetyRung,
      cross_office_target: crossOfficeTarget,
      assigned_to_target_office: assignedToTargetOffice,
      requested_domain: requestedDomain,
    },
    three_lock_gate: {
      passed: threeLocksPassed,
      http_status: threeLocksPassed ? 200 : 403,
      voice_ui_bytes_emitted: threeLocksPassed ? "mounted_on_opt_in" : 0,
      voice_ui_mounted: threeLocksPassed,
      failed_locks: failedLocks,
    },
    portal_isolation: {
      passed: portalPassed,
      portal_role: portalRole,
      portal_scope: portalProfile.portal_scope,
      allowed_workflows: [...portalProfile.allowed_workflows],
      blocked_domains: [...portalProfile.blocked_domains],
      violation_reason: portalViolation,
    },
    two_level_office_scope: {
      passed: officeScopePassed,
      scope_mode: officeScopeMode,
      cross_office_target: crossOfficeTarget,
      assigned_to_target_office: assignedToTargetOffice,
      violation_reason: officeScopeViolation,
    },
    risk_tier: {
      tier: tierSpec.tier,
      tier_label: tierSpec.tier_label,
      execution_mode: tierSpec.execution_mode,
      examples: tierSpec.examples,
    },
    safety_rung_compliance: {
      passed: rungCompliant,
      office_safety_rung: officeSafetyRung,
      rung_label: SAFETY_RUNG_LABELS[officeSafetyRung],
      min_rung_required: tierSpec.min_rung_required,
      violation_reason: rungViolation,
    },
    commit_confirm_card_required: tierSpec.commit_confirm_card_required,
    one_click_undo_available: tierSpec.one_click_undo_available,
    hard_human_click_gate_required: tierSpec.hard_human_click_gate_required,
    voice_execution_allowed: voiceExecutionAllowed,
    effective_http_status: effectiveHttpStatus,
    decision,
    policy_verdict: policyVerdict,
    sandbox_guarantee:
      "EXSPEEDITE Voice OS executes via Code Mode MCP read-only memory sandbox over vetted TMS getters and browser-native WebMCP (navigator.modelContext) across 836+ screens — zero raw SQL writes, zero file edits.",
    reference_urls: [
      "https://exspeedite.com/exspeedite-voice-os",
      "https://exspeedite.com/freight-ai-safety-rungs-and-governance",
      "https://exspeedite.com/mcp",
    ],
  };
}

export default evaluateTmsVoiceTierPolicy;
