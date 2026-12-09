// ============================================================
// Workflow: "Payroll Prep" — node: "Calculate Payroll" (Code)
// Mode: Run Once for All Items
// Merges Employees (Sheets) + Attendance (API) + Deals (CRM sheet)
// + last month's history, validates everything, and calculates pay.
// All money math happens HERE in plain code — never in the AI.
// ============================================================
const cfg   = $('Config').first().json;
const guard = $('Duplicate Guard').first().json;
const MONTH = String(cfg.month).trim();            // e.g. "2026-11"
const RUN_ID = guard.run_id;
const NOW = new Date().toISOString();

// ---------- helpers ----------
const normId    = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');   // "emp-001" -> "EMP001"
const normEmail = v => String(v ?? '').trim().toLowerCase();
const num = v => {
  if (v === null || v === undefined || v === '') return NaN;
  if (typeof v === 'number') return v;
  const s = String(v).replace(/,|\s|PKR|Rs\.?/gi, '');
  return s.endsWith('%') ? parseFloat(s) / 100 : parseFloat(s);
};
const monthKey = v => {                              // any date-ish value -> "YYYY-MM"
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') {                       // Google Sheets serial date
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000);
    return d.toISOString().slice(0, 7);
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);     // M/D/YYYY
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}`;
  const d = new Date(s);
  return isNaN(d) ? '' : d.toISOString().slice(0, 7);
};
const prevMonth = ym => {
  const [y, m] = ym.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};
const r0 = n => Math.round(n);

const exceptions = [];
const flag = (source, reference, issue, severity = 'High') =>
  exceptions.push({ run_id: RUN_ID, month: MONTH, source, reference, issue, severity, logged_at: NOW });

// ---------- load inputs ----------
const employees = $('Read Employees').all().map(i => i.json).filter(e => e.emp_id);
const att       = $('Get Attendance').first().json;
const deals     = $('Read Deals').all().map(i => i.json).filter(d => d.deal_id);
const history   = $('Read History').all().map(i => i.json).filter(h => h.emp_id);

if (!employees.length) throw new Error('Employees sheet returned 0 rows — check the sheet/credentials.');
if (!att || !Array.isArray(att.records)) throw new Error('Attendance API returned an unexpected response (no "records" array).');
if (monthKey(att.month) !== MONTH) throw new Error(`Attendance API returned month "${att.month}" but payroll is for ${MONTH}. Stopping.`);

const workingDays = num(att.working_days);
if (!(workingDays > 0)) throw new Error('Attendance API did not return a valid working_days value.');

// ---------- index employees ----------
const empById = new Map(employees.map(e => [normId(e.emp_id), e]));
const empByEmail = new Map(employees.map(e => [normEmail(e.email), e]));

// ---------- attendance ----------
const attById = new Map();
for (const a of att.records) {
  const id = normId(a.employee_code);
  if (attById.has(id)) { flag('Attendance API', a.employee_code, 'Duplicate attendance record — first one used'); continue; }
  attById.set(id, a);
  if (!empById.has(id)) flag('Attendance API', a.employee_code, 'Attendance record for an ID not in the Employees sheet (new joiner or wrong ID?)', 'Medium');
}

// ---------- sales (only Closed Won in this month) ----------
const salesByEmail = new Map();
for (const d of deals) {
  if (String(d.stage).trim().toLowerCase() !== 'closed won') continue;
  if (monthKey(d.close_date) !== MONTH) continue;
  const amount = num(d.amount_pkr);
  if (!(amount > 0)) { flag('Sales CRM', d.deal_id, 'Closed Won deal has no valid amount — excluded from commission'); continue; }
  const email = normEmail(d.owner_email);
  if (!empByEmail.has(email)) { flag('Sales CRM', d.deal_id, `Deal owner ${d.owner_email} not found in Employees — commission not assigned`); continue; }
  salesByEmail.set(email, (salesByEmail.get(email) || 0) + amount);
}

// ---------- last month ----------
const PREV = prevMonth(MONTH);
const prevById = new Map(history.filter(h => monthKey(h.month) === PREV).map(h => [normId(h.emp_id), num(h.net_pay)]));

// ---------- calculate ----------
const payroll = employees.map(e => {
  const id = normId(e.emp_id);
  const a = attById.get(id);
  const base = num(e.base_salary_pkr);
  const rate = num(e.commission_rate) || 0;
  const row = {
    run_id: RUN_ID, month: MONTH, emp_id: e.emp_id, name: e.name, email: e.email, department: e.department,
    base_salary: base, working_days: workingDays,
    days_present: '', paid_leave: '', unpaid_leave: '', late_count: '',
    unpaid_deduction: '', late_deduction: '', sales_closed_pkr: '', commission: '',
    net_pay: '', prev_net_pay: prevById.get(id) ?? '', change_pct: '', status: 'Ready', note: '',
  };
  const hold = note => { row.status = 'On Hold'; row.note = note; flag('Payroll check', e.emp_id, `${e.name}: ${note}`); };

  if (!(base > 0)) { hold('Invalid base salary in Employees sheet'); return row; }
  if (!a) { hold('No attendance record for this month — salary held for review'); return row; }

  const present = num(a.days_present), paid = num(a.paid_leave) || 0, unpaid = num(a.unpaid_leave) || 0, late = num(a.late_arrivals) || 0;
  Object.assign(row, { days_present: present, paid_leave: paid, unpaid_leave: unpaid, late_count: late });

  if ([present, paid, unpaid, late].some(x => isNaN(x) || x < 0)) { hold('Attendance has missing or negative values'); return row; }
  if (present + paid + unpaid > workingDays) { hold(`Attendance days (${present + paid + unpaid}) exceed working days (${workingDays})`); return row; }

  const daily = base / workingDays;
  const unpaidDed = unpaid * daily;
  const lateDed = Math.floor(late / 3) * 0.5 * daily;        // policy: every 3 lates = half-day deduction
  const sales = salesByEmail.get(normEmail(e.email)) || 0;
  const commission = sales * rate;
  const net = base - unpaidDed - lateDed + commission;
  const prev = prevById.get(id);

  Object.assign(row, {
    unpaid_deduction: r0(unpaidDed), late_deduction: r0(lateDed),
    sales_closed_pkr: r0(sales), commission: r0(commission), net_pay: r0(net),
    change_pct: prev > 0 ? Math.round(((net - prev) / prev) * 1000) / 10 : '',
  });
  return row;
});

const ready = payroll.filter(p => p.status === 'Ready');
return [{
  json: {
    // these top-level fields map straight onto the Run_Log columns
    run_id: RUN_ID, month: MONTH, started_at: guard.started_at, status: 'Pending Approval',
    employees_total: payroll.length, payroll_ready: ready.length, on_hold: payroll.length - ready.length,
    exceptions: exceptions.length, total_net_pay: ready.reduce((s, p) => s + p.net_pay, 0),
    decision_at: '', notes: '',
    // the actual data, used by later nodes
    payroll_rows: payroll,
    exception_list: exceptions,
  },
}];
