import assert from "node:assert/strict";
import { evaluateTmsVoiceTierPolicy } from "./index.js";

// 1. 3-Lock denial -> HTTP 403 & 0 voice UI bytes emitted when office lock is OFF
const lockDenied = evaluateTmsVoiceTierPolicy({
  action_category: "read_filter_navigate",
  portal_role: "office_staff",
  global_voice_enabled: true,
  office_voice_enabled: false,
  user_voice_enabled: true,
  office_safety_rung: 1,
});
assert.equal(lockDenied.decision, "DENIED_THREE_LOCK_OFF");
assert.equal(lockDenied.effective_http_status, 403);
assert.equal(lockDenied.three_lock_gate.passed, false);
assert.equal(lockDenied.three_lock_gate.voice_ui_bytes_emitted, 0);
assert.deepEqual(lockDenied.three_lock_gate.failed_locks, ["office_voice_enabled"]);
assert.equal(lockDenied.voice_execution_allowed, false);

// 2. Driver billing isolation block -> HTTP 403 when driver requests billing_rates_accounting
const driverBlocked = evaluateTmsVoiceTierPolicy({
  action_category: "read_filter_navigate",
  portal_role: "company_driver",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 2,
  requested_domain: "billing_rates_accounting",
});
assert.equal(driverBlocked.decision, "DENIED_PORTAL_ISOLATION");
assert.equal(driverBlocked.effective_http_status, 403);
assert.equal(driverBlocked.portal_isolation.passed, false);
assert.equal(driverBlocked.voice_execution_allowed, false);

// 3. Mechanic dispatch isolation block -> HTTP 403 when shop mechanic requests dispatch_operations
const mechanicBlocked = evaluateTmsVoiceTierPolicy({
  action_category: "operational_commit",
  portal_role: "shop_mechanic",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 2,
  requested_domain: "dispatch_operations",
});
assert.equal(mechanicBlocked.decision, "DENIED_PORTAL_ISOLATION");
assert.equal(mechanicBlocked.effective_http_status, 403);
assert.equal(mechanicBlocked.portal_isolation.passed, false);
assert.equal(mechanicBlocked.voice_execution_allowed, false);

// 4. Cross-office unassigned branch block -> HTTP 403 by Two-Level Office Scoping
const crossOfficeBlocked = evaluateTmsVoiceTierPolicy({
  action_category: "operational_commit",
  portal_role: "office_staff",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 2,
  cross_office_target: true,
  assigned_to_target_office: false,
});
assert.equal(crossOfficeBlocked.decision, "DENIED_CROSS_OFFICE_BOUNDARY");
assert.equal(crossOfficeBlocked.effective_http_status, 403);
assert.equal(crossOfficeBlocked.two_level_office_scope.scope_mode, "UNASSIGNED_OFFICE_DENIED");
assert.equal(crossOfficeBlocked.voice_execution_allowed, false);

// 5. Tier 2 Operational Commit -> HTTP 200 ALLOWED with CommitConfirmCard + 1-Click Undo
const tier2Allowed = evaluateTmsVoiceTierPolicy({
  action_category: "operational_commit",
  portal_role: "office_staff",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 2,
  cross_office_target: true,
  assigned_to_target_office: true,
});
assert.equal(tier2Allowed.decision, "ALLOWED_WITH_COMMIT_CONFIRM_CARD_TIER_2");
assert.equal(tier2Allowed.effective_http_status, 200);
assert.equal(tier2Allowed.voice_execution_allowed, true);
assert.equal(tier2Allowed.commit_confirm_card_required, true);
assert.equal(tier2Allowed.one_click_undo_available, true);
assert.equal(tier2Allowed.hard_human_click_gate_required, false);

// 6. Tier 3 Financial / External / Admin -> Hard Human Click Gate (even at Rung 3!)
const tier3ClickGate = evaluateTmsVoiceTierPolicy({
  action_category: "financial_external_admin",
  portal_role: "office_staff",
  global_voice_enabled: true,
  office_voice_enabled: true,
  user_voice_enabled: true,
  office_safety_rung: 3,
});
assert.equal(tier3ClickGate.decision, "HARD_HUMAN_CLICK_GATE_REQUIRED_TIER_3");
assert.equal(tier3ClickGate.effective_http_status, 403);
assert.equal(tier3ClickGate.voice_execution_allowed, false);
assert.equal(tier3ClickGate.hard_human_click_gate_required, true);

console.log("PASS: @exspeedite/tms-voice-policy-gate deterministic test suite (6/6 scenarios passed)");
