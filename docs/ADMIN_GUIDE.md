# Administrator Guide - Smart File Cleanup & Duplicate Detector

This guide is designed for IT Administrators and Storage Operations Managers managing multi-user storage environments.

---

## 1. Role-Based Access Control (RBAC)

The system enforces 3 permission tiers:

| Tier | Role | Typical Persona | Permissions |
|---|---|---|---|
| **Tier 1** | `user` | Employee / Workstation User | Scans assigned folders, reviews personal duplicate candidates, moves to quarantine. |
| **Tier 2** | `manager` | Storage Ops / Team Lead | Views organization storage reports, user quotas, duplicate trends. |
| **Tier 3** | `administrator` | IT Director / System Admin | Modifies user roles, permanent purge, system-wide configuration, retention rules. |

---

## 2. Managing Users & Quotas

1. Log in with an administrator account (`admin@smartcleanup.pro`).
2. Navigate to **11. User Management** in the sidebar.
3. Click **Provision New User** to register new team members.
4. To alter a user's role (e.g. promote a `user` to `manager`), change the dropdown in the **Modify Role** column.

---

## 3. Executive Reporting & Compliance Audits

1. Go to **8. Storage Reports**.
2. Select report view:
   - **Storage Summary:** Organization-wide consumption and duplicate waste metrics.
   - **User Consumption:** Quota utilization percentage per user account.
   - **Duplicate Trends:** Redundancy breakdown by file category.
3. Click:
   - **Export CSV:** Raw data for spreadsheet analysis.
   - **Export Excel:** Formatted workbook with duplicate clusters.
   - **Export PDF Report:** Formatted executive summary report with graphs and metric summaries.

---

## 4. Disaster Prevention & Audit Trails

1. Navigate to **10. Recovery Center**.
2. Review the immutable audit log of restored files.
3. In **12. Settings**, configure the **Restore Guarantee Deadline** (default 30 days) to match your organizational data governance policies.
