# Payroll Prep Automation (n8n + AI + Human Approval)

Automates monthly payroll preparation for a company whose **attendance lives in one tool, sales data in another, and payroll is done by hand in Google Sheets**.

▶️ **Demo video:** ✏️ *your Loom link*

## What it does

1. **Collects data from 3 systems:** attendance (REST API), sales deals (CRM sheet), employee master + payroll history (Google Sheets).
2. **Validates before paying anyone:** normalises inconsistent IDs (`EMP-001` vs `EMP001`) and emails, ignores deals outside the month or not Closed Won, and **holds** employees with missing or impossible attendance instead of guessing.
3. **Calculates pay in deterministic code:** base − unpaid leave − late penalty (every 3 lates = half day) + 3% commission on Closed Won deals.
4. **AI review:** Gemini writes a plain-English summary for Finance (big month-on-month changes, held staff, data issues). **The AI never calculates money.**
5. **Human-in-the-loop:** Finance gets an email with Approve / Disapprove buttons; the workflow waits.
6. **On approval:** generates PDF payslips from a Google Docs template and emails each employee.
7. **Audit & reliability:** Run_Log, Exceptions and Error_Log tabs; duplicate-run guard; retries on API/AI calls; a separate error workflow emails an alert on any failure.

## Architecture

```mermaid
flowchart TD
  T[Schedule / Manual] --> C[Config] --> G{Duplicate guard}
  G -- already processed --> X[Email: blocked]
  G -- ok --> E[Employees - Sheets] --> A[Attendance - API] --> D[Deals - CRM] --> H[History]
  H --> P[Validate + calculate - code]
  P --> L[Write Payroll_Output, Exceptions, Run_Log]
  L --> AI[Gemini summary] --> AP{Finance approves by email?}
  AP -- yes --> S[Payslip PDFs to employees] --> F[Run_Log: Approved]
  AP -- no --> R[Run_Log: Rejected + notify]
  ERR[Error workflow] -.-> M[Email alert + Error_Log]
```

## Results on test data (10 employees, 13 deals)

- 8 payslips generated and emailed; 2 employees correctly held
- 5 data problems caught automatically (unknown employee ID, unknown sales rep, deal with no amount, missing attendance, attendance exceeding working days)
- Flagged a 175% pay increase (commission-driven) for Finance review
- ✏️ Runtime: about __ seconds end-to-end (excluding approval wait), vs an estimated __ hours manually

## Repo structure

```
workflows/    exported n8n workflows (Payroll Prep, Mock Attendance API, Error Handler)
code/         JavaScript used in the Code nodes
mock-data/    Payroll workbook, Sales CRM, payslip template
screenshots/
```

## Run it yourself

1. Self-host n8n (`npm install n8n -g`, then `n8n`).
2. Upload `mock-data/` files to Google Drive and convert them to Google Sheets/Docs.
3. Create Google OAuth2 credentials (Sheets, Gmail, Drive, Docs) and a Gemini API key.
4. Import the 3 workflows, select your credentials, and update the sheet URLs, template ID and email in the `Config` node.
5. Activate `Mock Attendance API`, then run `Payroll Prep`.

## Design decisions

- **AI explains, code calculates.** LLM output is never used for any figure.
- **Hold, don't guess.** Bad data stops that employee's payslip and creates an exception.
- **Idempotent by month.** A month can't be paid twice.
- **Everything is logged** so Finance can audit every run.

## What I'd add next

- Connect real attendance/CRM APIs (e.g. HubSpot) instead of mocks
- Error workflow automatically marks crashed runs as `Failed`
- Per-role variance thresholds and Slack approvals
- Tax and allowance rules

## Who built what
✏️ I designed and built the workflows, data model and validation logic. AI tools helped draft parts of the JavaScript, which I reviewed and tested.
