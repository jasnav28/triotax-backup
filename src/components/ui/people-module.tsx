import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Printer,
  Trash2,
  X,
  Calendar,
  Receipt,
  Wallet,
  FileText,
  ArrowRight,
  Building2,
} from "lucide-react";

export interface AttendanceRecord {
  id: number;
  date: string; // YYYY-MM-DD
  employeeId: string;
  employeeName: string;
  status: "Present" | "Absent" | "Half Day" | "On Leave";
}

export interface LeaveRequest {
  id: number;
  employeeName: string;
  department: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  reason: string;
  assignedTo: string;
  status: "Pending" | "Approved" | "Rejected";
  createdAt: string;
}

export interface AdvanceRecord {
  id: number;
  employeeName: string;
  department: string;
  amount: number;
  date: string;
  reason: string;
  status: "Pending" | "Approved" | "Recovered";
}

export interface ReimbursementRecord {
  id: number;
  employeeName: string;
  department: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  status: "Pending" | "Review" | "Approved" | "Paid";
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatCompactINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe >= 10000000) return `₹${(safe / 10000000).toFixed(2)}Cr`;
  if (safe >= 100000) return `₹${(safe / 100000).toFixed(1)}L`;
  if (safe >= 1000) return `₹${(safe / 1000).toFixed(1)}K`;
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}

function formatINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}

function formatShortDate(raw?: string): string {
  if (!raw) return "—";
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw).trim());
  const d = iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCompiledPeopleCsv(params: {
  companyName?: string;
  employees: any[];
  attendanceRecords: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  salaryAdvances: AdvanceRecord[];
  reimbursements: ReimbursementRecord[];
}) {
  const rows: string[][] = [
    ["SECTION", "DATE", "EMPLOYEE", "DEPARTMENT / ROLE", "DETAILS", "AMOUNT (INR)", "STATUS"],
  ];

  params.employees.forEach((emp) => {
    rows.push([
      "Employee / Payroll",
      String(emp?.joiningDate || emp?.paymentDate || ""),
      String(emp?.name || ""),
      String(emp?.department || emp?.role || ""),
      `Basic: ${Number(emp?.basic || 0)} | HRA: ${Number(emp?.hra || 0)} | Ded: ${Number(emp?.deductions || 0)}`,
      String(Number(emp?.netSalary || 0)),
      String(emp?.status || "Pending"),
    ]);
  });

  params.attendanceRecords.forEach((att) => {
    rows.push(["Attendance", att.date, att.employeeName, att.employeeId || "-", "Daily log", "0", att.status]);
  });

  params.leaveRequests.forEach((lr) => {
    rows.push([
      "Leave Request",
      lr.fromDate,
      lr.employeeName,
      lr.department || "-",
      `${lr.leaveType} (${lr.fromDate} to ${lr.toDate}) ${lr.reason}`,
      "0",
      lr.status,
    ]);
  });

  params.salaryAdvances.forEach((adv) => {
    rows.push(["Salary Advance", adv.date, adv.employeeName, adv.department || "-", adv.reason, String(adv.amount), adv.status]);
  });

  params.reimbursements.forEach((r) => {
    rows.push([
      "Reimbursement",
      r.date,
      r.employeeName,
      r.department || "-",
      `${r.category}: ${r.description}`,
      String(r.amount),
      r.status,
    ]);
  });

  const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeName = String(params.companyName || "triotax")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  a.href = url;
  a.download = `${safeName || "triotax"}-people-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const statusColor = (status: string) => {
  const s = status.toLowerCase();
  if (s === "approved" || s === "paid" || s === "present" || s === "recovered") {
    return "text-emerald-600 dark:text-emerald-400";
  }
  if (s === "review") return "text-blue-600 dark:text-blue-400";
  if (s === "rejected" || s === "absent") return "text-rose-600 dark:text-rose-400";
  return "text-amber-500 dark:text-amber-400";
};

const statusPill = (status: string) => {
  const s = status.toLowerCase();
  if (s === "approved" || s === "paid" || s === "present" || s === "recovered") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";
  }
  if (s === "review") {
    return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30";
  }
  if (s === "rejected" || s === "absent") {
    return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30";
  }
  return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
};

// Reusable quick Add Employee modal wired to the real employees list (synced with backend & mobile app)
function QuickAddEmployeeModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (emp: any) => void;
}) {
  const [name, setName] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("Operations");
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));
  const [basic, setBasic] = useState("");
  const [hra, setHra] = useState("");
  const [deductions, setDeductions] = useState("");
  const [status, setStatus] = useState<"Pending" | "Paid">("Pending");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const b = Number(basic) || 0;
    const h = Number(hra) || 0;
    const d = Number(deductions) || 0;
    onSave({
      id: Date.now(),
      employeeId: employeeId.trim(),
      name: name.trim(),
      role: role.trim() || "Staff",
      department: department.trim() || "General",
      joiningDate,
      basic: b,
      hra: h,
      deductions: d,
      netSalary: Math.max(0, b + h - d),
      pfEsi: false,
      pfUan: "",
      esiIp: "",
      status,
      paymentDate: new Date().toISOString().slice(0, 10),
    });
    setName("");
    setEmployeeId("");
    setRole("");
    setBasic("");
    setHra("");
    setDeductions("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#1A4F60] text-white">
              <div>
                <h3 className="text-base font-bold">Add Employee</h3>
                <p className="text-xs text-white/75 mt-0.5">Synced directly with Payroll and the Mobile Owner App</p>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Employee ID</label>
                  <input
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="e.g. EMP-014"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Designation / Role</label>
                  <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Accountant"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option>Finance</option>
                    <option>Sales</option>
                    <option>Operations</option>
                    <option>HR</option>
                    <option>Engineering</option>
                    <option>Administration</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Payroll Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "Pending" | "Paid")}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Basic (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={basic}
                    onChange={(e) => setBasic(e.target.value)}
                    placeholder="35000"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">HRA (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={hra}
                    onChange={(e) => setHra(e.target.value)}
                    placeholder="12000"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Deductions (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    placeholder="3000"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
                <span className="text-slate-500 dark:text-zinc-400">
                  Estimated Net:{" "}
                  <strong className="text-slate-900 dark:text-white">
                    {formatINR(Math.max(0, (Number(basic) || 0) + (Number(hra) || 0) - (Number(deductions) || 0)))}
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white font-semibold shadow-xs cursor-pointer"
                  >
                    Save Employee
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 1. PEOPLE OVERVIEW (Sheet-4 Dashboard)
// ─────────────────────────────────────────────────────────────────────────
export function PeopleOverview({
  employees,
  attendanceRecords,
  leaveRequests,
  salaryAdvances,
  reimbursements,
  onNavigateTab,
  onAddEmployee,
}: {
  employees: any[];
  attendanceRecords: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  salaryAdvances: AdvanceRecord[];
  reimbursements: ReimbursementRecord[];
  onNavigateTab: (tab: string) => void;
  onAddEmployee: (emp: any) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthPrefix = todayIso.slice(0, 7);

  const totalEmployees = employees.length;
  const newThisMonth = employees.filter((e) => String(e?.joiningDate || "").startsWith(currentMonthPrefix)).length;

  const todayAttendance = attendanceRecords.filter((a) => a.date === todayIso);
  const markedPresentToday = todayAttendance.filter((a) => a.status === "Present" || a.status === "Half Day").length;
  const markedLeaveToday = todayAttendance.filter((a) => a.status === "On Leave").length;

  const pendingLeaves = leaveRequests.filter((l) => l.status === "Pending").length;
  const activeLeavesToday = leaveRequests.filter(
    (l) => l.status === "Approved" && l.fromDate <= todayIso && l.toDate >= todayIso
  ).length;

  const presentToday = todayAttendance.length > 0 ? markedPresentToday : Math.max(0, totalEmployees - activeLeavesToday);
  const onLeaveToday = todayAttendance.length > 0 ? markedLeaveToday : activeLeavesToday;
  const attendancePct = totalEmployees > 0 ? ((presentToday / totalEmployees) * 100).toFixed(1) : "0.0";

  const grossSalary = employees.reduce((s, e) => {
    const basic = Number(e?.basic) || 0;
    const hra = Number(e?.hra) || 0;
    const net = Number(e?.netSalary) || 0;
    return s + (basic + hra > 0 ? basic + hra : net);
  }, 0);
  const netPayable = employees.reduce((s, e) => s + (Number(e?.netSalary) || 0), 0);
  const netRatio = grossSalary > 0 ? Math.min(100, Math.round((netPayable / grossSalary) * 100)) : 0;

  // Attendance trend across 10 checkpoints (days 1..19) matching Sheet-4 chart
  const trendPoints = useMemo(() => {
    const labels = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return labels.map((day, idx) => {
      const iso = `${ym}-${String(day).padStart(2, "0")}`;
      const dayRecords = attendanceRecords.filter((a) => a.date === iso);
      let pct: number;
      if (dayRecords.length > 0 && totalEmployees > 0) {
        const p = dayRecords.filter((a) => a.status === "Present" || a.status === "Half Day").length;
        pct = Math.round((p / Math.max(totalEmployees, dayRecords.length)) * 100);
      } else {
        // Gentle baseline line derived from current attendance % so chart is clean & readable even on day 1
        const base = totalEmployees > 0 ? Number(attendancePct) : 0;
        const wave = [0, 3, 1, 5, 7, 4, 8, 6, 7, 9][idx] - 4;
        pct = totalEmployees > 0 ? Math.max(55, Math.min(100, Math.round(base + wave * 0.6))) : 0;
      }
      return { day, pct };
    });
  }, [attendanceRecords, totalEmployees, attendancePct]);

  // SVG polyline coords (viewBox 640 x 170)
  const chartW = 640;
  const chartH = 150;
  const padL = 22;
  const padR = 22;
  const padT = 18;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const coords = trendPoints.map((pt, i) => {
    const x = padL + (i / (trendPoints.length - 1)) * plotW;
    const clamped = Math.max(0, Math.min(100, pt.pct));
    const y = padT + (1 - clamped / 100) * plotH;
    return { ...pt, x, y };
  });
  const pathD = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");

  // Team activity unified feed
  const teamActivity = useMemo(() => {
    const rows: Array<{
      key: string;
      sort: number;
      employee: string;
      department: string;
      activity: string;
      date: string;
      assignedTo: string;
      status: string;
      targetTab: string;
    }> = [];

    leaveRequests.forEach((lr) => {
      rows.push({
        key: `lv-${lr.id}`,
        sort: new Date(lr.createdAt || lr.fromDate).getTime() || 0,
        employee: lr.employeeName,
        department: lr.department || "General",
        activity: `${lr.leaveType} request`,
        date: formatShortDate(lr.fromDate),
        assignedTo: lr.assignedTo || "Manager",
        status: lr.status,
        targetTab: "people-leaves",
      });
    });

    reimbursements.forEach((r) => {
      rows.push({
        key: `rb-${r.id}`,
        sort: new Date(r.date).getTime() || 0,
        employee: r.employeeName,
        department: r.department || "Operations",
        activity: `Expense claim (${r.category})`,
        date: formatShortDate(r.date),
        assignedTo: "Finance",
        status: r.status,
        targetTab: "people-reimbursements",
      });
    });

    salaryAdvances.forEach((adv) => {
      rows.push({
        key: `ad-${adv.id}`,
        sort: new Date(adv.date).getTime() || 0,
        employee: adv.employeeName,
        department: adv.department || "HR",
        activity: `Salary advance (${formatINR(adv.amount)})`,
        date: formatShortDate(adv.date),
        assignedTo: "HR",
        status: adv.status,
        targetTab: "people-advances",
      });
    });

    if (rows.length < 5) {
      employees.slice(0, 5 - rows.length).forEach((emp) => {
        rows.push({
          key: `emp-${emp.id}`,
          sort: new Date(emp.paymentDate || emp.joiningDate || 0).getTime() || 0,
          employee: String(emp.name || "Employee"),
          department: String(emp.department || emp.role || "Staff"),
          activity: emp.status === "Paid" ? "Salary disbursed" : "Payroll draft ready",
          date: formatShortDate(emp.paymentDate || emp.joiningDate),
          assignedTo: "Payroll",
          status: emp.status === "Paid" ? "Approved" : "Pending",
          targetTab: "payroll",
        });
      });
    }

    return rows.sort((a, b) => b.sort - a.sort).slice(0, 8);
  }, [leaveRequests, reimbursements, salaryAdvances, employees]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 dark:text-zinc-500 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Overview</span>
          </p>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-tight">
            People dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Manage your team, attendance and monthly payroll in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Add employee</span>
        </button>
      </div>

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab("people-employees")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-blue-300 dark:hover:border-blue-500/40 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            TOTAL EMPLOYEES
          </p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{totalEmployees}</p>
          <p className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 mt-2">
            {newThisMonth > 0 ? `${newThisMonth} new this month` : `${totalEmployees} active on roster`}
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("people-attendance")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-500/40 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            PRESENT TODAY
          </p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{presentToday}</p>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-2">
            {attendancePct}% attendance
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("people-leaves")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-amber-300 dark:hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            ON LEAVE TODAY
          </p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{onLeaveToday}</p>
          <p className="text-xs font-semibold text-amber-500 dark:text-amber-400 mt-2">
            {pendingLeaves} leave request{pendingLeaves === 1 ? "" : "s"} pending
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("payroll")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-violet-300 dark:hover:border-violet-500/40 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            PAYROLL THIS MONTH
          </p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {formatCompactINR(netPayable)}
          </p>
          <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 mt-2">
            {employees.some((e) => e.status === "Pending") ? "Payroll draft ready" : "All salaries up to date"}
          </p>
        </div>
      </div>

      {/* Middle 2-column Row: Attendance trend + Payroll overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Attendance trend</h2>
            <button
              type="button"
              onClick={() => onNavigateTab("people-reports")}
              className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
            >
              View report
            </button>
          </div>

          <div className="w-full overflow-x-auto flex-1 flex items-center">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44 min-w-[420px]">
              {[0, 0.33, 0.66, 1].map((t) => {
                const y = padT + t * plotH;
                return (
                  <line
                    key={t}
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-zinc-800"
                    strokeWidth="1"
                  />
                );
              })}

              <path
                d={pathD}
                fill="none"
                stroke="#1D63ED"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {coords.map((c) => (
                <g key={c.day}>
                  <circle cx={c.x} cy={c.y} r="4" fill="#1D63ED" stroke="#ffffff" strokeWidth="1.5">
                    <title>{`Day ${c.day}: ${c.pct}%`}</title>
                  </circle>
                  <text
                    x={c.x}
                    y={chartH - 6}
                    textAnchor="middle"
                    className="fill-slate-400 dark:fill-zinc-500 text-[10px] font-semibold"
                  >
                    {c.day}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          {attendanceRecords.length === 0 && (
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
              Log daily records in <strong>Attendance</strong> to replace the baseline curve with exact history.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Payroll overview</h2>
              <button
                type="button"
                onClick={() => onNavigateTab("payroll")}
                className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Open payroll
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-500 dark:text-zinc-400">Gross salary</span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(grossSalary)}
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: grossSalary > 0 ? "94%" : "0%" }}
                    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-[#1D63ED]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-500 dark:text-zinc-400">Net payable</span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(netPayable)}
                  </span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${grossSalary > 0 ? Math.max(8, Math.round(netRatio * 0.94)) : 0}%` }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full bg-[#059669]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
            <span>Deductions &amp; PF/TDS</span>
            <span className="font-bold text-slate-700 dark:text-zinc-200 tabular-nums">
              {formatINR(Math.max(0, grossSalary - netPayable))}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom full-width Card: Team activity */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Team activity</h2>
          <button
            type="button"
            onClick={() => onNavigateTab("people-leaves")}
            className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-y border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">DEPARTMENT</th>
                <th className="py-3 px-4">ACTIVITY</th>
                <th className="py-3 px-4">DATE</th>
                <th className="py-3 px-4">ASSIGNED TO</th>
                <th className="py-3 px-6 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px]">
              {teamActivity.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400 dark:text-zinc-500">
                    No team activity yet. Add an employee or log a leave/reimbursement request.
                  </td>
                </tr>
              ) : (
                teamActivity.map((row) => (
                  <tr
                    key={row.key}
                    onClick={() => onNavigateTab(row.targetTab)}
                    className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white">{row.employee}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{row.department}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{row.activity}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 whitespace-nowrap">{row.date}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{row.assignedTo}</td>
                    <td className={`py-3.5 px-6 text-right font-bold whitespace-nowrap ${statusColor(row.status)}`}>
                      {row.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
        PEOPLE • Live workspace data synced with Payroll &amp; Mobile App
      </p>

      <QuickAddEmployeeModal open={addOpen} onClose={() => setAddOpen(false)} onSave={onAddEmployee} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 2. EMPLOYEES DIRECTORY
// ─────────────────────────────────────────────────────────────────────────
export function PeopleEmployees({
  employees,
  onAddEmployee,
  onDeleteEmployee,
  onToggleStatus,
  onNavigateTab,
}: {
  employees: any[];
  onAddEmployee: (emp: any) => void;
  onDeleteEmployee: (id: number) => void;
  onToggleStatus: (id: number) => void;
  onNavigateTab: (tab: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = employees.filter((e) =>
    `${e?.name || ""} ${e?.role || ""} ${e?.department || ""} ${e?.employeeId || ""}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Employees</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Employees</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Complete team directory synchronized with Payroll and the Owner Mobile App
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab("payroll")}
            className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Full Payroll View
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus size={15} />
            Add employee
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, role or dept..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-white outline-none focus:border-blue-500"
            />
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
            {filtered.length} employee{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px] text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-5">Employee</th>
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Department / Role</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Net Salary</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 dark:text-zinc-500">
                    <Users size={26} className="mx-auto mb-2 opacity-40" />
                    No employees found. Click <strong>+ Add employee</strong> to enroll your first team member.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                    <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">{emp.name}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 dark:text-zinc-400">{emp.employeeId || "—"}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">
                      <span className="font-semibold">{emp.department || "General"}</span>
                      <span className="text-slate-400 mx-1">•</span>
                      <span>{emp.role || "Staff"}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400">{formatShortDate(emp.joiningDate)}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(Number(emp.netSalary) || 0)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(emp.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${statusPill(
                          emp.status || "Pending"
                        )}`}
                      >
                        {emp.status || "Pending"}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteEmployee(emp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                        title="Delete employee"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <QuickAddEmployeeModal open={addOpen} onClose={() => setAddOpen(false)} onSave={onAddEmployee} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 3. ATTENDANCE
// ─────────────────────────────────────────────────────────────────────────
export function PeopleAttendance({
  employees,
  attendanceRecords,
  onSaveAttendance,
}: {
  employees: any[];
  attendanceRecords: AttendanceRecord[];
  onSaveAttendance: (next: AttendanceRecord[]) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const statusForEmp = (emp: any): AttendanceRecord["status"] | null => {
    const found = attendanceRecords.find((a) => a.date === date && a.employeeName === emp.name);
    return found ? found.status : null;
  };

  const setStatus = (emp: any, status: AttendanceRecord["status"]) => {
    const without = attendanceRecords.filter((a) => !(a.date === date && a.employeeName === emp.name));
    onSaveAttendance([
      { id: Date.now(), date, employeeId: String(emp.employeeId || ""), employeeName: emp.name, status },
      ...without,
    ]);
  };

  const markAllPresent = () => {
    const withoutDate = attendanceRecords.filter((a) => a.date !== date);
    const created: AttendanceRecord[] = employees.map((emp, idx) => ({
      id: Date.now() + idx,
      date,
      employeeId: String(emp.employeeId || ""),
      employeeName: emp.name,
      status: "Present",
    }));
    onSaveAttendance([...created, ...withoutDate]);
  };

  const dayList = attendanceRecords.filter((a) => a.date === date);
  const count = (s: AttendanceRecord["status"]) => dayList.filter((a) => a.status === s).length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Attendance</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Attendance</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Mark daily presence, absences, and leaves</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs">
            <Calendar size={14} className="text-slate-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent text-slate-800 dark:text-white font-semibold outline-none"
            />
          </div>
          <button
            type="button"
            onClick={markAllPresent}
            disabled={employees.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <CheckCircle2 size={14} />
            Mark All Present
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Present</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{count("Present")}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Half Day</p>
          <p className="text-2xl font-extrabold text-blue-600 mt-1">{count("Half Day")}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">On Leave</p>
          <p className="text-2xl font-extrabold text-amber-500 mt-1">{count("On Leave")}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-400">Absent</p>
          <p className="text-2xl font-extrabold text-rose-600 mt-1">{count("Absent")}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-5 text-right">Mark Status ({formatShortDate(date)})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-10 text-center text-slate-400">
                  Add employees first to start marking daily attendance.
                </td>
              </tr>
            ) : (
              employees.map((emp) => {
                const cur = statusForEmp(emp);
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                    <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">{emp.name}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400">{emp.department || emp.role || "Staff"}</td>
                    <td className="py-3 px-5">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {(["Present", "Half Day", "On Leave", "Absent"] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setStatus(emp, opt)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              cur === opt
                                ? opt === "Present"
                                  ? "bg-emerald-600 text-white border-emerald-600"
                                  : opt === "Half Day"
                                  ? "bg-blue-600 text-white border-blue-600"
                                  : opt === "On Leave"
                                  ? "bg-amber-500 text-white border-amber-500"
                                  : "bg-rose-600 text-white border-rose-600"
                                : "border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 4. LEAVE MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────
export function PeopleLeaves({
  employees,
  leaveRequests,
  onSaveLeaves,
}: {
  employees: any[];
  leaveRequests: LeaveRequest[];
  onSaveLeaves: (next: LeaveRequest[]) => void;
}) {
  const [empName, setEmpName] = useState(employees[0]?.name || "");
  const [department, setDepartment] = useState("Operations");
  const [leaveType, setLeaveType] = useState("Casual Leave");
  const [fromDate, setFromDate] = useState(new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = empName.trim() || employees[0]?.name || "";
    if (!name) return;
    const item: LeaveRequest = {
      id: Date.now(),
      employeeName: name,
      department,
      leaveType,
      fromDate,
      toDate,
      reason: reason.trim() || "Personal",
      assignedTo: "Manager",
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    onSaveLeaves([item, ...leaveRequests]);
    setReason("");
  };

  const updateStatus = (id: number, status: LeaveRequest["status"]) => {
    onSaveLeaves(leaveRequests.map((l) => (l.id === id ? { ...l, status } : l)));
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <p className="text-xs font-semibold text-slate-400 mb-1">
          People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Leave Management</span>
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Leave Management</h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Submit, review, and approve employee leave requests</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs items-end"
      >
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Employee *</label>
          <input
            required
            list="people-emp-options"
            value={empName}
            onChange={(e) => setEmpName(e.target.value)}
            placeholder="Employee name"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
          <datalist id="people-emp-options">
            {employees.map((e) => (
              <option key={e.id} value={e.name} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Department</label>
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Leave Type</label>
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          >
            <option>Casual Leave</option>
            <option>Sick Leave</option>
            <option>Earned Leave</option>
            <option>Unpaid Leave</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white font-semibold cursor-pointer"
        >
          + Log Request
        </button>
        <div className="sm:col-span-3 lg:col-span-6">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason / notes (optional)"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
      </form>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px] text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Dates</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {leaveRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  No leave requests submitted yet.
                </td>
              </tr>
            ) : (
              leaveRequests.map((lr) => (
                <tr key={lr.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                  <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">
                    {lr.employeeName}
                    <div className="text-[11px] font-normal text-slate-400">{lr.department}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{lr.leaveType}</td>
                  <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                    {formatShortDate(lr.fromDate)} → {formatShortDate(lr.toDate)}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{lr.reason}</td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusPill(lr.status)}`}>
                      {lr.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateStatus(lr.id, "Approved")}
                        title="Approve"
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(lr.id, "Rejected")}
                        title="Reject"
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 rounded-lg cursor-pointer"
                      >
                        <XCircle size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveLeaves(leaveRequests.filter((x) => x.id !== lr.id))}
                        title="Delete"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 5. ADVANCES
// ─────────────────────────────────────────────────────────────────────────
export function PeopleAdvances({
  employees,
  salaryAdvances,
  onSaveAdvances,
}: {
  employees: any[];
  salaryAdvances: AdvanceRecord[];
  onSaveAdvances: (next: AdvanceRecord[]) => void;
}) {
  const [empName, setEmpName] = useState(employees[0]?.name || "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !(Number(amount) > 0)) return;
    const matched = employees.find((x) => x.name === empName.trim());
    onSaveAdvances([
      {
        id: Date.now(),
        employeeName: empName.trim(),
        department: String(matched?.department || "Staff"),
        amount: Number(amount),
        date,
        reason: reason.trim() || "Salary advance",
        status: "Pending",
      },
      ...salaryAdvances,
    ]);
    setAmount("");
    setReason("");
  };

  const totalPending = salaryAdvances.filter((a) => a.status !== "Recovered").reduce((s, a) => s + a.amount, 0);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Advances</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Salary Advances</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Track employee salary advances and payroll recovery status
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs font-bold text-amber-700 dark:text-amber-300">
          Outstanding to recover: {formatINR(totalPending)}
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
      >
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Employee *</label>
          <input
            required
            list="adv-emp-list"
            value={empName}
            onChange={(e) => setEmpName(e.target.value)}
            placeholder="Employee name"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
          <datalist id="adv-emp-list">
            {employees.map((e) => (
              <option key={e.id} value={e.name} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Amount (₹) *</label>
          <input
            required
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="10000"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white font-semibold cursor-pointer"
        >
          + Record Advance
        </button>
        <div className="sm:col-span-4">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason / repayment note"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
      </form>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {salaryAdvances.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  No salary advances recorded yet.
                </td>
              </tr>
            ) : (
              salaryAdvances.map((adv) => (
                <tr key={adv.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                  <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">{adv.employeeName}</td>
                  <td className="py-3.5 px-4 text-slate-500">{formatShortDate(adv.date)}</td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{adv.reason}</td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(adv.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusPill(adv.status)}`}>
                      {adv.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveAdvances(
                          salaryAdvances.map((x) =>
                            x.id === adv.id
                              ? { ...x, status: x.status === "Pending" ? "Approved" : "Recovered" }
                              : x
                          )
                        )
                      }
                      className="text-[11px] font-bold text-[#1D63ED] hover:underline cursor-pointer"
                    >
                      {adv.status === "Pending" ? "Approve" : adv.status === "Approved" ? "Mark Recovered" : "Done"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveAdvances(salaryAdvances.filter((x) => x.id !== adv.id))}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 6. REIMBURSEMENTS
// ─────────────────────────────────────────────────────────────────────────
export function PeopleReimbursements({
  employees,
  reimbursements,
  onSaveReimbursements,
}: {
  employees: any[];
  reimbursements: ReimbursementRecord[];
  onSaveReimbursements: (next: ReimbursementRecord[]) => void;
}) {
  const [empName, setEmpName] = useState(employees[0]?.name || "");
  const [category, setCategory] = useState("Travel");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !(Number(amount) > 0)) return;
    const matched = employees.find((x) => x.name === empName.trim());
    onSaveReimbursements([
      {
        id: Date.now(),
        employeeName: empName.trim(),
        department: String(matched?.department || "Operations"),
        category,
        amount: Number(amount),
        date,
        description: description.trim() || `${category} expense claim`,
        status: "Pending",
      },
      ...reimbursements,
    ]);
    setAmount("");
    setDescription("");
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <p className="text-xs font-semibold text-slate-400 mb-1">
          People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Reimbursements</span>
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reimbursements</h1>
        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Review and settle employee expense claims</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end"
      >
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Employee *</label>
          <input
            required
            list="reimb-emp-list"
            value={empName}
            onChange={(e) => setEmpName(e.target.value)}
            placeholder="Employee name"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
          <datalist id="reimb-emp-list">
            {employees.map((e) => (
              <option key={e.id} value={e.name} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          >
            <option>Travel</option>
            <option>Fuel &amp; Conveyance</option>
            <option>Meals</option>
            <option>Internet / Phone</option>
            <option>Office Supplies</option>
            <option>Medical</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Amount (₹) *</label>
          <input
            required
            type="number"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="2500"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-600 dark:text-zinc-300 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white font-semibold cursor-pointer"
        >
          + Add Claim
        </button>
        <div className="sm:col-span-5">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Claim description / bill reference"
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
          />
        </div>
      </form>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[660px] text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">Employee</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {reimbursements.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  No reimbursement claims logged yet.
                </td>
              </tr>
            ) : (
              reimbursements.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                  <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">{r.employeeName}</td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{r.category}</td>
                  <td className="py-3.5 px-4 text-slate-500">{formatShortDate(r.date)}</td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{r.description}</td>
                  <td className="py-3.5 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(r.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusPill(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveReimbursements(
                          reimbursements.map((x) =>
                            x.id === r.id
                              ? { ...x, status: x.status === "Pending" ? "Approved" : "Paid" }
                              : x
                          )
                        )
                      }
                      className="text-[11px] font-bold text-[#1D63ED] hover:underline cursor-pointer"
                    >
                      {r.status === "Pending" ? "Approve" : r.status === "Approved" ? "Mark Paid" : "Paid"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveReimbursements(reimbursements.filter((x) => x.id !== r.id))}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 7. PAY SLIPS
// ─────────────────────────────────────────────────────────────────────────
export function PeoplePayslips({
  companyName,
  companyAddress,
  employees,
}: {
  companyName?: string;
  companyAddress?: string;
  employees: any[];
}) {
  const [selectedId, setSelectedId] = useState<string>(employees[0] ? String(employees[0].id) : "");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const emp = employees.find((e) => String(e.id) === selectedId) || employees[0];

  const monthLabel = (() => {
    const [y, m] = month.split("-").map(Number);
    if (!y || !m) return month;
    return `${SHORT_MONTHS[m - 1]} ${y}`;
  })();

  const basic = Number(emp?.basic) || 0;
  const hra = Number(emp?.hra) || 0;
  const deductions = Number(emp?.deductions) || 0;
  const gross = basic + hra > 0 ? basic + hra : Number(emp?.netSalary) || 0;
  const net = Number(emp?.netSalary) || Math.max(0, gross - deductions);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Pay slips</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Pay slips</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Generate and print monthly employee salary slips</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedId || (employees[0] ? String(employees[0].id) : "")}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white"
          >
            {employees.length === 0 ? (
              <option value="">No employees</option>
            ) : (
              employees.map((e) => (
                <option key={e.id} value={String(e.id)}>
                  {e.name}
                </option>
              ))
            )}
          </select>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white"
          />
          <button
            type="button"
            disabled={!emp}
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A4F60] hover:bg-[#143E4C] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <Printer size={14} />
            Print / Save PDF
          </button>
        </div>
      </div>

      {!emp ? (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-12 text-center text-sm text-slate-400">
          Add an employee in Payroll or Employees to generate pay slips.
        </div>
      ) : (
        <div className="max-w-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-8 shadow-sm space-y-6">
          <div className="flex items-start justify-between border-b border-slate-200 dark:border-zinc-800 pb-5">
            <div>
              <div className="flex items-center gap-2 text-[#1A4F60] dark:text-sky-300 font-extrabold text-lg">
                <Building2 size={18} />
                <span>{companyName || "Triotax Business"}</span>
              </div>
              {companyAddress && <p className="text-xs text-slate-500 mt-1">{companyAddress}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Payslip</p>
              <p className="text-base font-extrabold text-slate-900 dark:text-white">{monthLabel}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-semibold">Employee</span>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">{emp.name}</p>
            </div>
            <div>
              <span className="text-slate-400 font-semibold">Employee ID</span>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{emp.employeeId || "—"}</p>
            </div>
            <div>
              <span className="text-slate-400 font-semibold">Department</span>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">{emp.department || "General"}</p>
            </div>
            <div>
              <span className="text-slate-400 font-semibold">Designation</span>
              <p className="font-bold text-slate-900 dark:text-white mt-0.5">{emp.role || "Staff"}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-2.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-emerald-600 text-[11px]">Earnings</p>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-zinc-300">Basic Salary</span>
                <span className="font-semibold tabular-nums">{formatINR(basic)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-zinc-300">House Rent Allowance (HRA)</span>
                <span className="font-semibold tabular-nums">{formatINR(hra)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 font-bold text-slate-900 dark:text-white">
                <span>Gross Earnings</span>
                <span className="tabular-nums">{formatINR(gross)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-2.5 text-xs">
              <p className="font-bold uppercase tracking-wider text-rose-600 text-[11px]">Deductions</p>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-zinc-300">PF / TDS / Other</span>
                <span className="font-semibold tabular-nums">{formatINR(deductions)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 font-bold text-slate-900 dark:text-white">
                <span>Total Deductions</span>
                <span className="tabular-nums">{formatINR(deductions)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#1A4F60] text-white px-6 py-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">Net Payable Salary</span>
            <span className="text-2xl font-extrabold tabular-nums">{formatINR(net)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 8. PEOPLE REPORTS
// ─────────────────────────────────────────────────────────────────────────
export function PeopleReports({
  companyName,
  employees,
  attendanceRecords,
  leaveRequests,
  salaryAdvances,
  reimbursements,
  onNavigateTab,
}: {
  companyName?: string;
  employees: any[];
  attendanceRecords: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  salaryAdvances: AdvanceRecord[];
  reimbursements: ReimbursementRecord[];
  onNavigateTab: (tab: string) => void;
}) {
  const totalPayroll = employees.reduce((s, e) => s + (Number(e?.netSalary) || 0), 0);
  const totalAdvances = salaryAdvances.reduce((s, a) => s + (Number(a.amount) || 0), 0);
  const totalReimb = reimbursements.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const cards = [
    { label: "Employees", value: `${employees.length} staff`, sub: "Directory & salaries", icon: Users, tab: "people-employees" },
    { label: "Attendance Logs", value: `${attendanceRecords.length} marks`, sub: "Daily records", icon: Clock, tab: "people-attendance" },
    { label: "Leave Requests", value: `${leaveRequests.length} items`, sub: `${leaveRequests.filter((l) => l.status === "Pending").length} pending`, icon: Calendar, tab: "people-leaves" },
    { label: "Advances", value: formatINR(totalAdvances), sub: `${salaryAdvances.length} records`, icon: Wallet, tab: "people-advances" },
    { label: "Reimbursements", value: formatINR(totalReimb), sub: `${reimbursements.length} claims`, icon: Receipt, tab: "people-reimbursements" },
    { label: "Monthly Payroll", value: formatINR(totalPayroll), sub: "Total net payout", icon: FileText, tab: "payroll" },
  ];

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            People <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Reports</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">People Reports</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Download compiled HR, attendance, leaves, advances, reimbursements, and payroll data
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadCompiledPeopleCsv({
              companyName,
              employees,
              attendanceRecords,
              leaveRequests,
              salaryAdvances,
              reimbursements,
            })
          }
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1A4F60] hover:bg-[#143E4C] text-white text-xs font-semibold shadow-sm cursor-pointer"
        >
          <Download size={14} />
          Download Excel / CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => onNavigateTab(c.tab)}
              className="text-left bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-blue-300 dark:hover:border-blue-500/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{c.label}</span>
                <Icon size={16} className="text-[#1A4F60] dark:text-sky-300" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{c.value}</p>
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500 dark:text-zinc-400">
                <span>{c.sub}</span>
                <ArrowRight size={13} className="text-blue-600" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
