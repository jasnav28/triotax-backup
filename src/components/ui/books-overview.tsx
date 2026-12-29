import React, { useMemo, useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Download, X, FileText, ShoppingCart, Receipt, Wallet, Users, ArrowRight, Eye } from "lucide-react";

const FY_MONTHS: { label: string; monthIndex: number }[] = [
  { label: "APR", monthIndex: 3 },
  { label: "MAY", monthIndex: 4 },
  { label: "JUN", monthIndex: 5 },
  { label: "JUL", monthIndex: 6 },
  { label: "AUG", monthIndex: 7 },
  { label: "SEP", monthIndex: 8 },
  { label: "OCT", monthIndex: 9 },
  { label: "NOV", monthIndex: 10 },
  { label: "DEC", monthIndex: 11 },
  { label: "JAN", monthIndex: 0 },
  { label: "FEB", monthIndex: 1 },
  { label: "MAR", monthIndex: 2 },
];

const FULL_MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SHORT_MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseDateSafe(raw?: string): Date | null {
  if (!raw) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw).trim());
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `₹${Math.round(safe).toLocaleString("en-IN")}`;
}

function formatShortDate(raw?: string): string {
  const d = parseDateSafe(raw);
  if (!d) return raw || "—";
  return `${d.getDate()} ${SHORT_MONTH_NAMES[d.getMonth()]}`;
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCompiledBooksCsv(params: {
  companyName?: string;
  invoices: any[];
  purchases: any[];
  expenses: any[];
  payments: any[];
}) {
  const rows: string[][] = [
    ["SECTION", "DATE", "REFERENCE", "PARTY", "CATEGORY / METHOD", "AMOUNT (INR)", "STATUS"],
  ];

  params.invoices.forEach((inv) => {
    rows.push([
      "Sales",
      String(inv?.invoiceDate || ""),
      String(inv?.invoiceNumber || ""),
      String(inv?.customer || ""),
      String(inv?.gstTreatment || "Tax Invoice"),
      String(Number(inv?.amount || 0)),
      String(inv?.status || "Unpaid"),
    ]);
  });

  params.purchases.forEach((p) => {
    rows.push([
      "Purchase",
      String(p?.date || ""),
      String(p?.billNumber || ""),
      String(p?.vendor || ""),
      String(p?.category || "Purchase"),
      String(Number(p?.amount || 0)),
      String(p?.status || "Pending"),
    ]);
  });

  params.expenses.forEach((ex) => {
    rows.push([
      "Expense",
      String(ex?.date || ""),
      `EXP-${String(ex?.id || "").slice(-4)}`,
      String(ex?.title || ""),
      String(ex?.category || "Expense"),
      String(Number(ex?.amount || 0)),
      String(ex?.status || "Paid"),
    ]);
  });

  params.payments.forEach((pay) => {
    rows.push([
      `Payment (${pay?.type || "Inflow"})`,
      String(pay?.date || ""),
      String(pay?.ref || ""),
      String(pay?.party || pay?.title || ""),
      String(pay?.method || "Bank"),
      String(Number(pay?.amount || 0)),
      String(pay?.status || "Cleared"),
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
  a.download = `${safeName || "triotax"}-books-periodical-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type Props = {
  companyName?: string;
  invoices: any[];
  purchases: any[];
  expenses: any[];
  payments: any[];
  onNavigateTab: (tab: string) => void;
  onViewInvoice?: (invoice: any) => void;
  onCreateInvoice?: () => void;
  onCreatePurchase?: () => void;
  onCreateExpense?: () => void;
  onCreatePayment?: () => void;
  onCreateCustomer?: () => void;
};

type DrilldownState = {
  type: "sales" | "purchase";
  monthLabel: string;
  monthIndex: number;
  items: any[];
} | null;

export function BooksOverview({
  companyName,
  invoices,
  purchases,
  expenses,
  payments,
  onNavigateTab,
  onViewInvoice,
  onCreateInvoice,
  onCreatePurchase,
  onCreateExpense,
  onCreatePayment,
  onCreateCustomer,
}: Props) {
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [drilldown, setDrilldown] = useState<DrilldownState>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setCreateMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const now = new Date();
  const currentMonthTitle = `${FULL_MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;

  // Group live Sales invoices & Purchase bills by month (0..11) for the Income & expenses matrix
  const monthlyData = useMemo(() => {
    const salesByMonth: Record<number, any[]> = {};
    const purchaseByMonth: Record<number, any[]> = {};
    for (let m = 0; m < 12; m++) {
      salesByMonth[m] = [];
      purchaseByMonth[m] = [];
    }

    (Array.isArray(invoices) ? invoices : []).forEach((inv) => {
      const d = parseDateSafe(inv?.invoiceDate);
      if (d) salesByMonth[d.getMonth()].push(inv);
    });
    (Array.isArray(purchases) ? purchases : []).forEach((p) => {
      const d = parseDateSafe(p?.date);
      if (d) purchaseByMonth[d.getMonth()].push(p);
    });

    return FY_MONTHS.map(({ label, monthIndex }) => {
      const sItems = salesByMonth[monthIndex];
      const pItems = purchaseByMonth[monthIndex];
      const sTotal = sItems.reduce((sum, x) => sum + (Number(x?.amount) || 0), 0);
      const pTotal = pItems.reduce((sum, x) => sum + (Number(x?.amount) || 0), 0);
      return {
        label,
        monthIndex,
        salesTotal: sTotal,
        salesItems: sItems,
        purchaseTotal: pTotal,
        purchaseItems: pItems,
      };
    });
  }, [invoices, purchases]);

  // Combined newest-first recent transactions from Sales & Purchases
  const recentTransactions = useMemo(() => {
    const combined: Array<{
      key: string;
      sortTime: number;
      date: string;
      party: string;
      ref: string;
      type: "Sales" | "Purchase";
      amount: number;
      status: string;
      rawInvoice?: any;
    }> = [];

    (Array.isArray(invoices) ? invoices : []).forEach((inv) => {
      const d = parseDateSafe(inv?.invoiceDate);
      combined.push({
        key: `inv-${inv?.id ?? inv?.invoiceNumber}`,
        sortTime: d ? d.getTime() : 0,
        date: formatShortDate(inv?.invoiceDate),
        party: String(inv?.customer || "Customer"),
        ref: String(inv?.invoiceNumber || "—"),
        type: "Sales",
        amount: Number(inv?.amount) || 0,
        status: String(inv?.status || "Unpaid"),
        rawInvoice: inv,
      });
    });

    (Array.isArray(purchases) ? purchases : []).forEach((p) => {
      const d = parseDateSafe(p?.date);
      combined.push({
        key: `pur-${p?.id ?? p?.billNumber}`,
        sortTime: d ? d.getTime() : 0,
        date: formatShortDate(p?.date),
        party: String(p?.vendor || "Vendor"),
        ref: String(p?.billNumber || "—"),
        type: "Purchase",
        amount: Number(p?.amount) || 0,
        status: String(p?.status || "Pending"),
      });
    });

    return combined.sort((a, b) => b.sortTime - a.sortTime).slice(0, 10);
  }, [invoices, purchases]);

  const statusTone = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes("paid") || s.includes("cleared") || s.includes("settled")) {
      return "text-emerald-600 dark:text-emerald-400";
    }
    if (s.includes("overdue") || s.includes("unpaid")) {
      return "text-rose-500 dark:text-rose-400";
    }
    return "text-amber-500 dark:text-amber-400";
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Top action row: + Create button + Export Periodical CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Books <span className="text-slate-400 font-normal mx-1">/</span> Overview
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-zinc-400">
            Here&apos;s your business financial snapshot for the month of{" "}
            <strong className="text-slate-800 dark:text-zinc-100">{currentMonthTitle}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadCompiledBooksCsv({
                companyName,
                invoices,
                purchases,
                expenses,
                payments,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            title="Download compiled periodical report (Sales, Purchases, Expenses, Payments)"
          >
            <Download size={14} />
            <span>Export Report</span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setCreateMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#1A64E5] hover:bg-[#1554C4] text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Create</span>
            </button>

            <AnimatePresence>
              {createMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl py-1.5 z-40"
                >
                  {[
                    { label: "Sales Invoice", icon: FileText, action: () => onCreateInvoice?.() },
                    { label: "Customer", icon: Users, action: () => onCreateCustomer?.() },
                    { label: "Purchase Bill", icon: ShoppingCart, action: () => onCreatePurchase?.() },
                    { label: "Expense", icon: Receipt, action: () => onCreateExpense?.() },
                    { label: "Payment Entry", icon: Wallet, action: () => onCreatePayment?.() },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setCreateMenuOpen(false);
                          item.action();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        <Icon size={14} className="text-[#5D4373] dark:text-purple-300" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Income & expenses FY Monthly Matrix (click any Sales or Purchase cell to view that month's list!) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Income &amp; expenses
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Click any Sales or Purchase value to open the list of invoices/bills for that month
            </p>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#5D4373]/10 text-[#5D4373] dark:bg-purple-500/20 dark:text-purple-300">
            FY Apr – Mar
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-800/50 border-b border-slate-100 dark:border-zinc-800">
                <th className="py-3 px-5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 w-28">
                  Type
                </th>
                {monthlyData.map((col) => (
                  <th
                    key={col.label}
                    className={`py-3 px-2.5 text-[11px] font-bold uppercase tracking-wider text-center ${
                      col.monthIndex === now.getMonth()
                        ? "text-[#E11D48] dark:text-rose-400"
                        : "text-slate-500 dark:text-zinc-400"
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
              {/* Sales row */}
              <tr>
                <td className="py-3.5 px-5 font-bold text-slate-800 dark:text-zinc-100">Sales</td>
                {monthlyData.map((col) => (
                  <td key={`s-${col.label}`} className="py-2 px-1.5 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setDrilldown({
                          type: "sales",
                          monthLabel: FULL_MONTH_NAMES[col.monthIndex],
                          monthIndex: col.monthIndex,
                          items: col.salesItems,
                        })
                      }
                      title={`View ${col.salesItems.length} sales invoice(s) for ${FULL_MONTH_NAMES[col.monthIndex]}`}
                      className={`w-full px-2 py-2 rounded-lg font-semibold transition-all cursor-pointer tabular-nums ${
                        col.salesTotal > 0
                          ? "text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 hover:ring-1 hover:ring-emerald-300"
                          : "text-slate-400 dark:text-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {formatINR(col.salesTotal)}
                    </button>
                  </td>
                ))}
              </tr>

              {/* Purchase row */}
              <tr>
                <td className="py-3.5 px-5 font-bold text-slate-800 dark:text-zinc-100">Purchase</td>
                {monthlyData.map((col) => (
                  <td key={`p-${col.label}`} className="py-2 px-1.5 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setDrilldown({
                          type: "purchase",
                          monthLabel: FULL_MONTH_NAMES[col.monthIndex],
                          monthIndex: col.monthIndex,
                          items: col.purchaseItems,
                        })
                      }
                      title={`View ${col.purchaseItems.length} purchase bill(s) for ${FULL_MONTH_NAMES[col.monthIndex]}`}
                      className={`w-full px-2 py-2 rounded-lg font-semibold transition-all cursor-pointer tabular-nums ${
                        col.purchaseTotal > 0
                          ? "text-amber-700 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 hover:ring-1 hover:ring-amber-300"
                          : "text-slate-400 dark:text-zinc-600 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {formatINR(col.purchaseTotal)}
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent transactions Table (matching Page-2 wireframe) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Recent transactions
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab("sales")}
            className="text-xs font-semibold text-[#1A64E5] dark:text-sky-400 hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-y border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-6">DATE</th>
                <th className="py-3 px-4">CUSTOMER / VENDOR</th>
                <th className="py-3 px-4">REFERENCE</th>
                <th className="py-3 px-4">TYPE</th>
                <th className="py-3 px-4 text-right">AMOUNT</th>
                <th className="py-3 px-6 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px]">
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 dark:text-zinc-500 text-xs">
                    No transactions recorded yet. Click <strong>+ Create</strong> to add your first invoice or purchase bill.
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => (
                  <tr
                    key={tx.key}
                    onClick={() => {
                      if (tx.rawInvoice && onViewInvoice) onViewInvoice(tx.rawInvoice);
                      else onNavigateTab(tx.type === "Sales" ? "sales" : "purchases");
                    }}
                    className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-semibold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-zinc-300 font-medium">
                      {tx.party}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 font-mono text-xs">
                      {tx.ref}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">
                      {tx.type}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-800 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      {formatINR(tx.amount)}
                    </td>
                    <td className={`py-3.5 px-6 text-right font-bold whitespace-nowrap ${statusTone(tx.status)}`}>
                      {tx.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Month Drilldown Modal (Sales Invoices or Purchase Bills for clicked month) */}
      <AnimatePresence>
        {drilldown && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setDrilldown(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800 bg-[#5D4373] text-white">
                <div>
                  <h3 className="text-base font-bold">
                    {drilldown.type === "sales" ? "Sales Invoices" : "Purchase Bills"} — {drilldown.monthLabel}
                  </h3>
                  <p className="text-xs text-white/75 mt-0.5">
                    {drilldown.items.length} record{drilldown.items.length === 1 ? "" : "s"} · Total{" "}
                    {formatINR(drilldown.items.reduce((s, x) => s + (Number(x?.amount) || 0), 0))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrilldown(null)}
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {drilldown.items.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 dark:text-zinc-500 text-sm">
                    No {drilldown.type === "sales" ? "sales invoices" : "purchase bills"} found for {drilldown.monthLabel}.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-200 dark:border-zinc-700 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">{drilldown.type === "sales" ? "Invoice #" : "Bill #"}</th>
                          <th className="py-2.5 px-3">{drilldown.type === "sales" ? "Customer" : "Vendor"}</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                          <th className="py-2.5 px-3 text-right">Status</th>
                          {drilldown.type === "sales" && onViewInvoice && <th className="py-2.5 px-3 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                        {drilldown.items.map((item, idx) => (
                          <tr key={item?.id ?? idx} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40">
                            <td className="py-3 px-3 font-medium text-slate-700 dark:text-zinc-300 whitespace-nowrap">
                              {formatShortDate(drilldown.type === "sales" ? item?.invoiceDate : item?.date)}
                            </td>
                            <td className="py-3 px-3 font-mono text-slate-600 dark:text-zinc-400">
                              {drilldown.type === "sales" ? item?.invoiceNumber : item?.billNumber}
                            </td>
                            <td className="py-3 px-3 font-semibold text-slate-800 dark:text-zinc-100">
                              {drilldown.type === "sales" ? item?.customer : item?.vendor}
                            </td>
                            <td className="py-3 px-3 text-right font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                              {formatINR(Number(item?.amount) || 0)}
                            </td>
                            <td className={`py-3 px-3 text-right font-bold whitespace-nowrap ${statusTone(String(item?.status || ""))}`}>
                              {item?.status || "—"}
                            </td>
                            {drilldown.type === "sales" && onViewInvoice && (
                              <td className="py-3 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDrilldown(null);
                                    onViewInvoice(item);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-zinc-800 hover:bg-[#5D4373] hover:text-white text-slate-700 dark:text-zinc-200 font-semibold transition-colors cursor-pointer"
                                >
                                  <Eye size={12} />
                                  View
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/40">
                <button
                  type="button"
                  onClick={() => {
                    const target = drilldown.type === "sales" ? "sales" : "purchases";
                    setDrilldown(null);
                    onNavigateTab(target);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5D4373] dark:text-purple-300 hover:underline cursor-pointer"
                >
                  <span>Open full {drilldown.type === "sales" ? "Sales" : "Purchases"} page</span>
                  <ArrowRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setDrilldown(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-zinc-700 hover:bg-slate-300 dark:hover:bg-zinc-600 text-slate-800 dark:text-white text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default BooksOverview;
