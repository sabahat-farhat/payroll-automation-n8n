// ============================================================
// node: "Mark Rejected" (Code) — Mode: Run Once for All Items
// Rejected runs don't block a re-run (the guard only blocks
// "Pending Approval" and "Approved - Payslips Sent").
// ============================================================
const c = $('Calculate Payroll').first().json;
return [{
  json: {
    run_id: c.run_id,
    status: 'Rejected',
    decision_at: new Date().toISOString(),
    notes: 'Rejected by approver. Fix the data and run again.',
  },
}];
