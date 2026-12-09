// ============================================================
// node: "Prepare Payslips" (Code) — Mode: Run Once for All Items
// One item per employee who is "Ready". Values are pre-formatted
// for the Google Docs template placeholders like [[NET_PAY]].
// ============================================================
const c = $('Calculate Payroll').first().json;
const fmt = n => 'PKR ' + Math.round(Number(n) || 0).toLocaleString('en-US');
const [y, m] = c.month.split('-').map(Number);
const monthLabel = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

return c.payroll_rows
  .filter(p => p.status === 'Ready')
  .map(p => ({
    json: {
      emp_id: p.emp_id,
      email: p.email,
      file_name: `Payslip - ${p.name} - ${monthLabel}`,
      NAME: p.name,
      EMP_ID: p.emp_id,
      DEPARTMENT: p.department,
      MONTH: monthLabel,
      BASE: fmt(p.base_salary),
      UNPAID: `- ${fmt(p.unpaid_deduction)} (${p.unpaid_leave} unpaid day${p.unpaid_leave === 1 ? '' : 's'})`,
      LATE: `- ${fmt(p.late_deduction)} (${p.late_count} late arrival${p.late_count === 1 ? '' : 's'})`,
      COMMISSION: `+ ${fmt(p.commission)}`,
      NET_PAY: fmt(p.net_pay),
      RUN_ID: c.run_id,
    },
  }));
