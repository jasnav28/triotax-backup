import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Trash2,
  Shield,
  FileText,
  Landmark,
  Users,
  Award,
  Scale,
} from "lucide-react";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type ComplianceCategoryKey =
  | "gst"
  | "tds"
  | "itr-roc"
  | "pf-esi"
  | "licences"
  | "labour";

export const COMPLIANCE_CATEGORIES: Array<{
  key: ComplianceCategoryKey;
  label: string;
  shortLabel: string;
  tabId: string;
  ownerDefault: string;
  barColor: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}> = [
  {
    key: "gst",
    label: "GST Returns",
    shortLabel: "GST",
    tabId: "compliance-gst",
    ownerDefault: "Accounts",
    barColor: "#2563EB",
    description: "GSTR-1, GSTR-3B, annual reconciliation, and ITC tracking",
    icon: FileText,
  },
  {
    key: "tds",
    label: "TDS",
    shortLabel: "TDS",
    tabId: "compliance-tds",
    ownerDefault: "Finance",
    barColor: "#7C3AED",
    description: "Monthly TDS challan deposits, quarterly returns, and Form 16/16A",
    icon: Shield,
  },
  {
    key: "itr-roc",
    label: "Income Tax & ROC Filings",
    shortLabel: "ROC",
    tabId: "compliance-itr-roc",
    ownerDefault: "CS / Tax Team",
    barColor: "#D97706",
    description: "Income tax returns, advance tax, AOC-4, MGT-7, and MCA filings",
    icon: Landmark,
  },
  {
    key: "pf-esi",
    label: "PF ESI & PT",
    shortLabel: "PF / ESI",
    tabId: "compliance-pf-esi",
    ownerDefault: "HR",
    barColor: "#059669",
    description: "Provident Fund, ESI challans, and Professional Tax remittances",
    icon: Users,
  },
  {
    key: "licences",
    label: "Licences",
    shortLabel: "Licences",
    tabId: "compliance-licences",
    ownerDefault: "Admin",
    barColor: "#0891B2",
    description: "Trade licence, FSSAI, Shop & Establishment, and renewal tracking",
    icon: Award,
  },
  {
    key: "labour",
    label: "Labour Compliance",
    shortLabel: "Labour",
    tabId: "compliance-labour",
    ownerDefault: "HR",
    barColor: "#E11D48",
    description: "Registers, bonus, gratuity, LWF, and statutory labour returns",
    icon: Scale,
  },
];

function inferCategory(task: any): ComplianceCategoryKey {
  const explicit = String(task?.category || "").toLowerCase();
  if (explicit === "gst" || explicit === "tds" || explicit === "itr-roc" || explicit === "pf-esi" || explicit === "licences" || explicit === "labour") {
    return explicit;
  }
  const text = `${task?.id || ""} ${task?.title || ""}`.toLowerCase();
  if (text.includes("gst")) return "gst";
  if (text.includes("tds")) return "tds";
  if (text.includes("roc") || text.includes("itr") || text.includes("income tax") || text.includes("advance tax") || text.includes("mca")) {
    return "itr-roc";
  }
  if (text.includes("pf") || text.includes("esi") || text.includes("pt") || text.includes("professional tax")) return "pf-esi";
  if (text.includes("licen") || text.includes("fssai") || text.includes("renewal") || text.includes("shop")) return "licences";
  if (text.includes("labour") || text.includes("labor") || text.includes("gratuity") || text.includes("bonus")) return "labour";
  return "itr-roc";
}

function defaultOwnerFor(task: any): string {
  if (task?.owner) return String(task.owner);
  const cat = inferCategory(task);
  return COMPLIANCE_CATEGORIES.find((c) => c.key === cat)?.ownerDefault || "Accounts";
}

function normalizeMonthStatus(v: any): "done" | "missed" | "ongoing" | null {
  if (!v) return null;
  const s = String(v).toLowerCase();
  if (s === "done" || s === "completed" || s === "green" || s === "filed") return "done";
  if (s === "missed" || s === "overdue" || s === "red") return "missed";
  if (s === "ongoing" || s === "due" || s === "yellow" || s === "in progress") return "ongoing";
  return null;
}

function taskStatusInfo(task: any, currentMonthIdx: number): { label: string; colorClass: string; kind: "done" | "overdue" | "due" | "progress" | "upcoming" } {
  const m = normalizeMonthStatus(Array.isArray(task?.months) ? task.months[currentMonthIdx] : null);
  const raw = String(task?.status || "").toLowerCase();
  if (m === "done" || raw.includes("done") || raw.includes("complet")) {
    return { label: "Completed", colorClass: "text-emerald-600 dark:text-emerald-400", kind: "done" };
  }
  if (m === "missed" || raw.includes("miss") || raw.includes("overdue")) {
    return { label: "Overdue", colorClass: "text-rose-600 dark:text-rose-400", kind: "overdue" };
  }
  if (m === "ongoing") {
    return { label: "In progress", colorClass: "text-blue-600 dark:text-blue-400", kind: "progress" };
  }
  if (raw.includes("due")) {
    return { label: "Due soon", colorClass: "text-amber-500 dark:text-amber-400", kind: "due" };
  }
  return { label: "Upcoming", colorClass: "text-emerald-600 dark:text-emerald-400", kind: "upcoming" };
}

function parseDueDay(dueText?: string): { day: number; monthIdx: number | null } {
  const s = String(dueText || "").toLowerCase();
  const dayMatch = s.match(/(\d{1,2})/);
  const day = dayMatch ? Math.min(28, Math.max(1, Number(dayMatch[1]))) : 20;
  const fullMonthIdx = MONTHS_FULL.findIndex((m) => s.includes(m.toLowerCase()));
  if (fullMonthIdx >= 0) return { day, monthIdx: fullMonthIdx };
  const shortMonthIdx = MONTHS_SHORT.findIndex((m) => new RegExp(`\\b${m.toLowerCase()}\\b`).test(s));
  return { day, monthIdx: shortMonthIdx >= 0 ? shortMonthIdx : null };
}

function nextDueInfo(dueText?: string): { dateObj: Date; shortLabel: string; daysAway: number; relative: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const { day, monthIdx } = parseDueDay(dueText);
  let target: Date;
  if (monthIdx !== null) {
    target = new Date(now.getFullYear(), monthIdx, day);
    if (target.getTime() < today.getTime()) {
      target = new Date(now.getFullYear() + 1, monthIdx, day);
    }
  } else {
    target = new Date(now.getFullYear(), now.getMonth(), day);
    if (target.getTime() < today.getTime()) {
      target = new Date(now.getFullYear(), now.getMonth() + 1, day);
    }
  }
  const daysAway = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const shortLabel = `${String(target.getDate()).padStart(2, "0")} ${MONTHS_SHORT[target.getMonth()].toUpperCase()}`;
  const relative = daysAway === 0 ? "Due today" : daysAway === 1 ? "In 1 day" : daysAway <= 7 ? `In ${daysAway} days` : "Upcoming";
  return { dateObj: target, shortLabel, daysAway, relative };
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadComplianceCsv(params: { companyName?: string; complianceTasks: any[] }) {
  const header = ["CATEGORY", "COMPLIANCE TITLE", "DUE DATE", "OWNER", "STATUS", "LAST ACTION", ...MONTHS_SHORT.map((m) => m.toUpperCase())];
  const rows: string[][] = [header];

  params.complianceTasks.forEach((task) => {
    const cat = inferCategory(task);
    const catLabel = COMPLIANCE_CATEGORIES.find((c) => c.key === cat)?.label || cat;
    const months = Array.isArray(task?.months) ? task.months : Array(12).fill(null);
    rows.push([
      catLabel,
      String(task?.title || ""),
      String(task?.due || ""),
      defaultOwnerFor(task),
      String(task?.status || "Ongoing"),
      String(task?.lastAction || "—"),
      ...MONTHS_SHORT.map((_, idx) => normalizeMonthStatus(months[idx]) || "pending"),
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
  a.download = `${safeName || "triotax"}-compliance-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Reusable Add Compliance Task Modal (writes straight to complianceTasks synced with Mobile App!)
function AddComplianceTaskModal({
  open,
  defaultCategory,
  onClose,
  onSave,
}: {
  open: boolean;
  defaultCategory?: ComplianceCategoryKey;
  onClose: () => void;
  onSave: (task: any) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ComplianceCategoryKey>(defaultCategory || "gst");
  const [due, setDue] = useState("20th of every month");
  const [owner, setOwner] = useState("Accounts");
  const [status, setStatus] = useState("Ongoing");
  const [lastAction, setLastAction] = useState("Data prepared");

  React.useEffect(() => {
    if (defaultCategory) {
      setCategory(defaultCategory);
      const found = COMPLIANCE_CATEGORIES.find((c) => c.key === defaultCategory);
      if (found) setOwner(found.ownerDefault);
    }
  }, [defaultCategory, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: `comp_${Date.now()}`,
      title: title.trim(),
      category,
      due: due.trim() || "20th of every month",
      owner: owner.trim() || "Accounts",
      status,
      lastAction: lastAction.trim() || "Task created",
      months: Array(12).fill(null),
    });
    setTitle("");
    setDue("20th of every month");
    setLastAction("Data prepared");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.15 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#16375B] text-white">
              <div>
                <h3 className="text-base font-bold">Add Compliance Task</h3>
                <p className="text-xs text-white/75 mt-0.5">Synced with Compliance Tracker &amp; Owner Mobile App</p>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Compliance Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. GSTR-1 Monthly Return Filing"
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ComplianceCategoryKey)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  >
                    {COMPLIANCE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Due Date Rule *</label>
                  <input
                    required
                    value={due}
                    onChange={(e) => setDue(e.target.value)}
                    placeholder="e.g. 11th of every month"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Owner / Team</label>
                  <input
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    placeholder="e.g. Accounts, Finance, HR"
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Current Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  >
                    <option>Ongoing</option>
                    <option>Due</option>
                    <option>Done/Completed</option>
                    <option>Missed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Last Action / Note</label>
                <input
                  value={lastAction}
                  onChange={(e) => setLastAction(e.target.value)}
                  placeholder="e.g. Challan pending, Data prepared"
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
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
                  Save Task
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 1. COMPLIANCE OVERVIEW — Command Centre (Sheet-5)
// ─────────────────────────────────────────────────────────────────────────
export function ComplianceOverview({
  complianceTasks,
  onSaveTasks,
  onNavigateTab,
}: {
  complianceTasks: any[];
  onSaveTasks: (next: any[]) => void;
  onNavigateTab: (tab: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const now = new Date();
  const curMonthIdx = now.getMonth();
  const curPeriod = `${MONTHS_SHORT[curMonthIdx]} ${now.getFullYear()}`;

  const metrics = useMemo(() => {
    let completed = 0;
    let overdue = 0;
    let dueSoon = 0;
    complianceTasks.forEach((t) => {
      const st = taskStatusInfo(t, curMonthIdx);
      if (st.kind === "done") completed += 1;
      if (st.kind === "overdue") overdue += 1;
      const nd = nextDueInfo(t?.due);
      if (st.kind !== "done" && nd.daysAway <= 7) dueSoon += 1;
    });
    const activeAreas = new Set(complianceTasks.map((t) => inferCategory(t))).size || 1;
    const total = complianceTasks.length || 1;
    const pct = Math.round((completed / total) * 100);
    return {
      upcomingThisMonth: complianceTasks.length,
      dueIn7Days: dueSoon,
      completedThisMonth: completed,
      overdueItems: overdue,
      activeAreas,
      onTimePct: pct,
    };
  }, [complianceTasks, curMonthIdx]);

  // Progress bars for the 4 core areas shown on Sheet-5: GST, TDS, ROC, PF / ESI
  const completionBars = useMemo(() => {
    const keys: ComplianceCategoryKey[] = ["gst", "tds", "itr-roc", "pf-esi"];
    return keys.map((key) => {
      const meta = COMPLIANCE_CATEGORIES.find((c) => c.key === key)!;
      const tasks = complianceTasks.filter((t) => inferCategory(t) === key);
      if (tasks.length === 0) return { label: meta.shortLabel, pct: 0, color: meta.barColor, tabId: meta.tabId };
      let totalSlots = 0;
      let doneSlots = 0;
      tasks.forEach((t) => {
        const months = Array.isArray(t?.months) ? t.months : [];
        const marked = months.filter((m: any) => normalizeMonthStatus(m) !== null);
        if (marked.length > 0) {
          totalSlots += marked.length;
          doneSlots += marked.filter((m: any) => normalizeMonthStatus(m) === "done").length;
        } else {
          totalSlots += 1;
          if (taskStatusInfo(t, curMonthIdx).kind === "done") doneSlots += 1;
        }
      });
      const pct = totalSlots > 0 ? Math.round((doneSlots / totalSlots) * 100) : 0;
      return { label: meta.shortLabel, pct, color: meta.barColor, tabId: meta.tabId };
    });
  }, [complianceTasks, curMonthIdx]);

  const upcomingDates = useMemo(() => {
    return complianceTasks
      .map((t) => ({ task: t, info: nextDueInfo(t?.due), st: taskStatusInfo(t, curMonthIdx) }))
      .sort((a, b) => a.info.daysAway - b.info.daysAway)
      .slice(0, 5);
  }, [complianceTasks, curMonthIdx]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 dark:text-zinc-500 mb-1">
            Compliance <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Overview</span>
          </p>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-tight">
            Compliance command centre
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Stay ahead of statutory filings, payments and renewal deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Add task</span>
        </button>
      </div>

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab("compliance-tracker")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">UPCOMING THIS MONTH</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.upcomingThisMonth}
          </p>
          <p className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 mt-2">
            Across {metrics.activeAreas} compliance area{metrics.activeAreas === 1 ? "" : "s"}
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("compliance-calendar")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">DUE IN 7 DAYS</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{metrics.dueIn7Days}</p>
          <p className="text-xs font-semibold text-amber-500 dark:text-amber-400 mt-2">Action required</p>
        </div>

        <div
          onClick={() => onNavigateTab("compliance-tracker")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">COMPLETED THIS MONTH</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.completedThisMonth}
          </p>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-2">
            {metrics.onTimePct}% on-time target
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("compliance-tracker")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-rose-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">OVERDUE ITEMS</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">{metrics.overdueItems}</p>
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-2">
            {metrics.overdueItems > 0 ? "Needs immediate attention" : "All filings on track"}
          </p>
        </div>
      </div>

      {/* Middle 2-column Row: Compliance completion + Next important dates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Compliance completion</h2>
            <button
              type="button"
              onClick={() => onNavigateTab("compliance-calendar")}
              className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
            >
              View calendar
            </button>
          </div>

          <div className="space-y-5">
            {completionBars.map((bar) => (
              <button
                key={bar.label}
                type="button"
                onClick={() => onNavigateTab(bar.tabId)}
                className="w-full flex items-center gap-4 text-left group cursor-pointer"
              >
                <span className="w-16 text-xs font-bold text-slate-800 dark:text-zinc-200 group-hover:text-blue-600 transition-colors">
                  {bar.label}
                </span>
                <div className="flex-1 h-3.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(bar.pct, 0)}%` }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: bar.color }}
                  />
                </div>
                <span className="w-10 text-right text-xs font-bold text-slate-600 dark:text-zinc-300 tabular-nums">
                  {bar.pct}%
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Next important dates</h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {upcomingDates.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No upcoming statutory dates configured.</p>
            ) : (
              upcomingDates.map(({ task, info, st }, idx) => (
                <div
                  key={task.id || idx}
                  onClick={() => onNavigateTab("compliance-tracker")}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 rounded-lg px-1.5 -mx-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span
                      className={`w-14 flex-shrink-0 text-[11px] font-extrabold tracking-wide ${
                        st.kind === "overdue"
                          ? "text-rose-600"
                          : info.daysAway <= 3
                          ? "text-amber-500"
                          : info.daysAway <= 10
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {info.shortLabel}
                    </span>
                    <span className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-zinc-100 truncate">
                      {task.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">{info.relative}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom full-width Card: Compliance tracker */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Compliance tracker</h2>
          <button
            type="button"
            onClick={() => onNavigateTab("compliance-tracker")}
            className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-y border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-6">COMPLIANCE</th>
                <th className="py-3 px-4">PERIOD</th>
                <th className="py-3 px-4">DUE DATE</th>
                <th className="py-3 px-4">OWNER</th>
                <th className="py-3 px-4">LAST ACTION</th>
                <th className="py-3 px-6 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px]">
              {complianceTasks.map((task) => {
                const st = taskStatusInfo(task, curMonthIdx);
                const nd = nextDueInfo(task?.due);
                return (
                  <tr
                    key={task.id}
                    onClick={() => onNavigateTab("compliance-tracker")}
                    className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white">{task.title}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 whitespace-nowrap">{curPeriod}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300 whitespace-nowrap">{nd.shortLabel}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{defaultOwnerFor(task)}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400">
                      {task.lastAction || (st.kind === "done" ? "Filed & acknowledged" : "Data prepared")}
                    </td>
                    <td className={`py-3.5 px-6 text-right font-bold whitespace-nowrap ${st.colorClass}`}>{st.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
        COMPLIANCE • Dates synced live with Compliance Tracker &amp; Owner Mobile App
      </p>

      <AddComplianceTaskModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(task) => onSaveTasks([...complianceTasks, task])}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 2. CATEGORY VIEW (GST, TDS, ITR & ROC, PF/ESI/PT, Licences, Labour)
// ─────────────────────────────────────────────────────────────────────────
export function ComplianceCategoryView({
  categoryKey,
  complianceTasks,
  onSaveTasks,
  onNavigateTab,
}: {
  categoryKey: ComplianceCategoryKey;
  complianceTasks: any[];
  onSaveTasks: (next: any[]) => void;
  onNavigateTab: (tab: string) => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const meta = COMPLIANCE_CATEGORIES.find((c) => c.key === categoryKey)!;
  const Icon = meta.icon;
  const tasks = complianceTasks.filter((t) => inferCategory(t) === categoryKey);

  const cycleMonth = (taskId: string, monthIdx: number) => {
    const next = complianceTasks.map((t) => {
      if (t.id !== taskId) return t;
      const arr = Array.isArray(t.months) && t.months.length === 12 ? [...t.months] : Array(12).fill(null);
      const cur = normalizeMonthStatus(arr[monthIdx]);
      arr[monthIdx] = cur === null ? "done" : cur === "done" ? "ongoing" : cur === "ongoing" ? "missed" : null;
      return { ...t, months: arr, lastAction: `Updated ${MONTHS_SHORT[monthIdx]} status` };
    });
    onSaveTasks(next);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            Compliance <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">{meta.label}</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: meta.barColor }}
            >
              <Icon size={18} />
            </span>
            {meta.label}
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{meta.description}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab("compliance-tracker")}
            className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Full Tracker
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus size={15} />
            Add task
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
        <span>Click any month chip to cycle:</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Done</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Ongoing</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Missed</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-slate-200 dark:bg-zinc-700" /> Pending</span>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-12 text-center space-y-3">
          <Icon size={28} className="mx-auto text-slate-300 dark:text-zinc-600" />
          <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">No {meta.label} items yet</p>
          <p className="text-xs text-slate-400">Click <strong>+ Add task</strong> to track deadlines for this compliance area.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => {
            const months = Array.isArray(task.months) && task.months.length === 12 ? task.months : Array(12).fill(null);
            return (
              <div
                key={task.id}
                className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">{task.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      Due: <strong className="text-slate-700 dark:text-zinc-200">{task.due}</strong> · Owner:{" "}
                      <strong>{defaultOwnerFor(task)}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200">
                      {task.status || "Ongoing"}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSaveTasks(complianceTasks.filter((x) => x.id !== task.id))}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                      title="Delete task"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {MONTHS_SHORT.map((m, idx) => {
                    const st = normalizeMonthStatus(months[idx]);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => cycleMonth(task.id, idx)}
                        className={`py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          st === "done"
                            ? "bg-emerald-500 text-white hover:bg-emerald-600"
                            : st === "ongoing"
                            ? "bg-amber-400 text-slate-900 hover:bg-amber-500"
                            : st === "missed"
                            ? "bg-rose-500 text-white hover:bg-rose-600"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                        }`}
                        title={`${m}: ${st || "pending"} (click to change)`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddComplianceTaskModal
        open={addOpen}
        defaultCategory={categoryKey}
        onClose={() => setAddOpen(false)}
        onSave={(task) => onSaveTasks([...complianceTasks, task])}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 3. DUE-DATE CALENDAR
// ─────────────────────────────────────────────────────────────────────────
export function ComplianceCalendar({
  complianceTasks,
  onNavigateTab,
}: {
  complianceTasks: any[];
  onNavigateTab: (tab: string) => void;
}) {
  const now = new Date();
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const tasksByDay = useMemo(() => {
    const map: Record<number, any[]> = {};
    complianceTasks.forEach((t) => {
      const { day, monthIdx } = parseDueDay(t?.due);
      if (monthIdx === null || monthIdx === viewMonth) {
        if (!map[day]) map[day] = [];
        map[day].push(t);
      }
    });
    return map;
  }, [complianceTasks, viewMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewMonth(d.getMonth());
    setViewYear(d.getFullYear());
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            Compliance <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Due-date Calendar</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Due-date Calendar</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Monthly overview of every statutory filing and payment deadline
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            ← Prev
          </button>
          <span className="px-4 py-2 rounded-lg bg-[#16375B] text-white text-xs font-bold min-w-[140px] text-center">
            {MONTHS_FULL[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="grid grid-cols-7 bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2.5 text-center">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-zinc-800">
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`blank-${i}`} className="min-h-[84px] bg-slate-50/40 dark:bg-zinc-900/50" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const items = tasksByDay[day] || [];
            const isToday = day === now.getDate() && viewMonth === now.getMonth() && viewYear === now.getFullYear();
            return (
              <div
                key={day}
                className={`min-h-[84px] p-2 ${isToday ? "bg-amber-50/60 dark:bg-amber-500/10" : ""}`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                    isToday ? "bg-[#D97706] text-white" : "text-slate-600 dark:text-zinc-300"
                  }`}
                >
                  {day}
                </span>
                <div className="mt-1 space-y-1">
                  {items.map((t) => {
                    const st = taskStatusInfo(t, viewMonth);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onNavigateTab("compliance-tracker")}
                        className={`w-full text-left text-[10px] font-bold px-1.5 py-1 rounded truncate cursor-pointer ${
                          st.kind === "done"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : st.kind === "overdue"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300"
                        }`}
                        title={t.title}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 4. COMPLIANCE REPORTS
// ─────────────────────────────────────────────────────────────────────────
export function ComplianceReports({
  companyName,
  complianceTasks,
  onNavigateTab,
}: {
  companyName?: string;
  complianceTasks: any[];
  onNavigateTab: (tab: string) => void;
}) {
  const curMonthIdx = new Date().getMonth();
  const completedCount = complianceTasks.filter((t) => taskStatusInfo(t, curMonthIdx).kind === "done").length;
  const overdueCount = complianceTasks.filter((t) => taskStatusInfo(t, curMonthIdx).kind === "overdue").length;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            Compliance <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Reports</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Compliance Reports</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Download statutory filing status across all 12 months in Excel-ready CSV format
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadComplianceCsv({ companyName, complianceTasks })}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16375B] hover:bg-[#102945] text-white text-xs font-semibold shadow-sm cursor-pointer"
        >
          <Download size={14} />
          Download Excel / CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Tracked Filings</span>
            <Clock size={16} className="text-[#16375B] dark:text-sky-300" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{complianceTasks.length}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Completed ({MONTHS_SHORT[curMonthIdx]})</span>
            <CheckCircle2 size={16} className="text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{completedCount}</p>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase text-slate-400">Overdue ({MONTHS_SHORT[curMonthIdx]})</span>
            <AlertTriangle size={16} className="text-rose-500" />
          </div>
          <p className="text-3xl font-extrabold text-rose-600 mt-2">{overdueCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {COMPLIANCE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const items = complianceTasks.filter((t) => inferCategory(t) === cat.key);
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => onNavigateTab(cat.tabId)}
              className="text-left bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">{cat.label}</span>
                <Icon size={16} className="text-amber-600" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
                {items.length} <span className="text-xs font-medium text-slate-400">task{items.length === 1 ? "" : "s"}</span>
              </p>
              <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                <span>Owner: {cat.ownerDefault}</span>
                <ArrowRight size={13} className="text-amber-600" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
