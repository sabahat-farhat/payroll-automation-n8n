// ============================================================
// Workflow: "Payroll Prep" — node: "Duplicate Guard" (Code)
// Mode: Run Once for All Items
// Input: rows from "Read Run Log" (that node must have
// Settings → "Always Output Data" ON, or an empty sheet stops the flow).
// Stops payroll being processed twice for the same month.
// ============================================================
const cfg = $('Config').first().json;
const month = String(cfg.month).trim();

const rows = $input.all().map(i => i.json).filter(r => r.run_id);
const BLOCKING = ['Pending Approval', 'Approved - Payslips Sent'];
const blocking = rows.filter(r =>
  String(r.month).trim() === month && BLOCKING.includes(String(r.status).trim())
);

const now = new Date();
return [{
  json: {
    proceed: blocking.length === 0,
    blocked_by: blocking.map(r => `${r.run_id} (${r.status})`).join(', '),
    run_id: `PR-${month}-${String(now.getTime()).slice(-6)}`,
    month,
    started_at: now.toISOString(),
  },
}];
