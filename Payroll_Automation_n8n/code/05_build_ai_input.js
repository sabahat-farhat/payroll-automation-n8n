// ============================================================
// node: "Build AI Input" (Code) — Mode: Run Once for All Items
// Prepares the facts + prompt for the AI. The AI only EXPLAINS
// numbers we already calculated; it never calculates anything.
// ============================================================
const c = $('Calculate Payroll').first().json;
const cfg = $('Config').first().json;
const fmt = n => 'PKR ' + Math.round(Number(n) || 0).toLocaleString('en-US');

const ready = c.payroll_rows.filter(p => p.status === 'Ready');
const facts = {
  month: c.month,
  run_id: c.run_id,
  employees_total: c.employees_total,
  ready_for_payment: c.payroll_ready,
  on_hold: c.on_hold,
  total_net_pay: fmt(c.total_net_pay),
  employees: ready.map(p => ({
    name: p.name, department: p.department,
    net_pay: fmt(p.net_pay), last_month: p.prev_net_pay === '' ? 'n/a' : fmt(p.prev_net_pay),
    change_pct: p.change_pct === '' ? 'n/a' : `${p.change_pct}%`,
    commission: fmt(p.commission), unpaid_leave_days: p.unpaid_leave,
    unpaid_deduction: fmt(p.unpaid_deduction), late_arrivals: p.late_count, late_deduction: fmt(p.late_deduction),
  })),
  held: c.payroll_rows.filter(p => p.status !== 'Ready').map(p => ({ name: p.name, reason: p.note })),
  exceptions: c.exception_list.map(e => `${e.source} | ${e.reference} | ${e.issue}`),
};

const prompt = `You are a careful payroll assistant writing an approval summary for the Finance Head.

RULES:
- Use ONLY the facts in the JSON below. Do NOT calculate, estimate or invent any number.
- Plain text only. No markdown, no asterisks. Use "- " for bullet points.
- Maximum 180 words.

FORMAT:
OVERVIEW: one sentence with the month, total net pay, how many are ready and how many are on hold.
NOTABLE CHANGES: employees whose change_pct is 20% or more (up or down) and the reason (commission, unpaid leave or late deductions). Say "None" if there are none.
ON HOLD / ISSUES: each held employee and each exception in one short line, with the action Finance should take.
RECOMMENDATION: one line, e.g. "Safe to approve the X ready payslips; resolve the held items separately."

FACTS (JSON):
${JSON.stringify(facts, null, 2)}`;

return [{ json: { prompt, run_id: c.run_id, month: c.month, sheet_url: cfg.payroll_sheet_url } }];
