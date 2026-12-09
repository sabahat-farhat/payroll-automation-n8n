// ============================================================
// Workflow: "Mock Attendance API"  — node: "Attendance Data" (Code)
// Mode: Run Once for All Items
// Pretends to be an external attendance tool (Tool A).
// Note the realistic mess: IDs look like "EMP-001" here but "EMP001"
// in the Employees sheet, one ID is lowercase, EMP009 is missing,
// EMP011 doesn't exist in HR, and emp-010's days don't add up.
// ============================================================
const month = ($input.first().json.query || {}).month || '2026-11';

const data = {
  source: 'AttendancePro (mock)',
  month: '2026-11',
  working_days: 21,
  records: [
    { employee_code: 'EMP-001', days_present: 21, paid_leave: 0, unpaid_leave: 0, late_arrivals: 1 },
    { employee_code: 'EMP-002', days_present: 18, paid_leave: 0, unpaid_leave: 3, late_arrivals: 0 },
    { employee_code: 'EMP-003', days_present: 20, paid_leave: 1, unpaid_leave: 0, late_arrivals: 4 },
    { employee_code: 'EMP-004', days_present: 21, paid_leave: 0, unpaid_leave: 0, late_arrivals: 0 },
    { employee_code: 'EMP-005', days_present: 19, paid_leave: 2, unpaid_leave: 0, late_arrivals: 2 },
    { employee_code: 'EMP-006', days_present: 21, paid_leave: 0, unpaid_leave: 0, late_arrivals: 7 },
    { employee_code: 'EMP-007', days_present: 17, paid_leave: 2, unpaid_leave: 2, late_arrivals: 0 },
    { employee_code: 'EMP-008', days_present: 20, paid_leave: 0, unpaid_leave: 1, late_arrivals: 3 },
    { employee_code: 'emp-010', days_present: 23, paid_leave: 1, unpaid_leave: 0, late_arrivals: 0 },
    { employee_code: 'EMP-011', days_present: 15, paid_leave: 0, unpaid_leave: 0, late_arrivals: 1 },
  ],
};

if (month !== data.month) {
  return [{ json: { source: data.source, month, working_days: null, records: [], error: `No attendance data for ${month}` } }];
}
return [{ json: data }];
