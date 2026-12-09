// ============================================================
// node: "Finalize Run" (Code) — Mode: Run Once for All Items
// Runs after all payslips are emailed. Output maps onto Run_Log
// columns; the next node updates the row matching run_id.
// ============================================================
const c = $('Calculate Payroll').first().json;
const sent = $('Email Payslip').all().length;
return [{
  json: {
    run_id: c.run_id,
    status: 'Approved - Payslips Sent',
    decision_at: new Date().toISOString(),
    notes: `${sent} payslips emailed; ${c.on_hold} on hold; ${c.exceptions} exceptions logged`,
  },
}];
