// ============================================================
// node: "Exception Rows" (Code) — Mode: Run Once for All Items
// One item per exception. If there are none, writes a single
// "No exceptions" row so the audit trail shows the check ran.
// ============================================================
const { run_id, month, exception_list } = $('Calculate Payroll').first().json;
if (!exception_list.length) {
  return [{ json: { run_id, month, source: '-', reference: '-', issue: 'No exceptions this run', severity: 'Info', logged_at: new Date().toISOString() } }];
}
return exception_list.map(e => ({ json: e }));
