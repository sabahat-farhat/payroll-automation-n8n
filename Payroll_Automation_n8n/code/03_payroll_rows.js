// ============================================================
// node: "Payroll Rows" (Code) — Mode: Run Once for All Items
// Turns the payroll array into one item per employee for Google Sheets.
// ============================================================
return $('Calculate Payroll').first().json.payroll_rows.map(r => ({ json: r }));
