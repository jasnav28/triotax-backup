import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  Users,
  FileEdit,
  Shield,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  FileCheck2,
  RefreshCw,
} from "lucide-react";

export type WorkspaceModule = "hub" | "all" | "books" | "people" | "compliance" | "docs";

export interface HubModuleDef {
  key: Exclude<WorkspaceModule, "hub" | "all">;
  title: string;
  subtitle: string;
  tabs: string[];
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  iconBg: string;
  iconColor: string;
  hoverRing: string;
  defaultTab: string;
}

export const WORKSPACE_MODULE_TABS: Record<Exclude<WorkspaceModule, "hub" | "all">, string[]> = {
  books: ["books-home", "customers", "sales", "purchases", "expenses", "payments-tracker", "credit-ledger", "reports"],
  people: [
    "people-home",
    "people-employees",
    "people-attendance",
    "people-leaves",
    "payroll",
    "people-advances",
    "people-reimbursements",
    "people-payslips",
    "people-reports",
  ],
  compliance: [
    "compliance-home",
    "compliance-gst",
    "compliance-tds",
    "compliance-itr-roc",
    "compliance-pf-esi",
    "compliance-licences",
    "compliance-labour",
    "compliance-calendar",
    "compliance-reports",
    "compliance-tracker",
    "reports",
  ],
  docs: [
    "docs-home",
    "documents",
    "docs-certificates",
    "docs-agreements",
    "docs-employees",
    "docs-shared",
    "docs-approvals",
    "docs-others",
  ],
};

export const MODULE_THEMES: Record<
  WorkspaceModule,
  {
    sidebarBg: string;
    headerBg: string;
    activePillBg: string;
    accentBadgeBg: string;
    label: string;
  }
> = {
  hub: {
    sidebarBg: "#003153",
    headerBg: "#003153",
    activePillBg: "rgba(255,255,255,0.18)",
    accentBadgeBg: "rgba(56,189,248,0.22)",
    label: "HUB",
  },
  all: {
    sidebarBg: "#003153",
    headerBg: "#003153",
    activePillBg: "rgba(255,255,255,0.18)",
    accentBadgeBg: "rgba(56,189,248,0.22)",
    label: "ALL MODULES",
  },
  books: {
    sidebarBg: "#5D4373",
    headerBg: "#5D4373",
    activePillBg: "#E11D48",
    accentBadgeBg: "rgba(225,29,72,0.25)",
    label: "BOOKS",
  },
  people: {
    sidebarBg: "#1A4F60",
    headerBg: "#1A4F60",
    activePillBg: "#2563EB",
    accentBadgeBg: "rgba(37,99,235,0.28)",
    label: "PEOPLE",
  },
  compliance: {
    sidebarBg: "#16375B",
    headerBg: "#16375B",
    activePillBg: "#D97706",
    accentBadgeBg: "rgba(217,119,6,0.28)",
    label: "COMPLIANCE",
  },
  docs: {
    sidebarBg: "#111C2D",
    headerBg: "#111C2D",
    activePillBg: "#059669",
    accentBadgeBg: "rgba(5,150,105,0.28)",
    label: "DOCS MANAGEMENT",
  },
};

const COMPLIANCE_TICKER_ITEMS = [
  { label: "GST Returns", status: "Auto-tracked", icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-400" },
  { label: "TDS Filings", status: "Deadlines active", icon: FileCheck2, color: "text-amber-600 dark:text-amber-400" },
  { label: "ROC Compliance", status: "Synced live", icon: Shield, color: "text-sky-600 dark:text-sky-400" },
  { label: "License Renewals", status: "Smart reminders", icon: RefreshCw, color: "text-teal-600 dark:text-teal-400" },
];

type Props = {
  username: string;
  companyName?: string;
  isWebStaff?: boolean;
  staffDisplayName?: string;
  allowedTabs: string[];
  onSelectModule: (mod: Exclude<WorkspaceModule, "hub" | "all">, targetTab: string) => void;
  onOpenDashboard: () => void;
  onLockedClick?: (label: string) => void;
  stats?: {
    complianceDone?: number;
    complianceTotal?: number;
  };
};

export function WorkspaceHub({
  username,
  companyName,
  isWebStaff,
  staffDisplayName,
  allowedTabs,
  onSelectModule,
  onOpenDashboard,
  onLockedClick,
  stats,
}: Props) {
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % COMPLIANCE_TICKER_ITEMS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  const canAccessTab = (tabId: string) => !isWebStaff || allowedTabs.includes(tabId);

  const modules: HubModuleDef[] = [
    {
      key: "books",
      title: "BOOKS",
      subtitle: "Sales • Purchases • Payments",
      tabs: WORKSPACE_MODULE_TABS.books,
      icon: LayoutGrid,
      iconBg: "bg-rose-50 dark:bg-rose-500/15",
      iconColor: "text-rose-600 dark:text-rose-400",
      hoverRing: "hover:border-rose-200 dark:hover:border-rose-500/40 hover:shadow-rose-100/70 dark:hover:shadow-rose-950/30",
      defaultTab: "books-home",
    },
    {
      key: "people",
      title: "PEOPLE",
      subtitle: "HR • Payroll • Leaves",
      tabs: WORKSPACE_MODULE_TABS.people,
      icon: Users,
      iconBg: "bg-blue-600",
      iconColor: "text-white",
      hoverRing: "hover:border-blue-200 dark:hover:border-blue-500/40 hover:shadow-blue-100/70 dark:hover:shadow-blue-950/30",
      defaultTab: "people-home",
    },
    {
      key: "compliance",
      title: "COMPLIANCE",
      subtitle: "GST • TDS • ROC • Renewals",
      tabs: WORKSPACE_MODULE_TABS.compliance,
      icon: FileEdit,
      iconBg: "bg-amber-500",
      iconColor: "text-white",
      hoverRing: "hover:border-amber-200 dark:hover:border-amber-500/40 hover:shadow-amber-100/70 dark:hover:shadow-amber-950/30",
      defaultTab: "compliance-home",
    },
    {
      key: "docs",
      title: "DOCS MANAGEMENT",
      subtitle: "Documents • Certificates • Agreements",
      tabs: WORKSPACE_MODULE_TABS.docs,
      icon: Shield,
      iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
      iconColor: "text-emerald-500 dark:text-emerald-400",
      hoverRing: "hover:border-emerald-200 dark:hover:border-emerald-500/40 hover:shadow-emerald-100/70 dark:hover:shadow-emerald-950/30",
      defaultTab: "docs-home",
    },
  ];

  const activeTicker = COMPLIANCE_TICKER_ITEMS[tickerIdx];
  const TickerIcon = activeTicker.icon;
  const displayName = isWebStaff ? staffDisplayName || username : username;
  const dashboardAllowed = canAccessTab("home");

  return (
    <div className="min-h-full w-full relative overflow-hidden flex flex-col justify-center px-6 sm:px-10 lg:px-12 py-10 sm:py-14">
      {/* Subtle ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-sky-100/55 dark:bg-sky-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-20 w-96 h-96 rounded-full bg-emerald-100/45 dark:bg-emerald-500/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[1280px] mx-auto">
        {/* Hero Headline + Subtle Live Compliance Animation */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 sm:mb-12"
        >
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-[#2B547E] dark:text-sky-100 leading-tight">
            One Platform. Complete Business Management.
          </h1>

          {/* Clean borderless Live Compliance Status Animation */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <motion.div
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              className="inline-flex items-center gap-2.5"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <Sparkles size={13} className="text-[#003153]/70 dark:text-sky-300" />
              <div className="h-5 overflow-hidden flex items-center">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={activeTicker.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#1E4468] dark:text-sky-100"
                  >
                    <TickerIcon size={14} className={activeTicker.color} />
                    <span>{activeTicker.label}</span>
                    <span className="text-slate-400">•</span>
                    <span className="font-medium text-slate-600 dark:text-zinc-300">{activeTicker.status}</span>
                  </motion.span>
                </AnimatePresence>
              </div>
            </motion.div>

            {stats?.complianceTotal ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-emerald-700 dark:text-emerald-300"
              >
                <span className="hidden sm:inline text-slate-300 dark:text-zinc-700 mr-2">|</span>
                <CheckCircle2 size={14} />
                <span>
                  {stats.complianceDone || 0}/{stats.complianceTotal} filings tracked
                </span>
              </motion.div>
            ) : null}
          </div>
        </motion.div>

        {/* 4 Pillar Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {modules.map((mod, idx) => {
            const Icon = mod.icon;
            const hasAccess = mod.tabs.some(canAccessTab);

            return (
              <motion.button
                key={mod.key}
                type="button"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.38,
                  delay: 0.06 + idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={hasAccess ? { y: -5, transition: { duration: 0.18 } } : undefined}
                whileTap={hasAccess ? { scale: 0.985 } : undefined}
                onClick={() => {
                  if (!hasAccess) {
                    onLockedClick?.(mod.title);
                    return;
                  }
                  onSelectModule(mod.key, mod.defaultTab);
                }}
                aria-disabled={!hasAccess}
                className={`group relative flex flex-col items-center justify-center text-center min-h-[250px] sm:min-h-[275px] rounded-[28px] bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 px-6 py-10 transition-all duration-200 ${
                  hasAccess
                    ? `cursor-pointer shadow-[0_6px_28px_-14px_rgba(15,23,42,0.12)] hover:shadow-xl ${mod.hoverRing}`
                    : "cursor-not-allowed opacity-70 bg-slate-50/70 dark:bg-zinc-900/50"
                }`}
              >
                {!hasAccess && (
                  <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                    <Lock size={11} />
                    Locked
                  </span>
                )}

                <div className={`flex flex-col items-center ${!hasAccess ? "blur-[1.6px] select-none" : ""}`}>
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-7 shadow-xs transition-transform duration-200 ${
                      hasAccess ? "group-hover:scale-105" : ""
                    } ${mod.iconBg}`}
                  >
                    <Icon size={28} className={mod.iconColor} strokeWidth={2.2} />
                  </div>

                  <h2 className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-[#0B1D33] dark:text-white leading-snug">
                    {mod.title}
                  </h2>

                  <p className="mt-2.5 text-[13px] font-medium text-slate-600 dark:text-zinc-400 leading-relaxed">
                    {mod.subtitle}
                  </p>
                </div>

                {hasAccess && (
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#003153] dark:text-sky-300 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <span>Open workspace</span>
                    <ArrowRight size={13} />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Bottom status line */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 dark:text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>
              Signed in as <strong className="text-slate-600 dark:text-zinc-300">{displayName}</strong>
              {companyName ? ` • ${companyName}` : ""}
            </span>
          </div>
          {dashboardAllowed && (
            <button
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-1.5 text-[#003153] dark:text-sky-300 font-semibold hover:underline cursor-pointer"
            >
              <span>View complete dashboard</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkspaceHub;
