import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  Upload,
  X,
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  Shield,
  Users,
  Award,
  Share2,
  FolderOpen,
  ClipboardCheck,
} from "lucide-react";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type DocsSectionKey =
  | "certificates"
  | "agreements"
  | "employees"
  | "shared"
  | "approvals"
  | "others";

export const DOCS_SECTIONS: Record<
  DocsSectionKey,
  {
    label: string;
    description: string;
    defaultCategory: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  certificates: {
    label: "Certificates",
    description: "GST registration, incorporation, MSME, ISO, and statutory certificates",
    defaultCategory: "Tax & GST",
    icon: Award,
  },
  agreements: {
    label: "Agreements",
    description: "Vendor contracts, client NDAs, lease deeds, and legal agreements",
    defaultCategory: "Agreements",
    icon: Shield,
  },
  employees: {
    label: "Employee Files",
    description: "Offer letters, KYC documents, ID proofs, and HR records",
    defaultCategory: "HR & Payroll",
    icon: Users,
  },
  shared: {
    label: "Shared with me",
    description: "Documents shared across teams and external tax advisors",
    defaultCategory: "Company",
    icon: Share2,
  },
  approvals: {
    label: "Approvals",
    description: "Documents pending review, verification, or management sign-off",
    defaultCategory: "Finance",
    icon: ClipboardCheck,
  },
  others: {
    label: "Others",
    description: "Miscellaneous archives, supporting attachments, and reference files",
    defaultCategory: "Others",
    icon: FolderOpen,
  },
};

const CATEGORIES = ["Company", "Tax & GST", "Finance", "HR & Payroll", "Agreements", "Certificates", "Others"];

function formatShortDate(raw?: string): string {
  if (!raw) return "—";
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw).trim());
  const d = iso ? new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])) : new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`;
}

function parseSizeMb(raw?: string): number {
  if (!raw) return 0;
  const s = String(raw).trim().toUpperCase();
  const num = parseFloat(s) || 0;
  if (s.includes("GB")) return num * 1024;
  if (s.includes("KB")) return num / 1024;
  return num;
}

function formatStorage(totalMb: number): string {
  if (totalMb >= 1024) return `${(totalMb / 1024).toFixed(1)} GB`;
  if (totalMb >= 1) return `${totalMb.toFixed(1)} MB`;
  return `${Math.round(totalMb * 1024)} KB`;
}

function docStatusLabel(doc: any): string {
  if (doc?.status) return String(doc.status);
  return doc?.verified ? "Verified" : "Review";
}

function docStatusColor(status: string): string {
  const s = status.toLowerCase();
  if (s === "verified") return "text-emerald-600 dark:text-emerald-400";
  if (s === "approved") return "text-blue-600 dark:text-blue-400";
  if (s === "rejected" || s === "expired") return "text-rose-600 dark:text-rose-400";
  return "text-amber-500 dark:text-amber-400";
}

function matchesSection(doc: any, section: DocsSectionKey): boolean {
  const text = `${doc?.category || ""} ${doc?.name || ""}`.toLowerCase();
  const st = docStatusLabel(doc).toLowerCase();
  switch (section) {
    case "certificates":
      return text.includes("cert") || text.includes("gst") || text.includes("license") || text.includes("licence") || text.includes("pan") || text.includes("incorporation");
    case "agreements":
      return text.includes("agree") || text.includes("contract") || text.includes("nda") || text.includes("lease") || text.includes("deed");
    case "employees":
      return text.includes("hr") || text.includes("payroll") || text.includes("emp") || text.includes("offer") || text.includes("handbook") || text.includes("kyc");
    case "shared":
      return Boolean(doc?.shared) || String(doc?.access || "").toLowerCase().includes("team") || String(doc?.access || "").toLowerCase().includes("shared");
    case "approvals":
      return st === "review" || st === "pending" || st === "awaiting approval" || !doc?.verified;
    case "others":
      return !matchesSection(doc, "certificates") && !matchesSection(doc, "agreements") && !matchesSection(doc, "employees");
  }
}

function categoryBucket(doc: any): "Company" | "Tax & GST" | "Finance" | "HR & Payroll" {
  const text = `${doc?.category || ""} ${doc?.name || ""}`.toLowerCase();
  if (text.includes("gst") || text.includes("tax") || text.includes("tds") || text.includes("itr")) return "Tax & GST";
  if (text.includes("hr") || text.includes("payroll") || text.includes("emp") || text.includes("handbook")) return "HR & Payroll";
  if (text.includes("fin") || text.includes("inv") || text.includes("bill") || text.includes("bank") || text.includes("audit")) return "Finance";
  return "Company";
}

function UploadDocumentModal({
  open,
  defaultCategory,
  uploadedByDefault,
  onClose,
  onSave,
}: {
  open: boolean;
  defaultCategory?: string;
  uploadedByDefault?: string;
  onClose: () => void;
  onSave: (doc: any) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(defaultCategory || "Company");
  const [access, setAccess] = useState("Management");
  const [status, setStatus] = useState("Verified");
  const [expiryDate, setExpiryDate] = useState("");
  const [size, setSize] = useState("1.2 MB");
  const [shared, setShared] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (defaultCategory) setCategory(defaultCategory);
  }, [defaultCategory, open]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setName(file.name);
    const mb = file.size / (1024 * 1024);
    setSize(mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: Date.now(),
      name: name.trim(),
      category,
      uploadedBy: uploadedByDefault || "Owner",
      date: new Date().toISOString().slice(0, 10),
      size,
      access,
      status,
      verified: status === "Verified" || status === "Approved",
      expiryDate: expiryDate || undefined,
      shared,
    });
    setName("");
    setExpiryDate("");
    setSize("1.2 MB");
    setShared(false);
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
            <div className="flex items-center justify-between px-6 py-4 bg-[#111C2D] text-white">
              <div>
                <h3 className="text-base font-bold">Upload Document</h3>
                <p className="text-xs text-white/70 mt-0.5">Organized in your Triotax Document Vault</p>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 dark:border-zinc-700 hover:border-emerald-400 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50/70 dark:bg-zinc-800/40"
              >
                <Upload size={22} className="mx-auto text-emerald-600 mb-1.5" />
                <p className="font-semibold text-slate-700 dark:text-zinc-200">Click to select a file</p>
                <p className="text-[11px] text-slate-400 mt-0.5">PDF, DOCX, XLSX, PNG, JPG (metadata stored safely)</p>
                <input ref={fileRef} type="file" onChange={handleFilePick} className="hidden" />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Document Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. GST Registration.pdf"
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Access Group</label>
                  <select
                    value={access}
                    onChange={(e) => setAccess(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  >
                    <option>Management</option>
                    <option>Finance team</option>
                    <option>HR team</option>
                    <option>All staff</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Approved">Approved</option>
                    <option value="Review">Review</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-zinc-300 mb-1">Expiry Date (optional)</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="rounded" />
                <span>Mark as shared with team / advisor</span>
              </label>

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
                  Save Document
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
// 1. DOCS MANAGEMENT OVERVIEW — Document workspace (Sheet-6)
// ─────────────────────────────────────────────────────────────────────────
export function DocsOverview({
  documents,
  uploadedByName,
  onSaveDocuments,
  onNavigateTab,
}: {
  documents: any[];
  uploadedByName?: string;
  onSaveDocuments: (next: any[]) => void;
  onNavigateTab: (tab: string) => void;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);

  const metrics = useMemo(() => {
    const now = Date.now();
    const in30Days = now + 30 * 24 * 60 * 60 * 1000;
    const categoryCount = new Set(documents.map((d) => String(d?.category || "General"))).size;
    const awaitingApproval = documents.filter((d) => {
      const s = docStatusLabel(d).toLowerCase();
      return s === "review" || s === "pending" || !d?.verified;
    }).length;
    const expiringSoon = documents.filter((d) => {
      if (!d?.expiryDate) return false;
      const t = new Date(d.expiryDate).getTime();
      return !Number.isNaN(t) && t >= now && t <= in30Days;
    }).length;
    const totalMb = documents.reduce((sum, d) => sum + parseSizeMb(d?.size), 0);
    return {
      total: documents.length,
      categoryCount: Math.max(categoryCount, documents.length > 0 ? 1 : 0),
      awaitingApproval,
      expiringSoon,
      storageLabel: formatStorage(totalMb),
    };
  }, [documents]);

  const bucketCounts = useMemo(() => {
    const counts = { Company: 0, "Tax & GST": 0, Finance: 0, "HR & Payroll": 0 };
    documents.forEach((d) => {
      counts[categoryBucket(d)] += 1;
    });
    return counts;
  }, [documents]);

  const recentDocs = useMemo(() => {
    return [...documents]
      .sort((a, b) => new Date(b?.date || 0).getTime() - new Date(a?.date || 0).getTime())
      .slice(0, 8);
  }, [documents]);

  const categoryTiles = [
    {
      title: "Company",
      count: bucketCounts["Company"],
      bg: "bg-[#EFF6FF] dark:bg-blue-500/10 hover:bg-[#DBEAFE] dark:hover:bg-blue-500/20",
      text: "text-[#1D63ED] dark:text-blue-400",
      targetTab: "documents",
    },
    {
      title: "Tax & GST",
      count: bucketCounts["Tax & GST"],
      bg: "bg-[#FEF9EC] dark:bg-amber-500/10 hover:bg-[#FDEFC7] dark:hover:bg-amber-500/20",
      text: "text-[#B45309] dark:text-amber-400",
      targetTab: "docs-certificates",
    },
    {
      title: "Finance",
      count: bucketCounts["Finance"],
      bg: "bg-[#ECFDF5] dark:bg-emerald-500/10 hover:bg-[#D1FAE5] dark:hover:bg-emerald-500/20",
      text: "text-[#059669] dark:text-emerald-400",
      targetTab: "docs-approvals",
    },
    {
      title: "HR & Payroll",
      count: bucketCounts["HR & Payroll"],
      bg: "bg-[#F5F3FF] dark:bg-violet-500/10 hover:bg-[#EDE9FE] dark:hover:bg-violet-500/20",
      text: "text-[#7C3AED] dark:text-violet-400",
      targetTab: "docs-employees",
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 dark:text-zinc-500 mb-1">
            Docs Management <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">Overview</span>
          </p>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 dark:text-white tracking-tight">
            Document workspace
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Your business documents, organised, searchable and secure.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Upload</span>
        </button>
      </div>

      {/* 4 KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => onNavigateTab("documents")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-blue-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">TOTAL DOCUMENTS</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.total.toLocaleString("en-IN")}
          </p>
          <p className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 mt-2">
            Across {metrics.categoryCount} categor{metrics.categoryCount === 1 ? "y" : "ies"}
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("docs-approvals")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">AWAITING APPROVAL</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.awaitingApproval}
          </p>
          <p className="text-xs font-semibold text-amber-500 dark:text-amber-400 mt-2">
            {metrics.awaitingApproval > 0 ? `${metrics.awaitingApproval} pending review` : "All reviewed"}
          </p>
        </div>

        <div
          onClick={() => onNavigateTab("docs-certificates")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-rose-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">EXPIRING SOON</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.expiringSoon}
          </p>
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 mt-2">Within next 30 days</p>
        </div>

        <div
          onClick={() => onNavigateTab("documents")}
          className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 shadow-xs hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">STORAGE USED</p>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
            {metrics.storageLabel}
          </p>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-2">Of 20 GB available</p>
        </div>
      </div>

      {/* Document Categories 2x2 Pastel Tiles (matching Sheet-6) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xs lg:max-w-[66%]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Document categories</h2>
          <button
            type="button"
            onClick={() => onNavigateTab("documents")}
            className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Browse all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categoryTiles.map((tile) => (
            <button
              key={tile.title}
              type="button"
              onClick={() => onNavigateTab(tile.targetTab)}
              className={`rounded-xl px-5 py-6 flex items-start justify-between transition-colors text-left cursor-pointer ${tile.bg}`}
            >
              <span className={`text-sm font-extrabold ${tile.text}`}>{tile.title}</span>
              <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
                {tile.count} file{tile.count === 1 ? "" : "s"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Recently added documents Table */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Recently added documents</h2>
          <button
            type="button"
            onClick={() => onNavigateTab("documents")}
            className="text-xs font-semibold text-[#1D63ED] dark:text-blue-400 hover:underline cursor-pointer"
          >
            View all
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-y border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                <th className="py-3 px-6">DOCUMENT</th>
                <th className="py-3 px-4">CATEGORY</th>
                <th className="py-3 px-4">UPLOADED BY</th>
                <th className="py-3 px-4">MODIFIED</th>
                <th className="py-3 px-4">ACCESS</th>
                <th className="py-3 px-6 text-right">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[13px]">
              {recentDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400 dark:text-zinc-500">
                    No documents uploaded yet. Click <strong>+ Upload</strong> to add your first company document.
                  </td>
                </tr>
              ) : (
                recentDocs.map((doc) => {
                  const st = docStatusLabel(doc);
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => onNavigateTab("documents")}
                      className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6 font-bold text-slate-900 dark:text-white">{doc.name}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{doc.category || "Company"}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{doc.uploadedBy || uploadedByName || "Owner"}</td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-zinc-400 whitespace-nowrap">{formatShortDate(doc.date)}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{doc.access || "Management"}</td>
                      <td className={`py-3.5 px-6 text-right font-bold whitespace-nowrap ${docStatusColor(st)}`}>
                        {st}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
        DOCS MANAGEMENT • Live workspace vault synced with your business account
      </p>

      <UploadDocumentModal
        open={uploadOpen}
        uploadedByDefault={uploadedByName}
        onClose={() => setUploadOpen(false)}
        onSave={(doc) => onSaveDocuments([doc, ...documents])}
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 2. FILTERED SECTION VIEW (Certificates, Agreements, Employee Files, etc.)
// ─────────────────────────────────────────────────────────────────────────
export function DocsCategoryView({
  sectionKey,
  documents,
  uploadedByName,
  onSaveDocuments,
}: {
  sectionKey: DocsSectionKey;
  documents: any[];
  uploadedByName?: string;
  onSaveDocuments: (next: any[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const meta = DOCS_SECTIONS[sectionKey];
  const Icon = meta.icon;

  const filtered = documents
    .filter((d) => matchesSection(d, sectionKey))
    .filter((d) => `${d?.name || ""} ${d?.category || ""}`.toLowerCase().includes(query.toLowerCase()));

  const markVerified = (id: number) => {
    onSaveDocuments(documents.map((d) => (d.id === id ? { ...d, verified: true, status: "Approved" } : d)));
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-1">
            Docs Management <span className="mx-1">/</span> <span className="text-slate-700 dark:text-zinc-200">{meta.label}</span>
          </p>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center">
              <Icon size={18} />
            </span>
            {meta.label}
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{meta.description}</p>
        </div>

        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs font-semibold shadow-sm cursor-pointer"
        >
          <Plus size={15} />
          Upload
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-slate-200/85 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${meta.label.toLowerCase()}...`}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-white outline-none focus:border-emerald-500"
            />
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {filtered.length} file{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px] text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-800/60 border-b border-slate-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Document</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Modified</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <FileText size={26} className="mx-auto mb-2 opacity-40" />
                    No files in <strong>{meta.label}</strong> yet. Click <strong>+ Upload</strong> to add one.
                  </td>
                </tr>
              ) : (
                filtered.map((doc) => {
                  const st = docStatusLabel(doc);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                      <td className="py-3.5 px-5 font-bold text-slate-900 dark:text-white">{doc.name}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-zinc-300">{doc.category || "Company"}</td>
                      <td className="py-3.5 px-4 text-slate-500">{doc.size || "—"}</td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{formatShortDate(doc.date)}</td>
                      <td className={`py-3.5 px-4 font-bold ${docStatusColor(st)}`}>{st}</td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {sectionKey === "approvals" && (
                            <button
                              type="button"
                              onClick={() => markVerified(doc.id)}
                              title="Approve document"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => alert(`Downloading ${doc.name}...`)}
                            title="Download"
                            className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg cursor-pointer"
                          >
                            <Download size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSaveDocuments(documents.filter((d) => d.id !== doc.id))}
                            title="Delete"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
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

      <UploadDocumentModal
        open={uploadOpen}
        defaultCategory={meta.defaultCategory}
        uploadedByDefault={uploadedByName}
        onClose={() => setUploadOpen(false)}
        onSave={(doc) => onSaveDocuments([doc, ...documents])}
      />
    </div>
  );
}
