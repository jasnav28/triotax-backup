import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  RefreshCw,
  Search,
  Receipt,
  Building2,
  X,
  ArrowDownLeft,
  Filter,
} from "lucide-react";
import {
  SalesGstAuditRow,
  buildSalesGstRowsFromUser,
  summarizeSalesGstRows,
  downloadSalesGstCsv,
} from "./gst-utils";

interface Props {
  users: any[];
  getCleanApiUrl: (endpoint: string) => string;
}

const fmtINR = (val: number) =>
  `₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const AdminUsersSalesGst: React.FC<Props> = ({ users, getCleanApiUrl }) => {
  const [rows, setRows] = useState<SalesGstAuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedUser, setSelectedUser] = useState<string>("all");
  const [selectedMonth, setSelectedMonth] = useState<string>(""); // YYYY-MM or empty = all
  const [supplyFilter, setSupplyFilter] = useState<"all" | "INTRA_STATE" | "INTER_STATE">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailRow, setDetailRow] = useState<SalesGstAuditRow | null>(null);

  const loadAllUsersGst = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      // 1) Try dedicated server-side aggregation endpoint first
      try {
        const resp = await fetch(getCleanApiUrl("admin/sales-gst"));
        if (resp.ok) {
          const payload = await resp.json();
          if (payload && Array.isArray(payload.rows)) {
            setRows(payload.rows);
            return;
          }
        }
      } catch {
        // Fallback gracefully below if backend endpoint isn't deployed yet
      }

      // 2) Fallback: fetch every user's data and aggregate locally with exact paisawise math
      let userList = Array.isArray(users) ? users : [];
      if (userList.length === 0) {
        const uResp = await fetch(getCleanApiUrl("users"));
        if (uResp.ok) {
          const parsed = await uResp.json();
          userList = Array.isArray(parsed) ? parsed : parsed?.users || [];
        }
      }

      const aggregated: SalesGstAuditRow[] = [];
      await Promise.all(
        userList.map(async (u) => {
          let data: any = null;
          try {
            const dResp = await fetch(getCleanApiUrl(`users/${u.username}/data`));
            if (dResp.ok) {
              const json = await dResp.json();
              data = json?.data || json;
            }
          } catch {}
          if (!data) {
            try {
              const local = localStorage.getItem(`triotax_user_data_${u.username}`);
              if (local) data = JSON.parse(local);
            } catch {}
          }
          if (data) {
            aggregated.push(...buildSalesGstRowsFromUser(u, data));
          }
        })
      );

      aggregated.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setRows(aggregated);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load users sales GST data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllUsersGst();
  }, [users.length]);

  const companyOptions = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => {
      if (u?.username) map.set(u.username, u.company_name || u.companyName || u.username);
    });
    rows.forEach((r) => {
      if (r.username && !map.has(r.username)) map.set(r.username, r.companyName || r.username);
    });
    return Array.from(map.entries()).map(([username, companyName]) => ({ username, companyName }));
  }, [users, rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (selectedUser !== "all" && r.username !== selectedUser) return false;
      if (selectedMonth && !String(r.date || "").startsWith(selectedMonth)) return false;
      if (supplyFilter !== "all" && r.supplyType !== supplyFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${r.companyName} ${r.username} ${r.refNumber} ${r.customerName} ${r.customerGstin} ${r.placeOfSupply} ${r.sellerGstin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, selectedUser, selectedMonth, supplyFilter, searchQuery]);

  const summary = useMemo(() => summarizeSalesGstRows(filteredRows), [filteredRows]);

  // Per-company net GST breakdown for filing overview
  const companyBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { username: string; companyName: string; sellerGstin: string; count: number; taxable: number; cgst: number; sgst: number; igst: number; totalTax: number }
    >();
    filteredRows.forEach((r) => {
      if (!map.has(r.username)) {
        map.set(r.username, {
          username: r.username,
          companyName: r.companyName,
          sellerGstin: r.sellerGstin,
          count: 0,
          taxable: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalTax: 0,
        });
      }
      const entry = map.get(r.username)!;
      entry.count += 1;
      entry.taxable += r.taxableValue;
      entry.cgst += r.cgst;
      entry.sgst += r.sgst;
      entry.igst += r.igst;
      entry.totalTax += r.totalTax;
    });
    return Array.from(map.values()).sort((a, b) => b.totalTax - a.totalTax);
  }, [filteredRows]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#003153] text-white flex items-center justify-center">
              <Receipt size={18} />
            </span>
            Users Sales GST
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Consolidated outward GST audit across all registered businesses for government GSTR-1 / GSTR-3B filing (credit notes subtracted automatically)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAllUsersGst}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => downloadSalesGstCsv(filteredRows, `${selectedUser}-${selectedMonth || "all-months"}`)}
            disabled={filteredRows.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#003153] hover:bg-[#00243D] disabled:opacity-50 text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Download size={14} />
            Export GST Filing CSV
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* 5 Summary Cards (Taxable Value, CGST, SGST, IGST, Net Total GST) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Taxable Value</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">{fmtINR(summary.totalTaxable)}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {summary.invoiceCount} invoice{summary.invoiceCount === 1 ? "" : "s"}
            {summary.returnCount > 0 ? ` · ${summary.returnCount} return${summary.returnCount === 1 ? "" : "s"}` : ""}
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Total CGST</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">{fmtINR(summary.totalCGST)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Same State (50%)</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Total SGST</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">{fmtINR(summary.totalSGST)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Same State (50%)</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Total IGST</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">{fmtINR(summary.totalIGST)}</p>
          <p className="text-[11px] text-slate-500 mt-1">Different State (100%)</p>
        </div>

        <div className="bg-[#003153] text-white rounded-2xl p-4 shadow-sm">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-sky-200">Net Total GST</p>
          <p className="text-xl font-extrabold mt-1.5 tabular-nums">{fmtINR(summary.totalTax)}</p>
          <p className="text-[11px] text-sky-200/80 mt-1">Gross sales: {fmtINR(summary.totalSales)}</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-bold text-slate-500">
          <Filter size={13} /> Filters:
        </span>

        <select
          value={selectedUser}
          onChange={(e) => setSelectedUser(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-semibold text-slate-800 dark:text-white outline-none"
        >
          <option value="all">All Businesses ({companyOptions.length})</option>
          {companyOptions.map((c) => (
            <option key={c.username} value={c.username}>
              {c.companyName} ({c.username})
            </option>
          ))}
        </select>

        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 font-semibold text-slate-800 dark:text-white outline-none"
        />
        {selectedMonth && (
          <button
            type="button"
            onClick={() => setSelectedMonth("")}
            className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            All months
          </button>
        )}

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden">
          {[
            { id: "all", label: "All Supplies" },
            { id: "INTRA_STATE", label: "Same State" },
            { id: "INTER_STATE", label: "Different State" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSupplyFilter(opt.id as any)}
              className={`px-3 py-2 font-semibold transition-colors cursor-pointer ${
                supplyFilter === opt.id
                  ? "bg-[#003153] text-white"
                  : "bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company, invoice #, customer, GSTIN..."
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-white outline-none"
          />
        </div>
      </div>

      {/* Company-wise GST Filing Summary */}
      {companyBreakdown.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={15} className="text-[#003153] dark:text-sky-400" />
              Company-wise GST Filing Summary
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">{companyBreakdown.length} business(es)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-5">Company</th>
                  <th className="py-2.5 px-3">GSTIN</th>
                  <th className="py-2.5 px-3 text-right">Records</th>
                  <th className="py-2.5 px-3 text-right">Taxable</th>
                  <th className="py-2.5 px-3 text-right">CGST</th>
                  <th className="py-2.5 px-3 text-right">SGST</th>
                  <th className="py-2.5 px-3 text-right">IGST</th>
                  <th className="py-2.5 px-5 text-right">Net GST</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {companyBreakdown.map((c) => (
                  <tr
                    key={c.username}
                    onClick={() => setSelectedUser(c.username === selectedUser ? "all" : c.username)}
                    className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 cursor-pointer"
                  >
                    <td className="py-3 px-5 font-bold text-slate-900 dark:text-white">{c.companyName}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{c.sellerGstin || "—"}</td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-600 dark:text-zinc-300">{c.count}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-medium">{fmtINR(c.taxable)}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-blue-700 dark:text-blue-400">{fmtINR(c.cgst)}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-indigo-700 dark:text-indigo-400">{fmtINR(c.sgst)}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-amber-700 dark:text-amber-400">{fmtINR(c.igst)}</td>
                    <td className="py-3 px-5 text-right tabular-nums font-extrabold text-slate-900 dark:text-white">{fmtINR(c.totalTax)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed GST Invoice & Return Audit Ledger */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Detailed Sales &amp; Returns GST Ledger</h2>
          <span className="text-[11px] font-semibold text-slate-400">{filteredRows.length} rows</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[1060px]">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Ref #</th>
                <th className="py-3 px-3">Customer / GSTIN</th>
                <th className="py-3 px-3">Place of Supply</th>
                <th className="py-3 px-3">Supply Type</th>
                <th className="py-3 px-3 text-right">Taxable</th>
                <th className="py-3 px-2 text-center">Rate</th>
                <th className="py-3 px-3 text-right">CGST</th>
                <th className="py-3 px-3 text-right">SGST</th>
                <th className="py-3 px-3 text-right">IGST</th>
                <th className="py-3 px-3 text-right">Total Tax</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    Loading GST records across all businesses...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    No sales GST records match your current filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => (
                  <tr
                    key={r.key}
                    onClick={() => setDetailRow(r)}
                    className={`hover:bg-slate-50 dark:hover:bg-zinc-800/40 cursor-pointer ${
                      r.isReturn ? "bg-rose-50/40 dark:bg-rose-950/15" : ""
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {r.companyName}
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{r.date || "—"}</td>
                    <td className="py-3 px-3 font-mono whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-zinc-200">
                        {r.isReturn && <ArrowDownLeft size={12} className="text-rose-600" />}
                        {r.refNumber}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-zinc-100">{r.customerName}</div>
                      <div className="text-[10.5px] font-mono text-slate-400">{r.customerGstin || "URP"}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-zinc-300">{r.placeOfSupply}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          r.isInterState
                            ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                            : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30"
                        }`}
                      >
                        {r.supplyLabel}
                      </span>
                    </td>
                    <td className={`py-3 px-3 text-right tabular-nums font-medium ${r.isReturn ? "text-rose-600" : ""}`}>
                      {fmtINR(r.taxableValue)}
                    </td>
                    <td className="py-3 px-2 text-center font-semibold text-slate-500">{r.gstRate}%</td>
                    <td className={`py-3 px-3 text-right tabular-nums ${r.isReturn ? "text-rose-600" : "text-blue-700 dark:text-blue-400"}`}>
                      {fmtINR(r.cgst)}
                    </td>
                    <td className={`py-3 px-3 text-right tabular-nums ${r.isReturn ? "text-rose-600" : "text-indigo-700 dark:text-indigo-400"}`}>
                      {fmtINR(r.sgst)}
                    </td>
                    <td className={`py-3 px-3 text-right tabular-nums ${r.isReturn ? "text-rose-600" : "text-amber-700 dark:text-amber-400"}`}>
                      {fmtINR(r.igst)}
                    </td>
                    <td className={`py-3 px-3 text-right tabular-nums font-bold ${r.isReturn ? "text-rose-600" : "text-slate-900 dark:text-white"}`}>
                      {fmtINR(r.totalTax)}
                    </td>
                    <td className={`py-3 px-4 text-right tabular-nums font-extrabold ${r.isReturn ? "text-rose-600" : "text-slate-900 dark:text-white"}`}>
                      {fmtINR(r.grandTotal)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice / Note GST Breakdown Modal */}
      <AnimatePresence>
        {detailRow && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setDetailRow(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 bg-[#003153] text-white">
                <div>
                  <h3 className="text-base font-bold">{detailRow.docType} — {detailRow.refNumber}</h3>
                  <p className="text-xs text-white/75">{detailRow.companyName} · {detailRow.date}</p>
                </div>
                <button type="button" onClick={() => setDetailRow(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 font-semibold">Customer</span>
                    <p className="font-bold text-slate-900 dark:text-white mt-0.5">{detailRow.customerName}</p>
                    <p className="font-mono text-[11px] text-slate-500">{detailRow.customerGstin || "URP"}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold">Place of Supply</span>
                    <p className="font-bold text-slate-900 dark:text-white mt-0.5">{detailRow.placeOfSupply}</p>
                    <p className="text-[11px] font-semibold text-blue-600">{detailRow.supplyLabel} ({detailRow.supplyType})</p>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/80 dark:border-zinc-700 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Taxable Value</span>
                    <span className="font-bold tabular-nums">{fmtINR(detailRow.taxableValue)}</span>
                  </div>
                  {!detailRow.isInterState ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">CGST ({(detailRow.gstRate / 2).toFixed(1)}%)</span>
                        <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums">{fmtINR(detailRow.cgst)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">SGST ({(detailRow.gstRate / 2).toFixed(1)}%)</span>
                        <span className="font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">{fmtINR(detailRow.sgst)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between">
                      <span className="text-slate-500">IGST ({detailRow.gstRate}%)</span>
                      <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">{fmtINR(detailRow.igst)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-zinc-700 text-sm font-extrabold">
                    <span>Grand Total</span>
                    <span className="tabular-nums">{fmtINR(detailRow.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
