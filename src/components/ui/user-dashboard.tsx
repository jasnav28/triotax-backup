import React, { useState, useRef, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Home,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Upload,
  Download,
  Plus,
  Minus,
  Trash2,
  Eye,
  EyeOff,
  Type,
  FileText,
  CheckCircle,
  Wallet,
  Users,
  DollarSign,
  Briefcase,
  Calendar,
  Move,
  GripVertical,
  RotateCcw,
  Sparkles,
  ShoppingCart,
  ShoppingBag,
  Receipt,
  Folder,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  Search,
  FileCheck2,
  CalendarDays,
  Lock,
  FileSpreadsheet,
  Layers,
  Clock,
  Printer,
  Shield,
  CheckCircle2,
  AlertCircle,
  Building,
  Building2,
  QrCode,
  ArrowRight,
  Check,
  Edit,
  FileEdit,
  RefreshCw,
  Send,
  CheckSquare,
  XCircle,
  Tag,
  Package,
  Percent,
  Bell,
  ChevronDown,
  SlidersHorizontal,
  Copy,
  Pencil,
  MoreHorizontal,
  Gift,
  HelpCircle,
  PanelLeftClose,
  ChevronLeft,
  ChevronRight,
  Bot,
  TrendingUp,
  Globe,
  Inbox,
  Compass,
  LayoutGrid,
  History,
  Info,
  LayoutDashboard,
  ChevronUp,
  Target,
  PhoneCall
} from "lucide-react";
import { ThemeToggle } from "@/app/components/ui/theme-toggle";
import { StockTicker } from "./stock-ticker";
import { ScrollingAdBanner } from "./scrolling-ad-banner";
import { MarketingStaffPortal } from "./marketing-staff-portal";
import { WorkspaceHub, WorkspaceModule, WORKSPACE_MODULE_TABS, MODULE_THEMES } from "./workspace-hub";
import { BooksOverview, downloadCompiledBooksCsv } from "./books-overview";
import {
  PeopleOverview,
  PeopleEmployees,
  PeopleAttendance,
  PeopleLeaves,
  PeopleAdvances,
  PeopleReimbursements,
  PeoplePayslips,
  PeopleReports,
  AttendanceRecord,
  LeaveRequest,
  AdvanceRecord,
  ReimbursementRecord,
} from "./people-module";
import {
  ComplianceOverview,
  ComplianceCategoryView,
  ComplianceCalendar,
  ComplianceReports,
} from "./compliance-module";
import { DocsOverview, DocsCategoryView } from "./docs-module";
import { computeGstSplit, round2 } from "./gst-utils";
import jsPDF from "jspdf";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie, Legend } from "recharts";

// ─────────────────────────────────────────────────────────────
// INDIAN GST CONSTANTS & STATE CODES
// ─────────────────────────────────────────────────────────────
export const INDIAN_STATES: { [code: string]: string } = {
  "01": "Jammu & Kashmir",
  "02": "Himachal Pradesh",
  "03": "Punjab",
  "04": "Chandigarh",
  "05": "Uttarakhand",
  "06": "Haryana",
  "07": "Delhi",
  "08": "Rajasthan",
  "09": "Uttar Pradesh",
  "10": "Bihar",
  "11": "Sikkim",
  "12": "Arunachal Pradesh",
  "13": "Nagaland",
  "14": "Manipur",
  "15": "Mizoram",
  "16": "Tripura",
  "17": "Meghalaya",
  "18": "Assam",
  "19": "West Bengal",
  "20": "Jharkhand",
  "21": "Odisha",
  "22": "Chhattisgarh",
  "23": "Madhya Pradesh",
  "24": "Gujarat",
  "26": "Dadra & Nagar Haveli and Daman & Diu",
  "27": "Maharashtra",
  "29": "Karnataka",
  "30": "Goa",
  "31": "Lakshadweep",
  "32": "Kerala",
  "33": "Tamil Nadu",
  "34": "Puducherry",
  "35": "Andaman & Nicobar Islands",
  "36": "Telangana",
  "37": "Andhra Pradesh",
  "38": "Ladakh",
  "97": "Other Territory"
};

export const getStateFromGSTIN = (gstin: string): string => {
  if (!gstin || gstin.trim().length < 2) return "";
  const code = gstin.trim().substring(0, 2);
  return INDIAN_STATES[code] || "";
};

// ─────────────────────────────────────────────────────────────
// BILLING DATE HELPERS
// ─────────────────────────────────────────────────────────────
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const toIsoDateLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** From date = 1st of the month, to date = last day of the month. */
export const getMonthDateRange = (ref: Date = new Date()) => ({
  from: toIsoDateLocal(new Date(ref.getFullYear(), ref.getMonth(), 1)),
  to: toIsoDateLocal(new Date(ref.getFullYear(), ref.getMonth() + 1, 0))
});

/** "2026-01-31" -> "31 Jan 2026" */
export const formatInvoiceDate = (iso?: string) => {
  if (!iso) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) return iso;
  const monthIdx = Number(m[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return iso;
  return `${m[3]} ${MONTH_NAMES[monthIdx]} ${m[1]}`;
};

export const formatBillingPeriod = (from?: string, to?: string) => {
  if (!from && !to) return "";
  return `${formatInvoiceDate(from)} to ${formatInvoiceDate(to)}`;
};

export const getDaysLeftInMonth = (ref: Date = new Date()) => {
  const lastDay = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  return Math.max(0, lastDay - ref.getDate());
};

/** "2026-12-24" -> local Date(2026, 11, 24). Falls back when the text is not a date. */
export const parseIsoDateLocal = (iso?: string, fallback: Date = new Date()) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!m) return fallback;
  const parsed = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
};

/** Add days to an ISO date (local time) and return the new ISO date. */
export const addDaysToIsoDate = (iso: string, days: number) => {
  const d = parseIsoDateLocal(iso);
  return toIsoDateLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
};

export const getWeekdayLabel = (iso: string) => {
  const d = parseIsoDateLocal(iso);
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()] || "";
};

export const getWeekdayShortLabel = (iso: string) => {
  const d = parseIsoDateLocal(iso);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] || "";
};

/** Next GSTR-1 / GSTR-3B due date: 20th of this month, or 20th of next month after the 20th. */
export const getNextFilingLabel = (ref: Date = new Date()) => {
  const monthOffset = ref.getDate() <= 20 ? 0 : 1;
  const due = new Date(ref.getFullYear(), ref.getMonth() + monthOffset, 20);
  return `${due.getDate()}th ${MONTH_NAMES[due.getMonth()]}`;
};

/** Next TDS deposit due date: 7th of this month, or 7th of next month after the 7th. */
export const getNextTdsLabel = (ref: Date = new Date()) => {
  const monthOffset = ref.getDate() <= 7 ? 0 : 1;
  const due = new Date(ref.getFullYear(), ref.getMonth() + monthOffset, 7);
  return `${due.getDate()}th ${MONTH_NAMES[due.getMonth()]}`;
};

/** Month grid for the "locked" calendar boxes (week starts on Sunday). */
export const getMonthCalendar = (ref: Date = new Date()) => {
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return { year, month, monthLabel: MONTH_NAMES[month], daysInMonth, firstWeekday, cells };
};

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

/** Date tile in the old style: red month header on top, big day number below in a rounded white box. */
const DayTile: React.FC<{ isoDate: string; isToday?: boolean }> = ({ isoDate, isToday = false }) => {
  const d = parseIsoDateLocal(isoDate);
  const month = (MONTH_NAMES[d.getMonth()] || "").toUpperCase();
  const day = String(d.getDate()).padStart(2, "0");
  return (
    <div
      title={`${getWeekdayLabel(isoDate)}, ${formatInvoiceDate(isoDate)}`}
      aria-label={`${getWeekdayLabel(isoDate)}, ${formatInvoiceDate(isoDate)}${isToday ? " (today)" : ""}`}
      className={`flex flex-col items-center justify-center rounded-[16px] sm:rounded-[18px] bg-white dark:bg-zinc-900 p-1.5 sm:p-2 shadow-xs transition-all select-none ${
        isToday
          ? "ring-2 ring-red-400 border border-red-300 dark:border-red-900/70 shadow-md"
          : "ring-1 ring-slate-300 dark:ring-zinc-700"
      }`}
    >
      <div className="w-[54px] sm:w-[62px] rounded-[11px] sm:rounded-[13px] overflow-hidden border border-slate-300 dark:border-zinc-700 bg-white">
        <div className="bg-[#ef4444] text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-center py-1 leading-none">
          {month}
        </div>
        <div className="text-center text-[27px] sm:text-[31px] font-black text-[#0f172a] py-1 leading-none">
          {day}
        </div>
      </div>
    </div>
  );
};

/** Locked month calendar box. Highlights one fixed day (the 1st or the last day of the month). */
const EdgeCalendarBox: React.FC<{
  isoDate: string;
  title: string;
  subtitle: string;
}> = ({ isoDate, title, subtitle }) => {
  const target = parseIsoDateLocal(isoDate);
  const year = target.getFullYear();
  const monthIdx = target.getMonth();
  const dayNum = target.getDate();
  const cal = getMonthCalendar(new Date(year, monthIdx, 1));
  const todayIso = toIsoDateLocal(new Date());
  return (
    <div className="w-[168px] flex-shrink-0 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-sm p-2.5">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-5 h-5 rounded-md bg-red-500 text-white flex items-center justify-center flex-shrink-0">
            <Lock size={11} />
          </span>
          <div className="leading-tight min-w-0">
            <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{title}</p>
            <p className="text-[9px] font-semibold text-slate-500 dark:text-zinc-400">{formatInvoiceDate(isoDate)}</p>
          </div>
        </div>
        <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded flex-shrink-0">
          Locked
        </span>
      </div>

      <div className="rounded-lg border border-slate-200 dark:border-zinc-800 overflow-hidden">
        <div className="bg-slate-50 dark:bg-zinc-800/60 px-2 py-1 flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-700 dark:text-zinc-200">{cal.monthLabel} {year}</span>
          <span className="text-[8px] font-semibold text-slate-400">{cal.daysInMonth} days</span>
        </div>
        <div className="grid grid-cols-7 gap-0.5 px-1.5 pt-1.5 pb-1 text-center">
          {WEEKDAY_LABELS.map((d, i) => (
            <span key={`w${i}`} className="text-[8px] font-bold text-slate-400 leading-none pb-0.5">{d}</span>
          ))}
          {cal.cells.map((day, i) => {
            if (day === null) return <span key={`e${i}`} className="text-[9px] py-1 leading-none" />;
            const cellIso = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const isEdgeDay = day === dayNum;
            const isToday = cellIso === todayIso;
            return (
              <span
                key={`d${i}`}
                className={`text-[9px] leading-none py-1 rounded font-semibold ${
                  isEdgeDay
                    ? "bg-red-500 text-white shadow-xs"
                    : isToday
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                    : "text-slate-500 dark:text-zinc-400"
                }`}
              >
                {day}
              </span>
            );
          })}
        </div>
      </div>
      <p className="text-[9px] text-slate-400 mt-1.5 leading-tight">{subtitle}</p>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// DATA TYPES
// ─────────────────────────────────────────────────────────────
export interface CompanyProfile {
  legalName: string;
  tradeName: string;
  entityType: "Proprietorship" | "Partnership" | "LLP" | "Pvt Ltd" | "Public Ltd";
  state: string;
  pan: string;
  gstin: string;
  cinLlpin: string;
  phone?: string;
  email?: string;
  registeredAddress: {
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  hasBranchAddress: boolean;
  branchAddress: {
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  bankDetails: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    upiId: string;
  };
  logo: string | null;
  logoSize?: number;
  signature: string | null;
  defaultTerms: string;
  numberingConfig: {
    invoicePrefix: string;
    invoiceNext: number;
    quotePrefix: string;
    quoteNext: number;
    financialYear: string;
  };
}

export interface ClientRecord {
  id: number;
  name: string;
  gstTreatment: "Registered Business (B2B)" | "Unregistered Business (B2C)" | "Consumer" | "Overseas (Export/SEZ)";
  gstin?: string;
  placeOfSupply: string;
  billingAddress: {
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    pinCode: string;
  };
  contact: {
    name: string;
    email: string;
    phone: string;
  };
  // Shared with CustomerRecord so Client Master and Customers stay in sync
  phone?: string;
  village?: string;
  address?: string;
  creditLimit?: number;
  status?: "ACTIVE" | "INACTIVE";
}

export interface CustomerRecord {
  id: number;
  name: string;
  phone: string;
  village?: string;
  address?: string;
  creditLimit: number;
  status: "ACTIVE" | "INACTIVE";
  // Shared with ClientRecord so Client Master and Customers stay in sync
  gstTreatment?: "Registered Business (B2B)" | "Unregistered Business (B2C)" | "Consumer" | "Overseas (Export/SEZ)";
  gstin?: string;
  placeOfSupply?: string;
  billingAddress?: { street: string; city: string; state: string; pinCode: string };
  shippingAddress?: { street: string; city: string; state: string; pinCode: string };
  contact?: { name: string; email: string; phone: string };
}

export interface ItemRecord {
  id: number;
  name: string;
  type: "Service" | "Goods";
  hsnSac: string;
  unit: string;
  rate: number;
  gstRate: number; // 0, 5, 12, 18, 28
  description?: string;
}

export interface QuotationRecord {
  id: number;
  quoteNumber: string;
  clientId: number;
  clientName: string;
  clientGstin?: string;
  placeOfSupply: string;
  billingAddress: string;
  quoteDate: string;
  validUntil: string;
  items: Array<{
    id: number;
    description: string;
    hsnSac: string;
    quantity: number;
    rate: number;
    discount: number;
    gstRate: number;
    taxableAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalAmount: number;
  }>;
  subtotal: number;
  totalDiscount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  grandTotal: number;
  terms: string;
  status: "Draft" | "Sent" | "Accepted" | "Rejected" | "Converted to Invoice";
  convertedInvoiceNumber?: string;
}

export interface InvoiceRecord {
  id: number;
  invoiceNumber: string;
  clientId: number;
  customerId?: number;
  customer: string;
  clientGstin?: string;
  gstTreatment: string;
  placeOfSupply: string;
  billingAddress: string;
  shippingAddress?: string;
  invoiceDate: string;
  paymentTerms: "Due on Receipt" | "Net 15" | "Net 30" | "Net 45" | "Net 60";
  dueDate: string;
  billingPeriodFrom?: string;
  billingPeriodTo?: string;
  pdfUrl?: string;
  poNumber?: string;
  reverseCharge: boolean;
  isInterState?: boolean;
  taxableTotal?: number;
  gstRate?: number;
  supplyType: "Intra-State (CGST + SGST)" | "Inter-State (IGST)";
  items: Array<{
    id: number;
    description: string;
    hsnSac: string;
    quantity: number;
    price: number;
    discount: number;
    gstRate: number;
    taxableAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    total: number;
  }>;
  subtotal: number;
  totalDiscount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  amount: number;
  amountPaid: number;
  balanceDue: number;
  status: "Unpaid" | "Partially Paid" | "Paid" | "Overdue";
  irn?: string;
  eWayBill?: string;
  bankDetails?: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    upiId: string;
  };
  notes?: string;
  terms?: string;
  date: string;
}

// ─────────────────────────────────────────────────────────────
// INVOICE PDF BUILDER (REAL TEXT PDF, NOT A SCREENSHOT)
// ─────────────────────────────────────────────────────────────
export interface InvoicePdfData {
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  billingPeriod?: string;
  title?: string;
  subtitle?: string;
  customerName: string;
  customerAddress: string;
  customerGstin?: string;
  customerPan?: string;
  placeOfSupply: string;
  supplyType: string;
  reverseCharge: boolean;
  poNumber?: string;
  paymentTerms?: string;
  shipToName?: string;
  shipToAddress?: string;
  items: Array<{
    description: string;
    hsnSac: string;
    quantity: number;
    price: number;
    discount: number;
    gstRate: number;
    taxableAmount: number;
    taxAmount: number;
    total: number;
  }>;
  notes?: string;
  terms?: string;
  accentColor?: string;
}

const parseHexColor = (hex?: string): [number, number, number] | null => {
  if (!hex) return null;
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

export const invoiceRecordToPdfData = (inv: InvoiceRecord): InvoicePdfData => {
  const items = (inv.items || []).map(it => {
    const taxable = Number(it.taxableAmount) || 0;
    const tax = (Number(it.cgstAmount) || 0) + (Number(it.sgstAmount) || 0) + (Number(it.igstAmount) || 0);
    return {
      description: it.description || "",
      hsnSac: it.hsnSac || "",
      quantity: Number(it.quantity) || 0,
      price: Number(it.price) || 0,
      discount: Number(it.discount) || 0,
      gstRate: Number(it.gstRate) || 0,
      taxableAmount: taxable,
      taxAmount: tax,
      total: Number(it.total) || taxable + tax
    };
  });
  const periodFrom = inv.billingPeriodFrom || inv.invoiceDate;
  const periodTo = inv.billingPeriodTo || inv.dueDate;
  return {
    invoiceNumber: inv.invoiceNumber,
    invoiceDate: inv.invoiceDate,
    dueDate: inv.dueDate,
    billingPeriod: periodFrom && periodTo ? formatBillingPeriod(periodFrom, periodTo) : undefined,
    customerName: inv.customer,
    customerAddress: inv.billingAddress || "",
    customerGstin: inv.clientGstin,
    placeOfSupply: inv.placeOfSupply,
    supplyType: inv.supplyType,
    reverseCharge: !!inv.reverseCharge,
    poNumber: inv.poNumber,
    paymentTerms: inv.paymentTerms,
    shipToName: inv.customer,
    shipToAddress: inv.shippingAddress || inv.billingAddress || "",
    items,
    notes: inv.notes,
    terms: inv.terms
  };
};

export const LOGO_SIZE_DEFAULT = 96;
export const LOGO_SIZE_MIN = 40;
export const LOGO_SIZE_MAX = 200;
export const LOGO_SIZE_STEP = 16;

export const clampLogoSize = (value?: number | null) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return LOGO_SIZE_DEFAULT;
  return Math.min(LOGO_SIZE_MAX, Math.max(LOGO_SIZE_MIN, Math.round(n)));
};

/** Load the company logo as a PNG/JPEG data URL so jsPDF can draw it (works for MinIO file URLs and data URLs). */
const loadLogoImageDataUrl = async (src: string | null | undefined): Promise<string | null> => {
  try {
    if (!src) return null;
    if (/^data:image\/(png|jpe?g);/i.test(src)) return src;
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    const readAsDataUrl = (b: Blob) => new Promise<string | null>(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string) || null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(b);
    });
    if (/^image\/(png|jpe?g)$/i.test(blob.type)) return readAsDataUrl(blob);
    if (!blob.type.startsWith("image/")) return null;
    // Other image types (webp / gif / svg): redraw as PNG on a canvas.
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Logo image could not be loaded"));
        el.src = objectUrl;
      });
      const w = img.naturalWidth || 1;
      const h = img.naturalHeight || 1;
      const scale = Math.min(1, 1000 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png");
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
};

export const buildInvoicePdf = (data: InvoicePdfData, profile: CompanyProfile): jsPDF => {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = 210;
  const pageH = 297;
  const M = 12;
  const W = pageW - M * 2;
  const bottomLimit = pageH - 20;
  const dark: [number, number, number] = [15, 23, 42];
  const mid: [number, number, number] = [51, 65, 85];
  const gray: [number, number, number] = [100, 116, 139];
  const lineCol: [number, number, number] = [203, 213, 225];
  const accent = parseHexColor(data.accentColor) || dark;
  const lineH = (pt: number) => pt * 0.3528 * 1.25;
  let y = M;

  doc.setLineHeightFactor(1.25);

  const money = (n: number) => `Rs. ${(Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const num = (n: number) => (Number(n) || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const setColor = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);

  const writeText = (
    text: string,
    x: number,
    top: number,
    width: number,
    size: number,
    style: "normal" | "bold" | "italic" = "normal",
    align: "left" | "right" | "center" = "left",
    color: [number, number, number] = dark
  ) => {
    doc.setFont("helvetica", style);
    doc.setFontSize(size);
    setColor(color);
    const lines = doc.splitTextToSize(text || "-", width) as string[];
    doc.text(lines, x, top, { align, baseline: "top" });
    return lines.length * lineH(size);
  };

  // ---------- HEADER ----------
  const leftW = 112;
  const metaW = W - 120;
  const metaX = M + W - metaW;
  let leftY = y;

  if (profile.logo && /^data:image\/(png|jpe?g);/i.test(profile.logo)) {
    try {
      const props = doc.getImageProperties(profile.logo);
      const ratio = (props.width || 1) / (props.height || 1);
      let logoH = Math.min(26, Math.max(8, (clampLogoSize(profile.logoSize) / LOGO_SIZE_DEFAULT) * 14));
      let logoW = logoH * ratio;
      const maxLogoW = 88;
      if (logoW > maxLogoW) {
        logoW = maxLogoW;
        logoH = logoW / ratio;
      }
      doc.addImage(profile.logo, /^data:image\/jpe?g;/i.test(profile.logo) ? "JPEG" : "PNG", M, leftY, logoW, logoH);
      leftY += logoH + 2;
    } catch (err) {
      // Skip the logo when the image cannot be read.
    }
  }

  leftY += writeText((profile.legalName || "").toUpperCase(), M, leftY, leftW, 12, "bold") + 0.6;
  if (profile.tradeName) {
    leftY += writeText(profile.tradeName, M, leftY, leftW, 8, "italic", "left", gray) + 0.4;
  }
  const reg = profile.registeredAddress || { street: "", city: "", state: "", pinCode: "" };
  const addressLine = [reg.street, `${reg.city}, ${reg.state} ${reg.pinCode}`.trim()].filter(Boolean).join(", ");
  leftY += writeText(addressLine, M, leftY, leftW, 8, "normal", "left", mid) + 0.4;
  leftY += writeText(`Mobile: ${profile.phone || "-"}   Email: ${profile.email || "-"}`, M, leftY, leftW, 8, "normal", "left", mid) + 0.4;
  leftY += writeText(`GSTIN: ${profile.gstin || "-"}   PAN: ${profile.pan || "-"}`, M, leftY, leftW, 8, "bold", "left", mid);
  if (profile.cinLlpin) {
    leftY += 0.4 + writeText(`CIN: ${profile.cinLlpin}`, M, leftY + 0.4, leftW, 8, "normal", "left", mid);
  }

  let rightY = y;
  rightY += writeText((data.title || "TAX INVOICE").toUpperCase(), M + W, rightY, metaW, 15, "bold", "right", accent) + 0.4;
  rightY += writeText((data.subtitle || "ORIGINAL FOR RECIPIENT").toUpperCase(), M + W, rightY, metaW, 7, "bold", "right", gray) + 2;

  const metaRows: Array<[string, string]> = [
    ["Invoice No.", data.invoiceNumber || "-"],
    ["Invoice Date", formatInvoiceDate(data.invoiceDate)],
    ["Due Date", formatInvoiceDate(data.dueDate)]
  ];
  if (data.billingPeriod) metaRows.push(["Billing Period", data.billingPeriod]);
  if (data.poNumber) metaRows.push(["PO Reference", data.poNumber]);
  metaRows.push(["Place of Supply", data.placeOfSupply || "-"]);

  const rowH = 5.6;
  const metaH = metaRows.length * rowH + 1.6;
  doc.setDrawColor(lineCol[0], lineCol[1], lineCol[2]);
  doc.setLineWidth(0.25);
  doc.setFillColor(248, 250, 252);
  doc.rect(metaX, rightY, metaW, metaH, "FD");
  let my = rightY + 0.8;
  metaRows.forEach(([label, value], i) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    setColor(mid);
    doc.text(label, metaX + 2, my + rowH / 2, { baseline: "middle" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setColor(dark);
    const fitted = (doc.splitTextToSize(String(value), metaW - 26) as string[])[0] || "";
    doc.text(fitted, metaX + metaW - 2, my + rowH / 2, { baseline: "middle", align: "right" });
    if (i < metaRows.length - 1) {
      doc.setDrawColor(226, 232, 240);
      doc.line(metaX, my + rowH, metaX + metaW, my + rowH);
    }
    my += rowH;
  });
  rightY += metaH;

  y = Math.max(leftY, rightY) + 3;
  doc.setDrawColor(dark[0], dark[1], dark[2]);
  doc.setLineWidth(0.6);
  doc.line(M, y, M + W, y);
  y += 3.5;

  // ---------- BILL TO / SHIP TO ----------
  const gap = 4;
  const boxW = (W - gap) / 2;
  const pad = 2.5;
  const innerW = boxW - pad * 2;

  const layoutParty = (name: string, address: string, extras: string[]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    const nameLines = doc.splitTextToSize(name || "-", innerW) as string[];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const addrLines = doc.splitTextToSize(address || "-", innerW) as string[];
    const extraLines = extras.filter(Boolean).map(e => doc.splitTextToSize(e, innerW) as string[]);
    let h = pad + lineH(7.5) + 1.2 + nameLines.length * lineH(9) + 0.8 + addrLines.length * lineH(8);
    extraLines.forEach(l => { h += l.length * lineH(8); });
    h += pad;
    return { nameLines, addrLines, extraLines, height: h };
  };

  const drawParty = (x: number, top: number, heading: string, layout: ReturnType<typeof layoutParty>) => {
    doc.setDrawColor(lineCol[0], lineCol[1], lineCol[2]);
    doc.setLineWidth(0.25);
    doc.rect(x, top, boxW, layout.height, "S");
    let cy = top + pad;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setColor(gray);
    doc.text(heading.toUpperCase(), x + pad, cy, { baseline: "top" });
    cy += lineH(7.5) + 1.2;
    doc.setFontSize(9);
    setColor(dark);
    doc.text(layout.nameLines, x + pad, cy, { baseline: "top" });
    cy += layout.nameLines.length * lineH(9) + 0.8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setColor(mid);
    doc.text(layout.addrLines, x + pad, cy, { baseline: "top" });
    cy += layout.addrLines.length * lineH(8);
    layout.extraLines.forEach(lines => {
      doc.text(lines, x + pad, cy, { baseline: "top" });
      cy += lines.length * lineH(8);
    });
  };

  const billLayout = layoutParty(data.customerName, data.customerAddress, [
    data.customerGstin ? `GSTIN: ${data.customerGstin}` : "",
    data.customerPan ? `PAN: ${data.customerPan}` : ""
  ]);
  const shipLayout = layoutParty(data.shipToName || data.customerName, data.shipToAddress || data.customerAddress, []);
  const partyH = Math.max(billLayout.height, shipLayout.height);
  if (y + partyH + 12 > bottomLimit) {
    doc.addPage();
    y = M;
  }
  drawParty(M, y, "Bill To", billLayout);
  drawParty(M + boxW + gap, y, "Ship To", shipLayout);
  y += partyH + 2.5;

  const supplyInfo = `Place of Supply: ${data.placeOfSupply || "-"}   |   Supply Type: ${data.supplyType || "-"}   |   Reverse Charge: ${data.reverseCharge ? "Yes" : "No"}${data.paymentTerms ? `   |   Payment Terms: ${data.paymentTerms}` : ""}`;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  setColor(mid);
  const supplyLines = doc.splitTextToSize(supplyInfo, W) as string[];
  if (y + supplyLines.length * lineH(8) + 3 > bottomLimit) {
    doc.addPage();
    y = M;
  }
  doc.text(supplyLines, M, y, { baseline: "top" });
  y += supplyLines.length * lineH(8) + 2.5;

  // ---------- ITEMS TABLE ----------
  const cols = [
    { key: "idx", label: "#", w: 8, align: "center" as const },
    { key: "desc", label: "ITEM DESCRIPTION", w: 62, align: "left" as const },
    { key: "hsn", label: "HSN/SAC", w: 18, align: "center" as const },
    { key: "qty", label: "QTY", w: 12, align: "center" as const },
    { key: "rate", label: "RATE (Rs.)", w: 24, align: "right" as const },
    { key: "disc", label: "DISCOUNT", w: 17, align: "right" as const },
    { key: "gst", label: "GST %", w: 13, align: "center" as const },
    { key: "amount", label: "AMOUNT (Rs.)", w: 32, align: "right" as const }
  ];
  const colX = (index: number) => M + cols.slice(0, index).reduce((s, c) => s + c.w, 0);
  const headerH = 8;

  const drawItemsHeader = () => {
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.rect(M, y, W, headerH, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    cols.forEach((c, i) => {
      doc.text(c.label, colX(i) + c.w / 2, y + headerH / 2, { align: "center", baseline: "middle" });
    });
    y += headerH;
  };

  if (y + headerH + 12 > bottomLimit) {
    doc.addPage();
    y = M;
  }
  let tableTop = y;
  drawItemsHeader();
  const cellPad = 1.6;

  data.items.forEach((it, idx) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const descLines = doc.splitTextToSize(it.description || "-", cols[1].w - cellPad * 2) as string[];
    const itemRowH = Math.max(7, descLines.length * lineH(8) + cellPad * 2);
    if (y + itemRowH > bottomLimit) {
      doc.setDrawColor(dark[0], dark[1], dark[2]);
      doc.setLineWidth(0.35);
      doc.rect(M, tableTop, W, y - tableTop, "S");
      doc.addPage();
      y = M;
      tableTop = y;
      drawItemsHeader();
    }
    const cellValues: { [k: string]: string } = {
      idx: String(idx + 1),
      desc: it.description || "-",
      hsn: it.hsnSac || "-",
      qty: String(it.quantity ?? ""),
      rate: num(it.price),
      disc: num(it.discount),
      gst: `${it.gstRate}%`,
      amount: num(it.total)
    };
    doc.setDrawColor(lineCol[0], lineCol[1], lineCol[2]);
    doc.setLineWidth(0.2);
    cols.slice(1).forEach((_, i) => {
      const lx = colX(i + 1);
      doc.line(lx, y, lx, y + itemRowH);
    });
    doc.line(M, y + itemRowH, M + W, y + itemRowH);

    cols.forEach((c, i) => {
      const x = colX(i);
      if (c.key === "desc") {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        setColor(dark);
        doc.text(descLines, x + cellPad, y + cellPad, { baseline: "top" });
      } else {
        doc.setFont("helvetica", c.key === "amount" ? "bold" : "normal");
        doc.setFontSize(8);
        setColor(c.key === "amount" ? dark : mid);
        const tx = c.align === "right" ? x + c.w - cellPad : c.align === "center" ? x + c.w / 2 : x + cellPad;
        doc.text(cellValues[c.key], tx, y + itemRowH / 2, { align: c.align, baseline: "middle" });
      }
    });
    y += itemRowH;
  });

  doc.setDrawColor(dark[0], dark[1], dark[2]);
  doc.setLineWidth(0.35);
  doc.rect(M, tableTop, W, y - tableTop, "S");
  y += 4;

  // ---------- BANK DETAILS & TOTALS ----------
  const taxableTotal = data.items.reduce((s, it) => s + (Number(it.taxableAmount) || 0), 0);
  const taxTotal = data.items.reduce((s, it) => s + (Number(it.taxAmount) || 0), 0);
  const grandTotal = taxableTotal + taxTotal;
  const isInter = /inter/i.test(data.supplyType || "");
  const cgst = isInter ? 0 : round2(taxTotal / 2);
  const sgst = isInter ? 0 : round2(taxTotal - cgst);
  const igst = isInter ? round2(taxTotal) : 0;

  const totalsW = 80;
  const totalsX = M + W - totalsW;
  const tRows: Array<[string, string]> = [
    ["Taxable Amount", money(taxableTotal)],
    ["CGST", money(cgst)],
    ["SGST", money(sgst)],
    ["IGST", money(igst)]
  ];
  const totalsRowH = 5.6;
  const grandRowH = 9;
  const totalsH = tRows.length * totalsRowH + grandRowH + 1.6;

  const bank = (profile.bankDetails || {}) as CompanyProfile["bankDetails"];
  const bankLines = [
    bank.accountName ? `A/C Name: ${bank.accountName}` : "",
    bank.bankName ? `Bank: ${bank.bankName}` : "",
    bank.accountNumber ? `A/C No.: ${bank.accountNumber}` : "",
    bank.ifscCode ? `IFSC: ${bank.ifscCode}` : "",
    bank.upiId ? `UPI ID: ${bank.upiId}` : ""
  ].filter(Boolean);
  const bankW = Math.max(60, totalsX - M - 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const bankWrapped = bankLines.map(l => doc.splitTextToSize(l, bankW) as string[]);
  const bankH = bankLines.length ? 4.6 + bankWrapped.reduce((s, l) => s + l.length * lineH(8), 0) : 0;
  const sectionH = Math.max(totalsH, bankH);

  if (y + sectionH + 6 > bottomLimit) {
    doc.addPage();
    y = M;
  }

  if (bankLines.length) {
    let bankY = y;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setColor(gray);
    doc.text("BANK DETAILS", M, bankY, { baseline: "top" });
    bankY += 4.6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    setColor(mid);
    bankWrapped.forEach(lines => {
      doc.text(lines, M, bankY, { baseline: "top" });
      bankY += lines.length * lineH(8);
    });
  }

  doc.setDrawColor(dark[0], dark[1], dark[2]);
  doc.setLineWidth(0.35);
  doc.rect(totalsX, y, totalsW, totalsH, "S");
  let ty = y + 0.8;
  tRows.forEach(([label, value]) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    setColor(mid);
    doc.text(label, totalsX + 2.5, ty + totalsRowH / 2, { baseline: "middle" });
    doc.setFont("helvetica", "bold");
    setColor(dark);
    doc.text(value, totalsX + totalsW - 2.5, ty + totalsRowH / 2, { align: "right", baseline: "middle" });
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(totalsX, ty + totalsRowH, totalsX + totalsW, ty + totalsRowH);
    ty += totalsRowH;
  });
  const grandTop = ty + 0.4;
  const grandH = grandRowH - 0.4;
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(totalsX + 0.35, grandTop, totalsW - 0.7, grandH, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("TOTAL AMOUNT", totalsX + 2.5, grandTop + grandH / 2, { baseline: "middle" });
  doc.text(money(grandTotal), totalsX + totalsW - 2.5, grandTop + grandH / 2, { align: "right", baseline: "middle" });
  y += sectionH + 4;

  // ---------- NOTES, TERMS & SIGNATURE ----------
  const notes = (data.notes || "").trim();
  const terms = (data.terms || profile.defaultTerms || "").trim();
  const blocks: Array<{ heading: string; lines: string[] }> = [];
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  if (notes) blocks.push({ heading: "CUSTOMER NOTES", lines: doc.splitTextToSize(notes, W) as string[] });
  if (terms) blocks.push({ heading: "TERMS & CONDITIONS", lines: doc.splitTextToSize(terms, W) as string[] });
  const blocksH = blocks.reduce((s, b) => s + 4.2 + b.lines.length * lineH(7.5) + 1.2, 0);
  const signH = 26;
  const endH = Math.max(blocksH, signH);
  if (y + endH + 4 > bottomLimit) {
    doc.addPage();
    y = M;
  }
  doc.setDrawColor(lineCol[0], lineCol[1], lineCol[2]);
  doc.setLineWidth(0.25);
  doc.line(M, y, M + W, y);
  y += 3;
  let noteY = y;
  blocks.forEach(b => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    setColor(gray);
    doc.text(b.heading, M, noteY, { baseline: "top" });
    noteY += 4.2;
    doc.setFont("helvetica", "normal");
    setColor(mid);
    doc.text(b.lines, M, noteY, { baseline: "top" });
    noteY += b.lines.length * lineH(7.5) + 1.2;
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(gray);
  doc.text("AUTHORISED SIGNATORY FOR", M + W, y, { align: "right", baseline: "top" });
  doc.setFontSize(8.5);
  setColor(dark);
  const signNameLines = doc.splitTextToSize((profile.legalName || "").toUpperCase(), W - 60) as string[];
  doc.text(signNameLines, M + W, y + 4, { align: "right", baseline: "top" });
  const sigLineY = Math.max(y + 19, y + 4 + signNameLines.length * lineH(8.5) + 8);
  doc.setDrawColor(dark[0], dark[1], dark[2]);
  doc.setLineWidth(0.3);
  doc.line(M + W - 48, sigLineY, M + W, sigLineY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  setColor(mid);
  doc.text("Authorised Signatory", M + W - 24, sigLineY + 1.2, { align: "center", baseline: "top" });

  // ---------- FOOTER ON EVERY PAGE ----------
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`This is a computer-generated invoice.   |   Page ${p} of ${pages}`, pageW / 2, pageH - 8, { align: "center", baseline: "middle" });
  }

  return doc;
};

export interface CreditDebitNoteRecord {
  id: number;
  type: "Credit Note" | "Debit Note";
  noteNumber: string;
  originalInvoiceNumber: string;
  originalInvoiceDate: string;
  reason: "Sales Return" | "Post-sale Discount" | "Deficiency in Services" | "Correction in Invoice" | "Other";
  clientId: number;
  clientName: string;
  date: string;
  amount: number;
  taxAmount: number;
  grandTotal: number;
  status: "Issued" | "Adjusted" | "Refunded";
  notes?: string;
  isInterState?: boolean;
  gstRate?: number;
  taxableValue?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  placeOfSupply?: string;
  customerGstin?: string;
}

interface UserDashboardProps {
  onLogout: () => void;
  username?: string;
  initialTab?: string;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({ onLogout, username = "user", initialTab = "home" }) => {
  const normalizeTab = (tab?: string) => {
    if (!tab || tab === "dashboard" || tab === "home") return "home";
    if (tab === "books" || tab === "books-home") return "books-home";
    if (tab === "people" || tab === "people-home") return "people-home";
    if (tab === "compliance" || tab === "compliance-home") return "compliance-home";
    if (tab === "docs" || tab === "docs-home") return "docs-home";
    if (tab === "billing-software" || tab === "sales") return "sales";
    if (tab === "payrolls" || tab === "payroll") return "payroll";
    if (tab === "analytics") return "reports";
    return tab;
  };

  const [activeTab, setActiveTab] = useState(normalizeTab(initialTab));
  // Show organized Page-1 Workspace Hub after login (unless URL opens a specific deep tab)
  const [workspaceModule, setWorkspaceModule] = useState<WorkspaceModule>(() => {
    const normalized = normalizeTab(initialTab);
    if (normalized && normalized !== "home") {
      if (WORKSPACE_MODULE_TABS.books.includes(normalized)) return "books";
      if (WORKSPACE_MODULE_TABS.people.includes(normalized)) return "people";
      if (WORKSPACE_MODULE_TABS.compliance.includes(normalized)) return "compliance";
      if (WORKSPACE_MODULE_TABS.docs.includes(normalized)) return "docs";
      return "all";
    }
    return "hub";
  });

  // ─────────────────────────────────────────────────────────────
  // ROLE-BASED ACCESS CONTROL (STAFF ACCOUNTS MANAGED FROM OWNER APP)
  // ─────────────────────────────────────────────────────────────
  const ALL_DASHBOARD_TAB_IDS = [
    "home",
    "customers",
    "sales",
    "purchases",
    "payments-tracker",
    "credit-ledger",
    "compliance-tracker",
    "payroll",
    "documents",
    "reports",
    "company-profile",
    "settings",
  ];
  const DEFAULT_ROLE_TAB_ACCESS: Record<string, string[]> = {
    administrator: ["payroll", "customers"],
    accounting: ALL_DASHBOARD_TAB_IDS.filter((t) => t !== "company-profile" && t !== "settings"),
    sales: ["sales", "credit-ledger", "documents", "customers", "purchases"],
    financial: [
      "home",
      "sales",
      "purchases",
      "payments-tracker",
      "credit-ledger",
      "compliance-tracker",
      "reports",
      "documents",
    ],
  };
  const getRoleDefaults = (role: string) => {
    const key = String(role || "").trim().toLowerCase();
    return [...(DEFAULT_ROLE_TAB_ACCESS[key] || DEFAULT_ROLE_TAB_ACCESS.accounting)];
  };
  const isWebStaff = (() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem("triotax_web_staff_mode") === "true";
    } catch {
      return false;
    }
  })();
  const staffUsername = (() => {
    try {
      return (typeof window !== "undefined" && localStorage.getItem("triotax_web_staff_username")) || "";
    } catch {
      return "";
    }
  })();
  const staffOwner = (() => {
    try {
      return (typeof window !== "undefined" && localStorage.getItem("triotax_web_staff_owner")) || username;
    } catch {
      return username;
    }
  })();
  const [staffDisplayName, setStaffDisplayName] = useState<string>(() => {
    try {
      return (typeof window !== "undefined" && localStorage.getItem("triotax_web_staff_name")) || "";
    } catch {
      return "";
    }
  });
  const [staffRole, setStaffRole] = useState<string>(() => {
    try {
      return (typeof window !== "undefined" && localStorage.getItem("triotax_web_staff_role")) || "";
    } catch {
      return "";
    }
  });
  const [staffPermissions, setStaffPermissions] = useState<string[]>(() => {
    if (!isWebStaff) return ALL_DASHBOARD_TAB_IDS;
    try {
      const saved = localStorage.getItem("triotax_web_staff_permissions");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
      const r = localStorage.getItem("triotax_web_staff_role") || "";
      return getRoleDefaults(r);
    } catch {
      return getRoleDefaults("");
    }
  });
  const [lockedNotice, setLockedNotice] = useState<string>("");

  const isTabAllowed = (tabId: string) => {
    if (!isWebStaff) return true;
    const normalized = normalizeTab(tabId);
    if (normalized === "books-home") {
      return ["home", "sales", "purchases", "payments-tracker", "credit-ledger", "customers", "reports"].some((t) =>
        staffPermissions.includes(t)
      );
    }
    if (normalized === "expenses") {
      return ["purchases", "payments-tracker", "home", "sales"].some((t) => staffPermissions.includes(t));
    }
    if (normalized.startsWith("people-")) {
      return staffPermissions.includes("payroll");
    }
    if (normalized.startsWith("compliance-")) {
      return staffPermissions.includes("compliance-tracker");
    }
    if (normalized.startsWith("docs-")) {
      return staffPermissions.includes("documents");
    }
    return staffPermissions.includes(normalized);
  };

  const firstAllowedTab = isWebStaff
    ? (ALL_DASHBOARD_TAB_IDS.find((id) => staffPermissions.includes(id)) || "")
    : "home";

  const showLockedToast = (label: string) => {
    setLockedNotice(`${label} is locked by the business owner.`);
    window.setTimeout(() => {
      setLockedNotice((prev) => (prev === `${label} is locked by the business owner.` ? "" : prev));
    }, 3200);
  };

  // Sync live role & tab permissions for logged-in staff from backend
  useEffect(() => {
    if (!isWebStaff || !staffUsername || !staffOwner) return;
    let cancelled = false;
    const syncPermissions = async () => {
      try {
        let base = (import.meta as any).env?.VITE_API_URL || "https://triotax-backend-production.up.railway.app";
        base = base.trim().replace(/\/+$/, "").replace(/\/api$/, "");
        let staffRec: any = null;
        const meResp = await fetch(
          `${base}/api/staff/me?username=${encodeURIComponent(staffUsername)}&owner=${encodeURIComponent(staffOwner)}`
        );
        if (meResp.ok) {
          const data = await meResp.json().catch(() => null);
          staffRec = data?.staff || null;
        } else if (meResp.status === 404) {
          const listResp = await fetch(`${base}/api/staff?owner=${encodeURIComponent(staffOwner)}`);
          if (listResp.ok) {
            const listData = await listResp.json().catch(() => null);
            const list = Array.isArray(listData?.staff) ? listData.staff : [];
            staffRec = list.find(
              (s: any) => String(s?.username || "").toLowerCase() === staffUsername.toLowerCase()
            );
          }
        }
        if (cancelled || !staffRec) return;
        if (staffRec.status && staffRec.status !== "approved") {
          alert("Your web platform access has been revoked by the business owner.");
          onLogout();
          return;
        }
        const nextRole = staffRec.role || staffRole;
        const nextPerms = Array.isArray(staffRec.permissions)
          ? staffRec.permissions
          : getRoleDefaults(nextRole);
        const nextName = staffRec.fullName || staffRec.username || staffDisplayName;
        setStaffRole(nextRole);
        setStaffDisplayName(nextName);
        setStaffPermissions(nextPerms);
        try {
          localStorage.setItem("triotax_web_staff_role", nextRole);
          localStorage.setItem("triotax_web_staff_name", nextName);
          localStorage.setItem("triotax_web_staff_permissions", JSON.stringify(nextPerms));
        } catch {}
      } catch {
        // Keep cached permissions while offline
      }
    };
    syncPermissions();
    const timer = window.setInterval(syncPermissions, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isWebStaff, staffUsername, staffOwner]);

  // Redirect staff landing on a locked tab to their first allowed tab
  useEffect(() => {
    if (!isWebStaff) return;
    if (firstAllowedTab && !staffPermissions.includes(normalizeTab(activeTab))) {
      setActiveTab(firstAllowedTab);
      if (firstAllowedTab !== "company-profile" && firstAllowedTab !== "settings") {
        window.history.replaceState(null, "", `/${username}-user/${firstAllowedTab}`);
      }
    }
  }, [isWebStaff, staffPermissions, firstAllowedTab]);
  const [salesSubTab, setSalesSubTab] = useState<"invoices" | "quotes" | "notes" | "clients" | "items">("invoices");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCompanyProfileOpen, setIsCompanyProfileOpen] = useState(false);
  const [isInvoicePreviewOpen, setIsInvoicePreviewOpen] = useState(false);
  const [activeViewInvoice, setActiveViewInvoice] = useState<InvoiceRecord | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(null);
  const [isQuickAccessOpen, setIsQuickAccessOpen] = useState(false);
  const [activeChartHover, setActiveChartHover] = useState<number | null>(null);
  const [activeBarHover, setActiveBarHover] = useState<number | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "analytics" | "reports" | "notifications">("overview");
  // Dashboard date filters (month quick-select + custom from/to)
  const _dashNow = new Date();
  const _dashCurYm = `${_dashNow.getFullYear()}-${String(_dashNow.getMonth() + 1).padStart(2, "0")}`;
  const [dashMonthFilter, setDashMonthFilter] = useState<string>(_dashCurYm);
  const [dashFromDate, setDashFromDate] = useState<string>(() => getMonthDateRange(_dashNow).from);
  const [dashToDate, setDashToDate] = useState<string>(() => getMonthDateRange(_dashNow).to);

  const handleDashMonthChange = (ym: string) => {
    setDashMonthFilter(ym);
    if (ym === "all") { setDashFromDate(""); setDashToDate(""); return; }
    if (!ym) return;
    const [y, m] = ym.split("-").map(Number);
    if (!y || !m) return;
    const r = getMonthDateRange(new Date(y, m - 1, 1));
    setDashFromDate(r.from);
    setDashToDate(r.to);
  };

  const dashInRange = (d: any) => {
    if (!dashFromDate && !dashToDate) return true;
    if (!d) return false;
    const dt = parseIsoDateLocal(typeof d === "string" ? d : String(d));
    if (isNaN(dt.getTime())) return false;
    if (dashFromDate) {
      const from = parseIsoDateLocal(dashFromDate);
      if (dt < new Date(from.getFullYear(), from.getMonth(), from.getDate())) return false;
    }
    if (dashToDate) {
      const to = parseIsoDateLocal(dashToDate);
      if (dt > new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59)) return false;
    }
    return true;
  };
  const quickAccessRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (quickAccessRef.current && !quickAccessRef.current.contains(event.target as Node)) {
        setIsQuickAccessOpen(false);
      }
    };
    if (isQuickAccessOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isQuickAccessOpen]);

  const [isSalesKpiOpen, setIsSalesKpiOpen] = useState(false);
  const salesKpiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleSalesKpiClickOutside = (event: MouseEvent) => {
      if (salesKpiRef.current && !salesKpiRef.current.contains(event.target as Node)) {
        setIsSalesKpiOpen(false);
      }
    };
    if (isSalesKpiOpen) {
      document.addEventListener("mousedown", handleSalesKpiClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleSalesKpiClickOutside);
    };
  }, [isSalesKpiOpen]);

  // How many day tiles fit in the middle of the date strip (always an odd count, today in the centre).
  const dayTileStripRef = useRef<HTMLDivElement>(null);
  const [visibleDayTiles, setVisibleDayTiles] = useState<number>(5);

  useEffect(() => {
    const el = dayTileStripRef.current;
    if (!el) return;
    const measureDayTiles = () => {
      const width = el.clientWidth;
      if (!width) return;
      const isSm = window.innerWidth >= 640;
      const tileW = isSm ? 78 : 66;
      const gap = isSm ? 12 : 8;
      let count = Math.floor((width + gap) / (tileW + gap));
      if (count % 2 === 0) count -= 1;
      count = Math.max(1, Math.min(21, count));
      setVisibleDayTiles(prev => (prev === count ? prev : count));
    };
    measureDayTiles();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureDayTiles) : null;
    observer?.observe(el);
    window.addEventListener("resize", measureDayTiles);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measureDayTiles);
    };
  }, [activeTab, salesSubTab]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeTab(initialTab));
    }
  }, [initialTab]);

  // --- Company Profile (Master Onboarding Profile) ---
  const defaultCompanyProfile: CompanyProfile = {
    legalName: "TRIOTAX ADVISORS PRIVATE LIMITED",
    tradeName: "TrioTax",
    entityType: "Pvt Ltd",
    state: "Karnataka",
    pan: "AAKCT4483F",
    gstin: "29AAKCT4483F1ZW",
    cinLlpin: "U72900KA2024PTC189201",
    phone: "9108712717",
    email: "support@triotax.in",
    registeredAddress: {
      street: "No.27, 2nd Floor, Sriranga complex 2nd Cross Road, Modi Hospital Rd",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560086"
    },
    hasBranchAddress: false,
    branchAddress: {
      street: "",
      city: "",
      state: "",
      pinCode: ""
    },
    bankDetails: {
      accountName: "TRIOTAX ADVISORS PRIVATE LIMITED",
      accountNumber: "029605007993",
      ifscCode: "ICIC0000296",
      bankName: "ICICI Bank, BANGALORE - RAJAJINAGAR",
      upiId: "9108712717@icici"
    },
    logo: null,
    logoSize: 96,
    signature: null,
    defaultTerms: "1. Payment is strictly due according to agreed credit terms.\n2. In case of delayed settlement, interest @18% p.a. may apply.\n3. All disputes subject to local jurisdiction.",
    numberingConfig: {
      invoicePrefix: "GST/26-27/",
      invoiceNext: 13,
      quotePrefix: "QT/26-27/",
      quoteNext: 101,
      financialYear: "2026-2027"
    }
  };

  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(defaultCompanyProfile);

  // --- Pre-Transaction Masters ---
  // A. Customer / Client Master
  const defaultClients: ClientRecord[] = [
    {
      id: 1,
      name: "ARIHANT INCENSE LLP",
      tradeName: "Arihant Incense",
      gstTreatment: "Registered Business (B2B)",
      gstin: "33ABWFA7851N1ZN",
      pan: "ABWFA7851N",
      placeOfSupply: "Tamil Nadu",
      billingAddress: {
        street: "48/2-156/2, 5th Main Rd, behind Suguna hospital, Ramachandrapuram",
        city: "Bangalore",
        state: "Karnataka",
        pinCode: "560021"
      },
      shippingAddress: {
        street: "48/2-156/2, 5th Main Rd, behind Suguna hospital, Ramachandrapuram",
        city: "Vellore",
        state: "Tamil Nadu",
        pinCode: "635851"
      },
      contactPerson: "Arihant Incense Accounts",
      email: "accounts@arihantincense.com",
      phone: "9323793544",
      paymentTerms: "Net 30",
      openingBalance: 0
    }
  ];

  const [clients, setClients] = useState<ClientRecord[]>(defaultClients);
  const [customers, setCustomers] = useState<CustomerRecord[]>(defaultClients as unknown as CustomerRecord[]);
  const [collectAmountByCustomer, setCollectAmountByCustomer] = useState<Record<string, string>>({});
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [expandedCreditLedgerCustomer, setExpandedCreditLedgerCustomer] = useState<string | null>(null);
  const [pieModalOpen, setPieModalOpen] = useState(false);
  const [pieSelected, setPieSelected] = useState<string | null>(null);
  const [editingCustomerId, setEditingCustomerId] = useState<number | null>(null);
  const [customerNameInput, setCustomerNameInput] = useState("");
  const [customerPhoneInput, setCustomerPhoneInput] = useState("");
  const [customerVillageInput, setCustomerVillageInput] = useState("");
  const [customerAddressInput, setCustomerAddressInput] = useState("");
  const [customerCreditLimitInput, setCustomerCreditLimitInput] = useState("0");
  const [customerStatusInput, setCustomerStatusInput] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [isAddClientOpen, setIsAddClientOpen] = useState(false);
  const [clientNameInput, setClientNameInput] = useState("");
  const [clientGstTreatment, setClientGstTreatment] = useState<ClientRecord["gstTreatment"]>("Registered Business (B2B)");
  const [clientGstinInput, setClientGstinInput] = useState("");
  const [clientStateInput, setClientStateInput] = useState("Karnataka");
  const [clientStreetInput, setClientStreetInput] = useState("");
  const [clientCityInput, setClientCityInput] = useState("");
  const [clientPinInput, setClientPinInput] = useState("");
  const [clientContactName, setClientContactName] = useState("");
  const [clientEmailInput, setClientEmailInput] = useState("");
  const [clientPhoneInput, setClientPhoneInput] = useState("");

  // B. Item / Service Master
  const defaultItems: ItemRecord[] = [];

  const [itemsCatalog, setItemsCatalog] = useState<ItemRecord[]>(defaultItems);
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [itemNameInput, setItemNameInput] = useState("");
  const [itemTypeInput, setItemTypeInput] = useState<"Service" | "Goods">("Service");
  const [itemHsnInput, setItemHsnInput] = useState("9982");
  const [itemUnitInput, setItemUnitInput] = useState("Service");
  const [itemRateInput, setItemRateInput] = useState<number | "">("");
  const [itemGstInput, setItemGstInput] = useState<number>(18);
  const [itemDescInput, setItemDescInput] = useState("");

  // --- Quotations / Estimates State ---
  const defaultQuotations: QuotationRecord[] = [];

  const [quotations, setQuotations] = useState<QuotationRecord[]>(defaultQuotations);
  const [isCreateQuoteOpen, setIsCreateQuoteOpen] = useState(false);
  const [quoteClientId, setQuoteClientId] = useState<number>(1);
  const [quoteValidDays, setQuoteValidDays] = useState<number>(30);
  const [quoteItems, setQuoteItems] = useState([
    { id: 1, itemId: 1, description: "Corporate Tax Advisory & Annual Filing", hsnSac: "998231", quantity: 1, rate: 25000, discount: 0, gstRate: 18 }
  ]);
  const [quoteTerms, setQuoteTerms] = useState("Standard payment terms: 50% advance, balance on delivery.");

  // --- Invoices (Tax Invoices) State ---
  const defaultInvoices: InvoiceRecord[] = [];

  const [billingHistory, setBillingHistory] = useState<InvoiceRecord[]>(defaultInvoices);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [invoiceClientId, setInvoiceClientId] = useState<number>(1);
  const [invoiceCustomerId, setInvoiceCustomerId] = useState<number>(0);
  const [invoiceTerms, setInvoiceTerms] = useState<InvoiceRecord["paymentTerms"]>("Net 30");
  const [invoicePoNumber, setInvoicePoNumber] = useState("");
  const [invoiceReverseCharge, setInvoiceReverseCharge] = useState(false);
  // Explicit manual Same State (false) / Different State (true) toggle matching exact GST rules
  const [invoiceIsInterState, setInvoiceIsInterState] = useState<boolean>(false);
  const [invoiceItems, setInvoiceItems] = useState([
    { id: 1, itemId: 1, description: "", hsnSac: "", quantity: 1, price: "" as any, discount: 0, gstRate: 18 }
  ]);
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [invoiceTermsText, setInvoiceTermsText] = useState(
    "1. Payment is strictly due according to agreed credit terms.\n2. In case of delayed settlement, interest @18% p.a. may apply."
  );
  const [quoteValidUntil, setQuoteValidUntil] = useState<string>("");
  const [quoteNotes, setQuoteNotes] = useState<string>("");
  const [clientName, setClientName] = useState<string>("");
  const [clientGstin, setClientGstin] = useState<string>("");
  const [clientPlaceOfSupply, setClientPlaceOfSupply] = useState<string>("Karnataka");
  const [itemName, setItemName] = useState<string>("");
  const [itemHsn, setItemHsn] = useState<string>("");
  const [itemPrice, setItemPrice] = useState<number | "">("");
  const [itemGst, setItemGst] = useState<number>(18);
  const [noteInvoiceId, setNoteInvoiceId] = useState<number>(1);
  const invoicePdfRef = useRef<HTMLDivElement>(null);

  // --- Extended State for Custom Category, Inline Quotes, Filters & HSN Suggestions ---
    // --- Canva Live Invoice Studio State & Customization ---
  const [canvaSectionOrder, setCanvaSectionOrder] = useState<string[]>([
    "header",
    "recipient",
    "items",
    "totals",
    "bank",
    "terms"
  ]);
  const [activeCanvaBlock, setActiveCanvaBlock] = useState<string | null>(null);
  const [canvaZoom, setCanvaZoom] = useState<number>(110);
  const [canvaAccentColor, setCanvaAccentColor] = useState<string>("#0f172a");
  const [canvaInvoiceTitle, setCanvaInvoiceTitle] = useState<string>("TAX INVOICE");
  const [canvaInvoiceSubtitle, setCanvaInvoiceSubtitle] = useState<string>("ORIGINAL FOR RECIPIENT");
  const [canvaCustomInvoiceNo, setCanvaCustomInvoiceNo] = useState<string>("");
  const [canvaCustomTexts, setCanvaCustomTexts] = useState<Array<{ id: string; text: string; x: number; y: number }>>([]);
  const [invoiceStatusEdits, setInvoiceStatusEdits] = useState<{ [id: number]: string }>({});
  const [invoicePaymentFilter, setInvoicePaymentFilter] = useState<"all" | "paid" | "credit">("all");
  const [quoteStatusEdits, setQuoteStatusEdits] = useState<{ [id: number]: string }>({});
  // Billing dates come from the calendar: 1st to last day of the current month.
  // They update by themselves when a new day or month starts.
  const [todayIso, setTodayIso] = useState<string>(() => toIsoDateLocal(new Date()));
  const [invoiceDateInput, setInvoiceDateInput] = useState<string>(() => getMonthDateRange().from);
  const [invoiceDueDateInput, setInvoiceDueDateInput] = useState<string>(() => getMonthDateRange().to);
  const [billForPreviousMonth, setBillForPreviousMonth] = useState<boolean>(false);
  const invoiceDatesManualRef = useRef(false);
  const [lastIssuedInvoice, setLastIssuedInvoice] = useState<InvoiceRecord | null>(null);

  // New invoice number format: IN + YYYYMMDD + 5-digit sequence (+ "P" for a previous-month bill)
  const currentInvoiceNumber = `IN${(invoiceDateInput || toIsoDateLocal(new Date())).replace(/-/g, "")}${String(companyProfile?.numberingConfig?.invoiceNext ?? 1).padStart(5, "0")}${billForPreviousMonth ? "P" : ""}`;

  useEffect(() => {
    let midnightTimer: number | undefined;

    const syncInvoiceDatesToCurrentMonth = () => {
      const now = new Date();
      const today = toIsoDateLocal(now);
      setTodayIso(prev => (prev === today ? prev : today));
      if (invoiceDatesManualRef.current) return;
      const range = getMonthDateRange(now);
      setInvoiceDateInput(prev => (prev === range.from ? prev : range.from));
      setInvoiceDueDateInput(prev => (prev === range.to ? prev : range.to));
    };

    const scheduleMidnightSync = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
      midnightTimer = window.setTimeout(() => {
        syncInvoiceDatesToCurrentMonth();
        scheduleMidnightSync();
      }, Math.max(1000, nextMidnight.getTime() - now.getTime()));
    };

    syncInvoiceDatesToCurrentMonth();
    scheduleMidnightSync();
    const timer = window.setInterval(syncInvoiceDatesToCurrentMonth, 60 * 1000);
    window.addEventListener("focus", syncInvoiceDatesToCurrentMonth);
    document.addEventListener("visibilitychange", syncInvoiceDatesToCurrentMonth);
    return () => {
      window.clearInterval(timer);
      if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", syncInvoiceDatesToCurrentMonth);
      document.removeEventListener("visibilitychange", syncInvoiceDatesToCurrentMonth);
    };
  }, []);
  const [invoiceShipTo, setInvoiceShipTo] = useState({
    name: "ARIHANT INCENSE LLP",
    street: "48/2-156/2, 5th Main Rd, behind Suguna hospital,",
    line2: "Ramachandrapuram, Bangalore, Karnataka, 560021,",
    cityStatePin: "Vellore, Tamil Nadu, 635851",
    mobile: "9323793544",
    gstin: "33ABWFA7851N1ZN",
    pan: "ABWFA7851N"
  });
  const [isShipToSame, setIsShipToSame] = useState<boolean>(true);
  const canvaPaperRef = useRef<HTMLDivElement>(null);
  const canvaLogoInputRef = useRef<HTMLInputElement>(null);
  const profileLogoInputRef = useRef<HTMLInputElement>(null);

  const [isLogoUploading, setIsLogoUploading] = useState(false);
  const [logoStorageNote, setLogoStorageNote] = useState("");
  // Live ref so quick repeated + / - clicks (and async logo uploads) always use the latest profile.
  const companyProfileRef = useRef<CompanyProfile>(companyProfile);
  companyProfileRef.current = companyProfile;

  const adjustLogoSize = (delta: number) => {
    const base = companyProfileRef.current;
    const current = clampLogoSize(base.logoSize);
    const next = clampLogoSize(current + delta);
    if (next === current) return;
    const updated = { ...base, logoSize: next };
    companyProfileRef.current = updated;
    setCompanyProfile(updated);
    void saveAllData({ companyProfile: updated });
  };

  const uploadLogoFile = async (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file (PNG, JPG, WEBP or GIF) for the logo.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      alert("This logo file is too large. Please use an image below 8 MB.");
      return;
    }
    const baseProfile = companyProfileRef.current;
    setIsLogoUploading(true);
    setLogoStorageNote("");
    let dataUrl = "";
    try {
      dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve((e.target?.result as string) || "");
        reader.onerror = () => reject(new Error("Could not read the logo file"));
        reader.readAsDataURL(file);
      });
    } catch (err) {
      console.warn("Logo read failed:", err);
      setIsLogoUploading(false);
      alert("Could not read the logo file. Please try again.");
      return;
    }
    if (!dataUrl) {
      setIsLogoUploading(false);
      return;
    }
    // Show the logo right away while it uploads.
    setCompanyProfile(prev => ({ ...prev, logo: dataUrl }));
    try {
      const res = await fetch(getCleanApiUrl("media/upload"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, folder: "logos", filename: file.name || "logo.png", dataUrl })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.url) {
        throw new Error((json && json.message) || `Upload failed (${res.status})`);
      }
      const updated = { ...companyProfileRef.current, logo: json.url as string };
      companyProfileRef.current = updated;
      setCompanyProfile(updated);
      await saveAllData({ companyProfile: updated });
      setLogoStorageNote("Logo saved to cloud storage (MinIO).");
      console.log("Logo saved to MinIO:", json.key);
    } catch (err: any) {
      console.warn("Logo cloud upload failed, saving on this device only:", err?.message || err);
      const updated = { ...companyProfileRef.current, logo: dataUrl };
      companyProfileRef.current = updated;
      setCompanyProfile(updated);
      await saveAllData({ companyProfile: updated });
      setLogoStorageNote("Cloud upload failed. Logo is saved on this browser only.");
    } finally {
      setIsLogoUploading(false);
    }
  };

  const handleStudioLogoFile = (file: File) => {
    void uploadLogoFile(file);
  };

  const savePdfToCloudStorage = async (doc: jsPDF, filename: string, invoiceId?: number) => {
    try {
      const raw = doc.output("datauristring");
      const commaIdx = raw.indexOf(",");
      const base64 = commaIdx >= 0 ? raw.slice(commaIdx + 1) : "";
      if (!base64) return;
      const res = await fetch(getCleanApiUrl("media/upload"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, folder: "invoices", filename, dataUrl: `data:application/pdf;base64,${base64}` })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error((json && json.message) || `Upload failed (${res.status})`);
      }
      console.log("Invoice PDF saved to MinIO:", json.key);
      if (invoiceId != null && json.url) {
        const updated = billingHistory.map(inv => inv.id === invoiceId ? { ...inv, pdfUrl: json.url as string } : inv);
        setBillingHistory(updated);
        void saveAllData({ billingHistory: updated });
      }
    } catch (err: any) {
      console.warn("Invoice PDF cloud save skipped:", err?.message || err);
    }
  };

  const moveCanvaSection = (secKey: string, direction: "up" | "down") => {
    setCanvaSectionOrder(prev => {
      const idx = prev.indexOf(secKey);
      if (idx === -1) return prev;
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const updated = [...prev];
      const [item] = updated.splice(idx, 1);
      updated.splice(targetIdx, 0, item);
      return updated;
    });
  };

  const handleDragStartCanva = (e: React.DragEvent, secKey: string) => {
    e.dataTransfer.setData("text/plain", secKey);
    setActiveCanvaBlock(secKey);
  };

  const handleDropCanva = (e: React.DragEvent, targetSecKey: string) => {
    e.preventDefault();
    const sourceKey = e.dataTransfer.getData("text/plain");
    if (!sourceKey || sourceKey === targetSecKey) return;
    setCanvaSectionOrder(prev => {
      const sourceIdx = prev.indexOf(sourceKey);
      const targetIdx = prev.indexOf(targetSecKey);
      if (sourceIdx === -1 || targetIdx === -1) return prev;
      const updated = [...prev];
      const [item] = updated.splice(sourceIdx, 1);
      updated.splice(targetIdx, 0, item);
      return updated;
    });
  };

  const getStudioClient = (): ClientRecord => {
    const found = clients.find(c => c.id === invoiceClientId) || clients[0];
    if (found) return found;
    return {
      id: 0,
      name: "ARIHANT INCENSE LLP",
      gstTreatment: "Registered Business (B2B)",
      gstin: "33ABWFA7851N1ZN",
      pan: "ABWFA7851N",
      placeOfSupply: "Tamil Nadu",
      billingAddress: {
        street: "48/2-156/2, 5th Main Rd, behind Suguna hospital, Ramachandrapuram",
        city: "Bangalore",
        state: "Karnataka",
        pinCode: "560021"
      },
      shippingAddress: {
        street: "48/2-156/2, 5th Main Rd, behind Suguna hospital, Ramachandrapuram",
        city: "Bangalore",
        state: "Karnataka",
        pinCode: "560021"
      },
      contact: { name: "Arihant Incense Accounts", email: "accounts@arihantincense.com", phone: "9323793544" }
    } as ClientRecord;
  };

  const handleDownloadCanvaPDF = async () => {
    try {
      const client = getStudioClient();
      const clientAny = client as any;
      const isInter = invoiceIsInterState;
      const items = invoiceItems.map(it => {
        const price = typeof it.price === "number" ? it.price : (parseFloat(String(it.price)) || 0);
        const qty = typeof it.quantity === "number" ? it.quantity : (parseFloat(String(it.quantity)) || 1);
        const disc = typeof it.discount === "number" ? it.discount : (parseFloat(String(it.discount)) || 0);
        const taxable = Math.max(0, qty * price - disc);
        const gstRate = Number(it.gstRate) || 0;
        const split = computeGstSplit(taxable, gstRate, isInter);
        return {
          description: it.description || "",
          hsnSac: it.hsnSac || "",
          quantity: qty,
          price,
          discount: disc,
          gstRate,
          taxableAmount: split.taxableAmount,
          taxAmount: split.tax,
          total: split.total
        };
      });
      const invoiceNumber = `IN${(invoiceDateInput || toIsoDateLocal(new Date())).replace(/-/g, "")}${String(companyProfile.numberingConfig.invoiceNext).padStart(5, "0")}${billForPreviousMonth ? "P" : ""}`;
      const billingAddress = `${client.billingAddress?.street || ""}, ${client.billingAddress?.city || ""}, ${client.billingAddress?.state || ""} - ${client.billingAddress?.pinCode || ""}`;
      const shipToAddress = isShipToSame
        ? billingAddress
        : [invoiceShipTo.street, invoiceShipTo.line2, invoiceShipTo.cityStatePin].filter(Boolean).join(", ");
      const data: InvoicePdfData = {
        invoiceNumber,
        invoiceDate: invoiceDateInput,
        dueDate: invoiceDueDateInput,
        billingPeriod: formatBillingPeriod(invoiceDateInput, invoiceDueDateInput),
        title: canvaInvoiceTitle || "TAX INVOICE",
        subtitle: canvaInvoiceSubtitle || "ORIGINAL FOR RECIPIENT",
        customerName: client.name,
        customerAddress: billingAddress,
        customerGstin: clientAny.gstin,
        customerPan: clientAny.pan,
        placeOfSupply: client.placeOfSupply || "Tamil Nadu",
        supplyType: isInter ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)",
        reverseCharge: invoiceReverseCharge,
        poNumber: invoicePoNumber,
        paymentTerms: invoiceTerms,
        shipToName: isShipToSame ? client.name : (invoiceShipTo.name || client.name),
        shipToAddress,
        items,
        notes: invoiceNotes,
        terms: invoiceTermsText,
        accentColor: canvaAccentColor
      };
      const pdfProfile = { ...companyProfile, logo: await loadLogoImageDataUrl(companyProfile.logo) };
      const doc = buildInvoicePdf(data, pdfProfile);
      const fileName = `Tax_Invoice_${invoiceNumber.replace(/[\/\\]/g, "_")}.pdf`;
      doc.save(fileName);
      void savePdfToCloudStorage(doc, fileName);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Could not create the invoice PDF. Please try again.");
    }
  };

const [customExpenseCategory, setCustomExpenseCategory] = useState("");
  const [inlineQuoteAmount, setInlineQuoteAmount] = useState<number | "">("");
  const [isClientFilterOpen, setIsClientFilterOpen] = useState(false);
  const [clientTypeFilter, setClientTypeFilter] = useState<"all" | "b2b" | "consumer" | "intrastate" | "interstate">("all");
  const [hsnSacList, setHsnSacList] = useState<{ code: string; desc: string; type: string }[]>([]);
  const [activeHsnRowIndex, setActiveHsnRowIndex] = useState<number | null>(null);
  const [hsnSearchQuery, setHsnSearchQuery] = useState("");
  const [isCatalogHsnOpen, setIsCatalogHsnOpen] = useState(false);
  const [catalogHsnQuery, setCatalogHsnQuery] = useState("");

  useEffect(() => {
    fetch("/hsn_sac.json")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setHsnSacList(data);
      })
      .catch(err => console.warn("Could not load HSN/SAC master:", err));
  }, []);

  const hsnSuggestions = useMemo(() => {
    if (!hsnSearchQuery || hsnSearchQuery.trim().length < 2 || hsnSacList.length === 0) return [];
    const q = hsnSearchQuery.trim().toLowerCase();
    const matches: { code: string; desc: string; type: string }[] = [];
    for (let i = 0; i < hsnSacList.length && matches.length < 8; i++) {
      const item = hsnSacList[i];
      if (item.code.toLowerCase().startsWith(q) || item.desc.toLowerCase().includes(q)) {
        matches.push(item);
      }
    }
    return matches;
  }, [hsnSearchQuery, hsnSacList]);

  const catalogHsnSuggestions = useMemo(() => {
    if (!catalogHsnQuery || catalogHsnQuery.trim().length < 2 || hsnSacList.length === 0) return [];
    const q = catalogHsnQuery.trim().toLowerCase();
    const matches: { code: string; desc: string; type: string }[] = [];
    for (let i = 0; i < hsnSacList.length && matches.length < 8; i++) {
      const item = hsnSacList[i];
      if (item.code.toLowerCase().startsWith(q) || item.desc.toLowerCase().includes(q)) {
        matches.push(item);
      }
    }
    return matches;
  }, [catalogHsnQuery, hsnSacList]);

  // --- Credit & Debit Notes State ---
  const [creditDebitNotes, setCreditDebitNotes] = useState<CreditDebitNoteRecord[]>([]);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [noteType, setNoteType] = useState<"Credit Note" | "Debit Note">("Credit Note");
  const [noteOrigInv, setNoteOrigInv] = useState("");
  const [noteOrigDate, setNoteOrigDate] = useState("");
  const [noteReason, setNoteReason] = useState<CreditDebitNoteRecord["reason"]>("Sales Return");
  const [noteClientId, setNoteClientId] = useState<number>(1);
  const [noteAmount, setNoteAmount] = useState<number | "">("");

  // --- Purchases State ---
  const [purchases, setPurchases] = useState<any[]>([]);
  const [isAddPurchaseOpen, setIsAddPurchaseOpen] = useState(false);
  const [purchaseVendor, setPurchaseVendor] = useState("");
  const [purchaseBillNo, setPurchaseBillNo] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchaseCategory, setPurchaseCategory] = useState("Hardware & Equipment");
  const [purchaseAmount, setPurchaseAmount] = useState<number | "">("");
  const [purchaseGst, setPurchaseGst] = useState<number | "">("");
  const [purchaseStatus, setPurchaseStatus] = useState<"Paid" | "Pending">("Paid");
  const [purchaseFilter, setPurchaseFilter] = useState<"All" | "Paid" | "Pending">("All");
  const [purchaseSearch, setPurchaseSearch] = useState("");

  // --- Expenses State ---
  const [expenses, setExpenses] = useState<any[]>([]);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("Rent & Facilities");
  const [expenseAmount, setExpenseAmount] = useState<number | "">("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseMode, setExpenseMode] = useState("UPI");
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState("All");

  // --- Payments Tracker State ---
  const [payments, setPayments] = useState<any[]>([]);
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<"Inflow" | "Outflow">("Inflow");
  const [paymentTitle, setPaymentTitle] = useState("");
  const [paymentParty, setPaymentParty] = useState("");
  const [paymentAmount, setPaymentAmount] = useState<number | "">("");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"Cleared" | "Pending">("Cleared");
  const [paymentFilter, setPaymentFilter] = useState<"All" | "Inflow" | "Outflow" | "Pending">("All");

  // --- Payrolls & People State ---
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [salaryAdvances, setSalaryAdvances] = useState<AdvanceRecord[]>([]);
  const [reimbursements, setReimbursements] = useState<ReimbursementRecord[]>([]);
  const [isAddEmpOpen, setIsAddEmpOpen] = useState(false);
  const [empId, setEmpId] = useState("");
  const [empName, setEmpName] = useState("");
  const [empRole, setEmpRole] = useState("");
  const [empDepartment, setEmpDepartment] = useState("");
  const [empJoiningDate, setEmpJoiningDate] = useState("");
  const [empPfEsi, setEmpPfEsi] = useState(false);
  const [empPfUan, setEmpPfUan] = useState("");
  const [empEsiIp, setEmpEsiIp] = useState("");
  const [empBasic, setEmpBasic] = useState<number | "">("");
  const [empHra, setEmpHra] = useState<number | "">("");
  const [empDeductions, setEmpDeductions] = useState<number | "">("");
  const [selectedPayslipEmp, setSelectedPayslipEmp] = useState<any | null>(null);
  const payslipRef = useRef<HTMLDivElement>(null);

  // --- Compliance State ---
  const [complianceTasks, setComplianceTasks] = useState<any[]>([
    { id: "gst", title: "GST Return Filing", due: "20th of every month", status: "Ongoing", months: Array(12).fill(null) },
    { id: "tds", title: "TDS Payment", due: "7th of every month", status: "Due", months: Array(12).fill(null) },
    { id: "roc", title: "Annual ROC Filing", due: "30th November", status: "Due", months: Array(12).fill(null) },
    { id: "itr", title: "Income Tax Return", due: "31st July", status: "Done/Completed", months: Array(12).fill(null) },
    { id: "pf", title: "PF & ESI Payment", due: "15th of every month", status: "Ongoing", months: Array(12).fill(null) },
    { id: "adv_tax", title: "Advance Tax Payment", due: "15th December", status: "Due", months: Array(12).fill(null) },
  ]);

  // --- Documents State ---
  const [documents, setDocuments] = useState<any[]>([]);
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [docName, setDocName] = useState("");
  const [docCategory, setDocCategory] = useState("Tax Filings");
  const [docFilter, setDocFilter] = useState("All");
  const [docSearch, setDocSearch] = useState("");

  // Navigation Tabs matching user image mockup
  const tabs = [
    { id: "home", label: "Home", icon: Home },
    { id: "customers", label: "Customers", icon: Users },
    { id: "sales", label: "Sales", icon: CreditCard },
    { id: "purchases", label: "Purchases", icon: ShoppingCart },
    { id: "payments-tracker", label: "Payments Tracker", icon: Wallet },
    { id: "compliance-tracker", label: "Compliance tracker", icon: FileText },
    { id: "payroll", label: "Payroll", icon: Users },
    { id: "documents", label: "Documents", icon: Folder },
    { id: "reports", label: "Reports", icon: BarChart3 },
  ];

  // ─────────────────────────────────────────────────────────────
  // BACKEND PERSISTENCE & DATA RESTORATION
  // ─────────────────────────────────────────────────────────────
  const getCleanApiUrl = (endpoint: string) => {
    let base = (import.meta as any).env?.VITE_API_URL || "https://triotax-backend-production.up.railway.app";
    base = base.trim().replace(/\/+$/, "");
    if (base.endsWith("/api")) {
      base = base.substring(0, base.length - 4);
    }
    const cleanEndpoint = endpoint.replace(/^\/+/, "");
    const finalEndpoint = cleanEndpoint.startsWith("api/") ? cleanEndpoint : `api/${cleanEndpoint}`;
    return `${base}/${finalEndpoint}`;
  };

  const isMockRecord = (item: any) => {
    if (!item) return false;
    const s = typeof item === "string" ? item : JSON.stringify(item);
    return (
      s.includes("Apex IT Hardware") ||
      s.includes("GreenLine Office") ||
      s.includes("CloudHost Infra") ||
      s.includes("PUR-2024-") ||
      s.includes("Commercial Office Rent - Nov") ||
      s.includes("High-speed Fiber Internet") ||
      s.includes("Client Business Dinner Meeting") ||
      s.includes("Google Workspace & Software Tools") ||
      s.includes("Digital Marketing Campaign") ||
      s.includes("UTR983471029") ||
      s.includes("UPI88720198") ||
      s.includes("UTR658392019") ||
      s.includes("Rahul Sharma") ||
      s.includes("Priya Nair") ||
      s.includes("INV/26-27/100") ||
      s.includes("INV/26-27/101") ||
      s.includes("Acme Enterprises India Pvt Ltd") ||
      s.includes("Nexus Global Technologies LLP") ||
      s.includes("Summit Retail Ventures") ||
      s.includes("GST Registration Certificate (REG-06)") ||
      s.includes("Certificate of Incorporation (COI)") ||
      s.includes("Company e-PAN") ||
      s.includes("Udyam Registration Certificate") ||
      s.includes("FY2023-24 Income Tax") ||
      s.includes("Trademark Registration Certificate")
    );
  };

  // Merge Client Master and Customers into one shared list so both tabs stay in sync.
  const mergeClientCustomerLists = (clientArr: any[], customerArr: any[]) => {
    const byId = new Map<number, any>();
    const byName = new Map<string, any>();
    const add = (rec: any, isCustomer: boolean) => {
      if (!rec || !rec.name) return;
      const keyName = String(rec.name).trim().toLowerCase();
      let existing = byId.get(rec.id) || byName.get(keyName);
      if (existing) {
        // merge fields: customer fields + client fields
        const merged = { ...existing, ...rec };
        // keep richer client fields if present
        if (existing.billingAddress && !rec.billingAddress) merged.billingAddress = existing.billingAddress;
        if (existing.shippingAddress && !rec.shippingAddress) merged.shippingAddress = existing.shippingAddress;
        if (existing.contact && !rec.contact) merged.contact = existing.contact;
        if (existing.gstin && !rec.gstin) merged.gstin = existing.gstin;
        if (existing.placeOfSupply && !rec.placeOfSupply) merged.placeOfSupply = existing.placeOfSupply;
        if (existing.gstTreatment && !rec.gstTreatment) merged.gstTreatment = existing.gstTreatment;
        if (existing.village && !rec.village) merged.village = existing.village;
        if (existing.address && !rec.address) merged.address = existing.address;
        if (existing.phone && !rec.phone) merged.phone = existing.phone;
        if (existing.creditLimit && (!rec.creditLimit || rec.creditLimit === 0)) merged.creditLimit = existing.creditLimit;
        if (rec.creditLimit && rec.creditLimit > 0) merged.creditLimit = rec.creditLimit;
        if (existing.status && !rec.status) merged.status = existing.status;
        byId.set(merged.id, merged);
        byName.set(keyName, merged);
        // remove old ref
        if (existing !== merged) {
          byId.delete(existing.id);
        }
      } else {
        const nr = { ...rec };
        if (isCustomer) {
          if (!nr.gstTreatment) nr.gstTreatment = "Consumer";
          if (!nr.gstin) nr.gstin = "URP (Unregistered)";
          if (!nr.placeOfSupply) nr.placeOfSupply = nr.village || "";
          if (!nr.billingAddress) nr.billingAddress = { street: nr.address || nr.village || "", city: nr.village || "", state: nr.placeOfSupply || "", pinCode: "" };
          if (!nr.shippingAddress) nr.shippingAddress = nr.billingAddress;
          if (!nr.contact) nr.contact = { name: nr.name, email: "", phone: nr.phone || "" };
          if (!nr.phone) nr.phone = nr.contact?.phone || "";
          if (nr.creditLimit === undefined) nr.creditLimit = 0;
          if (!nr.status) nr.status = "ACTIVE";
        } else {
          if (!nr.phone) nr.phone = nr.contact?.phone || "";
          if (nr.creditLimit === undefined) nr.creditLimit = 0;
          if (!nr.status) nr.status = "ACTIVE";
          if (!nr.village) nr.village = nr.billingAddress?.city || "";
          if (!nr.address) nr.address = nr.billingAddress?.street || "";
        }
        byId.set(nr.id, nr);
        byName.set(keyName, nr);
      }
    };
    (clientArr || []).forEach(r => add(r, false));
    (customerArr || []).forEach(r => add(r, true));
    const result = Array.from(byId.values());
    // dedup by id just in case
    const seen = new Set();
    return result.filter(r => { if (seen.has(r.id)) return false; seen.add(r.id); return true; });
  };

  const loadUserData = async () => {
    let localData: any = null;
    const local = localStorage.getItem(`triotax_user_data_${username}`);
    if (local) {
      try {
        localData = JSON.parse(local);
      } catch (e) {}
    }

    try {
      const res = await fetch(getCleanApiUrl(`users/${username}/data`));
      if (res.ok) {
        const result = await res.json();
        const serverData = result.data || result;

        if (serverData.companyProfile || localData?.companyProfile) {
          setCompanyProfile(prev => ({ ...prev, ...(serverData.companyProfile || localData?.companyProfile) }));
        }
        const mergedCM = mergeClientCustomerLists(
          (serverData.clientMaster || localData?.clientMaster || []).filter((x: any) => !isMockRecord(x)),
          (serverData.customers || localData?.customers || []).filter((x: any) => !isMockRecord(x))
        );
        if (serverData.clientMaster || localData?.clientMaster || serverData.customers || localData?.customers) {
          setClients(mergedCM);
          setCustomers(mergedCM);
        }
        if (serverData.itemMaster || localData?.itemMaster) {
          setItemsCatalog((serverData.itemMaster || localData?.itemMaster || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.quotations || localData?.quotations) {
          setQuotations((serverData.quotations || localData?.quotations || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.billingHistory || localData?.billingHistory) {
          setBillingHistory((serverData.billingHistory || localData?.billingHistory || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.creditDebitNotes || localData?.creditDebitNotes) {
          setCreditDebitNotes((serverData.creditDebitNotes || localData?.creditDebitNotes || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.purchases || localData?.purchases) {
          setPurchases((serverData.purchases || localData?.purchases || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.expenses || localData?.expenses) {
          setExpenses((serverData.expenses || localData?.expenses || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.payments || localData?.payments) {
          setPayments((serverData.payments || localData?.payments || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.complianceTasks || localData?.complianceTasks) {
          const incoming = serverData.complianceTasks || localData?.complianceTasks || [];
          setComplianceTasks(prev => incoming.map((t: any) => ({
            ...t,
            months: Array.isArray(t.months) && t.months.length === 12
              ? t.months
              : (prev.find((p: any) => p.id === t.id)?.months || Array(12).fill(null))
          })));
        }
        if (serverData.employees || localData?.employees) {
          setEmployees((serverData.employees || localData?.employees || []).filter((x: any) => !isMockRecord(x)));
        }
        if (serverData.attendanceRecords || localData?.attendanceRecords) {
          setAttendanceRecords(serverData.attendanceRecords || localData?.attendanceRecords || []);
        }
        if (serverData.leaveRequests || localData?.leaveRequests) {
          setLeaveRequests(serverData.leaveRequests || localData?.leaveRequests || []);
        }
        if (serverData.salaryAdvances || localData?.salaryAdvances) {
          setSalaryAdvances(serverData.salaryAdvances || localData?.salaryAdvances || []);
        }
        if (serverData.reimbursements || localData?.reimbursements) {
          setReimbursements(serverData.reimbursements || localData?.reimbursements || []);
        }
        if (serverData.documents || localData?.documents) {
          setDocuments((serverData.documents || localData?.documents || []).filter((x: any) => !isMockRecord(x)));
        }
        return;
      }
    } catch (err) {
      console.warn("Backend data fetch error, using local fallback:", err);
    }

    if (localData) {
      if (localData.companyProfile) setCompanyProfile(prev => ({ ...prev, ...localData.companyProfile }));
      if (localData.clientMaster || localData.customers) {
        const mergedLocal = mergeClientCustomerLists(
          (localData.clientMaster || []).filter((x: any) => !isMockRecord(x)),
          (localData.customers || []).filter((x: any) => !isMockRecord(x))
        );
        setClients(mergedLocal);
        setCustomers(mergedLocal);
      }
      if (localData.itemMaster) setItemsCatalog(localData.itemMaster.filter((x: any) => !isMockRecord(x)));
      if (localData.quotations) setQuotations(localData.quotations.filter((x: any) => !isMockRecord(x)));
      if (localData.billingHistory) setBillingHistory(localData.billingHistory.filter((x: any) => !isMockRecord(x)));
      if (localData.creditDebitNotes) setCreditDebitNotes(localData.creditDebitNotes.filter((x: any) => !isMockRecord(x)));
      if (localData.purchases) setPurchases(localData.purchases.filter((x: any) => !isMockRecord(x)));
      if (localData.expenses) setExpenses(localData.expenses.filter((x: any) => !isMockRecord(x)));
      if (localData.payments) setPayments(localData.payments.filter((x: any) => !isMockRecord(x)));
      if (localData.complianceTasks) {
        const incoming = localData.complianceTasks || [];
        setComplianceTasks(prev => incoming.map((t: any) => ({
          ...t,
          months: Array.isArray(t.months) && t.months.length === 12
            ? t.months
            : (prev.find((p: any) => p.id === t.id)?.months || Array(12).fill(null))
        })));
      }

      if (localData.employees) setEmployees(localData.employees.filter((x: any) => !isMockRecord(x)));
      if (localData.attendanceRecords) setAttendanceRecords(localData.attendanceRecords);
      if (localData.leaveRequests) setLeaveRequests(localData.leaveRequests);
      if (localData.salaryAdvances) setSalaryAdvances(localData.salaryAdvances);
      if (localData.reimbursements) setReimbursements(localData.reimbursements);
      if (localData.documents) setDocuments(localData.documents.filter((x: any) => !isMockRecord(x)));
    }
  };

  const saveAllData = async (overrides: any = {}) => {
    const payload = {
      companyProfile: overrides.companyProfile || companyProfile,
      clientMaster: overrides.clientMaster || clients,
      customers: overrides.customers || customers,
      itemMaster: overrides.itemMaster || itemsCatalog,
      quotations: overrides.quotations || quotations,
      billingHistory: overrides.billingHistory || billingHistory,
      creditDebitNotes: overrides.creditDebitNotes || creditDebitNotes,
      purchases: overrides.purchases || purchases,
      expenses: overrides.expenses || expenses,
      payments: overrides.payments || payments,
      complianceTasks: overrides.complianceTasks || complianceTasks,
      employees: overrides.employees || employees,
      attendanceRecords: overrides.attendanceRecords || attendanceRecords,
      leaveRequests: overrides.leaveRequests || leaveRequests,
      salaryAdvances: overrides.salaryAdvances || salaryAdvances,
      reimbursements: overrides.reimbursements || reimbursements,
      documents: overrides.documents || documents
    };

    localStorage.setItem(`triotax_user_data_${username}`, JSON.stringify(payload));
    try {
      const resp = await fetch(getCleanApiUrl(`users/${username}/data`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: payload })
      });
      if (resp.ok) {
        const saved = await resp.json().catch(() => null);
        if (saved && Array.isArray(saved.employees)) {
          setEmployees(saved.employees.filter((x: any) => !isMockRecord(x)));
          localStorage.setItem(
            `triotax_user_data_${username}`,
            JSON.stringify({ ...payload, employees: saved.employees })
          );
        }
      }
    } catch (err) {
      console.warn("Server sync error (saved locally):", err);
    }
  };

  useEffect(() => {
    loadUserData();
    const handleUpdate = () => loadUserData();
    const handleVisible = () => {
      if (document.visibilityState === "visible") loadUserData();
    };
    window.addEventListener("triotax_data_backup_update", handleUpdate);
    window.addEventListener("triotax_compliance_update", handleUpdate);
    window.addEventListener("focus", handleUpdate);
    document.addEventListener("visibilitychange", handleVisible);
    return () => {
      window.removeEventListener("triotax_data_backup_update", handleUpdate);
      window.removeEventListener("triotax_compliance_update", handleUpdate);
      window.removeEventListener("focus", handleUpdate);
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, [username]);

  // Keep Payroll employees live-synced with the mobile Owner app while on Payroll
  useEffect(() => {
    if (activeTab !== "payroll") return;
    loadUserData();
    const id = window.setInterval(() => {
      loadUserData();
    }, 25000);
    return () => window.clearInterval(id);
  }, [activeTab, username]);

  // ─────────────────────────────────────────────────────────────
  // GST TAX & INVOICE CALCULATOR LOGIC
  // ─────────────────────────────────────────────────────────────
  const isInterStateSupply = (clientPlaceOfSupply: string, companyState: string) => {
    if (!clientPlaceOfSupply || !companyState) return false;
    return clientPlaceOfSupply.trim().toLowerCase() !== companyState.trim().toLowerCase();
  };

  // Dynamic UPI QR generator
  const getUpiQrUrl = (upiId: string, payeeName: string, amount: number, invoiceNum: string) => {
    if (!upiId) return null;
    const cleanUpi = upiId.trim();
    const upiPayload = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(payeeName)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Invoice ${invoiceNum}`)}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(upiPayload)}`;
  };

  // HSN/SAC Summary grouping
  const getHsnSummary = (itemsList: any[], isInterState: boolean) => {
    const map: { [hsn: string]: { hsn: string; taxable: number; gstRate: number; cgst: number; sgst: number; igst: number; totalTax: number } } = {};
    itemsList.forEach((it) => {
      const hsn = it.hsnSac || "9982";
      const taxable = (it.quantity || 1) * (it.price || it.rate || 0) - (it.discount || 0);
      const rate = it.gstRate || 18;
      if (!map[hsn]) {
        map[hsn] = { hsn, taxable: 0, gstRate: rate, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
      }
      const taxVal = (taxable * rate) / 100;
      map[hsn].taxable += taxable;
      map[hsn].totalTax += taxVal;
      if (isInterState) {
        map[hsn].igst += taxVal;
      } else {
        map[hsn].cgst += taxVal / 2;
        map[hsn].sgst += taxVal / 2;
      }
    });
    return Object.values(map);
  };

  // ─────────────────────────────────────────────────────────────
  // CLIENT MASTER ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    const name = clientName.trim() || clientNameInput.trim();
    if (!name) {
      alert("Please enter Company / Client Name");
      return;
    }
    const gstin = (clientGstin.trim() || clientGstinInput.trim()).toUpperCase();
    const state = clientPlaceOfSupply || clientStateInput || companyProfile.state || "Karnataka";
    const newClient: ClientRecord = {
      id: Date.now(),
      name,
      gstTreatment: gstin ? (gstin.length === 15 ? "Registered Business (B2B)" : "Consumer") : "Consumer",
      gstin: gstin || "URP (Unregistered)",
      placeOfSupply: state,
      billingAddress: {
        street: clientStreetInput.trim() || "Commercial Premises",
        city: clientCityInput.trim() || "Bengaluru",
        state,
        pinCode: clientPinInput.trim() || "560001"
      },
      shippingAddress: {
        street: clientStreetInput.trim() || "Commercial Premises",
        city: clientCityInput.trim() || "Bengaluru",
        state,
        pinCode: clientPinInput.trim() || "560001"
      },
      contact: {
        name: clientContactName.trim() || name,
        email: clientEmailInput.trim() || "",
        phone: clientPhoneInput.trim() || ""
      }
    };

    const unified: any = {
      ...newClient,
      phone: newClient.contact?.phone || "",
      village: newClient.billingAddress?.city || "",
      address: newClient.billingAddress?.street || "",
      creditLimit: 0,
      status: "ACTIVE"
    };
    const updated = [unified, ...clients];
    setClients(updated);
    setCustomers(updated);
    saveAllData({ clientMaster: updated, customers: updated });
    setIsAddClientOpen(false);

    // Reset inputs
    setClientName("");
    setClientGstin("");
    setClientNameInput("");
    setClientGstinInput("");
    setClientStreetInput("");
    setClientCityInput("");
    setClientPinInput("");
    setClientContactName("");
    setClientEmailInput("");
    setClientPhoneInput("");
    alert(`✅ Client "${name}" added to directory successfully!`);
  };

  const handleDeleteClient = (id: number) => {
    if (confirm("Remove this client from directory?")) {
      const updated = clients.filter(c => c.id !== id);
      setClients(updated);
      setCustomers(updated);
      saveAllData({ clientMaster: updated, customers: updated });
    }
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customerNameInput.trim();
    if (!name) { alert("Please enter a customer name."); return; }
    if (editingCustomerId) {
      const updated = customers.map(c => c.id === editingCustomerId ? {
        ...c,
        name,
        phone: customerPhoneInput.trim(),
        village: customerVillageInput.trim(),
        address: customerAddressInput.trim(),
        creditLimit: parseFloat(customerCreditLimitInput) || 0,
        status: customerStatusInput,
        placeOfSupply: customerVillageInput.trim() || c.placeOfSupply || companyProfile.state || "",
        billingAddress: { street: customerAddressInput.trim() || "", city: customerVillageInput.trim() || "", state: companyProfile.state || "", pinCode: c.billingAddress?.pinCode || "" },
        shippingAddress: { street: customerAddressInput.trim() || "", city: customerVillageInput.trim() || "", state: companyProfile.state || "", pinCode: c.shippingAddress?.pinCode || "" },
        contact: { name, email: c.contact?.email || "", phone: customerPhoneInput.trim() }
      } : c);
      setCustomers(updated);
      setClients(updated);
      saveAllData({ customers: updated, clientMaster: updated });
      setEditingCustomerId(null);
      setIsAddCustomerOpen(false);
      setCustomerNameInput(""); setCustomerPhoneInput(""); setCustomerVillageInput(""); setCustomerAddressInput(""); setCustomerCreditLimitInput("0"); setCustomerStatusInput("ACTIVE");
      alert(`Customer "${name}" updated successfully!`);
      return;
    }
    const newCustomer: any = {
      id: Date.now(),
      name,
      phone: customerPhoneInput.trim(),
      village: customerVillageInput.trim(),
      address: customerAddressInput.trim(),
      creditLimit: parseFloat(customerCreditLimitInput) || 0,
      status: customerStatusInput,
      gstTreatment: "Consumer",
      gstin: "URP (Unregistered)",
      placeOfSupply: customerVillageInput.trim() || companyProfile.state || "",
      billingAddress: { street: customerAddressInput.trim() || "", city: customerVillageInput.trim() || "", state: companyProfile.state || "", pinCode: "" },
      shippingAddress: { street: customerAddressInput.trim() || "", city: customerVillageInput.trim() || "", state: companyProfile.state || "", pinCode: "" },
      contact: { name, email: "", phone: customerPhoneInput.trim() }
    };
    const updated = [newCustomer, ...customers];
    setCustomers(updated);
    setClients(updated);
    saveAllData({ customers: updated, clientMaster: updated });
    setIsAddCustomerOpen(false);
    setCustomerNameInput("");
    setCustomerPhoneInput("");
    setCustomerVillageInput("");
    setCustomerAddressInput("");
    setCustomerCreditLimitInput("0");
    setCustomerStatusInput("ACTIVE");
    alert(`Customer "${name}" added successfully!`);
  };

  const handleDeleteCustomer = (id: number) => {
    if (confirm("Remove this customer?")) {
      const updated = customers.filter(c => c.id !== id);
      setCustomers(updated);
      setClients(updated);
      saveAllData({ customers: updated, clientMaster: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // ITEM MASTER ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = itemName.trim() || itemNameInput.trim();
    const rate = typeof itemPrice === "number" ? itemPrice : (typeof itemRateInput === "number" ? itemRateInput : parseFloat(String(itemPrice || itemRateInput)) || 0);
    if (!name || rate <= 0) {
      alert("Please enter a valid item/service name and selling price.");
      return;
    }
    const hsn = itemHsn.trim() || itemHsnInput.trim() || "998311";
    const gst = Number(itemGst) || Number(itemGstInput) || 18;
    const newItem: ItemRecord = {
      id: Date.now(),
      name,
      type: itemTypeInput || "Service",
      hsnSac: hsn,
      unit: itemUnitInput || "Service",
      rate,
      sellingPrice: rate,
      gstRate: gst,
      description: itemDescInput.trim() || name
    };

    const updated = [newItem, ...itemsCatalog];
    setItemsCatalog(updated);
    saveAllData({ itemMaster: updated });
    setIsAddItemOpen(false);

    setItemName("");
    setItemHsn("");
    setItemPrice("");
    setItemNameInput("");
    setItemHsnInput("9982");
    setItemRateInput("");
    setItemDescInput("");
    alert(`✅ Item "${name}" added to catalog successfully!`);
  };

  const handleDeleteItem = (id: number) => {
    if (confirm("Remove this product/service from catalog?")) {
      const updated = itemsCatalog.filter(i => i.id !== id);
      setItemsCatalog(updated);
      saveAllData({ itemMaster: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // QUOTATION / ESTIMATE ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultFallbackClient: ClientRecord = {
      id: 0,
      name: "General Customer",
      gstin: "URP (Unregistered)",
      gstTreatment: "Consumer",
      placeOfSupply: companyProfile.state || "Karnataka",
      billingAddress: {
        street: "Direct Supply",
        city: companyProfile.city || "Bengaluru",
        state: companyProfile.state || "Karnataka",
        pinCode: companyProfile.pinCode || "560001"
      },
      email: "billing@client.com",
      phone: "+91 98000 00000"
    };
    const client = clients.find(c => c.id === quoteClientId) || clients[0] || defaultFallbackClient;
    const isInter = isInterStateSupply(client.placeOfSupply, companyProfile.state);

    const enteredRate = typeof inlineQuoteAmount === "number" ? inlineQuoteAmount : parseFloat(String(inlineQuoteAmount)) || 0;
    const descText = quoteNotes.trim() || "Professional Consulting Services";

    let subtotal = 0;
    let totalDiscount = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    let itemsToCompute = quoteItems;
    if (enteredRate > 0) {
      itemsToCompute = [
        {
          id: 1,
          itemId: 1,
          description: descText,
          hsnSac: "998311",
          quantity: 1,
          rate: enteredRate,
          discount: 0,
          gstRate: 18
        }
      ];
    }

    const computedItems = itemsToCompute.map((it, idx) => {
      const taxable = (it.quantity * it.rate) - it.discount;
      subtotal += (it.quantity * it.rate);
      totalDiscount += it.discount;

      const taxAmount = (taxable * it.gstRate) / 100;
      let cgst = 0, sgst = 0, igst = 0;
      if (isInter) {
        igst = taxAmount;
        igstTotal += taxAmount;
      } else {
        cgst = taxAmount / 2;
        sgst = taxAmount / 2;
        cgstTotal += cgst;
        sgstTotal += sgst;
      }

      return {
        id: it.id || idx + 1,
        description: it.description,
        hsnSac: it.hsnSac,
        quantity: it.quantity,
        rate: it.rate,
        discount: it.discount,
        gstRate: it.gstRate,
        taxableAmount: taxable,
        cgstAmount: cgst,
        sgstAmount: sgst,
        igstAmount: igst,
        totalAmount: taxable + taxAmount
      };
    });

    const taxTotal = cgstTotal + sgstTotal + igstTotal;
    const grandTotal = subtotal - totalDiscount + taxTotal;

    const nextQuoteNum = `${companyProfile.numberingConfig.quotePrefix}${companyProfile.numberingConfig.quoteNext}`;

    const newQuote: QuotationRecord = {
      id: Date.now(),
      quoteNumber: nextQuoteNum,
      clientId: client.id,
      clientName: client.name,
      clientGstin: client.gstin,
      placeOfSupply: client.placeOfSupply,
      billingAddress: `${client.billingAddress?.street || "Commercial Premises"}, ${client.billingAddress?.city || "Bengaluru"}, ${client.billingAddress?.state || "Karnataka"} - ${client.billingAddress?.pinCode || "560001"}`,
      quoteDate: new Date().toISOString().split("T")[0],
      validUntil: quoteValidUntil || new Date(Date.now() + (quoteValidDays || 30) * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      items: computedItems,
      subtotal,
      totalDiscount,
      cgstTotal,
      sgstTotal,
      igstTotal,
      taxTotal,
      grandTotal,
      amount: grandTotal,
      terms: quoteTerms,
      status: "Sent"
    };

    const updatedQuotes = [newQuote, ...quotations];
    const updatedProfile = {
      ...companyProfile,
      numberingConfig: {
        ...companyProfile.numberingConfig,
        quoteNext: companyProfile.numberingConfig.quoteNext + 1
      }
    };

    setQuotations(updatedQuotes);
    setCompanyProfile(updatedProfile);
    saveAllData({ quotations: updatedQuotes, companyProfile: updatedProfile });
    setIsCreateQuoteOpen(false);
    setQuoteNotes("");
    setInlineQuoteAmount("");
    alert(`✅ Quotation ${nextQuoteNum} created successfully for ₹${grandTotal.toFixed(2)}!`);
  };

  const handleCreateQuote = handleCreateQuotation;

  const handleDeleteQuote = (id: number) => {
    if (confirm("Delete this quotation?")) {
      const updated = quotations.filter(q => q.id !== id);
      setQuotations(updated);
      saveAllData({ quotations: updated });
    }
  };

  // Convert Quote To Tax Invoice
  const handleConvertQuoteToInvoice = (quote: QuotationRecord) => {
    const nextInvNum = `IN${(invoiceDateInput || toIsoDateLocal(new Date())).replace(/-/g, "")}${String(companyProfile.numberingConfig.invoiceNext).padStart(5, "0")}${billForPreviousMonth ? "P" : ""}`;
    const client = clients.find(c => c.id === quote.clientId);
    const isInter = isInterStateSupply(quote.placeOfSupply, companyProfile.state);

    const convertedInvoice: InvoiceRecord = {
      id: Date.now(),
      invoiceNumber: nextInvNum,
      clientId: quote.clientId,
      customer: quote.clientName,
      clientGstin: quote.clientGstin,
      gstTreatment: client?.gstTreatment || "Registered Business (B2B)",
      placeOfSupply: quote.placeOfSupply,
      billingAddress: quote.billingAddress,
      invoiceDate: invoiceDateInput || toIsoDateLocal(new Date()),
      paymentTerms: "Net 30",
      dueDate: invoiceDueDateInput || getMonthDateRange().to,
      billingPeriodFrom: invoiceDateInput || getMonthDateRange().from,
      billingPeriodTo: invoiceDueDateInput || getMonthDateRange().to,
      poNumber: `REF-${quote.quoteNumber}`,
      reverseCharge: false,
      supplyType: isInter ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)",
      items: quote.items.map(it => ({
        id: it.id,
        description: it.description,
        hsnSac: it.hsnSac,
        quantity: it.quantity,
        price: it.rate,
        discount: it.discount,
        gstRate: it.gstRate,
        taxableAmount: it.taxableAmount,
        cgstAmount: it.cgstAmount,
        sgstAmount: it.sgstAmount,
        igstAmount: it.igstAmount,
        total: it.totalAmount
      })),
      subtotal: quote.subtotal,
      totalDiscount: quote.totalDiscount,
      cgstTotal: quote.cgstTotal,
      sgstTotal: quote.sgstTotal,
      igstTotal: quote.igstTotal,
      taxTotal: quote.taxTotal,
      amount: quote.grandTotal,
      amountPaid: 0,
      balanceDue: quote.grandTotal,
      status: "Unpaid",
      terms: companyProfile.defaultTerms,
      date: new Date().toISOString().split("T")[0]
    };

    const updatedInvoices = [convertedInvoice, ...billingHistory];
    const updatedQuotes = quotations.map(q => q.id === quote.id ? { ...q, status: "Converted to Invoice" as const, convertedInvoiceNumber: nextInvNum } : q);
    const updatedProfile = {
      ...companyProfile,
      numberingConfig: {
        ...companyProfile.numberingConfig,
        invoiceNext: companyProfile.numberingConfig.invoiceNext + 1
      }
    };

    setBillingHistory(updatedInvoices);
    setQuotations(updatedQuotes);
    setCompanyProfile(updatedProfile);
    saveAllData({ billingHistory: updatedInvoices, quotations: updatedQuotes, companyProfile: updatedProfile });
    setSalesSubTab("invoices");
    alert(`✅ Converted Quote ${quote.quoteNumber} to Tax Invoice ${nextInvNum}!`);
  };

  // ─────────────────────────────────────────────────────────────
  // TAX INVOICE ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleCreateTaxInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultFallbackClient: ClientRecord = {
      id: 0,
      name: "General Customer",
      gstin: "URP (Unregistered)",
      gstTreatment: "Consumer",
      placeOfSupply: companyProfile.state || "Maharashtra",
      billingAddress: {
        street: "Direct Supply",
        city: companyProfile.city || "Mumbai",
        state: companyProfile.state || "Maharashtra",
        pinCode: companyProfile.pinCode || "400001"
      },
      email: "billing@client.com",
      phone: "+91 98000 00000"
    };
    const selectedCustomer = customers.find(c => c.id === invoiceCustomerId);
    const client = selectedCustomer
      ? {
          id: selectedCustomer.id,
          name: selectedCustomer.name,
          gstin: "URP (Unregistered)",
          gstTreatment: "Consumer" as const,
          placeOfSupply: companyProfile.state || "Maharashtra",
          billingAddress: { street: selectedCustomer.address || selectedCustomer.village || "", city: selectedCustomer.village || companyProfile.city || "", state: companyProfile.state || "Maharashtra", pinCode: companyProfile.pinCode || "" },
          phone: selectedCustomer.phone
        }
      : (clients.find(c => c.id === invoiceClientId) || clients[0] || defaultFallbackClient);
    const isInter = invoiceIsInterState;

    let subtotal = 0;
    let totalDiscount = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    const computedItems = invoiceItems.map((it, idx) => {
      const qty = Number(it.quantity) || 0;
      const price = Number(it.price) || 0;
      const disc = Number(it.discount) || 0;
      const lineGross = qty * price;
      const taxable = Math.max(0, lineGross - disc);
      subtotal += lineGross;
      totalDiscount += disc;

      const split = computeGstSplit(taxable, Number(it.gstRate) || 0, isInter);
      cgstTotal = round2(cgstTotal + split.cgst);
      sgstTotal = round2(sgstTotal + split.sgst);
      igstTotal = round2(igstTotal + split.igst);

      return {
        id: it.id || idx + 1,
        description: it.description,
        hsnSac: it.hsnSac,
        quantity: qty,
        price,
        discount: disc,
        gstRate: Number(it.gstRate) || 0,
        taxableAmount: split.taxableAmount,
        cgstAmount: split.cgst,
        sgstAmount: split.sgst,
        igstAmount: split.igst,
        total: split.total
      };
    });

    const taxableTotal = round2(Math.max(0, subtotal - totalDiscount));
    const taxTotal = round2(cgstTotal + sgstTotal + igstTotal);
    const grandTotal = round2(taxableTotal + taxTotal);
    const primaryGstRate = computedItems.length > 0 ? computedItems[0].gstRate : 0;
    const nextInvNum = `IN${(invoiceDateInput || toIsoDateLocal(new Date())).replace(/-/g, "")}${String(companyProfile.numberingConfig.invoiceNext).padStart(5, "0")}${billForPreviousMonth ? "P" : ""}`;

    const daysToAdd = invoiceTerms === "Due on Receipt" ? 0 : invoiceTerms === "Net 15" ? 15 : invoiceTerms === "Net 45" ? 45 : invoiceTerms === "Net 60" ? 60 : 30;
    const invoiceDate = invoiceDateInput || new Date().toISOString().split("T")[0];
    const dueDate = invoiceDueDateInput || new Date(Date.now() + daysToAdd * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const newInvoice: InvoiceRecord = {
      id: Date.now(),
      invoiceNumber: nextInvNum,
      clientId: client.id,
      customerId: selectedCustomer ? selectedCustomer.id : undefined,
      customer: client.name,
      clientGstin: client.gstin,
      gstTreatment: client.gstTreatment,
      placeOfSupply: client.placeOfSupply,
      billingAddress: `${client.billingAddress.street}, ${client.billingAddress.city}, ${client.billingAddress.state} - ${client.billingAddress.pinCode}`,
      invoiceDate,
      paymentTerms: invoiceTerms,
      dueDate,
      billingPeriodFrom: invoiceDate,
      billingPeriodTo: dueDate,
      poNumber: invoicePoNumber,
      reverseCharge: invoiceReverseCharge,
      isInterState: isInter,
      taxableTotal,
      gstRate: primaryGstRate,
      supplyType: isInter ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)",
      items: computedItems,
      subtotal,
      totalDiscount,
      cgstTotal,
      sgstTotal,
      igstTotal,
      taxTotal,
      amount: grandTotal,
      amountPaid: 0,
      balanceDue: grandTotal,
      status: "Unpaid",
      notes: invoiceNotes,
      terms: invoiceTermsText || companyProfile.defaultTerms,
      date: new Date().toISOString().split("T")[0]
    };

    const updatedInvoices = [newInvoice, ...billingHistory];
    const updatedProfile = {
      ...companyProfile,
      numberingConfig: {
        ...companyProfile.numberingConfig,
        invoiceNext: companyProfile.numberingConfig.invoiceNext + 1
      }
    };

    setBillingHistory(updatedInvoices);
    setCompanyProfile(updatedProfile);
    saveAllData({ billingHistory: updatedInvoices, companyProfile: updatedProfile });
    setLastIssuedInvoice(newInvoice);
    setIsCreateInvoiceOpen(false);

    // Clear the studio so the next bill starts fresh with the next invoice number.
    setInvoiceItems([{ id: 1, itemId: 1, description: "", hsnSac: "", quantity: 1, price: "" as any, discount: 0, gstRate: 18 }]);
    setInvoiceNotes("");
    setInvoicePoNumber("");
    setInvoiceReverseCharge(false);
    setInvoiceCustomerId(0);
    setCanvaCustomInvoiceNo("");
    setBillForPreviousMonth(false);
    setCanvaCustomTexts([]);
    invoiceDatesManualRef.current = false;
    const monthRange = getMonthDateRange();
    setInvoiceDateInput(monthRange.from);
    setInvoiceDueDateInput(monthRange.to);
  };

  const handleRecordInvoicePayment = (invId: number) => {
    const inv = billingHistory.find(i => i.id === invId);
    if (!inv) return;
    const amtStr = prompt(`Record payment for invoice ${inv.invoiceNumber} (Current Balance: ₹${inv.balanceDue.toFixed(2)}):`, inv.balanceDue.toString());
    if (!amtStr) return;
    const paidAmt = parseFloat(amtStr);
    if (isNaN(paidAmt) || paidAmt <= 0) return;

    const newPaid = inv.amountPaid + paidAmt;
    const newBal = Math.max(0, inv.amount - newPaid);
    const newStatus: InvoiceRecord["status"] = newBal === 0 ? "Paid" : "Partially Paid";

    const updated = billingHistory.map(i => i.id === invId ? { ...i, amountPaid: newPaid, balanceDue: newBal, status: newStatus } : i);
    setBillingHistory(updated);

    // Also log in payment tracker
    const newPayment = {
      id: Date.now(),
      type: "Inflow",
      title: `Settlement for Invoice ${inv.invoiceNumber}`,
      party: inv.customer,
      amount: paidAmt,
      date: new Date().toISOString().split("T")[0],
      method: "Bank Transfer",
      ref: `UTR-${Date.now().toString().slice(-6)}`,
      status: "Cleared"
    };
    const updatedPayments = [newPayment, ...payments];
    setPayments(updatedPayments);

    saveAllData({ billingHistory: updated, payments: updatedPayments });
  };

  const handleCollectCustomerPaymentAmount = (customerName: string, amountStr: string) => {
    const custInvoices = billingHistory.filter(i => (i.customer || "") === customerName && (Number(i.balanceDue) || 0) > 0)
      .sort((a, b) => new Date(a.invoiceDate || a.date || 0).getTime() - new Date(b.invoiceDate || b.date || 0).getTime());
    const totalDue = custInvoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
    if (totalDue <= 0) { alert("No outstanding balance for this customer."); return; }
    const paidAmt = parseFloat(amountStr);
    if (isNaN(paidAmt) || paidAmt <= 0) { alert("Enter a valid amount."); return; }
    if (paidAmt > totalDue) { alert(`Amount cannot exceed outstanding ₹${totalDue.toFixed(2)}.`); return; }

    let remaining = paidAmt;
    const updated = billingHistory.map(i => {
      if ((i.customer || "") !== customerName) return i;
      const bal = Number(i.balanceDue) || 0;
      if (bal <= 0 || remaining <= 0) return i;
      const pay = Math.min(bal, remaining);
      remaining -= pay;
      const newPaid = (Number(i.amountPaid) || 0) + pay;
      const newBal = Math.max(0, (Number(i.amount) || 0) - newPaid);
      const newStatus: InvoiceRecord["status"] = newBal === 0 ? "Paid" : "Partially Paid";
      return { ...i, amountPaid: newPaid, balanceDue: newBal, status: newStatus };
    });
    setBillingHistory(updated);

    const newPayment = {
      id: Date.now(),
      type: "Inflow",
      title: `Credit settlement from ${customerName}`,
      party: customerName,
      amount: paidAmt,
      date: new Date().toISOString().split("T")[0],
      method: "Cash",
      ref: `SETTLE-${Date.now().toString().slice(-6)}`,
      status: "Cleared"
    };
    const updatedPayments = [newPayment, ...payments];
    setPayments(updatedPayments);

    saveAllData({ billingHistory: updated, payments: updatedPayments });
    setCollectAmountByCustomer(prev => ({ ...prev, [customerName]: "" }));
    alert(`✅ Collected ₹${paidAmt.toFixed(2)} from ${customerName}.`);
  };

  const handleCollectCustomerPayment = (customerName: string) => {
    const custInvoices = billingHistory.filter(i => (i.customer || "") === customerName && (Number(i.balanceDue) || 0) > 0)
      .sort((a, b) => new Date(a.invoiceDate || a.date || 0).getTime() - new Date(b.invoiceDate || b.date || 0).getTime());
    const totalDue = custInvoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
    if (totalDue <= 0) { alert("No outstanding balance for this customer."); return; }
    const amtStr = prompt(`Collect payment from ${customerName} (Total due: ₹${totalDue.toFixed(2)}):`, totalDue.toString());
    if (!amtStr) return;
    const paidAmt = parseFloat(amtStr);
    if (isNaN(paidAmt) || paidAmt <= 0) return;

    let remaining = paidAmt;
    const updated = billingHistory.map(i => {
      if ((i.customer || "") !== customerName) return i;
      const bal = Number(i.balanceDue) || 0;
      if (bal <= 0 || remaining <= 0) return i;
      const pay = Math.min(bal, remaining);
      remaining -= pay;
      const newPaid = (Number(i.amountPaid) || 0) + pay;
      const newBal = Math.max(0, (Number(i.amount) || 0) - newPaid);
      const newStatus: InvoiceRecord["status"] = newBal === 0 ? "Paid" : "Partially Paid";
      return { ...i, amountPaid: newPaid, balanceDue: newBal, status: newStatus };
    });
    setBillingHistory(updated);

    const newPayment = {
      id: Date.now(),
      type: "Inflow",
      title: `Credit settlement from ${customerName}`,
      party: customerName,
      amount: paidAmt,
      date: new Date().toISOString().split("T")[0],
      method: "Cash",
      ref: `SETTLE-${Date.now().toString().slice(-6)}`,
      status: "Cleared"
    };
    const updatedPayments = [newPayment, ...payments];
    setPayments(updatedPayments);

    saveAllData({ billingHistory: updated, payments: updatedPayments });
    alert(`✅ Collected ₹${paidAmt.toFixed(2)} from ${customerName}.`);
  };

  const handleSaveInvoiceStatus = (invId: number) => {
    const newStatus = invoiceStatusEdits[invId];
    if (!newStatus) return;

    const updated = billingHistory.map(inv => {
      if (inv.id === invId) {
        let updatedPaid = inv.amountPaid;
        let updatedBal = inv.balanceDue;
        if (newStatus === "Paid") {
          updatedPaid = inv.amount;
          updatedBal = 0;
        } else if (newStatus === "Unpaid") {
          updatedPaid = 0;
          updatedBal = inv.amount;
        }
        return {
          ...inv,
          status: newStatus as any,
          amountPaid: updatedPaid,
          balanceDue: updatedBal,
        };
      }
      return inv;
    });

    setBillingHistory(updated);
    saveAllData({ billingHistory: updated });
    setInvoiceStatusEdits(prev => {
      const copy = { ...prev };
      delete copy[invId];
      return copy;
    });
    alert(`Invoice status updated to "${newStatus}" and saved!`);
  };

  const handleMarkInvoicePaidQuick = (invId: number, paid: boolean) => {
    const updated = billingHistory.map(inv => {
      if (inv.id !== invId) return inv;
      if (paid) {
        return { ...inv, status: "Paid" as any, amountPaid: inv.amount, balanceDue: 0 };
      }
      return { ...inv, status: "Unpaid" as any, amountPaid: 0, balanceDue: inv.amount };
    });
    setBillingHistory(updated);
    saveAllData({ billingHistory: updated });
  };

  const handleSaveQuoteStatus = (quoteId: number) => {
    const newStatus = quoteStatusEdits[quoteId];
    if (!newStatus) return;

    const updated = quotations.map(q => q.id === quoteId ? { ...q, status: newStatus as any } : q);
    setQuotations(updated);
    saveAllData({ quotations: updated });
    setQuoteStatusEdits(prev => {
      const copy = { ...prev };
      delete copy[quoteId];
      return copy;
    });
    alert(`Quotation status updated to "${newStatus}" and saved!`);
  };

  const handleDownloadInvoicePDF = async (inv: InvoiceRecord) => {
    try {
      const pdfProfile = { ...companyProfile, logo: await loadLogoImageDataUrl(companyProfile.logo) };
      const doc = buildInvoicePdf(invoiceRecordToPdfData(inv), pdfProfile);
      const fileName = `${inv.invoiceNumber.replace(/[\/\\]/g, "_")}.pdf`;
      doc.save(fileName);
      void savePdfToCloudStorage(doc, fileName, inv.id);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Could not create the invoice PDF. Please try again.");
    }
  };

  const handlePreviewPdf = (inv: InvoiceRecord) => {
    setActiveViewInvoice(inv);
  };

  const handleDownloadPdf = (inv: InvoiceRecord) => {
    handleDownloadInvoicePDF(inv);
  };

  const handleDeleteInvoice = (id: number) => {
    if (confirm("Delete this invoice record?")) {
      const updated = billingHistory.filter(i => i.id !== id);
      setBillingHistory(updated);
      saveAllData({ billingHistory: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // CREDIT & DEBIT NOTES ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const origInv = noteOrigInv.trim() || (billingHistory[0]?.invoiceNumber || "");
    const amt = typeof noteAmount === "number" ? noteAmount : parseFloat(String(noteAmount)) || 0;
    if (!origInv || amt <= 0) {
      alert("Please enter a valid linked invoice and adjustment amount.");
      return;
    }
    const matchedInv = billingHistory.find(b => b.invoiceNumber === origInv);
    const client = clients.find(c => c.id === (matchedInv?.clientId || noteClientId)) || clients[0] || {
      id: 0,
      name: matchedInv?.customer || "General Customer",
      gstin: matchedInv?.clientGstin || "URP (Unregistered)",
      gstTreatment: "Consumer",
      placeOfSupply: companyProfile.state || "Karnataka",
      billingAddress: { street: "Direct Supply", city: "Bengaluru", state: "Karnataka", pinCode: "560001" },
      email: "",
      phone: ""
    };
    const isInterNote = matchedInv
      ? (typeof matchedInv.isInterState === "boolean"
          ? matchedInv.isInterState
          : /inter/i.test(String(matchedInv.supplyType || "")))
      : false;
    const invTaxable = matchedInv ? Math.max(0, (Number(matchedInv.subtotal) || 0) - (Number(matchedInv.totalDiscount) || 0)) : 0;
    const noteRate = matchedInv
      ? (Number.isFinite(matchedInv.gstRate) && Number(matchedInv.gstRate) >= 0
          ? Number(matchedInv.gstRate)
          : invTaxable > 0
          ? round2(((Number(matchedInv.taxTotal) || 0) / invTaxable) * 100)
          : 18)
      : 18;
    const noteSplit = computeGstSplit(amt, noteRate, isInterNote);
    const tax = noteSplit.tax;
    const grand = noteSplit.total;
    const nextNoteNum = noteType === "Credit Note"
      ? `CN/26-27/${101 + creditDebitNotes.length}`
      : `DN/26-27/${101 + creditDebitNotes.length}`;

    const newNote: CreditDebitNoteRecord = {
      id: Date.now(),
      type: noteType,
      noteNumber: nextNoteNum,
      originalInvoiceNumber: origInv,
      originalInvoiceDate: noteOrigDate || matchedInv?.invoiceDate || new Date().toISOString().split("T")[0],
      reason: noteReason || "Sales / Commercial Adjustment",
      clientId: client.id,
      clientName: client.name,
      date: new Date().toISOString().split("T")[0],
      amount: amt,
      taxAmount: tax,
      grandTotal: grand,
      status: "Issued",
      isInterState: isInterNote,
      gstRate: noteRate,
      taxableValue: noteSplit.taxableAmount,
      cgst: noteSplit.cgst,
      sgst: noteSplit.sgst,
      igst: noteSplit.igst,
      placeOfSupply: matchedInv?.placeOfSupply || client.placeOfSupply || companyProfile.state || "",
      customerGstin: matchedInv?.clientGstin || client.gstin || "URP",
    };

    const updated = [newNote, ...creditDebitNotes];
    setCreditDebitNotes(updated);
    saveAllData({ creditDebitNotes: updated });
    setIsAddNoteOpen(false);
    setNoteOrigInv("");
    setNoteAmount("");
    alert(`✅ ${noteType} ${nextNoteNum} issued against ${origInv} for ₹${amt.toLocaleString('en-IN')}!`);
  };

  const handleDeleteNote = (id: number) => {
    if (confirm("Delete this credit/debit note?")) {
      const updated = creditDebitNotes.filter(n => n.id !== id);
      setCreditDebitNotes(updated);
      saveAllData({ creditDebitNotes: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // COMPANY PROFILE ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveCompanyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    saveAllData({ companyProfile });
    setIsCompanyProfileOpen(false);
    alert("✅ Company Master Profile updated and synchronized!");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (file) void uploadLogoFile(file);
  };

  // ─────────────────────────────────────────────────────────────
  // PURCHASES ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseVendor || !purchaseAmount) return;
    const newPurchase = {
      id: Date.now(),
      billNumber: purchaseBillNo || `PUR-${Date.now().toString().slice(-4)}`,
      vendor: purchaseVendor,
      category: purchaseCategory,
      date: purchaseDate || new Date().toISOString().split("T")[0],
      amount: Number(purchaseAmount),
      gstPaid: purchaseGst ? Number(purchaseGst) : Math.round(Number(purchaseAmount) * 0.18),
      status: purchaseStatus
    };
    const updated = [newPurchase, ...purchases];
    setPurchases(updated);
    saveAllData({ purchases: updated });
    setIsAddPurchaseOpen(false);
    setPurchaseVendor("");
    setPurchaseBillNo("");
    setPurchaseAmount("");
    setPurchaseGst("");
    setPurchaseDate("");
  };

  const handleDeletePurchase = (id: number) => {
    if (confirm("Delete this purchase bill?")) {
      const updated = purchases.filter(p => p.id !== id);
      setPurchases(updated);
      saveAllData({ purchases: updated });
    }
  };

  const handleTogglePurchaseStatus = (id: number) => {
    const updated = purchases.map(p =>
      p.id === id ? { ...p, status: p.status === "Paid" ? "Pending" : "Paid" } : p
    );
    setPurchases(updated);
    saveAllData({ purchases: updated });
  };

  // ─────────────────────────────────────────────────────────────
  // EXPENSES ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const finalAmount = typeof expenseAmount === "number" ? expenseAmount : parseFloat(String(expenseAmount)) || 0;
    if (!expenseTitle.trim() || finalAmount <= 0) {
      alert("Please enter expense title and a valid amount.");
      return;
    }
    const finalCategory = expenseCategory === "Others"
      ? (customExpenseCategory.trim() || "Others")
      : expenseCategory;

    const newExpense = {
      id: Date.now(),
      title: expenseTitle.trim(),
      category: finalCategory,
      amount: finalAmount,
      date: expenseDate || new Date().toISOString().split("T")[0],
      mode: expenseMode,
      status: "Paid"
    };
    const updated = [newExpense, ...expenses];
    setExpenses(updated);
    saveAllData({ expenses: updated });
    setIsAddExpenseOpen(false);
    setExpenseTitle("");
    setExpenseAmount("");
    setCustomExpenseCategory("");
    setExpenseDate("");
    alert(`✅ Business Expense of ₹${finalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} recorded successfully!`);
  };

  const handleDeleteExpense = (id: number) => {
    if (confirm("Delete this expense record?")) {
      const updated = expenses.filter(e => e.id !== id);
      setExpenses(updated);
      saveAllData({ expenses: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // PAYMENTS ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTitle || !paymentAmount) return;
    const newPayment = {
      id: Date.now(),
      type: paymentType,
      title: paymentTitle,
      party: paymentParty || "Direct",
      amount: Number(paymentAmount),
      date: paymentDate || new Date().toISOString().split("T")[0],
      method: paymentMethod,
      ref: paymentRef || `TXN-${Date.now().toString().slice(-6)}`,
      status: paymentStatus
    };
    const updated = [newPayment, ...payments];
    setPayments(updated);
    saveAllData({ payments: updated });
    setIsAddPaymentOpen(false);
    setPaymentTitle("");
    setPaymentParty("");
    setPaymentAmount("");
    setPaymentDate("");
    setPaymentRef("");
  };

  const handleDeletePayment = (id: number) => {
    if (confirm("Delete this transaction?")) {
      const updated = payments.filter(p => p.id !== id);
      setPayments(updated);
      saveAllData({ payments: updated });
    }
  };

  // ─────────────────────────────────────────────────────────────
  // PAYROLL ACTIONS
  // ─────────────────────────────────────────────────────────────
  const [empStatus, setEmpStatus] = useState<"Paid" | "Pending">("Paid");
  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName) return;
    const basic = Number(empBasic) || 0;
    const hra = Number(empHra) || 0;
    const ded = Number(empDeductions) || 0;
    const net = basic + hra - ded;
    const newEmp = {
      id: Date.now(),
      employeeId: empId.trim(),
      name: empName,
      role: empRole || "Staff",
      department: empDepartment.trim(),
      joiningDate: empJoiningDate,
      basic,
      hra,
      deductions: ded,
      netSalary: net,
      pfEsi: empPfEsi,
      pfUan: empPfEsi ? empPfUan.trim() : "",
      esiIp: empPfEsi ? empEsiIp.trim() : "",
      status: empStatus,
      paymentDate: new Date().toISOString().split("T")[0]
    };
    const updated = [newEmp, ...employees];
    setEmployees(updated);
    saveAllData({ employees: updated });
    setIsAddEmpOpen(false);
    setEmpId("");
    setEmpName("");
    setEmpRole("");
    setEmpDepartment("");
    setEmpJoiningDate("");
    setEmpPfEsi(false);
    setEmpPfUan("");
    setEmpEsiIp("");
    setEmpBasic("");
    setEmpHra("");
    setEmpDeductions("");
  };

  const handleDeleteEmployee = (id: number) => {
    if (confirm("Delete this employee payroll entry?")) {
      const updated = employees.filter(e => e.id !== id);
      setEmployees(updated);
      saveAllData({ employees: updated });
    }
  };

  const handleToggleEmpStatus = (id: number) => {
    const updated = employees.map(e =>
      e.id === id ? { ...e, status: e.status === "Paid" ? "Pending" : "Paid" } : e
    );
    setEmployees(updated);
    saveAllData({ employees: updated });
  };

  // ─────────────────────────────────────────────────────────────
  // DOCUMENTS ACTIONS
  // ─────────────────────────────────────────────────────────────
  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName) return;
    const newDoc = {
      id: Date.now(),
      name: docName,
      category: docCategory,
      date: new Date().toISOString().split("T")[0],
      size: `${(Math.random() * 2 + 0.5).toFixed(1)} MB`,
      verified: true
    };
    const updated = [newDoc, ...documents];
    setDocuments(updated);
    saveAllData({ documents: updated });
    setIsAddDocOpen(false);
    setDocName("");
  };

  const handleDeleteDoc = (id: number) => {
    if (confirm("Delete this document?")) {
      const updated = documents.filter(d => d.id !== id);
      setDocuments(updated);
      saveAllData({ documents: updated });
    }
  };

  // Financial aggregates
  const totalSales = billingHistory.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalPurchases = purchases.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  const totalMonthlyPayroll = employees.reduce((sum, emp) => sum + (emp.netSalary || 0), 0);

  // Monthly financial pie (filtered by dashboard date range)
  const _pieMonthSales = billingHistory.filter(i => dashInRange(i.invoiceDate || i.date));
  const pieData = [
    { name: "Cash & Carry", value: _pieMonthSales.filter(i => (Number(i.balanceDue) || 0) <= 0.001).reduce((s, i) => s + (Number(i.amount) || 0), 0), color: "#10b981", details: _pieMonthSales.filter(i => (Number(i.balanceDue) || 0) <= 0.001) },
    { name: "Credit", value: _pieMonthSales.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0), color: "#ef4444", details: _pieMonthSales.filter(i => (Number(i.balanceDue) || 0) > 0.001) },
    { name: "Purchases", value: purchases.filter(p => dashInRange(p.date)).reduce((s, p) => s + (Number(p.amount) || 0), 0), color: "#3b82f6", details: purchases.filter(p => dashInRange(p.date)) },
    { name: "Payments", value: payments.filter(p => p.type === "Outflow" && dashInRange(p.date)).reduce((s, p) => s + (Number(p.amount) || 0), 0), color: "#f59e0b", details: payments.filter(p => p.type === "Outflow" && dashInRange(p.date)) },
    { name: "Payroll", value: totalMonthlyPayroll, color: "#8b5cf6", details: employees },
  ].filter(d => d.value > 0);
  const pieTotal = pieData.reduce((s, d) => s + d.value, 0);
  const totalPendingSalaries = employees.filter(e => e.status === "Pending").reduce((sum, emp) => sum + (emp.netSalary || 0), 0);
  const totalInflow = payments.filter(p => p.type === "Inflow").reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalOutflow = payments.filter(p => p.type === "Outflow").reduce((sum, p) => sum + (p.amount || 0), 0);
  const netCashFlow = totalInflow - totalOutflow;

  const totalGstOutput = billingHistory.reduce((sum, item) => sum + (item.taxTotal || 0), 0);
  const totalGstItc = purchases.reduce((sum, p) => sum + (p.gstPaid || 0), 0);
  const netGstPayable = Math.max(0, totalGstOutput - totalGstItc);
  const operatingProfit = totalSales - (totalPurchases + totalExpenses + totalMonthlyPayroll);

  // ─────────────────────────────────────────────────────────────
  // RENDER DYNAMIC CONTENT
  // ─────────────────────────────────────────────────────────────
  
  // ─────────────────────────────────────────────────────────────
  // REFERENCE UI AUTOMATIONS DATA & COMMON HELPERS
  // ─────────────────────────────────────────────────────────────
  const [mainSearchQuery, setMainSearchQuery] = useState("");

  const handleTopPrimaryAction = () => {
    // Top action scrolls smoothly to the inline interface form at the top of the canvas
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const getTopActionLabel = () => {
    switch (activeTab) {
      case "customers":
        return "Add Customer";
      case "home":
        return "Create Scheduled";
      case "marketing-leads":
      case "marketing":
        return "Tele-Calling Desk";
      case "sales":
        if (salesSubTab === "quotes") return "Create Quotation";
        if (salesSubTab === "clients") return "Add Client";
        if (salesSubTab === "items") return "Add Item";
        if (salesSubTab === "notes") return "Issue Note";
        return "Create Invoice";
      case "purchases":
        return "Record Purchase";
      case "expenses":
        return "Add Expense";
      case "payments-tracker":
        return "Record Transaction";
      case "compliance-tracker":
        return "Admin Verified";
      case "payroll":
        return "Add Employee";
      case "documents":
        return "Upload Document";
      case "reports":
        return "Print Report";
      default:
        return "Create Scheduled";
    }
  };

  const renderKpiCard = (title: string, value: string | number, trend: string, subtitle: string, Icon: any) => (
    <div key={title} className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100/90 dark:border-zinc-800 shadow-xs p-4 flex flex-col justify-between hover:border-gray-200 dark:hover:border-zinc-700 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300 flex items-center gap-2">
          <Icon size={14} className="text-gray-500 dark:text-zinc-400" /> {title}
        </span>
        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 p-1">
          <MoreHorizontal size={15} />
        </button>
      </div>
      <div className="flex items-center gap-2.5 mt-3">
        <span className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">{value}</span>
        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400 text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
          <TrendingUp size={10} /> {trend}
        </span>
      </div>
      <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-1">{subtitle}</p>
    </div>
  );

  const renderStatusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    const isRunning = s.includes("run") || s.includes("paid") || s.includes("done") || s.includes("accept");
    const isActive = s.includes("act") || s.includes("sent") || s.includes("clear") || s.includes("verif");
    
    if (isRunning) {
      return (
        <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-400 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span className="uppercase">{status}</span>
        </span>
      );
    }
    if (isActive) {
      return (
        <span className="bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-400 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          <span className="uppercase">{status}</span>
        </span>
      );
    }
    return (
      <span className="bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-400 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1.5 w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
        <span className="uppercase">{status}</span>
      </span>
    );
  };

  // ─────────────────────────────────────────────────────────────
  // RENDER DYNAMIC CONTENT (EXACT MATCH TO REFERENCE IMAGE)
  // ─────────────────────────────────────────────────────────────
  const renderContent = () => {
    switch (activeTab) {
      case "home":
      case "dashboard": {
        const filteredHomeInvoices = billingHistory.filter(i =>
          (i.invoiceNumber + i.customer + (i.clientGstin || "")).toLowerCase().includes(mainSearchQuery.toLowerCase())
        );

        // Dashboard date filter applied to records
        const dashBilling = billingHistory.filter(i => dashInRange(i.invoiceDate || i.date));
        const dashPurchases = purchases.filter(p => dashInRange(p.date));
        const dashPayments = payments.filter(p => dashInRange(p.date));
        const dashExpenses = expenses.filter(e => dashInRange(e.date));

        // Real financial totals (filtered by dashboard date range)
        const realTotalSales = dashBilling.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
        const realTotalPurchases = dashPurchases.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const realTotalExpenses = dashExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const realTotalInflow = dashPayments.filter(p => p.type === "Inflow").reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const realTotalOutflow = dashPayments.filter(p => p.type === "Outflow").reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const netProfit = realTotalSales - (realTotalPurchases + realTotalExpenses);

        // 6-Month Real Time Series (Jun, Jul, Aug, Sep, Oct, Nov)
        const monthDefs = [
          { key: "06", name: "Jun", x: 40 },
          { key: "07", name: "Jul", x: 160 },
          { key: "08", name: "Aug", x: 280 },
          { key: "09", name: "Sep", x: 400 },
          { key: "10", name: "Oct", x: 520 },
          { key: "11", name: "Nov", x: 640 },
        ];

        const salesActivityData = monthDefs.map((m, idx) => {
          let s = billingHistory
            .filter(inv => (inv.date || inv.invoiceDate || "").includes(`-${m.key}-`))
            .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

          let c = payments
            .filter(p => p.type === "Inflow" && (p.date || "").includes(`-${m.key}-`))
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

          if (idx === 5) {
            const untaggedSales = billingHistory
              .filter(inv => !monthDefs.some(md => (inv.date || inv.invoiceDate || "").includes(`-${md.key}-`)))
              .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
            s += untaggedSales;

            const untaggedInflows = payments
              .filter(p => p.type === "Inflow" && !monthDefs.some(md => (p.date || "").includes(`-${md.key}-`)))
              .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            c += untaggedInflows;
          }

          return {
            month: m.name,
            sales: s,
            collections: c,
            x: m.x
          };
        });

        // Compute dynamic ceiling and Y coordinates for the curve
        const peakActivity = Math.max(10000, ...salesActivityData.map(d => Math.max(d.sales, d.collections)));
        const gridCeil = Math.ceil(peakActivity / 10000) * 10000;
        const gridLabels = [
          { val: `₹${(gridCeil / 1000).toFixed(0)}K`, y: 20 },
          { val: `₹${((gridCeil * 5 / 6) / 1000).toFixed(0)}K`, y: 46 },
          { val: `₹${((gridCeil * 4 / 6) / 1000).toFixed(0)}K`, y: 73 },
          { val: `₹${((gridCeil * 3 / 6) / 1000).toFixed(0)}K`, y: 100 },
          { val: `₹${((gridCeil * 2 / 6) / 1000).toFixed(0)}K`, y: 126 },
          { val: `₹${((gridCeil * 1 / 6) / 1000).toFixed(0)}K`, y: 153 },
          { val: "₹0", y: 180 },
        ];

        const chartPoints = salesActivityData.map(d => ({
          ...d,
          salesY: Math.round(180 - (d.sales / gridCeil) * 155),
          colY: Math.round(180 - (d.collections / gridCeil) * 155)
        }));

        const buildSvgPath = (pts: { x: number; y: number }[]) => {
          let path = `M ${pts[0].x} ${pts[0].y}`;
          for (let i = 1; i < pts.length; i++) {
            const prev = pts[i - 1];
            const curr = pts[i];
            const cpX = (prev.x + curr.x) / 2;
            path += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
          }
          return path;
        };

        const salesLinePath = buildSvgPath(chartPoints.map(p => ({ x: p.x, y: p.salesY })));
        const salesAreaPath = `${salesLinePath} L 640 180 L 40 180 Z`;

        const colLinePath = buildSvgPath(chartPoints.map(p => ({ x: p.x, y: p.colY })));
        const colAreaPath = `${colLinePath} L 640 180 L 40 180 Z`;

        // Monthly Real Bar Chart Data (Inflows vs Outflows)
        const monthlyFlows = monthDefs.map((m, idx) => {
          let inf = payments
            .filter(p => p.type === "Inflow" && (p.date || "").includes(`-${m.key}-`))
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

          let out = payments
            .filter(p => p.type === "Outflow" && (p.date || "").includes(`-${m.key}-`))
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0) +
            expenses.filter(e => (e.date || "").includes(`-${m.key}-`)).reduce((s, e) => s + (Number(e.amount) || 0), 0) +
            purchases.filter(pr => (pr.date || "").includes(`-${m.key}-`)).reduce((s, pr) => s + (Number(pr.amount) || 0), 0);

          if (idx === 5) {
            inf += payments.filter(p => p.type === "Inflow" && !monthDefs.some(md => (p.date || "").includes(`-${md.key}-`))).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            inf += billingHistory.reduce((s, i) => s + (Number(i.amountPaid) || 0), 0);
            out += expenses.filter(e => !monthDefs.some(md => (e.date || "").includes(`-${md.key}-`))).reduce((s, e) => s + (Number(e.amount) || 0), 0);
            out += purchases.filter(pr => !monthDefs.some(md => (pr.date || "").includes(`-${md.key}-`))).reduce((s, pr) => s + (Number(pr.amount) || 0), 0);
          }

          return {
            month: m.name,
            inflow: inf,
            outflow: out
          };
        });

        const maxFlow = Math.max(5000, ...monthlyFlows.map(f => Math.max(f.inflow, f.outflow)));

        // Real Combined Payment & Transaction Rows
        const realPaymentRows = [
          ...dashPayments.map(p => ({
            id: `pay-${p.id}`,
            status: p.status === "Cleared" || p.status === "Paid" ? "Success" : "Processing",
            customer: p.party || p.title,
            ref: p.ref || (p.type === "Inflow" ? "Customer Collection" : "Vendor Settlement"),
            method: p.method || "Bank Transfer",
            amount: Number(p.amount) || 0,
            date: p.date || new Date().toISOString().split("T")[0]
          })),
          ...dashBilling.map(inv => ({
            id: `inv-${inv.id}`,
            status: inv.status === "Paid" ? "Success" : "Processing",
            customer: inv.customer,
            ref: inv.invoiceNumber,
            method: "GST Tax Invoice",
            amount: Number(inv.amount) || 0,
            date: inv.invoiceDate || inv.date || new Date().toISOString().split("T")[0]
          })),
          ...dashExpenses.map(e => ({
            id: `exp-${e.id}`,
            status: "Success",
            customer: e.title,
            ref: e.category,
            method: e.mode || "Business Expense",
            amount: Number(e.amount) || 0,
            date: e.date || new Date().toISOString().split("T")[0]
          }))
        ].sort((a, b) => (b.date > a.date ? 1 : -1));

        // Monthly financial pie chart data (filtered by dashboard date range)
        const _monthSales = dashBilling;
        const _cashCarryAmt = _monthSales.filter(i => (Number(i.balanceDue) || 0) <= 0.001).reduce((s, i) => s + (Number(i.amount) || 0), 0);
        const _creditAmt = _monthSales.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
        const _purchasesAmt = dashPurchases.reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const _paymentsAmt = dashPayments.filter(p => p.type === "Outflow").reduce((s, p) => s + (Number(p.amount) || 0), 0);
        const _payrollAmt = employees.reduce((s, e) => s + (Number(e.netSalary) || 0), 0);
        const pieData = [
          { name: "Cash & Carry", value: _cashCarryAmt, color: "#10b981", details: _monthSales.filter(i => (Number(i.balanceDue) || 0) <= 0.001) },
          { name: "Credit", value: _creditAmt, color: "#ef4444", details: _monthSales.filter(i => (Number(i.balanceDue) || 0) > 0.001) },
          { name: "Purchases", value: _purchasesAmt, color: "#3b82f6", details: dashPurchases },
          { name: "Payments", value: _paymentsAmt, color: "#f59e0b", details: dashPayments.filter(p => p.type === "Outflow") },
          { name: "Payroll", value: _payrollAmt, color: "#8b5cf6", details: employees },
        ].filter(d => d.value > 0);
        const pieTotal = pieData.reduce((s, d) => s + d.value, 0);

        return (
          <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Dashboard</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Real-time enterprise accounting, tax liabilities & liquidity ledger</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => alert("Downloading Indian GST financial overview...")}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Download size={13} />
                  <span>Download</span>
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={dashMonthFilter}
                    onChange={(e) => handleDashMonthChange(e.target.value)}
                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-medium px-2.5 py-2 rounded-lg shadow-xs outline-none cursor-pointer"
                  >
                    <option value="all">All time</option>
                    {Array.from({ length: 12 }, (_, i) => {
                      const d = new Date(_dashNow.getFullYear(), _dashNow.getMonth() - i, 1);
                      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                      return <option key={ym} value={ym}>{d.toLocaleString("en-IN", { month: "short", year: "numeric" })}</option>;
                    })}
                  </select>
                  <input
                    type="date"
                    value={dashFromDate}
                    onChange={(e) => { setDashFromDate(e.target.value); setDashMonthFilter(""); }}
                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-medium px-2.5 py-2 rounded-lg shadow-xs outline-none"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="date"
                    value={dashToDate}
                    onChange={(e) => { setDashToDate(e.target.value); setDashMonthFilter(""); }}
                    className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-medium px-2.5 py-2 rounded-lg shadow-xs outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Sub-Tabs: Overview, Analytics, Reports, Notifications (combined bar) */}
            <div className="inline-flex items-stretch rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
              {[
                { id: "overview", label: "Overview", icon: Layers },
                { id: "analytics", label: "Analytics", icon: BarChart3 },
                { id: "reports", label: "Reports", icon: FileText },
                { id: "notifications", label: "Notifications", icon: Bell },
              ].map((tab, idx) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${idx > 0 ? "border-l border-slate-200 dark:border-zinc-800" : ""} ${
                    activeSubTab === tab.id
                      ? "bg-slate-900 text-white font-semibold"
                      : "text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <tab.icon size={13} />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* TAB VIEW 1: OVERVIEW */}
            {activeSubTab === "overview" && (
              <>
                {/* 4 Metric Cards Row with Real Financial Data in Indian Rupees (₹) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card 1: Total Invoices */}
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                            <Layers size={13} />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Total Invoices</span>
                        </div>
                        <Info size={13} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>
                      <div className="flex items-baseline justify-between mt-3">
                        <div>
                          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{billingHistory.length}</p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Realized Invoices • FY 2026-27</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
                      <button onClick={() => { setActiveTab("sales"); setSalesSubTab("invoices"); }} className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-medium flex items-center gap-0.5 cursor-pointer">
                        <span>Details</span> &gt;
                      </button>
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">Active FY</span>
                    </div>
                  </div>

                  {/* Card 2: Total Sales Revenue */}
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                            <ShoppingCart size={13} />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Total Sales Revenue</span>
                        </div>
                        <Info size={13} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>
                      <div className="flex items-baseline justify-between mt-3">
                        <div>
                          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            ₹{realTotalSales.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Cumulative B2B Billings</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
                      <button onClick={() => { setActiveTab("sales"); setSalesSubTab("invoices"); }} className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-medium flex items-center gap-0.5 cursor-pointer">
                        <span>Details</span> &gt;
                      </button>
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">Live GST</span>
                    </div>
                  </div>

                  {/* Card 3: Total Expenditures */}
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                            <DollarSign size={13} />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Total Outflow & Expenses</span>
                        </div>
                        <Info size={13} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>
                      <div className="flex items-baseline justify-between mt-3">
                        <div>
                          <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            ₹{(realTotalPurchases + realTotalExpenses).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Purchases & Operating Outlays</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
                      <button onClick={() => setActiveTab("expenses")} className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-medium flex items-center gap-0.5 cursor-pointer">
                        <span>Details</span> &gt;
                      </button>
                      <span className="text-slate-500 font-bold flex items-center gap-0.5">Deductibles</span>
                    </div>
                  </div>

                  {/* Card 4: Net Operating Profit */}
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs flex flex-col justify-between hover:border-slate-300 dark:hover:border-zinc-700 transition-all">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <Wallet size={13} />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">Net Operating Margin</span>
                        </div>
                        <Info size={13} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>
                      <div className="flex items-baseline justify-between mt-3">
                        <div>
                          <p className={`text-2xl font-bold tracking-tight ${netProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                            ₹{netProfit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">Sales - Operational Costs</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 mt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
                      <button onClick={() => setActiveTab("reports")} className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white font-medium flex items-center gap-0.5 cursor-pointer">
                        <span>P&amp;L Report</span> &gt;
                      </button>
                      <span className="text-emerald-600 font-bold flex items-center gap-0.5">Real-Time</span>
                    </div>
                  </div>
                </div>

                {/* Monthly Financial Pie Chart */}
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Financial Breakdown</h2>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {dashFromDate && dashToDate ? `${dashFromDate} to ${dashToDate}` : (dashMonthFilter ? dashMonthFilter : new Date().toLocaleString('default', { month: 'long', year: 'numeric' }))} — click a slice for details
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Total: ₹{pieTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                  {pieData.length === 0 ? (
                    <div className="py-6 text-center space-y-3">
                      <p className="text-xs text-slate-400">No financial data for this period yet.</p>
                      <p className="text-[11px] text-slate-400">Add invoices, purchases, payments or payroll to see the breakdown.</p>
                      <div className="flex flex-wrap justify-center gap-2 mt-1">
                        <button onClick={() => { setActiveTab("sales"); setSalesSubTab("invoices"); }} className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">+ Invoice</button>
                        <button onClick={() => setActiveTab("purchases")} className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">+ Purchase</button>
                        <button onClick={() => setActiveTab("payments-tracker")} className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">+ Payment</button>
                        <button onClick={() => setActiveTab("payroll")} className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">+ Payroll</button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={100}
                              onClick={(d: any) => { setPieSelected(d.name); setPieModalOpen(true); }}
                              style={{ cursor: "pointer" }}
                              label={(props: any) => `${props.name} ${((props.value / pieTotal) * 100).toFixed(1)}%`}
                            >
                              {pieData.map((d, i) => (
                                <Cell key={i} fill={d.color} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString('en-IN')}`} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-3">
                        {pieData.map(d => {
                          const pct = pieTotal ? (d.value / pieTotal) * 100 : 0;
                          return (
                            <div key={d.name} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                                  <span className="font-semibold text-slate-700 dark:text-zinc-300">{d.name}</span>
                                </div>
                                <div className="text-right">
                                  <span className="font-bold text-slate-900 dark:text-white">₹{d.value.toLocaleString('en-IN')}</span>
                                  <span className="ml-2 text-slate-400">{pct.toFixed(1)}%</span>
                                </div>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: d.color }} />
                              </div>
                              <p className="text-[10px] text-slate-400">{d.details.length} record{d.details.length === 1 ? "" : "s"}</p>
                            </div>
                          );
                        })}
                        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs font-bold">
                          <span className="text-slate-700 dark:text-zinc-300">Total</span>
                          <span className="text-slate-900 dark:text-white">₹{pieTotal.toLocaleString('en-IN')} (100%)</span>
                        </div>
                        {(() => {
                          const top = pieData.reduce((a, b) => (b.value > a.value ? b : a), pieData[0]);
                          const credit = pieData.find(d => d.name === "Credit");
                          return (
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                              Largest share: <span className="font-semibold">{top.name}</span> ({pieTotal ? ((top.value / pieTotal) * 100).toFixed(1) : 0}%).
                              {credit && credit.value > 0 ? ` Outstanding credit: ₹${credit.value.toLocaleString('en-IN')}.` : " No outstanding credit."}
                            </p>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>



                {/* Middle Row: Two Charts with Indian Rupee (₹) Labels */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left Chart: Sales Activity - Monthly (in ₹) */}
                  <div className="lg:col-span-8 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs relative">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Sales Activity - Monthly</h2>
                        <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">Showing total sales and collections in Indian Rupees (₹) for the last 6 months</p>
                      </div>
                    </div>

                    <div className="relative pt-4 pb-2">
                      <svg className="w-full h-64 overflow-visible" viewBox="0 0 700 200">
                        <defs>
                          <linearGradient id="redAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.35" />
                            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="greenAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.30" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Horizontal Grid Lines & Y-Axis Labels in Indian Rupees (₹) */}
                        {gridLabels.map(grid => (
                          <g key={grid.val}>
                            <text x="5" y={grid.y + 4} className="text-[10px] fill-slate-400 dark:fill-zinc-500 font-medium">
                              {grid.val}
                            </text>
                            <line x1="38" y1={grid.y} x2="685" y2={grid.y} stroke="currentColor" className="text-slate-100 dark:text-zinc-800/80" strokeWidth="1" strokeDasharray="3 3" />
                          </g>
                        ))}

                        {/* Red Area (Sales Revenue Curve) */}
                        <path d={salesAreaPath} fill="url(#redAreaGrad)" />
                        <path d={salesLinePath} fill="none" stroke="#f43f5e" strokeWidth="2.5" />

                        {/* Green Area (Collections Inflow Curve) */}
                        <path d={colAreaPath} fill="url(#greenAreaGrad)" />
                        <path d={colLinePath} fill="none" stroke="#10b981" strokeWidth="2.5" />

                        {/* X-Axis Month Labels & Interactive Invisible Hover Zones */}
                        {chartPoints.map((d, idx) => (
                          <g key={d.month} className="cursor-pointer">
                            <text x={d.x} y="196" textAnchor="middle" className="text-[11px] fill-slate-500 dark:fill-zinc-400 font-medium">
                              {d.month}
                            </text>
                            <rect
                              x={d.x - 45}
                              y="10"
                              width="90"
                              height="180"
                              fill="transparent"
                              onMouseEnter={() => setActiveChartHover(idx)}
                              onMouseLeave={() => setActiveChartHover(null)}
                            />
                            {activeChartHover === idx && (
                              <g>
                                <line x1={d.x} y1="20" x2={d.x} y2="180" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
                                <circle cx={d.x} cy={d.salesY} r="5" fill="#f43f5e" stroke="#ffffff" strokeWidth="2" />
                                <circle cx={d.x} cy={d.colY} r="5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
                              </g>
                            )}
                          </g>
                        ))}
                      </svg>

                      {/* Tooltip Box in Indian Rupees (₹) */}
                      {activeChartHover !== null && (
                        <div
                          className="absolute bg-slate-900 text-white rounded-lg p-2.5 text-xs shadow-xl pointer-events-none transition-all z-20 border border-slate-700"
                          style={{
                            left: `${(chartPoints[activeChartHover].x / 700) * 85 + 5}%`,
                            top: "20px"
                          }}
                        >
                          <p className="font-bold text-slate-200">{chartPoints[activeChartHover].month} 2026 Breakdown</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                            <span>Sales: <strong>₹{chartPoints[activeChartHover].sales.toLocaleString('en-IN')}.00</strong></span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>Collections: <strong>₹{chartPoints[activeChartHover].collections.toLocaleString('en-IN')}.00</strong></span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Chart: Real Monthly Cash Flow Comparison */}
                  <div className="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs flex flex-col justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">Monthly Cash Flow</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Real-time Inflow vs Outflow comparisons</p>
                      <div className="flex items-center gap-3 mt-3">
                        <div>
                          <span className="text-[10px] font-semibold text-emerald-600 block">TOTAL INFLOW</span>
                          <span className="text-base font-bold text-slate-900 dark:text-white">
                            ₹{(realTotalSales + realTotalInflow).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                          </span>
                        </div>
                        <div className="h-6 w-px bg-slate-200 dark:border-zinc-800" />
                        <div>
                          <span className="text-[10px] font-semibold text-rose-500 block">TOTAL OUTFLOW</span>
                          <span className="text-base font-bold text-slate-900 dark:text-white">
                            ₹{(realTotalPurchases + realTotalExpenses + realTotalOutflow).toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 pb-2">
                      <div className="h-44 flex items-end justify-between gap-1 sm:gap-2 px-1">
                        {monthlyFlows.map((item, idx) => {
                          const infHeight = maxFlow > 0 && item.inflow > 0 ? Math.max(6, Math.round((item.inflow / maxFlow) * 100)) : 3;
                          const outHeight = maxFlow > 0 && item.outflow > 0 ? Math.max(6, Math.round((item.outflow / maxFlow) * 100)) : 3;
                          return (
                            <div
                              key={idx}
                              className="flex-1 flex flex-col items-center gap-1 group cursor-pointer"
                              onMouseEnter={() => setActiveBarHover(idx)}
                              onMouseLeave={() => setActiveBarHover(null)}
                            >
                              <div className="w-full flex items-end justify-center gap-1 h-32">
                                <div
                                  className="w-2.5 sm:w-3 bg-emerald-500 rounded-t-sm transition-all group-hover:brightness-110"
                                  style={{ height: `${infHeight}%` }}
                                  title={`Inflow: ₹${item.inflow}`}
                                ></div>
                                <div
                                  className="w-2.5 sm:w-3 bg-rose-400 rounded-t-sm transition-all group-hover:brightness-110"
                                  style={{ height: `${outHeight}%` }}
                                  title={`Outflow: ₹${item.outflow}`}
                                ></div>
                              </div>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {item.month}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {activeBarHover !== null && (
                        <div className="mt-2 text-center text-xs text-slate-600 dark:text-zinc-400 font-medium bg-slate-50 dark:bg-zinc-800 rounded-lg py-1">
                          {monthlyFlows[activeBarHover].month}: <span className="text-emerald-600 font-bold">Inflow ₹{monthlyFlows[activeBarHover].inflow.toLocaleString('en-IN')}</span> • <span className="text-rose-500 font-bold">Outflow ₹{monthlyFlows[activeBarHover].outflow.toLocaleString('en-IN')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: FULL WIDTH REAL PAYMENTS & INVOICES TABLE (IN INDIAN RUPEES ₹) */}
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Payments & Invoices</h2>
                      <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">Realized cash collections, bank deposits & customer receipts in Indian Rupees (₹)</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Filter payments & clients..."
                        value={mainSearchQuery}
                        onChange={(e) => setMainSearchQuery(e.target.value)}
                        className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-60 sm:w-72 outline-none shadow-xs focus:border-slate-400 transition-all"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                        <tr>
                          <th className="py-3 px-3">Status</th>
                          <th className="py-3 px-3">
                            <div className="flex items-center gap-1 cursor-pointer hover:text-slate-700 dark:hover:text-white">
                              <span>Customer / Reference</span>
                              <span className="text-[10px]">⇅</span>
                            </div>
                          </th>
                          <th className="py-3 px-3">Mode & Method</th>
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3 text-right">Amount (₹)</th>
                          <th className="py-3 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                        {realPaymentRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center">
                              <div className="flex flex-col items-center justify-center text-slate-400">
                                <Wallet size={28} className="mb-2 text-slate-300 dark:text-zinc-600" />
                                <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">No transactions recorded yet</p>
                                <p className="text-xs text-slate-400 mt-0.5">Use the Sales, Purchases, or Expenses tabs to start recording live transactions.</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          realPaymentRows
                            .filter(p => (p.customer + p.ref + p.status).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                            .map((row) => (
                              <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                                <td className="py-3.5 px-3">
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                      row.status === "Success"
                                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/60"
                                        : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200/60"
                                    }`}
                                  >
                                    {row.status}
                                  </span>
                                </td>
                                <td className="py-3.5 px-3">
                                  <p className="font-bold text-slate-900 dark:text-white">{row.customer}</p>
                                  <p className="text-[11px] text-slate-400 dark:text-zinc-500">{row.ref}</p>
                                </td>
                                <td className="py-3.5 px-3 text-slate-600 dark:text-zinc-400">
                                  {row.method}
                                </td>
                                <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                                  {row.date}
                                </td>
                                <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white text-right">
                                  ₹{row.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td className="py-3.5 px-3 text-right">
                                  <button
                                    onClick={() => {
                                      const found = billingHistory.find(b => b.amount === row.amount || b.customer === row.customer) || billingHistory[0];
                                      if (found) {
                                        setPreviewInvoice(found);
                                        setIsInvoicePreviewOpen(true);
                                      } else {
                                        alert(`Payment record for ${row.customer}: ₹${row.amount}`);
                                      }
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
                                    title="View invoice & receipt"
                                  >
                                    <MoreHorizontal size={14} />
                                  </button>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </>
            )}

            {/* TAB VIEW 2: ANALYTICS */}
            {activeSubTab === "analytics" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Net Operating Profit</p>
                    <p className={`text-2xl font-bold mt-2 ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      ₹{netProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Real-time revenue minus operational expenditures</p>
                  </div>
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">ITC Claim Efficiency</p>
                    <p className="text-2xl font-bold mt-2 text-blue-600">
                      ₹{purchases.reduce((s, p) => s + (Number(p.gstPaid) || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Total registered Input Tax Credit under GST</p>
                  </div>
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Average Invoice Value</p>
                    <p className="text-2xl font-bold mt-2 text-indigo-600">
                      ₹{(billingHistory.length ? (realTotalSales / billingHistory.length) : 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Realized average value across {billingHistory.length} bills</p>
                  </div>
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Receivables</p>
                    <p className="text-2xl font-bold mt-2 text-amber-600">
                      ₹{billingHistory.filter(i => i.status === "Unpaid" || i.status === "Overdue" || i.status === "Partial").reduce((s, i) => s + (Number(i.balanceDue) || Number(i.amount) || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Unsettled client invoices due</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">Revenue vs Expenditure Distribution</h3>
                    <div className="space-y-3 pt-2 text-xs">
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>Total Invoiced Sales</span>
                          <span className="text-blue-600">₹{realTotalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: realTotalSales > 0 ? "100%" : "0%" }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>Purchase Inward Bills</span>
                          <span className="text-emerald-600">₹{realTotalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: realTotalSales > 0 ? `${Math.min(100, (realTotalPurchases / realTotalSales) * 100)}%` : "0%" }}></div>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold mb-1">
                          <span>Direct Business Expenses</span>
                          <span className="text-rose-500">₹{realTotalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                          <div className="h-full bg-rose-500 rounded-full" style={{ width: realTotalSales > 0 ? `${Math.min(100, (realTotalExpenses / realTotalSales) * 100)}%` : "0%" }}></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">GST Liability vs ITC Position</h3>
                    <div className="p-4 bg-slate-50 dark:bg-zinc-800/60 rounded-xl space-y-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-zinc-400">Total Output GST (Collected on Sales):</span>
                        <span className="font-bold text-slate-900 dark:text-white">₹{totalGstOutput.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-zinc-400">Total Input Tax Credit (Paid on Purchases):</span>
                        <span className="font-bold text-emerald-600">₹{totalGstItc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="border-t border-slate-200 dark:border-zinc-700 pt-2 flex justify-between font-bold text-sm">
                        <span>Net GST Payable / (Credit Carried Forward):</span>
                        <span className={totalGstOutput >= totalGstItc ? "text-rose-600" : "text-emerald-600"}>
                          ₹{Math.abs(totalGstOutput - totalGstItc).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB VIEW 3: REPORTS */}
            {activeSubTab === "reports" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Executive Financial Summaries</h3>
                  <button onClick={() => window.print()} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold">
                    Print Statement
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 border rounded-xl space-y-1">
                    <p className="text-slate-400 font-medium">Gross Billed Revenue</p>
                    <p className="text-xl font-bold text-slate-900 dark:text-white">₹{realTotalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="p-4 border rounded-xl space-y-1">
                    <p className="text-slate-400 font-medium">Realized Operating Cost</p>
                    <p className="text-xl font-bold text-rose-600">₹{(realTotalPurchases + realTotalExpenses).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="p-4 border rounded-xl space-y-1">
                    <p className="text-slate-400 font-medium">Net Operational Profit</p>
                    <p className="text-xl font-bold text-emerald-600">₹{netProfit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB VIEW 4: NOTIFICATIONS */}
            {activeSubTab === "notifications" && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-3">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">Statutory Deadlines & Compliance Alerts</h3>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                      <span className="font-semibold text-blue-900">GSTR-1 &amp; GSTR-3B Monthly Filing</span>
                      <span className="text-blue-700 font-medium">Statutory Due: {getNextFilingLabel()}</span>
                    </div>
                    <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between">
                      <span className="font-semibold text-amber-900">TDS Monthly Payment Deposit</span>
                      <span className="text-amber-700 font-medium">Statutory Due: {getNextTdsLabel()}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }

case "customers":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Customers</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Create customer accounts. Use them in invoices and credit tracking.</p>
              </div>
              <button
                onClick={() => setIsAddCustomerOpen(true)}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                <Plus size={14} /> Add Customer
              </button>
            </div>

            {isAddCustomerOpen && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                <form onSubmit={handleSaveCustomer} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Name *</label>
                    <input required value={customerNameInput} onChange={(e) => setCustomerNameInput(e.target.value)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Phone</label>
                    <input value={customerPhoneInput} onChange={(e) => setCustomerPhoneInput(e.target.value)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Village / City</label>
                    <input value={customerVillageInput} onChange={(e) => setCustomerVillageInput(e.target.value)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Address</label>
                    <input value={customerAddressInput} onChange={(e) => setCustomerAddressInput(e.target.value)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Credit Limit</label>
                    <input type="number" value={customerCreditLimitInput} onChange={(e) => setCustomerCreditLimitInput(e.target.value)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Status</label>
                    <select value={customerStatusInput} onChange={(e) => setCustomerStatusInput(e.target.value as any)} className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none">
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="INACTIVE">INACTIVE</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer">Save</button>
                    <button type="button" onClick={() => { setIsAddCustomerOpen(false); setEditingCustomerId(null); }} className="text-xs text-slate-500 px-3 py-2 cursor-pointer">Cancel</button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800/60 text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3">Name</th>
                    <th className="py-2.5 px-3">Phone</th>
                    <th className="py-2.5 px-3">Village / City</th>
                    <th className="py-2.5 px-3">Credit Limit</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                  {customers.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-400">No customers yet.</td></tr>
                  ) : customers.map(c => (
                    <React.Fragment key={c.id}>
                      <tr className="cursor-pointer hover:bg-slate-50/60 dark:hover:bg-zinc-800/40" onClick={() => setExpandedCustomerId(expandedCustomerId === c.id ? null : c.id)}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{c.name}</td>
                        <td className="py-2.5 px-3">{c.phone || "-"}</td>
                        <td className="py-2.5 px-3">{c.village || "-"}</td>
                        <td className="py-2.5 px-3">₹{Number(c.creditLimit || 0).toLocaleString('en-IN')}</td>
                        <td className="py-2.5 px-3">{c.status}</td>
                        <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => { setEditingCustomerId(c.id); setIsAddCustomerOpen(true); setCustomerNameInput(c.name); setCustomerPhoneInput(c.phone || ""); setCustomerVillageInput(c.village || ""); setCustomerAddressInput(c.address || ""); setCustomerCreditLimitInput(String(c.creditLimit || 0)); setCustomerStatusInput(c.status || "ACTIVE"); }} className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 cursor-pointer" title="Edit"><Pencil size={13} /></button>
                          <button onClick={() => handleDeleteCustomer(c.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 cursor-pointer" title="Delete"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                      {expandedCustomerId === c.id && (
                        <tr>
                          <td colSpan={6} className="p-0 bg-slate-50 dark:bg-zinc-800/40">
                            <div className="p-4 space-y-3 text-xs">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div><span className="font-bold text-slate-500">Address:</span> {c.address || "-"}</div>
                                <div><span className="font-bold text-slate-500">Credit Limit:</span> ₹{Number(c.creditLimit || 0).toLocaleString('en-IN')}</div>
                                <div><span className="font-bold text-slate-500">Status:</span> {c.status}</div>
                                <div><span className="font-bold text-slate-500">GSTIN:</span> {c.gstin || "-"}</div>
                              </div>
                              <div>
                                <p className="font-bold text-slate-700 dark:text-zinc-200 mb-1">Transactions (Invoices):</p>
                                {billingHistory.filter(i => (i.customer || "") === c.name || (i.customerId && i.customerId === c.id)).length === 0 ? (
                                  <p className="text-slate-400">No transactions found.</p>
                                ) : (
                                  <table className="w-full text-left text-[11px]">
                                    <thead className="text-slate-400 uppercase">
                                      <tr>
                                        <th className="py-1 px-2">Invoice #</th>
                                        <th className="py-1 px-2">Date</th>
                                        <th className="py-1 px-2">Amount</th>
                                        <th className="py-1 px-2">Paid</th>
                                        <th className="py-1 px-2">Balance</th>
                                        <th className="py-1 px-2">Status</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200 dark:divide-zinc-700">
                                      {billingHistory.filter(i => (i.customer || "") === c.name || (i.customerId && i.customerId === c.id)).map(inv => (
                                        <tr key={inv.id}>
                                          <td className="py-1 px-2 font-mono">{inv.invoiceNumber}</td>
                                          <td className="py-1 px-2">{formatInvoiceDate(inv.invoiceDate || inv.date)}</td>
                                          <td className="py-1 px-2">₹{Number(inv.amount || 0).toLocaleString('en-IN')}</td>
                                          <td className="py-1 px-2">₹{Number(inv.amountPaid || 0).toLocaleString('en-IN')}</td>
                                          <td className="py-1 px-2">₹{Number(inv.balanceDue || 0).toLocaleString('en-IN')}</td>
                                          <td className="py-1 px-2">{inv.status}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        );

case "sales":
      case "billing-software":
        return (
          <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Sales & Invoicing Pipeline</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Generate GST tax invoices, manage quotations, credit/debit notes & client master</p>
              </div>

              {/* Old KPI cards now live in this Sales Summary dropdown */}
              <div className="relative self-start sm:self-auto" ref={salesKpiRef}>
                <button
                  type="button"
                  onClick={() => setIsSalesKpiOpen(open => !open)}
                  className="px-4 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs cursor-pointer"
                  title="Show sales summary"
                >
                  <BarChart3 size={14} className="text-blue-600" />
                  <span>Sales Summary</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300">
                    {billingHistory.length}
                  </span>
                  <ChevronDown size={14} className={`transition-transform ${isSalesKpiOpen ? "rotate-180" : ""}`} />
                </button>

                {isSalesKpiOpen && (
                  <div className="absolute right-0 mt-2 w-[min(90vw,640px)] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-4 z-40">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-zinc-800">
                      <p className="text-xs font-bold text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                        <BarChart3 size={13} className="text-blue-600" /> Sales Summary
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsSalesKpiOpen(false)}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded cursor-pointer"
                        title="Close"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {renderKpiCard("Active Invoices", billingHistory.length, "FY 2026-27", "Realized sales billing", CreditCard)}
                      {renderKpiCard("Gross Billed", `₹${totalSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+12.4% MoM", "Tax Total: ₹" + totalGstOutput.toFixed(2), Sparkles)}
                      {renderKpiCard("Active Clients", clients.length, "Verified B2B", "Client master directory", Users)}
                      {renderKpiCard("Next Filing", getNextFilingLabel(), "Statutory", "GSTR-1 & GSTR-3B monthly", Calendar)}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Billing period strip: locked month calendars at the edges, five small date boxes in the middle */}
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 px-3 py-4 sm:px-4 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-3">
                <EdgeCalendarBox
                  isoDate={getMonthDateRange(parseIsoDateLocal(todayIso)).from}
                  title="Start of Month"
                  subtitle="Locked to the 1st day of the billing month."
                />

                <div ref={dayTileStripRef} className="flex flex-1 min-w-0 items-center justify-center gap-2 sm:gap-3 py-1 overflow-hidden">
                  {Array.from({ length: visibleDayTiles }, (_, i) => i - (visibleDayTiles - 1) / 2).map(offset => (
                    <DayTile
                      key={offset}
                      isoDate={addDaysToIsoDate(todayIso, offset)}
                      isToday={offset === 0}
                    />
                  ))}
                </div>

                <EdgeCalendarBox
                  isoDate={getMonthDateRange(parseIsoDateLocal(todayIso)).to}
                  title="End of Month"
                  subtitle="Locked to the last day of the billing month."
                />
              </div>
            </div>

            {/* Sub-Tabs: Invoices, Quotes, Notes, Clients, Items (combined bar) */}
            <div className="inline-flex flex-wrap items-stretch rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
              {[
                { id: "invoices", label: `Tax Invoices (${billingHistory.length})`, icon: FileText },
                { id: "quotes", label: `Quotations (${quotations.length})`, icon: FileEdit },
                { id: "notes", label: `Credit/Debit Notes (${creditDebitNotes.length})`, icon: Receipt },
                { id: "clients", label: `Client Master (${clients.length})`, icon: Users },
                { id: "items", label: `Item Catalog (${itemsCatalog.length})`, icon: Package },
              ].map((sub, idx) => (
                <button
                  key={sub.id}
                  onClick={() => setSalesSubTab(sub.id as any)}
                  className={`px-3.5 py-1.5 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${idx > 0 ? "border-l border-slate-200 dark:border-zinc-800" : ""} ${
                    salesSubTab === sub.id
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                  }`}
                >
                  <sub.icon size={13} />
                  <span>{sub.label}</span>
                </button>
              ))}
            </div>

            {/* TOP CARD: INTERFACE OF THE OPERATION (INLINE CREATION FORM - NO POPUP) */}
                        {salesSubTab === "invoices" && (
              <div className="space-y-6">
                {/* Header Banner */}
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center flex-shrink-0 shadow-xs">
                      <FileText size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900 dark:text-white">New GST Tax Invoice & Canva Studio</h2>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          Live Canva Synced
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        Statutory Indian GST tax invoice • Live visual preview on the right • Direct inline editing & draggable blocks
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700">
                      Invoice #{currentInvoiceNumber}
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadCanvaPDF}
                      className="px-3.5 py-1.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      title="Download PDF or Print"
                    >
                      <Printer size={13} />
                      <span className="hidden sm:inline">Print / PDF</span>
                    </button>
                  </div>
                </div>

                {lastIssuedInvoice && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <CheckCircle2 size={14} />
                      Last issued invoice: <span className="font-mono">{lastIssuedInvoice.invoiceNumber}</span>
                      <span className="font-normal text-emerald-700 dark:text-emerald-300">
                        ({formatInvoiceDate(lastIssuedInvoice.invoiceDate)} to {formatInvoiceDate(lastIssuedInvoice.dueDate)} • ₹{lastIssuedInvoice.amount.toFixed(2)})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoicePDF(lastIssuedInvoice)}
                      className="self-start sm:self-auto px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer flex-shrink-0"
                    >
                      <Download size={12} />
                      Download this invoice PDF
                    </button>
                  </div>
                )}

                {/* 2-Column Split Workspace: Left = Form & Studio Controls, Right = Canva Interactive Paper Canvas */}
                <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6 items-start">
                  {/* LEFT PANE: Fast Data Entry & Canva Styling Controls */}
                  <div className="2xl:col-span-5 space-y-5">
                    {/* Form Wrap */}
                    <form onSubmit={handleCreateTaxInvoice} className="space-y-5">
                      {/* Card 1: Client & Invoice Meta */}
                      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4 text-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <User size={14} className="text-blue-600" />
                            1. Recipient & Invoice Details
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsAddClientOpen(true)}
                            className="text-blue-600 hover:text-blue-700 font-semibold text-[11px] flex items-center gap-1"
                          >
                            <Plus size={11} /> + New Client
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {customers.length > 0 && (
                            <div className="sm:col-span-2">
                              <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Customer (for credit tracking)</label>
                              <select
                                value={invoiceCustomerId}
                                onChange={(e) => setInvoiceCustomerId(Number(e.target.value))}
                                className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 dark:text-white outline-none focus:border-blue-500"
                              >
                                <option value={0}>None (walk-in / use client below)</option>
                                {customers.map(c => (
                                  <option key={c.id} value={c.id}>{c.name} ({c.status})</option>
                                ))}
                              </select>
                            </div>
                          )}
                          <div className="sm:col-span-2">
                            <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Customer / Client *</label>
                            <select
                              value={invoiceClientId}
                              onChange={(e) => {
                                const cId = Number(e.target.value);
                                setInvoiceClientId(cId);
                                const selected = clients.find(c => c.id === cId);
                                if (selected) {
                                  if (isShipToSame) {
                                    setInvoiceShipTo({
                                      name: selected.name,
                                      street: selected.billingAddress.street,
                                      line2: `${selected.billingAddress.city}, ${selected.billingAddress.state} ${selected.billingAddress.pinCode}`,
                                      cityStatePin: `${selected.billingAddress.city}, ${selected.placeOfSupply}`,
                                      mobile: selected.phone || "",
                                      gstin: selected.gstin || "",
                                      pan: selected.pan || ""
                                    });
                                  }
                                }
                              }}
                              className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 dark:text-white outline-none focus:border-blue-500"
                            >
                              {clients.length === 0 ? (
                                <option value={0}>General Counter Customer (Add clients in Directory)</option>
                              ) : clients.map(c => (
                                <option key={c.id} value={c.id}>{c.name} ({c.placeOfSupply})</option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-300">
                            <span>
                              <strong>Billing period (auto):</strong> {formatBillingPeriod(invoiceDateInput, invoiceDueDateInput)} (current month). It updates by itself every day.
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                invoiceDatesManualRef.current = false;
                                const range = getMonthDateRange();
                                setInvoiceDateInput(range.from);
                                setInvoiceDueDateInput(range.to);
                              }}
                              className="self-start sm:self-auto font-semibold underline hover:text-emerald-950 dark:hover:text-emerald-100 cursor-pointer flex-shrink-0"
                            >
                              Reset to current month
                            </button>
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-between gap-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 px-3 py-2 text-[11px] text-red-800 dark:text-red-300">
                            <span className="font-semibold">Bill for previous month (adds “P” to invoice number)</span>
                            <button
                              type="button"
                              onClick={() => setBillForPreviousMonth(v => !v)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${billForPreviousMonth ? "bg-red-600 text-white border-red-600" : "bg-white text-red-700 border-red-300 hover:bg-red-100"}`}
                            >
                              {billForPreviousMonth ? "ON" : "OFF"}
                            </button>
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Invoice Date * <span className="font-normal text-slate-400">(1st of month)</span></label>
                            <input
                              type="date"
                              value={invoiceDateInput}
                              onChange={(e) => { invoiceDatesManualRef.current = true; setInvoiceDateInput(e.target.value); const d = new Date(e.target.value); const now = new Date(); if (d.getFullYear() < now.getFullYear() || (d.getFullYear() === now.getFullYear() && d.getMonth() < now.getMonth())) setBillForPreviousMonth(true); else setBillForPreviousMonth(false); }}
                              className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Due Date <span className="font-normal text-slate-400">(last day of month)</span></label>
                            <input
                              type="date"
                              value={invoiceDueDateInput}
                              onChange={(e) => { invoiceDatesManualRef.current = true; setInvoiceDueDateInput(e.target.value); }}
                              className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                            />
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Payment Terms</label>
                            <select
                              value={invoiceTerms}
                              onChange={(e) => setInvoiceTerms(e.target.value as any)}
                              className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                            >
                              <option value="Due on Receipt">Due on Receipt</option>
                              <option value="Net 15">Net 15 Days</option>
                              <option value="Net 30">Net 30 Days</option>
                              <option value="Net 45">Net 45 Days</option>
                              <option value="Net 60">Net 60 Days</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Client PO Reference #</label>
                            <input
                              type="text"
                              placeholder="e.g. PO/2026/899"
                              value={invoicePoNumber}
                              onChange={(e) => setInvoicePoNumber(e.target.value)}
                              className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        {/* Explicit Same State / Different State GST Toggle + Live Split Preview */}
                        {(() => {
                          const liveItemsCalc = invoiceItems.reduce(
                            (acc, it) => {
                              const qty = Number(it.quantity) || 0;
                              const price = Number(it.price) || 0;
                              const disc = Number(it.discount) || 0;
                              const taxable = Math.max(0, qty * price - disc);
                              const split = computeGstSplit(taxable, Number(it.gstRate) || 0, invoiceIsInterState);
                              acc.taxable = round2(acc.taxable + split.taxableAmount);
                              acc.cgst = round2(acc.cgst + split.cgst);
                              acc.sgst = round2(acc.sgst + split.sgst);
                              acc.igst = round2(acc.igst + split.igst);
                              acc.total = round2(acc.total + split.total);
                              return acc;
                            },
                            { taxable: 0, cgst: 0, sgst: 0, igst: 0, total: 0 }
                          );
                          const previewRate = Number(invoiceItems[0]?.gstRate) || 0;
                          return (
                            <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 rounded-xl border border-blue-200/80 dark:border-blue-900/60 space-y-3 text-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div>
                                  <span className="font-bold text-slate-900 dark:text-white block">
                                    GST Supply Type (Place of Supply)
                                  </span>
                                  <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                                    {invoiceIsInterState
                                      ? "Different state: IGST only"
                                      : "Same state: CGST + SGST"}
                                  </span>
                                </div>

                                <div className="inline-flex rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-zinc-900 p-0.5 shadow-2xs">
                                  <button
                                    type="button"
                                    onClick={() => setInvoiceIsInterState(false)}
                                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                                      !invoiceIsInterState
                                        ? "bg-[#003153] text-white shadow-xs"
                                        : "text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                                    }`}
                                  >
                                    Same State
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setInvoiceIsInterState(true)}
                                    className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                                      invoiceIsInterState
                                        ? "bg-amber-600 text-white shadow-xs"
                                        : "text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                                    }`}
                                  >
                                    Different State
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-blue-200/60 dark:border-blue-900/50 text-[11px]">
                                <div>
                                  <span className="text-slate-500 dark:text-zinc-400 block">Taxable Value</span>
                                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                                    ₹{liveItemsCalc.taxable.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                  </span>
                                </div>
                                {!invoiceIsInterState ? (
                                  <>
                                    <div>
                                      <span className="text-slate-500 dark:text-zinc-400 block">CGST ({(previewRate / 2).toFixed(1)}%)</span>
                                      <span className="font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                                        ₹{liveItemsCalc.cgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 dark:text-zinc-400 block">SGST ({(previewRate / 2).toFixed(1)}%)</span>
                                      <span className="font-bold text-indigo-700 dark:text-indigo-400 tabular-nums">
                                        ₹{liveItemsCalc.sgst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                      </span>
                                    </div>
                                  </>
                                ) : (
                                  <div className="sm:col-span-2">
                                    <span className="text-slate-500 dark:text-zinc-400 block">IGST ({previewRate}%)</span>
                                    <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                                      ₹{liveItemsCalc.igst.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                    </span>
                                  </div>
                                )}
                                <div className="sm:text-right">
                                  <span className="text-slate-500 dark:text-zinc-400 block">Grand Total</span>
                                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                                    ₹{liveItemsCalc.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-1">
                                <span className="text-[10.5px] text-slate-400">
                                  Seller: {companyProfile.state || "—"} → Buyer: {clients.find(c => c.id === invoiceClientId)?.placeOfSupply || (invoiceIsInterState ? "Other State" : companyProfile.state || "—")}
                                </span>
                                <label className="flex items-center gap-1.5 font-medium cursor-pointer text-slate-700 dark:text-zinc-300 flex-shrink-0">
                                  <input
                                    type="checkbox"
                                    checked={invoiceReverseCharge}
                                    onChange={(e) => setInvoiceReverseCharge(e.target.checked)}
                                    className="rounded"
                                  />
                                  <span>Reverse Charge (RCM)?</span>
                                </label>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Ship To Same as Bill To Toggle */}
                        <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                          <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-700 dark:text-zinc-300">
                            <input
                              type="checkbox"
                              checked={isShipToSame}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setIsShipToSame(checked);
                                if (checked) {
                                  const cl = clients.find(c => c.id === invoiceClientId);
                                  if (cl) {
                                    setInvoiceShipTo({
                                      name: cl.name,
                                      street: cl.billingAddress.street,
                                      line2: `${cl.billingAddress.city}, ${cl.billingAddress.state} ${cl.billingAddress.pinCode}`,
                                      cityStatePin: `${cl.billingAddress.city}, ${cl.placeOfSupply}`,
                                      mobile: cl.phone || "",
                                      gstin: cl.gstin || "",
                                      pan: cl.pan || ""
                                    });
                                  }
                                }
                              }}
                              className="rounded"
                            />
                            <span>Ship To same as Bill To (Matching Excel format)</span>
                          </label>

                          {!isShipToSame && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] text-slate-500 font-medium mb-0.5">Ship To Recipient Name</label>
                                <input
                                  type="text"
                                  value={invoiceShipTo.name}
                                  onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, name: e.target.value })}
                                  className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] text-slate-500 font-medium mb-0.5">Delivery Street Address</label>
                                <input
                                  type="text"
                                  value={invoiceShipTo.street}
                                  onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, street: e.target.value })}
                                  className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-500 font-medium mb-0.5">Delivery City / State / Pin</label>
                                <input
                                  type="text"
                                  value={invoiceShipTo.cityStatePin}
                                  onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, cityStatePin: e.target.value })}
                                  className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card 2: Line Items with Statutory HSN/SAC Autocomplete */}
                      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4 text-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Package size={14} className="text-blue-600" />
                            2. Item Description & HSN Codes
                          </span>
                          <span className="text-[11px] text-slate-400">All amounts in Indian Rupees (₹)</span>
                        </div>

                        <div className="space-y-3">
                          {invoiceItems.map((row, index) => {
                            const curPrice = typeof row.price === "number" ? row.price : (parseFloat(String(row.price)) || 0);
                            const curQty = typeof row.quantity === "number" ? row.quantity : (parseFloat(String(row.quantity)) || 1);
                            const curDisc = typeof row.discount === "number" ? row.discount : (parseFloat(String(row.discount)) || 0);
                            const taxable = Math.max(0, (curQty * curPrice) - curDisc);
                            const tax = (taxable * row.gstRate) / 100;
                            const total = taxable + tax;

                            return (
                              <div key={row.id} className="p-3 bg-slate-50/70 dark:bg-zinc-800/40 rounded-xl border border-slate-200/80 dark:border-zinc-700/60 space-y-2.5 relative">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-700 dark:text-zinc-300 text-[11px]">Item #{index + 1}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                      Total: ₹{total.toFixed(2)}
                                    </span>
                                    {invoiceItems.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => setInvoiceItems(invoiceItems.filter((_, i) => i !== index))}
                                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                                        title="Delete row"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="relative">
                                  <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-0.5">
                                    Item / Service Description * (Statutory HSN suggestions active)
                                  </label>
                                  <input
                                    type="text"
                                    value={row.description}
                                    placeholder="Type service name (e.g. JAR DHOOP, Advisory, Filing)..."
                                    onChange={(e) => {
                                      const updated = [...invoiceItems];
                                      updated[index].description = e.target.value;
                                      setInvoiceItems(updated);
                                      setActiveHsnRowIndex(index);
                                      setHsnSearchQuery(e.target.value);
                                    }}
                                    onFocus={() => {
                                      if (row.description) {
                                        setActiveHsnRowIndex(index);
                                        setHsnSearchQuery(row.description);
                                      }
                                    }}
                                    className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                                  />

                                  {/* Floating HSN/SAC Suggestions */}
                                  {activeHsnRowIndex === index && hsnSuggestions.length > 0 && (
                                    <div className="absolute left-0 top-full mt-1 w-full bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-800 rounded-xl shadow-2xl z-50 overflow-hidden text-xs">
                                      <div className="p-2 bg-blue-50/90 dark:bg-blue-950/70 border-b border-blue-100 dark:border-blue-900/60 font-semibold text-[11px] text-blue-800 dark:text-blue-300 flex justify-between items-center">
                                        <span>Suggested HSN/SAC Codes</span>
                                        <span className="text-[10px] text-blue-600 dark:text-blue-400">Click to autofill</span>
                                      </div>
                                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                                        {hsnSuggestions.map((sug, sIdx) => (
                                          <div
                                            key={sIdx}
                                            onMouseDown={() => {
                                              const updated = [...invoiceItems];
                                              updated[index].hsnSac = sug.code;
                                              if (!updated[index].description || updated[index].description === hsnSearchQuery) {
                                                updated[index].description = sug.desc;
                                              }
                                              setInvoiceItems(updated);
                                              setActiveHsnRowIndex(null);
                                            }}
                                            className="p-2 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer transition-colors flex items-start gap-2 text-left"
                                          >
                                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold flex-shrink-0 ${
                                              sug.type === 'SAC' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                                            }`}>
                                              {sug.code}
                                            </span>
                                            <p className="font-medium text-slate-900 dark:text-white truncate">{sug.desc}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="grid grid-cols-4 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">HSN Code</label>
                                    <input
                                      type="text"
                                      value={row.hsnSac}
                                      onChange={(e) => {
                                        const updated = [...invoiceItems];
                                        updated[index].hsnSac = e.target.value;
                                        setInvoiceItems(updated);
                                      }}
                                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs font-mono outline-none"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Qty</label>
                                    <input
                                      type="number"
                                      min={1}
                                      value={row.quantity}
                                      onChange={(e) => {
                                        const updated = [...invoiceItems];
                                        updated[index].quantity = parseFloat(e.target.value) || 1;
                                        setInvoiceItems(updated);
                                      }}
                                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs outline-none"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Rate (₹)</label>
                                    <input
                                      type="number"
                                      value={row.price === "" ? "" : row.price}
                                      placeholder="0.00"
                                      onChange={(e) => {
                                        const updated = [...invoiceItems];
                                        updated[index].price = e.target.value === "" ? ("" as any) : parseFloat(e.target.value);
                                        setInvoiceItems(updated);
                                      }}
                                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs outline-none"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Tax Rate (%)</label>
                                    <select
                                      value={row.gstRate}
                                      onChange={(e) => {
                                        const updated = [...invoiceItems];
                                        updated[index].gstRate = parseFloat(e.target.value);
                                        setInvoiceItems(updated);
                                      }}
                                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-xs outline-none"
                                    >
                                      <option value={0}>0% (Exempt)</option>
                                      <option value={5}>5%</option>
                                      <option value={12}>12%</option>
                                      <option value={18}>18% (Standard)</option>
                                      <option value={28}>28%</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => {
                              const nextId = invoiceItems.length + 1;
                              setInvoiceItems([
                                ...invoiceItems,
                                { id: nextId, itemId: nextId, description: "", hsnSac: "", quantity: 1, price: "" as any, discount: 0, gstRate: 18 }
                              ]);
                            }}
                            className="w-full py-2 bg-slate-50 dark:bg-zinc-800/80 hover:bg-slate-100 border border-dashed border-slate-300 dark:border-zinc-700 text-blue-600 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus size={13} /> + Add Another Item Row
                          </button>
                        </div>
                      </div>

                      {/* Card 3: Canva Customization Suite (Logo, Theme Color & Drag Order) */}
                      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4 text-xs">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
                          <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Sparkles size={14} className="text-amber-500" />
                            3. Canva Studio Design Controls
                          </span>
                          <span className="text-[11px] text-slate-400">Live styling</span>
                        </div>

                        {/* Logo Upload Box */}
                        <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-slate-200/80 dark:border-zinc-700/60 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden p-1 shadow-2xs">
                              {companyProfile.logo ? (
                                <img src={companyProfile.logo} alt="Logo" className="w-full h-full object-contain" />
                              ) : (
                                <Building2 size={20} className="text-slate-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 dark:text-white text-xs">Invoice Logo</p>
                              <p className="text-[10px] text-slate-400">Prints in invoice top header</p>
                              {(isLogoUploading || logoStorageNote) && (
                                <p className={`text-[10px] mt-0.5 font-medium ${isLogoUploading ? "text-blue-600" : logoStorageNote.includes("failed") ? "text-amber-600" : "text-emerald-600"}`}>
                                  {isLogoUploading ? "Uploading logo..." : logoStorageNote}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {companyProfile.logo && (
                              <div className="flex items-center gap-0.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg px-1 py-0.5 shadow-2xs" title="Change logo size on the invoice">
                                <button
                                  type="button"
                                  onClick={() => adjustLogoSize(-LOGO_SIZE_STEP)}
                                  disabled={clampLogoSize(companyProfile.logoSize) <= LOGO_SIZE_MIN}
                                  aria-label="Make logo smaller"
                                  className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                >
                                  <Minus size={11} />
                                </button>
                                <span className="text-[10px] font-semibold text-slate-600 w-8 text-center">{clampLogoSize(companyProfile.logoSize)}px</span>
                                <button
                                  type="button"
                                  onClick={() => adjustLogoSize(LOGO_SIZE_STEP)}
                                  disabled={clampLogoSize(companyProfile.logoSize) >= LOGO_SIZE_MAX}
                                  aria-label="Make logo bigger"
                                  className="w-5 h-5 flex items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                            )}
                            <label className={`bg-slate-900 dark:bg-zinc-700 hover:bg-slate-800 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1 shadow-xs ${isLogoUploading ? "opacity-50 pointer-events-none" : ""}`}>
                              <Upload size={11} /> {isLogoUploading ? "Uploading..." : "Upload"}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => e.target.files?.[0] && handleStudioLogoFile(e.target.files[0])}
                              />
                            </label>
                            {companyProfile.logo && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = { ...companyProfile, logo: null };
                                  setCompanyProfile(updated);
                                  saveAllData({ companyProfile: updated });
                                }}
                                className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold px-2 py-1.5 rounded-lg transition-colors"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Theme Accent Color */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                            Canvas Accent Tone
                          </label>
                          <div className="flex items-center gap-2">
                            {[
                              { label: "Excel Classic Slate", color: "#0f172a" },
                              { label: "TrioTax Navy", color: "#1e3a8a" },
                              { label: "Forest Emerald", color: "#047857" },
                              { label: "Royal Indigo", color: "#4338ca" }
                            ].map((c) => (
                              <button
                                key={c.color}
                                type="button"
                                onClick={() => setCanvaAccentColor(c.color)}
                                className={`w-7 h-7 rounded-full border-2 transition-all cursor-pointer ${
                                  canvaAccentColor === c.color ? "ring-2 ring-blue-500 scale-110 border-white" : "border-transparent opacity-80 hover:opacity-100"
                                }`}
                                style={{ backgroundColor: c.color }}
                                title={c.label}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Section Order Reorder Manager */}
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                            Section Order (Canva Drag & Drop / Up-Down)
                          </label>
                          <div className="space-y-1.5">
                            {canvaSectionOrder.map((sec, idx) => {
                              const secLabels: Record<string, string> = {
                                header: "1. Header & Company Meta",
                                recipient: "2. Recipient (Bill To & Ship To)",
                                items: "3. Items Description Table",
                                totals: "4. Tax & Totals Breakdown",
                                bank: "5. Bank Settlement & Signatory",
                                terms: "6. Customer Notes & Terms"
                              };
                              return (
                                <div
                                  key={sec}
                                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60 text-[11px]"
                                >
                                  <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-200 font-medium">
                                    <GripVertical size={12} className="text-slate-400" />
                                    <span>{secLabels[sec] || sec}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => moveCanvaSection(sec, "up")}
                                      className="p-1 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                                      title="Move section up"
                                    >
                                      <ChevronUp size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === canvaSectionOrder.length - 1}
                                      onClick={() => moveCanvaSection(sec, "down")}
                                      className="p-1 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                                      title="Move section down"
                                    >
                                      <ChevronDown size={12} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Card 4: Customer Notes & Terms */}
                      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-3 text-xs">
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Customer Notes (Printed on Invoice)</label>
                          <textarea
                            rows={2}
                            value={invoiceNotes}
                            onChange={(e) => setInvoiceNotes(e.target.value)}
                            placeholder="Thanks for your business. Payment is due within agreed credit terms."
                            className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Terms & Conditions</label>
                          <textarea
                            rows={2}
                            value={invoiceTermsText}
                            onChange={(e) => setInvoiceTermsText(e.target.value)}
                            placeholder="All payments to be made in favor of TRIOTAX ADVISORS PRIVATE LIMITED."
                            className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Submit Actions */}
                      <div className="flex items-center justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={handleDownloadCanvaPDF}
                          className="px-5 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-800 dark:text-zinc-200 hover:bg-slate-50 font-semibold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                        >
                          <Printer size={14} />
                          <span>Download / Print PDF</span>
                        </button>
                        <button
                          type="submit"
                          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-6 py-2.5 rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                        >
                          <FileText size={14} />
                          <span>Generate & Issue Tax Invoice</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* RIGHT PANE: CANVA LIVE INTERACTIVE INVOICE STUDIO (EXACT EXCEL FORMAT) */}
                  <div className="2xl:col-span-7 bg-slate-200/70 dark:bg-zinc-950/90 rounded-2xl border border-slate-300 dark:border-zinc-800 p-4 sm:p-6 shadow-inner space-y-4">
                    {/* Canva Board Top Toolbar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-300/80 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          <Sparkles size={14} />
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white text-xs block">Canva Live Studio Canvas</span>
                          <span className="text-[10px] text-slate-500 dark:text-zinc-400">Double-click any text to edit directly • Double-click canvas to drop live note • Drag ⠿ handles to move</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Zoom buttons */}
                        <div className="flex items-center bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 rounded-lg p-0.5 text-xs shadow-2xs">
                          <button
                            type="button"
                            onClick={() => setCanvaZoom(Math.max(60, canvaZoom - 10))}
                            className="px-2 py-0.5 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded font-bold cursor-pointer"
                            title="Zoom Out"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => setCanvaZoom(110)}
                            className="px-2 font-mono text-[11px] text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded cursor-pointer"
                            title="Reset to default 110%"
                          >
                            {canvaZoom}%
                          </button>
                          <button
                            type="button"
                            onClick={() => setCanvaZoom(Math.min(160, canvaZoom + 10))}
                            className="px-2 py-0.5 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded font-bold cursor-pointer"
                            title="Zoom In"
                          >
                            +
                          </button>
                        </div>

                        {/* Direct Canvas Upload Logo */}
                        <label className="bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shadow-2xs">
                          <Upload size={12} />
                          <span className="hidden sm:inline">Upload Logo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => e.target.files?.[0] && handleStudioLogoFile(e.target.files[0])}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={handleDownloadCanvaPDF}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Download size={12} />
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>

                    {/* Canvas Scroll Area */}
                    <div className="overflow-x-auto flex justify-center py-2 min-h-[880px]">
                      {/* The Paper Sheet (A4 Proportion, 794px width) */}
                      <div
                        ref={canvaPaperRef}
                        style={{
                          transform: `scale(${canvaZoom / 100})`,
                          transformOrigin: "top center",
                          position: "relative"
                        }}
                        onDoubleClick={(e) => {
                          const tag = (e.target as HTMLElement).tagName;
                          if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
                            const rect = canvaPaperRef.current?.getBoundingClientRect();
                            if (rect) {
                              const scale = canvaZoom / 100;
                              const x = Math.max(20, Math.min(Math.round((e.clientX - rect.left) / scale), 600));
                              const y = Math.max(20, Math.min(Math.round((e.clientY - rect.top) / scale), 1000));
                              const newText = {
                                id: `txt_${Date.now()}`,
                                text: "Double-click to edit note...",
                                x,
                                y
                              };
                              setCanvaCustomTexts(prev => [...prev, newText]);
                            }
                          }
                        }}
                        className="w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-2xl rounded-sm border border-slate-300 p-8 sm:p-10 text-xs font-sans space-y-4 select-text transition-transform flex-shrink-0 cursor-text"
                        title="Double-click any text or blank space to edit live directly"
                      >
                        {/* Custom Live Notes dropped via double-click on blank canvas */}
                        {canvaCustomTexts.map((ct) => (
                          <div
                            key={ct.id}
                            style={{ position: "absolute", left: ct.x, top: ct.y }}
                            className="group/ct z-30 flex items-center gap-1 bg-white/95 border-2 border-indigo-500 rounded-lg p-1.5 shadow-lg select-none"
                          >
                            <GripVertical size={12} className="text-indigo-400 cursor-grab" />
                            <input
                              type="text"
                              autoFocus
                              value={ct.text}
                              onChange={(e) => {
                                const val = e.target.value;
                                setCanvaCustomTexts(prev => prev.map(t => t.id === ct.id ? { ...t, text: val } : t));
                              }}
                              onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                              className="font-bold text-xs outline-none bg-transparent text-[#003153] min-w-[140px]"
                              title="Double-click to edit note text"
                            />
                            <button
                              type="button"
                              onClick={() => setCanvaCustomTexts(prev => prev.filter(t => t.id !== ct.id))}
                              className="text-slate-400 hover:text-rose-600 text-xs px-1 rounded hover:bg-slate-100 cursor-pointer"
                              title="Delete note"
                            >
                              ✕
                            </button>
                          </div>
                        ))}

                        {/* Dynamic Draggable Sections based on canvaSectionOrder */}
                        {canvaSectionOrder.map((sectionKey, secIndex) => {
                          const isFirst = secIndex === 0;
                          const isLast = secIndex === canvaSectionOrder.length - 1;
                          const isActive = activeCanvaBlock === sectionKey;

                          const client = clients.find(c => c.id === invoiceClientId) || clients[0] || {
                            id: 0,
                            name: "ARIHANT INCENSE LLP",
                            gstin: "33ABWFA7851N1ZN",
                            pan: "ABWFA7851N",
                            placeOfSupply: "Tamil Nadu",
                            billingAddress: {
                              street: "48/2-156/2, 5th Main Rd, behind Suguna hospital, Ramachandrapuram",
                              city: "Bangalore",
                              state: "Karnataka",
                              pinCode: "560021"
                            },
                            phone: "9323793544",
                            email: "accounts@arihantincense.com"
                          };

                          const isInter = isInterStateSupply(client.placeOfSupply || "Tamil Nadu", companyProfile.state);

                          let subtotal = 0;
                          let totalDiscount = 0;
                          let totalTax = 0;
                          invoiceItems.forEach(it => {
                            const p = typeof it.price === "number" ? it.price : (parseFloat(String(it.price)) || 0);
                            const q = typeof it.quantity === "number" ? it.quantity : (parseFloat(String(it.quantity)) || 1);
                            const d = typeof it.discount === "number" ? it.discount : (parseFloat(String(it.discount)) || 0);
                            const taxable = Math.max(0, (q * p) - d);
                            const tax = (taxable * it.gstRate) / 100;
                            subtotal += taxable;
                            totalDiscount += d;
                            totalTax += tax;
                          });
                          const grandTotal = subtotal + totalTax;

                          // Section 1: Header (Excel Rows 1-7)
                          if (sectionKey === "header") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2.5 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                {/* Floating Canva Controls */}
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Header</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                                  {/* Left: Logo & Company Info */}
                                  <div className="space-y-1 max-w-[420px]">
                                    {companyProfile.logo ? (
                                      <div className="relative inline-block mb-1">
                                        <div className="relative group/logo inline-block">
                                          <img
                                            src={companyProfile.logo}
                                            alt="Company Logo"
                                            style={{
                                              height: clampLogoSize(companyProfile.logoSize),
                                              maxWidth: Math.min(420, Math.round(clampLogoSize(companyProfile.logoSize) * 3.4))
                                            }}
                                            className="w-auto object-contain rounded"
                                          />
                                          <label className="absolute inset-0 bg-black/60 opacity-0 group-hover/logo:opacity-100 flex items-center justify-center text-white text-[10px] font-bold rounded cursor-pointer transition-opacity">
                                            Change Logo
                                            <input
                                              type="file"
                                              accept="image/*"
                                              className="hidden"
                                              onChange={(e) => e.target.files?.[0] && handleStudioLogoFile(e.target.files[0])}
                                            />
                                          </label>
                                        </div>
                                        <div
                                          className="absolute -top-2 -right-2 flex items-center gap-0.5 bg-white border border-slate-300 rounded-full shadow-md px-1 py-1 z-20"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); adjustLogoSize(-LOGO_SIZE_STEP); }}
                                            disabled={clampLogoSize(companyProfile.logoSize) <= LOGO_SIZE_MIN}
                                            title="Make logo smaller"
                                            aria-label="Make logo smaller"
                                            className="w-4 h-4 flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                          >
                                            <Minus size={10} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); adjustLogoSize(LOGO_SIZE_STEP); }}
                                            disabled={clampLogoSize(companyProfile.logoSize) >= LOGO_SIZE_MAX}
                                            title="Make logo bigger"
                                            aria-label="Make logo bigger"
                                            className="w-4 h-4 flex items-center justify-center rounded-full text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                          >
                                            <Plus size={10} />
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-slate-300 hover:border-blue-500 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-blue-600 cursor-pointer bg-slate-50 mb-1.5 transition-colors">
                                        <Upload size={12} />
                                        <span>+ Add Logo</span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={(e) => e.target.files?.[0] && handleStudioLogoFile(e.target.files[0])}
                                        />
                                      </label>
                                    )}

                                    <input
                                      type="text"
                                      value={companyProfile.legalName}
                                      onChange={(e) => setCompanyProfile({ ...companyProfile, legalName: e.target.value })}
                                      className="font-black text-base uppercase text-slate-900 w-full bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={companyProfile.registeredAddress.street}
                                      onChange={(e) => setCompanyProfile({
                                        ...companyProfile,
                                        registeredAddress: { ...companyProfile.registeredAddress, street: e.target.value }
                                      })}
                                      className="text-slate-700 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={`${companyProfile.registeredAddress.city}, ${companyProfile.registeredAddress.state} ${companyProfile.registeredAddress.pinCode}`}
                                      onChange={(e) => {
                                        const parts = e.target.value.split(",");
                                        setCompanyProfile({
                                          ...companyProfile,
                                          registeredAddress: {
                                            ...companyProfile.registeredAddress,
                                            city: parts[0]?.trim() || companyProfile.registeredAddress.city
                                          }
                                        });
                                      }}
                                      className="text-slate-700 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none"
                                    />
                                    <div className="flex items-center gap-1 text-slate-700 text-xs">
                                      <span className="font-semibold">Mobile:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.phone || "9108712717"}
                                        onChange={(e) => setCompanyProfile({ ...companyProfile, phone: e.target.value })}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none font-medium flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 text-slate-700 text-xs">
                                      <span className="font-semibold">Email:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.email || "support@triotax.in"}
                                        onChange={(e) => setCompanyProfile({ ...companyProfile, email: e.target.value })}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none font-medium flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 font-mono text-[11px] text-slate-800 pt-0.5">
                                      <span><strong>GSTIN:</strong></span>
                                      <input
                                        type="text"
                                        value={companyProfile.gstin}
                                        onChange={(e) => setCompanyProfile({ ...companyProfile, gstin: e.target.value.toUpperCase() })}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none w-36 font-mono font-bold"
                                      />
                                      <span>| <strong>PAN:</strong></span>
                                      <input
                                        type="text"
                                        value={companyProfile.pan}
                                        onChange={(e) => setCompanyProfile({ ...companyProfile, pan: e.target.value.toUpperCase() })}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 -mx-1 outline-none w-28 font-mono font-bold"
                                      />
                                    </div>
                                  </div>

                                  {/* Right: TAX INVOICE & Meta */}
                                  <div className="text-right space-y-1 min-w-[240px]">
                                    <div className="flex items-center justify-end gap-2 mb-1">
                                      <span className="text-[10px] font-bold text-red-600 dark:text-red-400">Previous month bill</span>
                                      <button
                                        type="button"
                                        onClick={() => setBillForPreviousMonth(v => !v)}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${billForPreviousMonth ? "bg-red-600 text-white border-red-600" : "bg-white text-red-700 border-red-300 hover:bg-red-100"}`}
                                      >
                                        {billForPreviousMonth ? "ON" : "OFF"}
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={canvaInvoiceTitle}
                                      onChange={(e) => setCanvaInvoiceTitle(e.target.value.toUpperCase())}
                                      onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                      className="text-2xl font-black uppercase tracking-wider text-right w-full bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 outline-none transition-all cursor-text"
                                      style={{ color: canvaAccentColor }}
                                      title="Double-click to edit invoice title"
                                    />
                                    <input
                                      type="text"
                                      value={canvaInvoiceSubtitle}
                                      onChange={(e) => setCanvaInvoiceSubtitle(e.target.value.toUpperCase())}
                                      onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                      className="text-[10px] font-bold uppercase tracking-widest text-slate-500 text-right w-full bg-transparent hover:bg-blue-50/60 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 outline-none transition-all pb-2 cursor-text"
                                      title="Double-click to edit copy subtitle"
                                    />

                                    <div className="border border-slate-300 rounded-lg overflow-hidden text-xs text-left bg-slate-50/50">
                                      <div className="grid grid-cols-2 p-1.5 border-b border-slate-200">
                                        <span className="font-bold text-slate-600">Invoice No.:</span>
                                        <span className="font-mono font-bold text-slate-900 text-right w-full">{currentInvoiceNumber}</span>
                                      </div>
                                      <div className="grid grid-cols-2 p-1.5 border-b border-slate-200">
                                        <span className="font-semibold text-slate-600">Invoice Date:</span>
                                        <input
                                          type="text"
                                          value={formatInvoiceDate(invoiceDateInput)}
                                          readOnly
                                          title="Set from the calendar fields on the left"
                                          className="text-right bg-transparent rounded px-1 outline-none font-medium"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 p-1.5 border-b border-slate-200">
                                        <span className="font-semibold text-slate-600">Due Date:</span>
                                        <input
                                          type="text"
                                          value={formatInvoiceDate(invoiceDueDateInput)}
                                          readOnly
                                          title="Set from the calendar fields on the left"
                                          className="text-right bg-transparent rounded px-1 outline-none font-medium"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 p-1.5 border-b border-slate-200">
                                        <span className="font-semibold text-slate-600">Billing Period:</span>
                                        <span className="text-right font-medium">{formatBillingPeriod(invoiceDateInput, invoiceDueDateInput)}</span>
                                      </div>
                                      <div className="grid grid-cols-2 p-1.5">
                                        <span className="font-semibold text-slate-600">Place of Supply:</span>
                                        <input
                                          type="text"
                                          value={client.placeOfSupply || "Tamil Nadu"}
                                          onChange={(e) => {
                                            const updated = clients.map(c => c.id === invoiceClientId ? { ...c, placeOfSupply: e.target.value } : c);
                                            setClients(updated);
                                          }}
                                          className="text-right bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 outline-none font-semibold text-blue-700"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          // Section 2: Recipient (Excel Rows 10-17)
                          if (sectionKey === "recipient") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2.5 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Bill To & Ship To</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                  {/* BILL TO */}
                                  <div className="border border-slate-300 rounded-lg p-3 space-y-1 bg-white">
                                    <div className="font-extrabold text-[11px] uppercase tracking-wider text-slate-800 pb-1 border-b border-slate-200 flex justify-between items-center">
                                      <span>BILL TO</span>
                                      <span className="text-[10px] text-slate-400 font-normal">Receiver Details</span>
                                    </div>
                                    <input
                                      type="text"
                                      value={client.name}
                                      onChange={(e) => {
                                        const updated = clients.map(c => c.id === invoiceClientId ? { ...c, name: e.target.value } : c);
                                        setClients(updated);
                                      }}
                                      className="font-bold text-sm text-slate-900 w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={client.billingAddress?.street || "48/2-156/2, 5th Main Rd, behind Suguna hospital,"}
                                      onChange={(e) => {
                                        const updated = clients.map(c => c.id === invoiceClientId ? {
                                          ...c,
                                          billingAddress: { ...c.billingAddress, street: e.target.value }
                                        } : c);
                                        setClients(updated);
                                      }}
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={`${client.billingAddress?.city || "Bangalore"}, ${client.billingAddress?.state || "Karnataka"} ${client.billingAddress?.pinCode || "560021"}`}
                                      onChange={(e) => {
                                        const updated = clients.map(c => c.id === invoiceClientId ? {
                                          ...c,
                                          billingAddress: { ...c.billingAddress, city: e.target.value }
                                        } : c);
                                        setClients(updated);
                                      }}
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={client.placeOfSupply ? `${client.placeOfSupply}, India` : "Vellore, Tamil Nadu, 635851"}
                                      readOnly
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <div className="flex items-center gap-1 text-slate-700 text-xs pt-1">
                                      <span className="font-semibold">Mobile:</span>
                                      <input
                                        type="text"
                                        value={client.phone || "9323793544"}
                                        onChange={(e) => {
                                          const updated = clients.map(c => c.id === invoiceClientId ? { ...c, phone: e.target.value } : c);
                                          setClients(updated);
                                        }}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none font-medium flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 font-mono text-[11px] text-slate-800">
                                      <span><strong>GSTIN:</strong></span>
                                      <input
                                        type="text"
                                        value={client.gstin || "33ABWFA7851N1ZN"}
                                        onChange={(e) => {
                                          const updated = clients.map(c => c.id === invoiceClientId ? { ...c, gstin: e.target.value.toUpperCase() } : c);
                                          setClients(updated);
                                        }}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none font-mono font-bold flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 font-mono text-[11px] text-slate-800">
                                      <span><strong>PAN:</strong></span>
                                      <input
                                        type="text"
                                        value={client.pan || "ABWFA7851N"}
                                        onChange={(e) => {
                                          const updated = clients.map(c => c.id === invoiceClientId ? { ...c, pan: e.target.value.toUpperCase() } : c);
                                          setClients(updated);
                                        }}
                                        className="bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none font-mono font-bold flex-1"
                                      />
                                    </div>
                                  </div>

                                  {/* SHIP TO */}
                                  <div className="border border-slate-300 rounded-lg p-3 space-y-1 bg-white">
                                    <div className="font-extrabold text-[11px] uppercase tracking-wider text-slate-800 pb-1 border-b border-slate-200 flex justify-between items-center">
                                      <span>SHIP TO</span>
                                      <span className="text-[10px] text-slate-400 font-normal">Consignee Destination</span>
                                    </div>
                                    <input
                                      type="text"
                                      value={invoiceShipTo.name}
                                      onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, name: e.target.value })}
                                      className="font-bold text-sm text-slate-900 w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={invoiceShipTo.street}
                                      onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, street: e.target.value })}
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={invoiceShipTo.line2}
                                      onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, line2: e.target.value })}
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <input
                                      type="text"
                                      value={invoiceShipTo.cityStatePin}
                                      onChange={(e) => setInvoiceShipTo({ ...invoiceShipTo, cityStatePin: e.target.value })}
                                      className="text-slate-600 text-xs w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none"
                                    />
                                    <p className="text-[11px] text-slate-400 italic pt-2">
                                      Goods shipped to buyer premises per statutory e-way bill declaration.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          // Section 3: Items Table (Excel Rows 19-20)
                          if (sectionKey === "items") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Items Table</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="border border-slate-900 rounded-sm overflow-hidden">
                                  <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                      <tr className="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider" style={{ backgroundColor: canvaAccentColor }}>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-8 text-center">#</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 min-w-[200px]">ITEM DESCRIPTION</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-24 text-center">HSN</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-16 text-center">QTY</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-24 text-right">RATE (₹)</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-24 text-right">DISCOUNT</th>
                                        <th className="py-2 px-2.5 border-r border-slate-700 w-20 text-center">TAX (%)</th>
                                        <th className="py-2 px-2.5 w-28 text-right">AMOUNT (₹)</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-300">
                                      {invoiceItems.map((it, idx) => {
                                        const p = typeof it.price === "number" ? it.price : (parseFloat(String(it.price)) || 0);
                                        const q = typeof it.quantity === "number" ? it.quantity : (parseFloat(String(it.quantity)) || 1);
                                        const d = typeof it.discount === "number" ? it.discount : (parseFloat(String(it.discount)) || 0);
                                        const taxable = Math.max(0, (q * p) - d);
                                        const tax = (taxable * it.gstRate) / 100;
                                        const total = taxable + tax;

                                        return (
                                          <tr key={it.id} className="hover:bg-slate-50 transition-colors group/row">
                                            <td className="p-2 border-r border-slate-300 text-center font-bold text-slate-500">
                                              {idx + 1}
                                            </td>
                                            <td className="p-2 border-r border-slate-300">
                                              <input
                                                type="text"
                                                value={it.description}
                                                onChange={(e) => {
                                                  const updated = [...invoiceItems];
                                                  updated[idx].description = e.target.value;
                                                  setInvoiceItems(updated);
                                                }}
                                                onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                                className="w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none font-semibold text-slate-900 cursor-text"
                                                title="Double-click to edit description"
                                              />
                                            </td>
                                            <td className="p-2 border-r border-slate-300 text-center">
                                              <input
                                                type="text"
                                                value={it.hsnSac}
                                                onChange={(e) => {
                                                  const updated = [...invoiceItems];
                                                  updated[idx].hsnSac = e.target.value;
                                                  setInvoiceItems(updated);
                                                }}
                                                onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                                className="w-full text-center font-mono font-bold bg-transparent hover:bg-blue-50/60 focus:bg-white rounded outline-none cursor-text"
                                                title="Double-click to edit HSN"
                                              />
                                            </td>
                                            <td className="p-2 border-r border-slate-300 text-center">
                                              <input
                                                type="number"
                                                min={1}
                                                value={it.quantity}
                                                onChange={(e) => {
                                                  const updated = [...invoiceItems];
                                                  updated[idx].quantity = parseFloat(e.target.value) || 1;
                                                  setInvoiceItems(updated);
                                                }}
                                                onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                                className="w-full text-center bg-transparent hover:bg-blue-50/60 focus:bg-white rounded outline-none font-semibold cursor-text"
                                                title="Double-click to edit quantity"
                                              />
                                            </td>
                                            <td className="p-2 border-r border-slate-300 text-right">
                                              <input
                                                type="number"
                                                value={it.price === "" ? "" : it.price}
                                                onChange={(e) => {
                                                  const updated = [...invoiceItems];
                                                  updated[idx].price = e.target.value === "" ? ("" as any) : parseFloat(e.target.value);
                                                  setInvoiceItems(updated);
                                                }}
                                                onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                                className="w-full text-right bg-transparent hover:bg-blue-50/60 focus:bg-white rounded outline-none font-semibold cursor-text"
                                                title="Double-click to edit rate"
                                              />
                                            </td>
                                            <td className="p-2 border-r border-slate-300 text-right">
                                              <input
                                                type="number"
                                                value={it.discount}
                                                onChange={(e) => {
                                                  const updated = [...invoiceItems];
                                                  updated[idx].discount = parseFloat(e.target.value) || 0;
                                                  setInvoiceItems(updated);
                                                }}
                                                onDoubleClick={(e) => { e.stopPropagation(); (e.target as HTMLInputElement).select(); }}
                                                className="w-full text-right bg-transparent hover:bg-blue-50/60 focus:bg-white rounded outline-none text-slate-600 cursor-text"
                                                title="Double-click to edit discount"
                                              />
                                            </td>
                                            <td className="p-2 border-r border-slate-300 text-center font-semibold">
                                              {it.gstRate}%
                                            </td>
                                            <td className="p-2 text-right font-black text-slate-900">
                                              ₹{total.toFixed(2)}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>

                                  <div className="p-2 bg-slate-50 border-t border-slate-300 flex justify-between items-center text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextId = invoiceItems.length + 1;
                                        setInvoiceItems([
                                          ...invoiceItems,
                                          { id: nextId, itemId: nextId, description: "NEW ITEM", hsnSac: "998231", quantity: 1, price: 100, discount: 0, gstRate: 18 }
                                        ]);
                                      }}
                                      className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Plus size={12} /> + Add Item Row Directly
                                    </button>
                                    <span className="text-slate-500 font-medium text-[11px]">{invoiceItems.length} line item(s)</span>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          // Section 4: Totals (Excel Rows 22-26)
                          if (sectionKey === "totals") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Totals Calculation</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="flex justify-end pt-1">
                                  <div className="w-72 border border-slate-900 rounded-sm overflow-hidden text-xs bg-white">
                                    <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                                      <span className="font-bold">Taxable Amount</span>
                                      <span className="font-bold font-mono">₹{subtotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                                      <span>CGST</span>
                                      <span className="font-mono">{isInter ? "0.00" : `₹${(totalTax / 2).toFixed(2)}`}</span>
                                    </div>
                                    <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                                      <span>SGST</span>
                                      <span className="font-mono">{isInter ? "0.00" : `₹${(totalTax / 2).toFixed(2)}`}</span>
                                    </div>
                                    <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                                      <span>IGST</span>
                                      <span className="font-mono">{isInter ? `₹${totalTax.toFixed(2)}` : "0.00"}</span>
                                    </div>
                                    <div className="flex justify-between p-2.5 bg-slate-100 font-black text-sm text-slate-900 border-t-2 border-slate-900">
                                      <span>Total Amount</span>
                                      <span className="font-mono text-base" style={{ color: canvaAccentColor }}>₹{grandTotal.toFixed(2)}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          // Section 5: Bank Details & Signatory (Excel Rows 28-32)
                          if (sectionKey === "bank") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Bank & Signatory</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-4 pt-3 border-t-2 border-slate-900">
                                  {/* Left: BANK DETAILS */}
                                  <div className="space-y-1.5">
                                    <div className="font-black uppercase tracking-wider text-slate-900 text-xs">
                                      BANK DETAILS
                                    </div>
                                    <div className="flex items-center gap-1 text-xs">
                                      <span className="text-slate-600 font-semibold w-24">Account Name:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.bankDetails.accountName}
                                        onChange={(e) => setCompanyProfile({
                                          ...companyProfile,
                                          bankDetails: { ...companyProfile.bankDetails, accountName: e.target.value }
                                        })}
                                        className="font-bold text-slate-900 bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 text-xs">
                                      <span className="text-slate-600 font-semibold w-24">Bank:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.bankDetails.bankName}
                                        onChange={(e) => setCompanyProfile({
                                          ...companyProfile,
                                          bankDetails: { ...companyProfile.bankDetails, bankName: e.target.value }
                                        })}
                                        className="text-slate-800 bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 text-xs">
                                      <span className="text-slate-600 font-semibold w-24">Account No.:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.bankDetails.accountNumber}
                                        onChange={(e) => setCompanyProfile({
                                          ...companyProfile,
                                          bankDetails: { ...companyProfile.bankDetails, accountNumber: e.target.value }
                                        })}
                                        className="font-mono font-bold text-slate-900 bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none flex-1"
                                      />
                                    </div>
                                    <div className="flex items-center gap-1 text-xs">
                                      <span className="text-slate-600 font-semibold w-24">IFSC Code:</span>
                                      <input
                                        type="text"
                                        value={companyProfile.bankDetails.ifscCode}
                                        onChange={(e) => setCompanyProfile({
                                          ...companyProfile,
                                          bankDetails: { ...companyProfile.bankDetails, ifscCode: e.target.value.toUpperCase() }
                                        })}
                                        className="font-mono font-bold text-slate-900 bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 -mx-1 outline-none flex-1"
                                      />
                                    </div>

                                    {companyProfile.bankDetails.upiId && (
                                      <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-500">
                                        <QrCode size={13} className="text-blue-600" />
                                        <span>UPI Settlement: <strong className="font-mono text-slate-800">{companyProfile.bankDetails.upiId}</strong></span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Right: Signatory */}
                                  <div className="text-right flex flex-col justify-between h-full pt-1">
                                    <div>
                                      <p className="font-bold text-[11px] uppercase text-slate-600">
                                        AUTHORISED SIGNATORY FOR
                                      </p>
                                      <input
                                        type="text"
                                        value={`For ${companyProfile.legalName}`}
                                        onChange={(e) => {
                                          const val = e.target.value.replace(/^For\s+/i, "");
                                          setCompanyProfile({ ...companyProfile, legalName: val });
                                        }}
                                        className="font-black uppercase text-xs text-slate-900 text-right w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded px-1 outline-none mt-0.5"
                                      />
                                    </div>

                                    <div className="pt-10">
                                      <div className="inline-block border-t border-slate-900 pt-1 min-w-[180px] text-center font-semibold text-xs text-slate-800">
                                        Authorized Signatory
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          // Section 6: Terms & Notes
                          if (sectionKey === "terms") {
                            return (
                              <div
                                key={sectionKey}
                                draggable
                                onDragStart={(e) => handleDragStartCanva(e, sectionKey)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDropCanva(e, sectionKey)}
                                onClick={() => setActiveCanvaBlock(sectionKey)}
                                className={`group relative p-2 rounded-lg transition-all ${
                                  isActive ? "ring-2 ring-indigo-500 bg-indigo-50/10" : "hover:ring-1 hover:ring-indigo-300/60"
                                }`}
                              >
                                <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-md shadow-lg select-none cursor-grab active:cursor-grabbing">
                                  <GripVertical size={11} className="text-slate-400" />
                                  <span className="font-semibold text-slate-200 mr-1">Terms & Notes</span>
                                  <button
                                    type="button"
                                    disabled={isFirst}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "up"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronUp size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isLast}
                                    onClick={(e) => { e.stopPropagation(); moveCanvaSection(sectionKey, "down"); }}
                                    className="p-0.5 hover:bg-slate-700 rounded disabled:opacity-30"
                                  >
                                    <ChevronDown size={12} />
                                  </button>
                                </div>

                                <div className="pt-3 border-t border-slate-300 grid grid-cols-2 gap-4 text-[11px] text-slate-600">
                                  <div>
                                    <p className="font-bold uppercase text-slate-800 text-[10px] mb-1">Customer Notes:</p>
                                    <textarea
                                      rows={2}
                                      value={invoiceNotes}
                                      onChange={(e) => setInvoiceNotes(e.target.value)}
                                      className="w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded p-1 outline-none text-slate-600 resize-none"
                                    />
                                  </div>
                                  <div>
                                    <p className="font-bold uppercase text-slate-800 text-[10px] mb-1">Terms & Conditions:</p>
                                    <textarea
                                      rows={2}
                                      value={invoiceTermsText}
                                      onChange={(e) => setInvoiceTermsText(e.target.value)}
                                      className="w-full bg-transparent hover:bg-blue-50/60 focus:bg-white rounded p-1 outline-none text-slate-600 resize-none"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          }

                          return null;
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Inline Creation for other subtabs (Quotes, Notes, Clients, Items) */}
            {salesSubTab === "quotes" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <FileEdit className="text-blue-600" size={18} />
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Create New Quotation / Estimate</h3>
                    <p className="text-xs text-slate-400">Issue B2B commercial estimates with standard terms</p>
                  </div>
                </div>
                <form onSubmit={handleCreateQuote} className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Client *</label>
                    <select
                      value={quoteClientId}
                      onChange={(e) => setQuoteClientId(Number(e.target.value))}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    >
                      {clients.length === 0 ? <option value={0}>General Customer</option> : clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Quote Description *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Annual IT Consulting & Maintenance"
                      value={quoteNotes}
                      onChange={(e) => setQuoteNotes(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Estimated Amount (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min={1}
                      required
                      placeholder="e.g. 25000"
                      value={inlineQuoteAmount}
                      onChange={(e) => setInlineQuoteAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Expiry / Valid Till</label>
                    <input
                      type="date"
                      value={quoteValidUntil}
                      onChange={(e) => setQuoteValidUntil(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <Plus size={14} /> Save Quotation
                    </button>
                  </div>
                </form>
              </div>
            )}

            {salesSubTab === "clients" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <Users className="text-blue-600" size={18} />
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Add New Client / Customer</h3>
                    <p className="text-xs text-slate-400">Save client GSTIN, State code and Billing Address for 1-click invoicing</p>
                  </div>
                </div>
                <form onSubmit={handleSaveClient} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Company / Client Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Horizon Infotech Ltd"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Client GSTIN</label>
                    <input
                      type="text"
                      placeholder="e.g. 29AAACH7409R1ZZ (Leave blank if URP)"
                      value={clientGstin}
                      onChange={(e) => setClientGstin(e.target.value.toUpperCase())}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 font-mono uppercase outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Place of Supply (State) *</label>
                    <select
                      value={clientPlaceOfSupply}
                      onChange={(e) => setClientPlaceOfSupply(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    >
                      {Object.entries(INDIAN_STATES).map(([code, name]) => (
                        <option key={code} value={name}>{code} - {name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <Plus size={14} /> Add Client
                    </button>
                  </div>
                </form>
              </div>
            )}

            {salesSubTab === "items" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <Package className="text-blue-600" size={18} />
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Add Item to Catalog</h3>
                    <p className="text-xs text-slate-400">Save products or service rates with statutory HSN/SAC codes from HSN_SAC (1).xlsx</p>
                  </div>
                </div>
                <form onSubmit={handleSaveItem} className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
                  <div className="relative">
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Item / Service Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. IT Consulting / Software"
                      value={itemName}
                      onChange={(e) => {
                        setItemName(e.target.value);
                        setCatalogHsnQuery(e.target.value);
                        setIsCatalogHsnOpen(true);
                      }}
                      onFocus={() => {
                        if (itemName) setIsCatalogHsnOpen(true);
                      }}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    />
                    {isCatalogHsnOpen && catalogHsnSuggestions.length > 0 && (
                      <div className="absolute left-0 top-full mt-1 w-80 sm:w-96 bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-800 rounded-xl shadow-2xl z-50 overflow-hidden text-xs">
                        <div className="p-2 bg-blue-50/90 dark:bg-blue-950/70 border-b border-blue-100 dark:border-blue-900/60 font-semibold text-[11px] text-blue-800 dark:text-blue-300 flex justify-between items-center">
                          <span>Suggested HSN/SAC Codes</span>
                          <span className="text-[10px] text-blue-600 dark:text-blue-400">Click to autofill code</span>
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                          {catalogHsnSuggestions.map((sug, sIdx) => (
                            <div
                              key={sIdx}
                              onMouseDown={() => {
                                setItemHsn(sug.code);
                                if (!itemName || itemName === catalogHsnQuery) {
                                  setItemName(sug.desc);
                                }
                                setIsCatalogHsnOpen(false);
                              }}
                              className="p-2.5 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 cursor-pointer transition-colors flex items-start gap-2.5 text-left"
                            >
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold flex-shrink-0 ${
                                sug.type === 'SAC' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                              }`}>
                                {sug.code}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-slate-900 dark:text-white truncate">{sug.desc}</p>
                                <p className="text-[10px] text-slate-400">{sug.type === 'SAC' ? 'Services Accounting Code (SAC)' : 'Goods HSN Code'}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">HSN / SAC Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 998311"
                      value={itemHsn}
                      onChange={(e) => setItemHsn(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Selling Price (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min={0}
                      required
                      placeholder="e.g. 15000"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">GST Rate *</label>
                    <select
                      value={itemGst}
                      onChange={(e) => setItemGst(Number(e.target.value))}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    >
                      <option value={0}>0% GST</option>
                      <option value={5}>5% GST</option>
                      <option value={12}>12% GST</option>
                      <option value={18}>18% GST</option>
                      <option value={28}>28% GST</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <Plus size={14} /> Add Item
                    </button>
                  </div>
                </form>
              </div>
            )}

            {salesSubTab === "notes" && (
              <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <Receipt className="text-blue-600" size={18} />
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">Issue Credit or Debit Note</h3>
                    <p className="text-xs text-slate-400">Post GST-compliant debit/credit adjustments against issued invoices</p>
                  </div>
                </div>
                <form onSubmit={handleSaveNote} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Note Type *</label>
                    <select
                      value={noteType}
                      onChange={(e) => setNoteType(e.target.value as any)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                    >
                      <option value="Credit Note">Credit Note (- Reduction)</option>
                      <option value="Debit Note">Debit Note (+ Addition)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Linked Invoice *</label>
                    {billingHistory.length > 0 ? (
                      <select
                        value={noteOrigInv || billingHistory[0]?.invoiceNumber || ""}
                        onChange={(e) => {
                          setNoteOrigInv(e.target.value);
                          const matched = billingHistory.find(b => b.invoiceNumber === e.target.value);
                          if (matched) {
                            setNoteInvoiceId(matched.id);
                            setNoteClientId(matched.clientId);
                          }
                        }}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none"
                      >
                        {billingHistory.map(b => (
                          <option key={b.id} value={b.invoiceNumber}>
                            {b.invoiceNumber} - {b.customer} (₹{Number(b.amount).toLocaleString('en-IN')})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        placeholder="e.g. INV/26-27/101"
                        value={noteOrigInv}
                        onChange={(e) => setNoteOrigInv(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none font-mono"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Adjustment Amount (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min={1}
                      required
                      placeholder="e.g. 5000"
                      value={noteAmount}
                      onChange={(e) => setNoteAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 outline-none font-semibold"
                    />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2 px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <Plus size={14} /> Issue Note
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (DATA TABLE DIRECTLY BELOW) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
                  {salesSubTab === "invoices" && "Invoice History & Saved Records"}
                  {salesSubTab === "quotes" && "Active Quotations & Estimates"}
                  {salesSubTab === "notes" && "Credit & Debit Notes Ledger"}
                  {salesSubTab === "clients" && "Client & Customer Directory"}
                  {salesSubTab === "items" && "Goods & Services Item Master"}
                </h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                  <div className="relative">
                    <button
                      onClick={() => setIsClientFilterOpen(!isClientFilterOpen)}
                      className={`p-2 border rounded-lg transition-colors shadow-xs flex items-center gap-1.5 text-xs cursor-pointer ${
                        clientTypeFilter !== "all"
                          ? "bg-blue-50 dark:bg-blue-950/40 border-blue-400 text-blue-600 dark:text-blue-400 font-semibold"
                          : "border-slate-200 dark:border-zinc-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800"
                      }`}
                      title="Filter Directory"
                    >
                      <SlidersHorizontal size={14} />
                      {clientTypeFilter !== "all" && (
                        <span className="capitalize text-[11px] font-bold">{clientTypeFilter}</span>
                      )}
                    </button>

                    {/* Filter Dropdown Popover */}
                    {isClientFilterOpen && (
                      <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl shadow-xl z-50 p-2 space-y-1 text-xs">
                        <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Filter Directory
                        </div>
                        {[
                          { id: "all", label: "All Records" },
                          { id: "b2b", label: "GST Registered (B2B)" },
                          { id: "consumer", label: "Consumers / Unregistered" },
                          { id: "intrastate", label: "Intra-State (Local)" },
                          { id: "interstate", label: "Inter-State (Outside)" },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setClientTypeFilter(opt.id as any);
                              setIsClientFilterOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer ${
                              clientTypeFilter === opt.id
                                ? "bg-blue-600 text-white font-semibold"
                                : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {clientTypeFilter === opt.id && <Check size={12} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment filter tabs (invoices only) */}
              {salesSubTab === "invoices" && (
                <div className="flex items-center gap-2 mb-3">
                  {[
                    { id: "all", label: "All" },
                    { id: "paid", label: "Full Payment Completed" },
                    { id: "credit", label: "Credit (Unpaid/Partial)" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setInvoicePaymentFilter(t.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        invoicePaymentFilter === t.id
                          ? "bg-[#003153] text-white"
                          : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Data Table */}
              <div className="overflow-x-auto">
                {salesSubTab === "invoices" && (
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                      <tr>
                        <th className="py-3 px-3">Invoice # :</th>
                        <th className="py-3 px-3">Party / Supply :</th>
                        <th className="py-3 px-3">Date / Terms :</th>
                        <th className="py-3 px-3">Status :</th>
                        <th className="py-3 px-3">Grand Total (₹) :</th>
                        <th className="py-3 px-3 text-right">Actions :</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                      {billingHistory.filter(i => {
                        const q = mainSearchQuery.toLowerCase();
                        if (!(i.customer + i.invoiceNumber).toLowerCase().includes(q)) return false;
                        if (invoicePaymentFilter === "paid") return i.status === "Paid";
                        if (invoicePaymentFilter === "credit") return i.status !== "Paid";
                        return true;
                      }).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            <FileText size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No invoices recorded yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to generate and issue your first GST tax invoice.</p>
                          </td>
                        </tr>
                      ) : billingHistory.filter(i => {
                        const q = mainSearchQuery.toLowerCase();
                        if (!(i.customer + i.invoiceNumber).toLowerCase().includes(q)) return false;
                        if (invoicePaymentFilter === "paid") return i.status === "Paid";
                        if (invoicePaymentFilter === "credit") return i.status !== "Paid";
                        return true;
                      }).map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                                <FileText size={14} />
                              </div>
                              <div>
                                <span className="font-semibold text-slate-900 dark:text-white block font-mono">{inv.invoiceNumber}</span>
                                <span className="text-[11px] text-slate-400 block">{inv.items?.length || 1} line item(s)</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-medium text-slate-900 dark:text-white block">{inv.customer}</span>
                            <span className="text-[11px] text-slate-400">{inv.placeOfSupply || "Intra-State"}</span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="text-slate-700 dark:text-zinc-300 block">{formatInvoiceDate(inv.invoiceDate || inv.date)}</span>
                            <span className="text-[11px] text-slate-400">{inv.paymentTerms || "Due on Receipt"}</span>
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <select
                                value={invoiceStatusEdits[inv.id] !== undefined ? invoiceStatusEdits[inv.id] : inv.status}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setInvoiceStatusEdits(prev => ({ ...prev, [inv.id]: val }));
                                }}
                                className={`text-[11px] font-semibold px-2 py-1 rounded-lg border outline-none cursor-pointer transition-all shadow-2xs ${
                                  (invoiceStatusEdits[inv.id] !== undefined ? invoiceStatusEdits[inv.id] : inv.status) === "Paid"
                                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
                                    : (invoiceStatusEdits[inv.id] !== undefined ? invoiceStatusEdits[inv.id] : inv.status) === "Partially Paid" || (invoiceStatusEdits[inv.id] !== undefined ? invoiceStatusEdits[inv.id] : inv.status) === "Partial"
                                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                                    : (invoiceStatusEdits[inv.id] !== undefined ? invoiceStatusEdits[inv.id] : inv.status) === "Overdue"
                                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700"
                                    : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700"
                                }`}
                              >
                                <option value="Paid">Paid</option>
                                <option value="Unpaid">Unpaid</option>
                                <option value="Partially Paid">Partially Paid</option>
                                <option value="Overdue">Overdue</option>
                                <option value="Draft">Draft</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>

                              {/* Save Button */}
                              <button
                                type="button"
                                onClick={() => handleSaveInvoiceStatus(inv.id)}
                                disabled={invoiceStatusEdits[inv.id] === undefined || invoiceStatusEdits[inv.id] === inv.status}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${
                                  invoiceStatusEdits[inv.id] !== undefined && invoiceStatusEdits[inv.id] !== inv.status
                                    ? "bg-[#003153] hover:bg-[#00223a] text-white shadow-xs cursor-pointer ring-1 ring-blue-400"
                                    : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-60"
                                }`}
                                title={invoiceStatusEdits[inv.id] !== undefined && invoiceStatusEdits[inv.id] !== inv.status ? "Click to save updated status" : "Select a new status to enable save"}
                              >
                                <Check size={11} strokeWidth={2.5} />
                                <span>Save</span>
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-slate-900 dark:text-white">
                            ₹{inv.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button onClick={() => handleMarkInvoicePaidQuick(inv.id, true)} title="Mark as Paid (Full Payment)" className="p-1.5 text-emerald-500 hover:text-emerald-700 rounded-lg hover:bg-emerald-50 transition-colors">
                                <Check size={13} strokeWidth={2.5} />
                              </button>
                              <button onClick={() => handleMarkInvoicePaidQuick(inv.id, false)} title="Mark as Unpaid (Credit)" className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 transition-colors">
                                <X size={13} strokeWidth={2.5} />
                              </button>
                              <button onClick={() => handlePreviewPdf(inv)} title="Preview Invoice" className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100 transition-colors">
                                <Eye size={13} />
                              </button>
                              <button onClick={() => handleDownloadPdf(inv)} title="Download PDF" className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors">
                                <Download size={13} />
                              </button>
                              <button onClick={() => handleDeleteInvoice(inv.id)} title="Delete" className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {salesSubTab === "quotes" && (
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-3">Quote # :</th>
                        <th className="py-3 px-3">Client :</th>
                        <th className="py-3 px-3">Valid Until :</th>
                        <th className="py-3 px-3">Amount (₹) :</th>
                        <th className="py-3 px-3">Status :</th>
                        <th className="py-3 px-3 text-right">Actions :</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-700">
                      {quotations.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            <FileEdit size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No quotations created yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to generate a client quotation.</p>
                          </td>
                        </tr>
                      ) : quotations.map((q) => (
                        <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900">{q.quoteNumber}</td>
                          <td className="py-3.5 px-3 font-medium text-slate-800">{q.clientName}</td>
                          <td className="py-3.5 px-3 text-slate-500">{q.validUntil}</td>
                          <td className="py-3.5 px-3 font-bold text-slate-900">₹{(Number(q.grandTotal ?? q.amount ?? 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <select
                                value={quoteStatusEdits[q.id] !== undefined ? quoteStatusEdits[q.id] : q.status}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setQuoteStatusEdits(prev => ({ ...prev, [q.id]: val }));
                                }}
                                className="text-[11px] font-semibold px-2 py-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 outline-none cursor-pointer shadow-2xs"
                              >
                                <option value="Draft">Draft</option>
                                <option value="Sent">Sent</option>
                                <option value="Accepted">Accepted</option>
                                <option value="Declined">Declined</option>
                                <option value="Invoiced">Invoiced</option>
                                <option value="Expired">Expired</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleSaveQuoteStatus(q.id)}
                                disabled={quoteStatusEdits[q.id] === undefined || quoteStatusEdits[q.id] === q.status}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${
                                  quoteStatusEdits[q.id] !== undefined && quoteStatusEdits[q.id] !== q.status
                                    ? "bg-[#003153] hover:bg-[#00223a] text-white shadow-xs cursor-pointer ring-1 ring-blue-400"
                                    : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed opacity-60"
                                }`}
                                title="Save updated status"
                              >
                                <Check size={11} strokeWidth={2.5} />
                                <span>Save</span>
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button onClick={() => handleConvertQuoteToInvoice(q)} className="text-xs text-blue-600 hover:underline font-semibold mr-2">Convert to Invoice</button>
                            <button onClick={() => handleDeleteQuote(q.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {salesSubTab === "notes" && (
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-3">Note # :</th>
                        <th className="py-3 px-3">Type :</th>
                        <th className="py-3 px-3">Linked Invoice :</th>
                        <th className="py-3 px-3">Date :</th>
                        <th className="py-3 px-3">Amount (₹) :</th>
                        <th className="py-3 px-3 text-right">Actions :</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-700">
                      {creditDebitNotes.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            <Receipt size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No credit or debit notes issued yet</p>
                          </td>
                        </tr>
                      ) : creditDebitNotes.map((n) => (
                        <tr key={n.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900">{n.noteNumber}</td>
                          <td className="py-3.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${n.type === 'Credit Note' ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700'}`}>
                              {n.type}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-mono text-slate-600">{n.originalInvoiceNumber}</td>
                          <td className="py-3.5 px-3 text-slate-500">{n.date}</td>
                          <td className="py-3.5 px-3 font-bold text-slate-900">₹{(Number(n.amount ?? n.grandTotal ?? 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="py-3.5 px-3 text-right">
                            <button onClick={() => handleDeleteNote(n.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {salesSubTab === "clients" && (
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-3">Client Name :</th>
                        <th className="py-3 px-3">GSTIN :</th>
                        <th className="py-3 px-3">Place of Supply :</th>
                        <th className="py-3 px-3 text-right">Actions :</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-700">
                      {clients.filter(c => {
                        const q = mainSearchQuery.toLowerCase();
                        const matchesSearch = (c.name + (c.gstin || "") + (c.placeOfSupply || "")).toLowerCase().includes(q);
                        if (!matchesSearch) return false;
                        if (clientTypeFilter === "b2b") return c.gstin && c.gstin !== "URP (Unregistered)" && c.gstin.length === 15;
                        if (clientTypeFilter === "consumer") return !c.gstin || c.gstin === "URP (Unregistered)" || c.gstin.length < 15;
                        if (clientTypeFilter === "intrastate") return (c.placeOfSupply || "").toLowerCase() === (companyProfile.state || "karnataka").toLowerCase();
                        if (clientTypeFilter === "interstate") return (c.placeOfSupply || "").toLowerCase() !== (companyProfile.state || "karnataka").toLowerCase();
                        return true;
                      }).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            <Users size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No clients found</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Add a client above or adjust the active filter.</p>
                          </td>
                        </tr>
                      ) : clients.filter(c => {
                        const q = mainSearchQuery.toLowerCase();
                        const matchesSearch = (c.name + (c.gstin || "") + (c.placeOfSupply || "")).toLowerCase().includes(q);
                        if (!matchesSearch) return false;
                        if (clientTypeFilter === "b2b") return c.gstin && c.gstin !== "URP (Unregistered)" && c.gstin.length === 15;
                        if (clientTypeFilter === "consumer") return !c.gstin || c.gstin === "URP (Unregistered)" || c.gstin.length < 15;
                        if (clientTypeFilter === "intrastate") return (c.placeOfSupply || "").toLowerCase() === (companyProfile.state || "karnataka").toLowerCase();
                        if (clientTypeFilter === "interstate") return (c.placeOfSupply || "").toLowerCase() !== (companyProfile.state || "karnataka").toLowerCase();
                        return true;
                      }).map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-3 font-bold text-slate-900">{c.name}</td>
                          <td className="py-3.5 px-3 font-mono text-blue-600">{c.gstin}</td>
                          <td className="py-3.5 px-3">{c.placeOfSupply}</td>
                          <td className="py-3.5 px-3 text-right">
                            <button onClick={() => handleDeleteClient(c.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg">
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {salesSubTab === "items" && (
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-3">Item Name :</th>
                        <th className="py-3 px-3">Type :</th>
                        <th className="py-3 px-3">HSN/SAC :</th>
                        <th className="py-3 px-3">GST Rate :</th>
                        <th className="py-3 px-3 text-right">Selling Price (₹) :</th>
                        <th className="py-3 px-3 text-right">Actions :</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 text-slate-700">
                      {itemsCatalog.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            <Package size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No items in catalog yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Add your products or services above.</p>
                          </td>
                        </tr>
                      ) : itemsCatalog.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-3 font-bold text-slate-900">{item.name}</td>
                          <td className="py-3.5 px-3">{item.type}</td>
                          <td className="py-3.5 px-3 font-mono">{item.hsnSac}</td>
                          <td className="py-3.5 px-3 font-bold text-blue-600">{item.gstRate}%</td>
                          <td className="py-3.5 px-3 text-right font-bold text-slate-900">₹{(Number(item.rate ?? item.sellingPrice ?? 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          <td className="py-3.5 px-3 text-right">
                            <button onClick={() => handleDeleteItem(item.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg">
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        );

      case "purchases":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Purchase Management & ITC</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Track vendor bills, purchase orders, and claim Input Tax Credit (ITC)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Total Purchases", `₹${totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+8.73%", `${purchases.length} total vendor bills`, ShoppingCart)}
              {renderKpiCard("GST Input Tax Credit", `₹${totalGstItc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+96.7%", "Eligible to offset outward tax liability", Sparkles)}
              {renderKpiCard("Pending Dues", `₹${purchases.filter(p=>p.status==="Pending").reduce((s,p)=>s+(p.amount||0),0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+12.3%", "Bills pending clearance", Clock)}
              {renderKpiCard("Active Vendors", new Set(purchases.map(p => p.vendor)).size || 1, "Monthly ITC", "Realized Input Tax", Building)}
            </div>

            {/* TOP CARD: INTERFACE OF THE OPERATION (RECORD PURCHASE BILL FORM) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                    <ShoppingBag size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Record Purchase Bill / Inward Supply</h2>
                    <p className="text-xs text-slate-400">Record vendor inward bills and claim Input Tax Credit (ITC) under GST Section 16</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSavePurchase} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Vendor / Supplier Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Hardware Ltd"
                      value={purchaseVendor}
                      onChange={(e) => setPurchaseVendor(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Vendor Bill / Invoice # *</label>
                    <input
                      type="text"
                      placeholder="e.g. PUR-2026-004"
                      value={purchaseBillNo}
                      onChange={(e) => setPurchaseBillNo(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Purchase Category</label>
                    <select
                      value={purchaseCategory}
                      onChange={(e) => setPurchaseCategory(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Hardware & Equipment">Hardware & Equipment</option>
                      <option value="Cloud & Servers">Cloud & Servers</option>
                      <option value="Office Supplies">Office Supplies</option>
                      <option value="Professional Fees">Professional Fees</option>
                      <option value="Raw Materials">Raw Materials</option>
                      <option value="Logistics & Shipping">Logistics & Shipping</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Bill Amount (Taxable) in ₹ *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 25000"
                      value={purchaseAmount}
                      onChange={(e) => {
                        const val = e.target.value ? parseFloat(e.target.value) : "";
                        setPurchaseAmount(val);
                        if (val && !purchaseGst) {
                          setPurchaseGst(Math.round(Number(val) * 0.18));
                        }
                      }}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500 font-semibold"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-slate-700 dark:text-zinc-300 font-semibold">GST Paid / ITC (₹)</label>
                      {purchaseAmount ? (
                        <button
                          type="button"
                          onClick={() => setPurchaseGst(Math.round(Number(purchaseAmount) * 0.18))}
                          className="text-[10px] text-emerald-600 hover:underline"
                        >
                          Auto 18%
                        </button>
                      ) : null}
                    </div>
                    <input
                      type="number"
                      placeholder="e.g. 4500"
                      value={purchaseGst}
                      onChange={(e) => setPurchaseGst(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Bill Date</label>
                    <input
                      type="date"
                      value={purchaseDate || new Date().toISOString().split("T")[0]}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Payment Status</label>
                    <select
                      value={purchaseStatus}
                      onChange={(e) => setPurchaseStatus(e.target.value as any)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ShoppingBag size={14} />
                    <span>Save Purchase Bill & Register ITC</span>
                  </button>
                </div>
              </form>
            </div>

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (INWARD BILLS & ITC REGISTER) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Vendor Inward Bills & ITC Register</h2>
                  <div className="flex gap-1">
                    {(["All", "Paid", "Pending"] as const).map(flt => (
                      <button
                        key={flt}
                        onClick={() => setPurchaseFilter(flt)}
                        className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                          purchaseFilter === flt
                            ? "bg-slate-900 text-white"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {flt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search bills..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Bill Number :</th>
                      <th className="py-3 px-3">Vendor Name :</th>
                      <th className="py-3 px-3">Category :</th>
                      <th className="py-3 px-3">Bill Date :</th>
                      <th className="py-3 px-3">Status :</th>
                      <th className="py-3 px-3">Taxable (₹) :</th>
                      <th className="py-3 px-3">GST ITC (₹) :</th>
                      <th className="py-3 px-3 text-right">Actions :</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {purchases.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-400">
                            <ShoppingBag size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No purchase bills recorded yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to record inward supplies & claim ITC.</p>
                          </td>
                        </tr>
                      ) : purchases
                      .filter(p => purchaseFilter === "All" || p.status === purchaseFilter)
                      .filter(p => (p.vendor + (p.billNumber || "")).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                      .map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900 dark:text-white">
                            {p.billNumber || `PUR-${p.id.toString().slice(-4)}`}
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-slate-800 dark:text-zinc-200">
                            {p.vendor}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {p.category}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {p.date}
                          </td>
                          <td className="py-3.5 px-3">
                            <button
                              onClick={() => handleTogglePurchaseStatus(p.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                                p.status === "Paid"
                                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                  : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {p.status}
                            </button>
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                            ₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                            ₹{Number(p.gstPaid || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              onClick={() => handleDeletePurchase(p.id)}
                              title="Delete Purchase Bill"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "expenses":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Business Expense Management</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Track deductible operating expenses, overhead costs, and category breakdowns</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Total Expenses", `₹${totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+8.73%", `${expenses.length} operating line items`, DollarSign)}
              {renderKpiCard("Active Categories", new Set(expenses.map(e => e.category)).size, "Cost centers", "Audited expense categories", Folder)}
              {renderKpiCard("Monthly Outflow", `₹${totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+12.3%", "Current month realized", Wallet)}
              {renderKpiCard("Tax Deductible", `₹${totalExpenses.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "Section 37", "Eligible business deductions", Shield)}
            </div>

            {/* TOP CARD: INTERFACE OF THE OPERATION (ADD BUSINESS EXPENSE FORM) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                    <DollarSign size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Add Business Expense</h2>
                    <p className="text-xs text-slate-400">Log operational expenditures, deductibles & petty cash outlays</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveExpense} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Expense Title / Purpose *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. AWS Cloud Infrastructure Hosting"
                      value={expenseTitle}
                      onChange={(e) => setExpenseTitle(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Category</label>
                    <select
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Software & Subscriptions">Software & Subscriptions</option>
                      <option value="Office Rent & Facilities">Office Rent & Facilities</option>
                      <option value="Travel & Commute">Travel & Commute</option>
                      <option value="Utilities & Internet">Utilities & Internet</option>
                      <option value="Professional Fees">Professional Fees</option>
                      <option value="Marketing & Advertising">Marketing & Advertising</option>
                      <option value="Office Supplies">Office Supplies</option>
                      <option value="Miscellaneous">Miscellaneous</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      placeholder="e.g. 18500"
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Payment Mode</label>
                    <select
                      value={expenseMode}
                      onChange={(e) => setExpenseMode(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                      <option value="Credit Card">Corporate Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Cash">Cash / Petty</option>
                    </select>
                  </div>
                </div>

                {/* Conditional Custom Category Input when "Others" is selected */}
                {expenseCategory === "Others" && (
                  <div className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-xl border border-blue-200 dark:border-blue-800">
                    <label className="block text-slate-800 dark:text-zinc-200 font-semibold mb-1 text-xs">
                      Specify Custom Category Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Server Maintenance, Machinery Repairs, Staff Welfare..."
                      value={customExpenseCategory}
                      onChange={(e) => setCustomExpenseCategory(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-blue-400 dark:border-blue-600 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <DollarSign size={14} />
                    <span>Record Business Expense</span>
                  </button>
                </div>
              </form>
            </div>

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (EXPENSE LEDGER) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Business Expense Ledger & History</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search expenses..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Expense Title :</th>
                      <th className="py-3 px-3">Category :</th>
                      <th className="py-3 px-3">Date :</th>
                      <th className="py-3 px-3">Payment Mode :</th>
                      <th className="py-3 px-3">Status :</th>
                      <th className="py-3 px-3">Amount (₹) :</th>
                      <th className="py-3 px-3 text-right">Actions :</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {expenses.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            <DollarSign size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No business expenses recorded yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to log operational expenditures.</p>
                          </td>
                        </tr>
                      ) : expenses
                      .filter(e => (e.title + e.category).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                      .map((exp) => (
                        <tr key={exp.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3 font-semibold text-slate-900 dark:text-white">
                            {exp.title}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {exp.category}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {exp.date}
                          </td>
                          <td className="py-3.5 px-3 font-medium text-slate-700 dark:text-zinc-300">
                            {exp.mode}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              Paid
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                            ₹{Number(exp.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              onClick={() => handleDeleteExpense(exp.id)}
                              title="Delete Expense"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "payments-tracker":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Payments & Cash Flow Tracker</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Real-time ledger of inbound client settlements, vendor payouts, and net operating liquidity</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Total Settlements", `₹${payments.reduce((s,p)=>s+(p.amount||0),0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+8.73%", `${payments.length} ledger entries`, Wallet)}
              {renderKpiCard("Inflows (Collections)", `₹${payments.filter(p=>p.type==="Inflow").reduce((s,p)=>s+(p.amount||0),0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+96.7%", "Client invoice clearances", ArrowDownLeft)}
              {renderKpiCard("Outflows (Disbursed)", `₹${payments.filter(p=>p.type==="Outflow").reduce((s,p)=>s+(p.amount||0),0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+12.3%", "Supplier & expense payments", ArrowUpRight)}
              {renderKpiCard("Pending Clearance", `₹${payments.filter(p=>p.status==="Pending").reduce((s,p)=>s+(p.amount||0),0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "Uncleared", "Cheque / NEFT in transit", Clock)}
            </div>

            {/* TOP CARD: INTERFACE OF THE OPERATION (RECORD TRANSACTION FORM) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
                    <Wallet size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Record Cash Flow & Payment Transaction</h2>
                    <p className="text-xs text-slate-400">Track real-time bank settlements, collections & payout disbursements</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSavePayment} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Transaction Type *</label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value as any)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Inflow">Inflow (+ Inward Collection/Income)</option>
                      <option value="Outflow">Outflow (- Disbursement/Expense)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Transaction Title / Description *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Client Invoice Settlement - Horizon Tech"
                      value={paymentTitle}
                      onChange={(e) => setPaymentTitle(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Counterparty (Customer / Vendor)</label>
                    <input
                      type="text"
                      placeholder="e.g. Horizon Infotech Ltd"
                      value={paymentParty}
                      onChange={(e) => setPaymentParty(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 50000"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-indigo-500 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="UPI">UPI</option>
                      <option value="NEFT/RTGS">NEFT / RTGS</option>
                      <option value="IMPS">IMPS</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Reference / UTR #</label>
                    <input
                      type="text"
                      placeholder="e.g. UTR829103982"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Status</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as any)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Cleared">Cleared</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Wallet size={14} />
                    <span>Record Settlement Entry</span>
                  </button>
                </div>
              </form>
            </div>

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (SETTLEMENT REGISTER) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Cash Flow Register & Settlement History</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search transactions..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Type :</th>
                      <th className="py-3 px-3">Transaction & Counterparty :</th>
                      <th className="py-3 px-3">Method & UTR :</th>
                      <th className="py-3 px-3">Date :</th>
                      <th className="py-3 px-3">Status :</th>
                      <th className="py-3 px-3">Amount (₹) :</th>
                      <th className="py-3 px-3 text-right">Actions :</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {payments.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            <Wallet size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No payment transactions recorded yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to record inward/outward liquidity.</p>
                          </td>
                        </tr>
                      ) : payments
                      .filter(p => (p.title + p.party + (p.ref || "")).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                      .map((pay) => (
                        <tr key={pay.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              pay.type === "Inflow"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200"
                                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200"
                            }`}>
                              {pay.type === "Inflow" ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                              {pay.type}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-semibold text-slate-900 dark:text-white block">{pay.title}</span>
                            <span className="text-[11px] text-slate-400">{pay.party}</span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-medium text-slate-700 dark:text-zinc-300 block">{pay.method}</span>
                            <span className="font-mono text-[11px] text-slate-400">{pay.ref}</span>
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {pay.date}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              pay.status === "Cleared"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}>
                              {pay.status}
                            </span>
                          </td>
                          <td className={`py-3.5 px-3 font-bold ${
                            pay.type === "Inflow" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                          }`}>
                            {pay.type === "Inflow" ? "+" : "-"}₹{Number(pay.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              onClick={() => handleDeletePayment(pay.id)}
                              title="Delete Transaction"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

          {/* CREDIT LEDGER: who has taken how much credit */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Credit Ledger (Outstanding by Customer)</h2>
              <span className="text-[11px] text-slate-400">Unpaid invoice balances</span>
            </div>
            {(() => {
              const ledger = Object.values(
                billingHistory.reduce((acc: any, inv: any) => {
                  const bal = Number(inv.balanceDue) || 0;
                  if (bal <= 0) return acc;
                  const key = inv.customerId ? `cust-${inv.customerId}` : (inv.customer || "Unknown");
                  if (!acc[key]) acc[key] = { key, customer: inv.customer || "Unknown", customerId: inv.customerId, invoices: 0, total: 0, paid: 0, balance: 0 };
                  acc[key].invoices += 1;
                  acc[key].total += Number(inv.amount) || 0;
                  acc[key].paid += Number(inv.amountPaid) || 0;
                  acc[key].balance += bal;
                  return acc;
                }, {} as any)
              ).sort((a: any, b: any) => b.balance - a.balance);
              const totalCredit = ledger.reduce((s: number, r: any) => s + r.balance, 0);
              if (ledger.length === 0) {
                return (
                  <p className="text-xs text-slate-400 py-6 text-center">No outstanding credit. All invoices are paid.</p>
                );
              }
              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase">Total Credit Outstanding</p>
                      <p className="text-lg font-bold text-amber-800 dark:text-amber-200">₹{totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-3">
                      <p className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300 uppercase">Customers with Credit</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white">{ledger.length}</p>
                    </div>
                    <div className="bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-3">
                      <p className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300 uppercase">Unpaid Invoices</p>
                      <p className="text-lg font-bold text-slate-900 dark:text-white">{ledger.reduce((s: number, r: any) => s + r.invoices, 0)}</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                        <tr>
                          <th className="py-2 px-3">Customer</th>
                          <th className="py-2 px-3">Invoices</th>
                          <th className="py-2 px-3">Total Billed</th>
                          <th className="py-2 px-3">Paid</th>
                          <th className="py-2 px-3">Credit Taken (Due)</th>
                          <th className="py-2 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                        {ledger.map((row: any) => (
                          <tr key={row.key} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                            <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{row.customer}</td>
                            <td className="py-2.5 px-3">{row.invoices}</td>
                            <td className="py-2.5 px-3">₹{row.total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td className="py-2.5 px-3 text-emerald-600">₹{row.paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td className="py-2.5 px-3 font-bold text-rose-600">₹{row.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td className="py-2.5 px-3 text-right">
                              <button onClick={() => handleCollectCustomerPayment(row.customer)} className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer">Collect</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
          </div>
        );

      case "credit-ledger":
        return (() => {
          const ledgerCustomers = (() => {
            const map: Record<string, { key: string; customer: string; customerId?: number; phone?: string; village?: string; invoices: any[]; payments: any[] }> = {};
            const ensure = (name: string, customerId?: number) => {
              const key = customerId ? `cust-${customerId}` : `name-${name}`;
              if (!map[key]) {
                const c = customers.find(x => x.id === customerId) || customers.find(x => x.name === name);
                map[key] = { key, customer: name, customerId, phone: c?.phone, village: c?.village, invoices: [], payments: [] };
              }
              return map[key];
            };
            billingHistory.forEach(inv => {
              const name = inv.customer || "Unknown";
              const rec = ensure(name, inv.customerId);
              rec.invoices.push(inv);
            });
            payments.forEach(p => {
              if (p.type !== "Inflow") return;
              const name = p.party || "";
              if (!name) return;
              // only customers that have invoices or are in customers list
              const exists = customers.some(c => c.name === name) || billingHistory.some(i => i.customer === name);
              if (!exists) return;
              const rec = ensure(name, customers.find(c => c.name === name)?.id);
              rec.payments.push(p);
            });
            return Object.values(map).sort((a, b) => {
              const oa = a.invoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
              const ob = b.invoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0);
              return ob - oa;
            });
          })();

          const totalOutstanding = ledgerCustomers.reduce((s, c) => s + c.invoices.reduce((ss, i) => ss + (Number(i.balanceDue) || 0), 0), 0);
          const totalBilled = ledgerCustomers.reduce((s, c) => s + c.invoices.reduce((ss, i) => ss + (Number(i.amount) || 0), 0), 0);
          const totalCollected = ledgerCustomers.reduce((s, c) => s + c.invoices.reduce((ss, i) => ss + (Number(i.amountPaid) || 0), 0), 0);
          const totalCustomers = ledgerCustomers.length;

          const barData = ledgerCustomers.slice(0, 8).map(c => ({
            name: c.customer.length > 12 ? c.customer.slice(0, 12) + "…" : c.customer,
            outstanding: c.invoices.reduce((s, i) => s + (Number(i.balanceDue) || 0), 0)
          }));

          const monthlyData = (() => {
            const months: { key: string; name: string }[] = [];
            const now = new Date();
            for (let i = 5; i >= 0; i--) {
              const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
              months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, name: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()] });
            }
            return months.map(m => {
              const credit = billingHistory.filter(inv => (inv.invoiceDate || inv.date || "").startsWith(m.key)).reduce((s, inv) => s + (Number(inv.amount) || 0) - (Number(inv.amountPaid) || 0) + (Number(inv.amountPaid) || 0) ? 0 : 0, 0);
              // simpler: credit taken = amount - amountPaid at invoice time (approximated by balanceDue + collected payments). Use balanceDue for outstanding.
              const taken = billingHistory.filter(inv => (inv.invoiceDate || inv.date || "").startsWith(m.key)).reduce((s, inv) => s + (Number(inv.amount) || 0), 0);
              const collected = payments.filter(p => p.type === "Inflow" && (p.date || "").startsWith(m.key)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
              return { name: m.name, Billed: taken, Collected: collected };
            });
          })();

          return (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Credit Ledger</h1>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Who has taken credit, how much, down payments, and outstanding balances</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl p-4">
                  <p className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 uppercase">Total Outstanding</p>
                  <p className="text-2xl font-bold text-rose-800 dark:text-rose-200">₹{totalOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl p-4">
                  <p className="text-[10px] font-semibold text-slate-600 dark:text-zinc-300 uppercase">Customers with Credit</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{totalCustomers}</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4">
                  <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase">Total Collected</p>
                  <p className="text-2xl font-bold text-emerald-800 dark:text-emerald-200">₹{totalCollected.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
                  <p className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 uppercase">Total Billed</p>
                  <p className="text-2xl font-bold text-blue-800 dark:text-blue-200">₹{totalBilled.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Outstanding by Customer</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={90} />
                        <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString('en-IN')}`} />
                        <Bar dataKey="outstanding" fill="#ef4444" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Billed vs Collected (Last 6 Months)</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString('en-IN')}`} />
                        <Legend />
                        <Bar dataKey="Billed" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {ledgerCustomers.length === 0 && (
                  <p className="text-xs text-slate-400 py-6 text-center">No customers with credit yet.</p>
                )}
                {ledgerCustomers.map(c => {
                  const custOutstanding = c.invoices.reduce((s: number, i: any) => s + (Number(i.balanceDue) || 0), 0);
                  const paymentRows = (c.payments || []).filter((p: any) => (Number(p.amount) || 0) > 0);
                  // build table rows: credit rows from invoices, then payment rows
                  const rows: any[] = [];
                  c.invoices.forEach((inv: any) => {
                    rows.push({ type: "Credit", invoice: inv });
                  });
                  paymentRows.forEach((p: any) => {
                    rows.push({ type: "Payment", payment: p });
                  });
                  // sort by date
                  rows.sort((a, b) => {
                    const da = a.type === "Credit" ? (a.invoice.invoiceDate || a.invoice.date || "") : (a.payment.date || "");
                    const db = b.type === "Credit" ? (b.invoice.invoiceDate || b.invoice.date || "") : (b.payment.date || "");
                    return new Date(da).getTime() - new Date(db).getTime();
                  });
                  const inputVal = collectAmountByCustomer[c.customer] || "";
                  return (
                    <div key={c.key} className="bg-white dark:bg-zinc-900 rounded-xl border border-rose-200/60 dark:border-rose-900/40 shadow-xs overflow-hidden">
                      {/* Header */}
                      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-zinc-800 cursor-pointer" onClick={() => setExpandedCreditLedgerCustomer(expandedCreditLedgerCustomer === c.key ? null : c.key)}>
                        <div className="flex items-center gap-3">
                          <ChevronDown size={16} className={`text-slate-400 transition-transform ${expandedCreditLedgerCustomer === c.key ? "rotate-180" : ""}`} />
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{c.customer}</p>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400">{c.phone || "-"}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-base font-bold text-rose-600">₹{custOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">Outstanding</span>
                        </div>
                      </div>
                      {expandedCreditLedgerCustomer === c.key && (
                        <>
                      {/* Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-800/40">
                            <tr>
                              <th className="py-2 px-3">Invoice #</th>
                              <th className="py-2 px-3">Date</th>
                              <th className="py-2 px-3">Bill Total</th>
                              <th className="py-2 px-3">Down Payment</th>
                              <th className="py-2 px-3">Credit Taken</th>
                              <th className="py-2 px-3">Sale Outstanding</th>
                              <th className="py-2 px-3">Type</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                            {rows.map((r, idx) => {
                              if (r.type === "Credit") {
                                const inv = r.invoice;
                                const billTotal = Number(inv.amount) || 0;
                                const down = Number(inv.amountPaid) || 0;
                                const credit = Number(inv.balanceDue) || 0;
                                return (
                                  <tr key={`c-${inv.id}-${idx}`} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                                    <td className="py-2.5 px-3 text-blue-600 underline font-medium">{inv.invoiceNumber || "-"}</td>
                                    <td className="py-2.5 px-3">{formatInvoiceDate(inv.invoiceDate || inv.date)}</td>
                                    <td className="py-2.5 px-3">₹{billTotal.toLocaleString('en-IN')}</td>
                                    <td className="py-2.5 px-3 text-emerald-600">₹{down.toLocaleString('en-IN')}</td>
                                    <td className="py-2.5 px-3">₹{credit.toLocaleString('en-IN')}</td>
                                    <td className="py-2.5 px-3 font-bold text-rose-600">₹{credit.toLocaleString('en-IN')}</td>
                                    <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">Credit</span></td>
                                  </tr>
                                );
                              }
                              const p = r.payment;
                              const amt = Number(p.amount) || 0;
                              return (
                                <tr key={`p-${p.id}-${idx}`} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40">
                                  <td className="py-2.5 px-3 text-slate-400">_</td>
                                  <td className="py-2.5 px-3">{formatInvoiceDate(p.date)}</td>
                                  <td className="py-2.5 px-3 text-slate-400">—</td>
                                  <td className="py-2.5 px-3 text-slate-400">—</td>
                                  <td className="py-2.5 px-3 text-emerald-600">₹{-amt}</td>
                                  <td className="py-2.5 px-3 font-bold text-emerald-600">₹{-amt} Paid</td>
                                  <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">Payment</span></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="flex items-center justify-end px-4 py-2 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-800/40">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Current Outstanding Balance: <span className="text-rose-600 font-bold">₹{custOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></span>
                      </div>
                      {/* Collect Payment section */}
                      <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border-t border-emerald-200 dark:border-emerald-900/40 px-4 py-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-emerald-600 font-bold">₹</span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">Collect Payment</span>
                          </div>
                          <span className="text-[11px] font-semibold text-rose-600">Outstanding: ₹{custOutstanding.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 font-bold text-xs">₹</span>
                            <input
                              type="number"
                              placeholder={`Max ₹${custOutstanding.toFixed(0)}`}
                              value={inputVal}
                              onChange={(e) => setCollectAmountByCustomer(prev => ({ ...prev, [c.customer]: e.target.value }))}
                              className="w-full bg-white dark:bg-zinc-800 border border-emerald-300 dark:border-emerald-700 rounded-lg pl-7 pr-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-emerald-500"
                            />
                          </div>
                          <button
                            onClick={() => handleCollectCustomerPaymentAmount(c.customer, inputVal || String(custOutstanding))}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-xs cursor-pointer"
                          >
                            Collect Payment
                          </button>
                        </div>
                      </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()

      case "compliance-tracker":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Compliance Tracker</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Track all statutory compliance tasks and deadlines updated live by your tax administrator</p>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold">
                <CheckCircle size={14} />
                <span>Admin Verified</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Active Compliances", complianceTasks.length, "+8.73%", "Statutory deadlines active", FileText)}
              {renderKpiCard("Verified Filings", "1", "+96.7%", "Approved by MCA & GSTN", CheckCircle2)}
              {renderKpiCard("Ongoing Cycles", "2", "+12.3%", "In-progress monthly returns", RefreshCw)}
              {renderKpiCard("Next Filing Due", getNextFilingLabel(), "Statutory", "GSTR-1 & GSTR-3B deadline", Calendar)}
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Statutory Deadlines & Filing Tasks</h2>
                <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-500 dark:text-zinc-400">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Completed</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Missed</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Ongoing</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search tasks..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3 sticky left-0 bg-white dark:bg-zinc-900 z-10">Compliance Title</th>
                      {MONTH_NAMES.map((m) => (
                        <th key={m} className="py-3 px-1 text-center w-9">{m}</th>
                      ))}
                      <th className="py-3 px-3 text-center">Current Month ({new Date().toLocaleString('default', { month: 'long' })})</th>
                      <th className="py-3 px-3">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {complianceTasks.filter(t => t.title.toLowerCase().includes(mainSearchQuery.toLowerCase())).map((task) => {
                      const curMonthIdx = new Date().getMonth();
                      const monthBox = (idx: number, small = false) => {
                        const v = task.months?.[idx];
                        const cls = v === "done"
                          ? "bg-emerald-500 border-emerald-600"
                          : v === "pending"
                          ? "bg-rose-500 border-rose-600"
                          : "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700";
                        return (
                          <div
                            title={`${MONTH_NAMES[idx]}: ${v === "done" ? "completed" : v === "pending" ? "missed" : "not entered"}`}
                            className={`${small ? "w-6 h-6" : "w-7 h-7"} rounded-md border ${cls}`}
                          />
                        );
                      };
                      return (
                        <tr key={task.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3 sticky left-0 bg-white dark:bg-zinc-900 z-10">
                            <span className="font-semibold text-slate-900 dark:text-white block">{task.title}</span>
                          </td>
                          {Array.from({ length: 12 }, (_, i) => (
                            <td key={i} className="py-3.5 px-1 text-center">
                              {monthBox(i, true)}
                            </td>
                          ))}
                          <td className="py-3.5 px-3 text-center">
                            <div
                              title={`${MONTH_NAMES[curMonthIdx]}: ${task.months?.[curMonthIdx] || "ongoing"}`}
                              className={`min-w-[72px] px-2 py-1 rounded-md border text-[10px] font-bold inline-block ${
                                task.months?.[curMonthIdx] === "done"
                                  ? "bg-emerald-500 border-emerald-600 text-white"
                                  : task.months?.[curMonthIdx] === "pending"
                                  ? "bg-rose-500 border-rose-600 text-white"
                                  : "bg-amber-400 border-amber-500 text-amber-950"
                              }`}
                            >
                              {task.months?.[curMonthIdx] === "done"
                                ? "Completed"
                                : task.months?.[curMonthIdx] === "pending"
                                ? "Missed"
                                : "Ongoing"}
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="text-emerald-600 font-semibold flex items-center gap-1 text-[11px]">
                              <CheckCircle2 size={13} /> {task.verifiedBy || "CA / Tax Admin"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "payroll":
      case "payrolls":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Payroll & Workforce Directory</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Manage employee compensation, statutory deductions (PF/TDS), and monthly salary disbursements</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEmpOpen(v => !v)}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-lg shadow-xs transition-all cursor-pointer self-start sm:self-auto"
              >
                <Users size={14} />
                <span>{isAddEmpOpen ? "Close Form" : "Add Employee"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Total Monthly Payroll", `₹${totalMonthlyPayroll.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "+8.73%", "Gross monthly salary", Users)}
              {renderKpiCard("Active Employees", employees.length, "Full-time", "Enrolled team roster", Briefcase)}
              {renderKpiCard("Pending Disbursals", `₹${totalPendingSalaries.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, "Pending clearance", "To be credited", Clock)}
              {renderKpiCard("Avg Employee Pay", `₹${employees.length ? (totalMonthlyPayroll / employees.length).toFixed(2) : '0.00'}`, "Per member", "Median compensation", Sparkles)}
            </div>

            {/* TOP CARD: ADD EMPLOYEE FORM (SHOWN WHEN THE ADD EMPLOYEE BUTTON IS CLICKED) */}
            {isAddEmpOpen && (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                    <Users size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Add Employee & Setup Salary Structure</h2>
                    <p className="text-xs text-slate-400">Enroll workforce members, configure monthly compensation and net payout</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveEmployee} className="space-y-5 text-xs">
                {/* SUB DIV 1: EMPLOYEE DETAILS */}
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Employee Details</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Employee ID</label>
                      <input
                        type="text"
                        placeholder="e.g. EMP-001"
                        value={empId}
                        onChange={(e) => setEmpId(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Employee Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rohit Verma"
                        value={empName}
                        onChange={(e) => setEmpName(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Designation / Role *</label>
                      <input
                        type="text"
                        placeholder="e.g. Senior Accounts Manager"
                        value={empRole}
                        onChange={(e) => setEmpRole(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Department</label>
                      <input
                        type="text"
                        placeholder="e.g. Accounts"
                        value={empDepartment}
                        onChange={(e) => setEmpDepartment(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Joining Date</label>
                      <input
                        type="date"
                        value={empJoiningDate}
                        onChange={(e) => setEmpJoiningDate(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Salary Status</label>
                      <select
                        value={empStatus}
                        onChange={(e) => setEmpStatus(e.target.value as any)}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* SUB DIV 2: SALARY STRUCTURE */}
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 p-4 space-y-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Employee Salary</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Basic Salary (₹) *</label>
                      <input
                        type="number"
                        required
                        placeholder="e.g. 45000"
                        value={empBasic}
                        onChange={(e) => setEmpBasic(e.target.value ? parseFloat(e.target.value) : "")}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500 font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">HRA & Allowances (₹)</label>
                      <input
                        type="number"
                        placeholder="e.g. 15000"
                        value={empHra}
                        onChange={(e) => setEmpHra(e.target.value ? parseFloat(e.target.value) : "")}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Deductions (PF, TDS, PT) (₹)</label>
                      <input
                        type="number"
                        placeholder="e.g. 5000"
                        value={empDeductions}
                        onChange={(e) => setEmpDeductions(e.target.value ? parseFloat(e.target.value) : "")}
                        className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 dark:border-zinc-700 p-3">
                    <label className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={empPfEsi}
                        onChange={(e) => setEmpPfEsi(e.target.checked)}
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                      />
                      <span>PF & ESI</span>
                    </label>
                    {empPfEsi && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">PF/UAN Number</label>
                          <input
                            type="text"
                            placeholder="e.g. 101234567890"
                            value={empPfUan}
                            onChange={(e) => setEmpPfUan(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">ESI/IP Number</label>
                          <input
                            type="text"
                            placeholder="e.g. 3100012345"
                            value={empEsiIp}
                            onChange={(e) => setEmpEsiIp(e.target.value)}
                            className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Salary summary: column wise with dotted separators */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-dotted border-slate-300 dark:border-zinc-600 bg-slate-50/70 dark:bg-zinc-800/40 overflow-hidden">
                    {[
                      { label: "Base Salary", value: Number(empBasic || 0), cls: "text-slate-900 dark:text-white" },
                      { label: "Gross Salary", value: Number(empBasic || 0) + Number(empHra || 0), cls: "text-slate-900 dark:text-white" },
                      { label: "Deductions", value: Number(empDeductions || 0), cls: "text-rose-600 dark:text-rose-400" },
                      { label: "Net Salary", value: Math.max(0, Number(empBasic || 0) + Number(empHra || 0) - Number(empDeductions || 0)), cls: "text-blue-600 dark:text-blue-400" }
                    ].map((item, idx) => (
                      <div
                        key={item.label}
                        className={`p-3 ${idx > 0 ? "sm:border-l sm:border-dotted sm:border-slate-300 dark:sm:border-zinc-600" : ""} ${idx >= 2 ? "border-t sm:border-t-0 border-dotted border-slate-300 dark:border-zinc-600" : ""}`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">{item.label}</p>
                        <p className={`mt-1 text-sm font-extrabold ${item.cls}`}>
                          ₹{item.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddEmpOpen(false)}
                    className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-700 font-semibold text-xs px-5 py-2.5 rounded-lg transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Users size={14} />
                    <span>Enroll Employee & Save Payroll</span>
                  </button>
                </div>
              </form>
            </div>
            )}

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (EMPLOYEE DIRECTORY & SALARY REGISTER) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Employee Directory & Salary Register</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search employees..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Employee ID :</th>
                      <th className="py-3 px-3">Employee Name :</th>
                      <th className="py-3 px-3">Role / Designation :</th>
                      <th className="py-3 px-3">Department :</th>
                      <th className="py-3 px-3">Joining Date :</th>
                      <th className="py-3 px-3">Basic (₹) :</th>
                      <th className="py-3 px-3">HRA (₹) :</th>
                      <th className="py-3 px-3">Deductions (₹) :</th>
                      <th className="py-3 px-3">Net Salary (₹) :</th>
                      <th className="py-3 px-3">Status :</th>
                      <th className="py-3 px-3 text-right">Actions :</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {employees.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="py-8 text-center text-slate-400">
                            <Users size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No employees enrolled in payroll yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Click Add Employee to add staff and setup compensation.</p>
                          </td>
                        </tr>
                      ) : employees
                      .filter(e => (e.name + (e.role || "") + (e.department || "") + (e.employeeId || "")).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                      .map((emp) => (
                        <tr key={emp.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {emp.employeeId || "—"}
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-slate-900 dark:text-white">
                            <div>{emp.name}</div>
                            {emp.staffStatus && (
                              <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                    emp.staffStatus === "approved"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                                      : emp.staffStatus === "pending"
                                      ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300"
                                      : "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300"
                                  }`}
                                >
                                  App: {emp.staffStatus === "approved" ? "Active" : emp.staffStatus}
                                </span>
                                {emp.staffUsername && (
                                  <span className="text-[10px] font-normal text-slate-400">
                                    @{emp.staffUsername}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {emp.role}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {emp.department || "—"}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {emp.joiningDate || "—"}
                          </td>
                          <td className="py-3.5 px-3">
                            ₹{Number(emp.basic || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3">
                            ₹{Number(emp.hra || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 text-rose-600">
                            ₹{Number(emp.deductions || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                            ₹{Number(emp.netSalary || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-3">
                            <button
                              onClick={() => handleToggleEmpStatus(emp.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                                emp.status === "Paid"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {emp.status}
                            </button>
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              onClick={() => handleDeleteEmployee(emp.id)}
                              title="Delete Employee"
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "documents":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Documents & Statutory Vault</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Secure cloud repository for verified GST returns, ROC filings, trade licenses & KYC files</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Stored Records", documents.length, "+8.73%", "Verified statutory records", Folder)}
              {renderKpiCard("Verified Compliances", documents.filter(d=>d.verified).length, "+96.7%", "CA & tax administrator certified", CheckCircle2)}
              {renderKpiCard("Categories", new Set(documents.map(d=>d.category)).size || 1, "+12.3%", "Filing & regulatory folders", Layers)}
              {renderKpiCard("Next Filing Period", getNextFilingLabel(), "Statutory", "Monthly GST returns due", Calendar)}
            </div>

            {/* TOP CARD: INTERFACE OF THE OPERATION (STORE DOCUMENT FORM) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                    <Folder size={16} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Store Statutory Record & Compliance Document</h2>
                    <p className="text-xs text-slate-400">Upload & archive GST returns, ROC filings, audit reports, licenses & KYC</p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveDoc} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Document Title / Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. GSTR-3B Acknowledgement Oct 2026"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Category</label>
                    <select
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white outline-none"
                    >
                      <option value="Tax Filings">Tax Filings (GST, TDS, ITR)</option>
                      <option value="Registrations">Registrations (COI, PAN, MSME)</option>
                      <option value="Legal & Licenses">Legal & Licenses (FSSAI, Trade, TM)</option>
                      <option value="Financial Statements">Financial Statements & Balance Sheet</option>
                      <option value="Audit Reports">Audit Reports</option>
                      <option value="Invoices & Vouchers">Invoices & Vouchers</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 dark:text-zinc-300 font-semibold mb-1">Select File (PDF, DOCX, PNG, JPG)</label>
                    <input
                      type="file"
                      className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs px-6 py-2.5 rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Upload size={14} />
                    <span>Upload & Store in Vault</span>
                  </button>
                </div>
              </form>
            </div>

            {/* BOTTOM CARD: HISTORY AND SAVED DATA TRACK (DOCUMENT VAULT & RECORDS) */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Statutory Document Vault & Records</h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search documents..."
                      value={mainSearchQuery}
                      onChange={(e) => setMainSearchQuery(e.target.value)}
                      className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-400 w-52 outline-none shadow-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800">
                    <tr>
                      <th className="py-3 px-3">Document Title :</th>
                      <th className="py-3 px-3">Category :</th>
                      <th className="py-3 px-3">Upload Date :</th>
                      <th className="py-3 px-3">File Size :</th>
                      <th className="py-3 px-3">Verification :</th>
                      <th className="py-3 px-3 text-right">Actions :</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-zinc-800/60 text-slate-700 dark:text-zinc-300">
                    {documents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-400">
                            <Folder size={24} className="mx-auto mb-1 text-slate-300 dark:text-zinc-600" />
                            <p className="font-semibold text-slate-700 dark:text-zinc-300">No statutory documents stored yet</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Use the form above to archive compliance records & KYC.</p>
                          </td>
                        </tr>
                      ) : documents
                      .filter(d => (d.name + d.category).toLowerCase().includes(mainSearchQuery.toLowerCase()))
                      .map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <FileCheck2 size={16} className="text-blue-600 flex-shrink-0" />
                              <span className="font-semibold text-slate-900 dark:text-white">{doc.name}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {doc.category}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 dark:text-zinc-400">
                            {doc.date}
                          </td>
                          <td className="py-3.5 px-3 font-mono text-slate-600">
                            {doc.size}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                              <CheckCircle2 size={13} /> Verified
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => alert(`Downloading ${doc.name}...`)}
                                title="Download"
                                className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                              >
                                <Download size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteDoc(doc.id)}
                                title="Delete"
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );

      case "reports":
        return (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">Reports & Financial Statements</h1>
                <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Executive statements, GSTR-1/3B tax liability summaries, and operational profit & loss snapshots</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  onClick={() =>
                    downloadCompiledBooksCsv({
                      companyName: companyProfile?.companyName || username,
                      invoices: billingHistory,
                      purchases,
                      expenses,
                      payments,
                    })
                  }
                  className="bg-[#5D4373] hover:bg-[#4B355F] text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 uppercase tracking-wide transition-all cursor-pointer"
                  title="Download compiled Sales, Purchases, Expenses, and Payments report (Excel / CSV)"
                >
                  <Download size={14} />
                  <span>Export Compiled CSV</span>
                </button>
                <button
                  onClick={handleTopPrimaryAction}
                  className="bg-black hover:bg-zinc-800 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 uppercase tracking-wide transition-all cursor-pointer"
                >
                  <Printer size={14} />
                  <span>+ PRINT REPORT</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {renderKpiCard("Gross Revenue", `₹${totalSales.toFixed(2)}`, "+8.73%", "Sales billing revenue", TrendingUp)}
              {renderKpiCard("Total Purchases", `₹${totalPurchases.toFixed(2)}`, "+96.7%", "Inward procurement expense", ShoppingBag)}
              {renderKpiCard("Operating Overheads", `₹${totalExpenses.toFixed(2)}`, "+12.3%", "Facilities, tools & payroll", DollarSign)}
              {renderKpiCard("Net Operating Profit", `₹${operatingProfit.toFixed(2)}`, "EBITDA", "Net calculated profitability", BarChart3)}
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100/90 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">Executive Statements & Tax Liability Snapshot</h2>
                <span className="text-xs text-gray-400 font-mono">FY 2026-27</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="p-4 bg-gray-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase">GST Output Liability</span>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">₹{totalGstOutput.toFixed(2)}</p>
                  <p className="text-[11px] text-gray-400">Total forward tax collected on sales</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase">Input Tax Credit (ITC)</span>
                  <p className="text-xl font-bold text-emerald-600">₹{totalGstItc.toFixed(2)}</p>
                  <p className="text-[11px] text-gray-400">Total inward GST credit available</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-zinc-800/60 rounded-xl space-y-2">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase">Net GST Payable</span>
                  <p className="text-xl font-bold text-blue-600">₹{netGstPayable.toFixed(2)}</p>
                  <p className="text-[11px] text-gray-400">Cash ledger liability to offset</p>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100/90 dark:border-zinc-800 shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">Compiled Periodical Books Report</h2>
                  <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                    Sales, Purchases, Expenses, and Payments compiled into a single Excel-ready CSV file
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCompiledBooksCsv({
                      companyName: companyProfile?.companyName || username,
                      invoices: billingHistory,
                      purchases,
                      expenses,
                      payments,
                    })
                  }
                  className="bg-[#5D4373] hover:bg-[#4B355F] text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs flex items-center gap-2 transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <Download size={14} />
                  <span>Download Excel / CSV</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Sales</span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{billingHistory.length} invoices</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Purchases</span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{purchases.length} bills</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Expenses</span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{expenses.length} entries</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-100 dark:border-zinc-700/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Payments</span>
                  <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{payments.length} transactions</p>
                </div>
              </div>
            </div>
          </div>
        );

      case "company-profile":
        return (
          <div className="space-y-6 max-w-4xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Company Profile</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Manage your legal entity, Indian GSTIN, PAN, bank settlement & invoice numbering</p>
              </div>
              <button
                onClick={() => {
                  saveAllData({ companyProfile });
                  alert("Company profile updated and saved successfully!");
                }}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Check size={14} />
                <span>Save Profile</span>
              </button>
            </div>

            {/* Profile Form Card */}
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-6">
              {/* Entity Identity */}
              <div>
                              {/* Company Logo Upload & Brand Identity */}
              <div className="p-4 bg-slate-50 dark:bg-zinc-800/40 rounded-xl border border-slate-200/80 dark:border-zinc-700/60 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 flex items-center justify-center overflow-hidden p-1 shadow-xs">
                    {companyProfile.logo ? (
                      <img src={companyProfile.logo} alt="Company Logo" className="w-full h-full object-contain" />
                    ) : (
                      <Building2 className="text-slate-400 dark:text-zinc-500" size={32} />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">Official Company Logo</h4>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      Uploaded logo prints on all GST Tax Invoices, Quotations, and company profiles.
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <label className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1.5 shadow-xs">
                        <Upload size={12} />
                        <span>Upload Logo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && handleStudioLogoFile(e.target.files[0])}
                        />
                      </label>
                      {companyProfile.logo && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...companyProfile, logo: null };
                            setCompanyProfile(updated);
                            saveAllData({ companyProfile: updated });
                          }}
                          className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">1. Legal Entity & GST Identification</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Legal Registered Name *</label>
                    <input
                      type="text"
                      value={companyProfile.legalName}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, legalName: e.target.value })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Trade / Brand Name</label>
                    <input
                      type="text"
                      value={companyProfile.tradeName}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, tradeName: e.target.value })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Entity Type</label>
                    <select
                      value={companyProfile.entityType}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, entityType: e.target.value as any })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      <option value="Pvt Ltd">Private Limited (Pvt Ltd)</option>
                      <option value="LLP">Limited Liability Partnership (LLP)</option>
                      <option value="Partnership">Partnership Firm</option>
                      <option value="Proprietorship">Sole Proprietorship</option>
                      <option value="Public Ltd">Public Limited Company</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">State of Registration *</label>
                    <select
                      value={companyProfile.state}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, state: e.target.value })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      {Object.entries(INDIAN_STATES).map(([code, sName]) => (
                        <option key={code} value={sName}>{code} - {sName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">GSTIN (15 Alphanumeric) *</label>
                    <input
                      type="text"
                      maxLength={15}
                      value={companyProfile.gstin}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, gstin: e.target.value.toUpperCase() })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">PAN *</label>
                    <input
                      type="text"
                      maxLength={10}
                      value={companyProfile.pan}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, pan: e.target.value.toUpperCase() })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Registered Address */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">2. Registered Address</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Street Address</label>
                    <input
                      type="text"
                      value={companyProfile.registeredAddress.street}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        registeredAddress: { ...companyProfile.registeredAddress, street: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">City</label>
                    <input
                      type="text"
                      value={companyProfile.registeredAddress.city}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        registeredAddress: { ...companyProfile.registeredAddress, city: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={companyProfile.registeredAddress.pinCode}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        registeredAddress: { ...companyProfile.registeredAddress, pinCode: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Bank & Settlement Details */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">3. Bank & UPI Settlement (Prints on Invoices)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Account Name</label>
                    <input
                      type="text"
                      value={companyProfile.bankDetails.accountName}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        bankDetails: { ...companyProfile.bankDetails, accountName: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={companyProfile.bankDetails.bankName}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        bankDetails: { ...companyProfile.bankDetails, bankName: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Account Number</label>
                    <input
                      type="text"
                      value={companyProfile.bankDetails.accountNumber}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        bankDetails: { ...companyProfile.bankDetails, accountNumber: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={companyProfile.bankDetails.ifscCode}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        bankDetails: { ...companyProfile.bankDetails, ifscCode: e.target.value.toUpperCase() }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-mono outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">UPI ID (For Dynamic QR Code)</label>
                    <input
                      type="text"
                      value={companyProfile.bankDetails.upiId}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        bankDetails: { ...companyProfile.bankDetails, upiId: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Numbering & Financial Year Configuration */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">4. Invoice Numbering & Sequence</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Financial Year</label>
                    <input
                      type="text"
                      value={companyProfile.numberingConfig.financialYear}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        numberingConfig: { ...companyProfile.numberingConfig, financialYear: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Invoice Prefix</label>
                    <input
                      type="text"
                      value={companyProfile.numberingConfig.invoicePrefix}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        numberingConfig: { ...companyProfile.numberingConfig, invoicePrefix: e.target.value }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-zinc-400 font-medium mb-1">Next Invoice Number</label>
                    <input
                      type="number"
                      value={companyProfile.numberingConfig.invoiceNext}
                      onChange={(e) => setCompanyProfile({
                        ...companyProfile,
                        numberingConfig: { ...companyProfile.numberingConfig, invoiceNext: parseInt(e.target.value) || 1 }
                      })}
                      className="w-full bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex justify-end">
                <button
                  onClick={() => {
                    saveAllData({ companyProfile });
                    alert("Company Profile saved successfully!");
                  }}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-5 py-2.5 rounded-lg shadow-xs transition-all cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            </div>
          </div>
        );

      case "settings":
        return (
          <div className="space-y-6 max-w-4xl">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings & Preferences</h1>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">Manage Indian GST filing rules, invoicing preferences, currency & data backups</p>
            </div>

            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 p-6 shadow-xs space-y-6 text-xs">
              {/* GST & Currency Preferences */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">1. Currency & Invoicing Standards</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700">
                    <p className="font-bold text-slate-900 dark:text-white">Default Operating Currency</p>
                    <p className="text-slate-500 mt-1">Locked to <strong>Indian Rupee (₹ - INR)</strong> for full statutory Indian GST compliance.</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-zinc-800 rounded-lg border border-slate-200 dark:border-zinc-700">
                    <p className="font-bold text-slate-900 dark:text-white">Tax Splitting Mechanism</p>
                    <p className="text-slate-500 mt-1">Automatic: Intra-State (CGST + SGST 50/50 split) vs Inter-State (IGST 100%).</p>
                  </div>
                </div>
              </div>

              {/* Statutory Rules */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">2. Statutory E-Way Bill & E-Invoice Rules</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">E-Way Bill Mandatory Threshold</p>
                      <p className="text-slate-400">Consignments with taxable value exceeding ₹50,000</p>
                    </div>
                    <span className="font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-md">₹50,000</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-zinc-800 rounded-lg">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">UPI QR Code Generation on Tax Invoices</p>
                      <p className="text-slate-400">Embeds dynamic payment QR code with invoice amount and VPA</p>
                    </div>
                    <span className="font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md">Active</span>
                  </div>
                </div>
              </div>

              {/* Data Backup & Cloud Sync */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">3. Database & LocalStorage Synchronization</h3>
                <p className="text-slate-500 mb-3">All your invoices, client catalogs, purchases, expenses and payroll records are dual-persisted across localStorage and the backend API.</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const data = {
                        companyProfile,
                        billingHistory,
                        quotations,
                        creditDebitNotes,
                        clients,
                        items,
                        purchases,
                        expenses,
                        payments,
                        employees,
                        documents
                      };
                      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `triotax_erp_backup_${new Date().toISOString().split("T")[0]}.json`;
                      a.click();
                    }}
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Export Full ERP Backup (JSON)
                  </button>
                  <button
                    onClick={() => alert("All statutory data is currently synchronized with the cloud database.")}
                    className="px-4 py-2 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 rounded-lg font-medium hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Verify Sync Status
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case "marketing-leads":
      case "marketing":
        return <MarketingStaffPortal username={username} />;

      default:
        return null;
    }
  };

  // ─────────────────────────────────────────────────────────────
  // SIDEBAR NAVIGATION (WITH 3-LINE HAMBURGER TOGGLE & SHRINK MODE)
  // ─────────────────────────────────────────────────────────────
  const allNavSections = [
    {
      title: "MAIN",
      items: [
        { id: "home", label: "DASHBOARD", icon: Home },
        { id: "customers", label: "CUSTOMERS", icon: Users },
        { id: "sales", label: "SALES", icon: CreditCard },
        { id: "purchases", label: "PURCHASES", icon: ShoppingCart },
      ],
    },
    {
      title: "CONFIGURATION",
      items: [
        { id: "payments-tracker", label: "PAYMENTS", icon: Wallet },
        { id: "credit-ledger", label: "CREDIT LEDGER", icon: History },
        { id: "compliance-tracker", label: "COMPLIANCE", icon: FileText },
        { id: "payroll", label: "PAYROLL", icon: Users },
        { id: "documents", label: "DOCUMENTS", icon: Folder },
        { id: "reports", label: "REPORTS", icon: BarChart3 },
      ],
    },
    {
      title: "WORKSPACE",
      items: [
        { id: "company-profile", label: "COMPANY PROFILE", icon: Building2 },
        { id: "settings", label: "SETTINGS", icon: Settings },
      ],
    },
  ];

  // Filter sidebar cleanly: organized pillar launcher on Hub, scoped tabs inside each module
  const MODULE_LABELS: Record<WorkspaceModule, string> = {
    hub: "HUB",
    all: "ALL MODULES",
    books: "BOOKS",
    people: "PEOPLE",
    compliance: "COMPLIANCE",
    docs: "DOCS MANAGEMENT",
  };
  const hubNavSections = [
    {
      title: "MAIN",
      items: [
        { id: "home", label: "DASHBOARD", icon: Home, targetModule: "all" as WorkspaceModule, targetTab: "home" },
      ],
    },
    {
      title: "MODULES",
      items: [
        { id: "module-books", label: "BOOKS", icon: LayoutGrid, targetModule: "books" as WorkspaceModule, tabs: WORKSPACE_MODULE_TABS.books },
        { id: "module-people", label: "PEOPLE", icon: Users, targetModule: "people" as WorkspaceModule, tabs: WORKSPACE_MODULE_TABS.people },
        { id: "module-compliance", label: "COMPLIANCE", icon: FileEdit, targetModule: "compliance" as WorkspaceModule, tabs: WORKSPACE_MODULE_TABS.compliance },
        { id: "module-docs", label: "DOCS MANAGEMENT", icon: Shield, targetModule: "docs" as WorkspaceModule, tabs: WORKSPACE_MODULE_TABS.docs },
      ],
    },
    {
      title: "WORKSPACE",
      items: [
        { id: "company-profile", label: "COMPANY PROFILE", icon: Building2, targetModule: "all" as WorkspaceModule, targetTab: "company-profile" },
        { id: "settings", label: "SETTINGS", icon: Settings, targetModule: "all" as WorkspaceModule, targetTab: "settings" },
      ],
    },
  ];
  // Distinct module color theme (keeps #003153 navy for Hub/All, #5D4373 plum for Books, etc.)
  const moduleTheme = MODULE_THEMES[workspaceModule] || MODULE_THEMES.hub;

  const booksNavSections = [
    {
      title: "BOOKS",
      items: [
        { id: "books-home", label: "Home", icon: Home },
        { id: "sales", label: "Sales", icon: CreditCard },
        { id: "purchases", label: "Purchases", icon: ShoppingCart },
        { id: "expenses", label: "Expenses", icon: Receipt },
        { id: "payments-tracker", label: "Payments", icon: Wallet },
        { id: "reports", label: "Reports", icon: BarChart3 },
      ],
    },
  ];

  const peopleNavSections = [
    {
      title: "PEOPLE",
      items: [
        { id: "people-home", label: "Overview", icon: Home },
        { id: "people-employees", label: "Employees", icon: Users },
        { id: "people-attendance", label: "Attendance", icon: CheckCircle2 },
        { id: "people-leaves", label: "Leave Management", icon: Calendar },
        { id: "payroll", label: "Payroll", icon: Wallet },
        { id: "people-advances", label: "Advances", icon: ArrowUpRight },
        { id: "people-reimbursements", label: "Reimbursements", icon: Receipt },
        { id: "people-payslips", label: "Pay slips", icon: FileText },
        { id: "people-reports", label: "Reports", icon: BarChart3 },
      ],
    },
  ];

  const complianceNavSections = [
    {
      title: "COMPLIANCE",
      items: [
        { id: "compliance-home", label: "Overview", icon: Home },
        { id: "compliance-gst", label: "GST Returns", icon: FileText },
        { id: "compliance-tds", label: "TDS", icon: Shield },
        { id: "compliance-itr-roc", label: "Income Tax & ROC Filings", icon: Building2 },
        { id: "compliance-pf-esi", label: "PF ESI & PT", icon: Users },
        { id: "compliance-licences", label: "Licences", icon: CheckCircle },
        { id: "compliance-labour", label: "Labour Compliance", icon: Briefcase },
        { id: "compliance-calendar", label: "Due-date Calendar", icon: Calendar },
        { id: "compliance-reports", label: "Reports", icon: BarChart3 },
      ],
    },
  ];

  const docsNavSections = [
    {
      title: "DOCUMENTS",
      items: [
        { id: "docs-home", label: "Overview", icon: Home },
        { id: "documents", label: "All Documents", icon: Folder },
        { id: "docs-certificates", label: "Certificates", icon: CheckCircle },
        { id: "docs-agreements", label: "Agreements", icon: Shield },
        { id: "docs-employees", label: "Employee Files", icon: Users },
        { id: "docs-shared", label: "Shared with me", icon: Clock },
        { id: "docs-approvals", label: "Approvals", icon: CheckCircle2 },
        { id: "docs-others", label: "Others", icon: FileText },
      ],
    },
  ];

  const activeModuleAllowedTabs =
    workspaceModule !== "hub" && workspaceModule !== "all"
      ? WORKSPACE_MODULE_TABS[workspaceModule]
      : null;
  const navSections =
    workspaceModule === "hub"
      ? hubNavSections
      : workspaceModule === "books"
      ? booksNavSections
      : workspaceModule === "people"
      ? peopleNavSections
      : workspaceModule === "compliance"
      ? complianceNavSections
      : workspaceModule === "docs"
      ? docsNavSections
      : activeModuleAllowedTabs
      ? allNavSections
          .map((section) => {
            if (section.title === "WORKSPACE") return section;
            return {
              ...section,
              items: section.items.filter((item) => activeModuleAllowedTabs.includes(item.id)),
            };
          })
          .filter((section) => section.items.length > 0)
      : allNavSections;

  const SidebarContent = () => (
    <div
      style={{ backgroundColor: moduleTheme.sidebarBg }}
      className={`flex flex-col h-full text-white border-r border-white/10 transition-all duration-300 select-none font-sans ${
        isSidebarCollapsed ? "w-[68px]" : "w-60"
      }`}
    >
      {/* Brand Header with Artboard.png (expanded) or logo.png without background (collapsed) */}
      <div className={`p-4 pb-3 flex items-center border-b border-white/10 transition-all ${
        isSidebarCollapsed ? "justify-center flex-col gap-2 px-2" : "justify-between px-4"
      }`}>
        {isSidebarCollapsed ? (
          <div className="flex flex-col items-center gap-2 w-full">
            <button
              onClick={() => setIsSidebarCollapsed(false)}
              className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Expand sidebar"
            >
              <Menu size={18} />
            </button>
            <img
              src="/logo.png"
              alt="TrioTax"
              className="h-8 w-8 object-contain flex-shrink-0 drop-shadow-sm"
            />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              {/* 3-lines hamburger menu button towards left side of the logo */}
              <button
                onClick={() => setIsSidebarCollapsed(true)}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer -ml-1"
                title="Collapse sidebar"
              >
                <Menu size={18} />
              </button>
              <img src="/Artboard.png" alt="TrioTax" className="h-7 w-auto object-contain flex-shrink-0" />
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden text-white/70 hover:text-white p-1 rounded-md transition-colors"
              title="Close Sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          </>
        )}
      </div>

      {/* Categorized Nav Sections matching Synapse layout (MAIN, CONFIGURATION, WORKSPACE) */}
      <div className={`flex-1 space-y-4 overflow-y-auto pt-2 ${isSidebarCollapsed ? "px-2" : "px-3"}`}>
        {/* 1-click All Modules / Hub button */}
        <button
          onClick={() => {
            setWorkspaceModule("hub");
            setIsMobileMenuOpen(false);
            window.history.pushState(null, "", `/${username}-user`);
          }}
          title="All Modules (Hub)"
          className={`w-full transition-all flex items-center font-bold rounded-xl border cursor-pointer ${
            workspaceModule === "hub"
              ? "bg-white/20 border-white/30 text-white shadow-xs"
              : "border-white/15 bg-white/10 hover:bg-white/20 text-white/90 hover:text-white"
          } ${
            isSidebarCollapsed
              ? "justify-center p-2.5"
              : "justify-between px-3.5 py-2 text-[11px] uppercase tracking-wider"
          }`}
        >
          <span className={`flex items-center ${isSidebarCollapsed ? "justify-center" : "gap-2.5"}`}>
            {workspaceModule === "hub" ? (
              <LayoutGrid size={isSidebarCollapsed ? 18 : 15} />
            ) : (
              <ChevronLeft size={isSidebarCollapsed ? 18 : 15} />
            )}
            {!isSidebarCollapsed && <span>All Modules</span>}
          </span>
          {!isSidebarCollapsed && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-400/25 text-sky-200 font-bold">
              {MODULE_LABELS[workspaceModule]}
            </span>
          )}
        </button>

        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {isSidebarCollapsed ? (
              <div className="my-2 mx-3 h-px bg-white/10" />
            ) : (
              <div className="px-3 pt-2 pb-1">
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest select-none">
                  {section.title}
                </span>
              </div>
            )}

            {section.items.map((tab: any) => {
              const isModuleItem = Array.isArray(tab.tabs);
              const allowed = isModuleItem ? tab.tabs.some((tid: string) => isTabAllowed(tid)) : isTabAllowed(tab.id);
              const isActive = workspaceModule !== "hub" && allowed && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (!allowed) {
                      showLockedToast(tab.label);
                      return;
                    }
                    if (isModuleItem) {
                      const targetTab = tab.tabs.find((tid: string) => isTabAllowed(tid)) || tab.tabs[0];
                      setWorkspaceModule(tab.targetModule);
                      setActiveTab(targetTab);
                      setIsMobileMenuOpen(false);
                      window.history.pushState(null, "", `/${username}-user/${targetTab}`);
                      return;
                    }
                    setActiveTab(tab.id);
                    if (workspaceModule === "hub") {
                      setWorkspaceModule(tab.targetModule || "all");
                    }
                    setIsMobileMenuOpen(false);
                    if (tab.id !== "company-profile" && tab.id !== "settings") {
                      window.history.pushState(null, "", `/${username}-user/${tab.id}`);
                    }
                  }}
                  title={allowed ? tab.label : `${tab.label} (Locked)`}
                  aria-disabled={!allowed}
                  style={isActive ? { backgroundColor: moduleTheme.activePillBg } : undefined}
                  className={`w-full transition-all flex items-center font-medium rounded-xl ${
                    isSidebarCollapsed
                      ? "justify-center p-2.5"
                      : "justify-between px-3.5 py-2.5 text-xs tracking-wide"
                  } ${
                    !allowed
                      ? "text-white/40 cursor-not-allowed hover:bg-white/5 relative"
                      : isActive
                      ? "text-white font-bold shadow-sm cursor-pointer"
                      : "text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                  }`}
                >
                  <div
                    className={`flex items-center ${isSidebarCollapsed ? "justify-center relative" : "gap-3"} ${
                      !allowed ? "blur-[1.6px] opacity-45 select-none" : ""
                    }`}
                  >
                    <tab.icon
                      size={isSidebarCollapsed ? 18 : 16}
                      className={isActive ? "text-white" : "text-white/60"}
                    />
                    {!isSidebarCollapsed && <span className="truncate">{tab.label}</span>}
                    {allowed && tab.id === "compliance-tracker" && isSidebarCollapsed && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#003153]" />
                    )}
                  </div>
                  {!allowed ? (
                    isSidebarCollapsed ? (
                      <span className="absolute top-1 right-1 bg-[#003153]/90 rounded-full p-0.5 text-amber-300">
                        <Lock size={9} />
                      </span>
                    ) : (
                      <Lock size={13} className="text-amber-300/90 flex-shrink-0" />
                    )
                  ) : (
                    !isSidebarCollapsed && tab.id === "compliance-tracker" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    )
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom User Profile & Workspace Status Footer */}
      <div className={`border-t border-white/10 ${
        isSidebarCollapsed ? "p-2 space-y-2 flex flex-col items-center" : "p-3 space-y-2.5"
      }`}>
        {!isSidebarCollapsed && workspaceModule === "books" && (
          <div className="px-2 pt-0.5 pb-1 text-[11px] space-y-1">
            <p className="text-white/60 truncate">
              Workspace: <span className="text-white/85 font-semibold">{companyProfile?.companyName || username}</span>
            </p>
            <p className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </p>
          </div>
        )}
        {isSidebarCollapsed ? (
          <>
            <div
              onClick={() => {
                if (!isTabAllowed("company-profile")) {
                  showLockedToast("Company Profile");
                  return;
                }
                setActiveTab("company-profile");
              }}
              className="w-9 h-9 rounded-full bg-white/20 text-white font-bold text-xs flex items-center justify-center uppercase shadow-xs cursor-pointer hover:ring-2 hover:ring-sky-400/40 border border-white/20"
              title={isWebStaff ? `${staffDisplayName || staffUsername} (${staffRole})` : `${username} (${username}@triotax.in)`}
            >
              {(isWebStaff ? (staffDisplayName || staffUsername || username) : username).slice(0, 2).toUpperCase()}
            </div>
            <div className="pt-1 w-full border-t border-white/10 flex justify-center">
              <button
                onClick={onLogout}
                className="p-1.5 text-white/70 hover:text-rose-300 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div
              onClick={() => {
                if (!isTabAllowed("company-profile")) {
                  showLockedToast("Company Profile");
                  return;
                }
                setActiveTab("company-profile");
              }}
              className="flex items-center justify-between p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/20 text-white font-bold text-xs flex items-center justify-center uppercase shadow-xs border border-white/20 flex-shrink-0">
                  {(isWebStaff ? (staffDisplayName || staffUsername || username) : username).slice(0, 2).toUpperCase()}
                </div>
                <div className="truncate">
                  <p className="text-xs font-bold text-white uppercase tracking-wider truncate">
                    {isWebStaff ? (staffDisplayName || staffUsername || username) : username}
                  </p>
                  <p className="text-[10px] text-white/60 font-medium tracking-wide truncate uppercase">
                    {isWebStaff ? (staffRole || "STAFF") : "PRO USER"}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full border border-white/20 hover:border-white/40 hover:bg-white/10 text-white text-[11px] font-semibold tracking-wider uppercase rounded-xl py-2 px-3 text-center transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-[0.99]"
            >
              <LogOut size={13} />
              <span>LOGOUT</span>
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      style={{ backgroundColor: moduleTheme.sidebarBg }}
      className="flex h-screen text-gray-900 dark:text-zinc-100 transition-colors duration-200 overflow-hidden font-sans"
    >
      {/* Desktop Sidebar with dynamic width and smooth transition (always visible including Page-1 Hub!) */}
      <aside
        style={{ backgroundColor: moduleTheme.sidebarBg }}
        className={`hidden md:block h-full flex-shrink-0 transition-all duration-300 ease-in-out ${
          isSidebarCollapsed ? "w-[68px]" : "w-60"
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-60 h-full"
              style={{ backgroundColor: moduleTheme.sidebarBg }}
              onClick={(e) => e.stopPropagation()}
            >
              <SidebarContent />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area (ALWAYS shares the exact module-colored top header bar!) */}
      <div
        style={{ backgroundColor: moduleTheme.headerBg }}
        className="flex-1 flex flex-col h-full overflow-hidden"
      >
        {/* Top Header Bar styled with module theme color */}
        <header
          style={{ backgroundColor: moduleTheme.headerBg }}
          className="h-14 px-4 sm:px-8 text-white flex items-center justify-between flex-shrink-0 select-none transition-colors duration-300"
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
            >
              <Menu size={20} />
            </button>

            {/* Mobile Brand Logo with Artboard.png */}
            <div className="md:hidden flex items-center">
              <img src="/Artboard.png" alt="TrioTax" className="h-6 w-auto object-contain" />
            </div>

            {/* Quick return to Page-1 Modules Hub */}
            <button
              onClick={() => {
                setWorkspaceModule("hub");
                window.history.pushState(null, "", `/${username}-user`);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
              title="Back to All Modules Hub"
            >
              <LayoutGrid size={13} />
              <span>{MODULE_LABELS[workspaceModule]}</span>
            </button>

            {/* History / Recent Activity Icon matching Reference Image */}
            <button
              onClick={() => alert("Recent Activity: System synced with GST Portal & Database.")}
              className="text-white/70 hover:text-white p-2 rounded-xl hover:bg-white/10 transition-colors hidden sm:flex items-center justify-center"
              title="Recent Activity / History"
            >
              <History size={16} />
            </button>

            {/* Search Bar with Dropdown indicator matching Reference Image */}
            <div className="relative w-56 sm:w-80 md:w-96">
              <div className="flex items-center justify-between w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-xs backdrop-blur-xs focus-within:border-white/30 focus-within:bg-white/15 transition-all">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <Search size={14} className="text-white/60 flex-shrink-0" />
                  <ChevronDown size={11} className="text-white/60 flex-shrink-0 -ml-0.5" />
                  <input
                    type="text"
                    value={mainSearchQuery}
                    onChange={(e) => setMainSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === "sales"
                        ? "Search in Invoices, Quotes, Clients ( / )..."
                        : activeTab === "payments-tracker"
                        ? "Search in Payments Received ( / )..."
                        : "Search in ERP System ( / )..."
                    }
                    className="w-full bg-transparent outline-none text-xs text-white placeholder:text-white/50 truncate"
                  />
                </div>
                <kbd className="hidden sm:inline-block text-[10px] font-mono bg-white/10 border border-white/20 rounded px-1.5 py-0.5 text-white/70">⌘K</kbd>
              </div>
            </div>
          </div>

          {/* Right Header Navigation & Actions matching Reference Image */}
          <div className="flex items-center gap-2 sm:gap-3">


            {/* THE GREEN PLUS QUICK ACCESS BUTTON AND DROPDOWN */}
            <div className="relative" ref={quickAccessRef}>
              <button
                onClick={() => setIsQuickAccessOpen(!isQuickAccessOpen)}
                className="w-8 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white shadow-xs transition-all active:scale-95 cursor-pointer ring-2 ring-emerald-400/30"
                title="Quick Create & All Options"
              >
                <Plus size={18} strokeWidth={2.5} />
              </button>

              {/* Quick Access Flyout Dropdown */}
              <AnimatePresence>
                {isQuickAccessOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-[340px] sm:w-[580px] md:w-[680px] bg-white dark:bg-zinc-900 border border-gray-200/90 dark:border-zinc-800 rounded-2xl shadow-2xl p-5 sm:p-6 z-50 text-left select-none"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
                      {/* Column 1: GENERAL */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-zinc-800">
                          <LayoutGrid size={15} className="text-gray-500 dark:text-zinc-400" />
                          <span className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                            GENERAL
                          </span>
                        </div>
                        <div className="space-y-1">
                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("payroll");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Add Users</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("items");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Item</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("payroll");
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Log Time</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("compliance-tracker");
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Weekly Log</span>
                          </button>
                        </div>
                      </div>

                      {/* Column 2: SALES */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-zinc-800">
                          <ShoppingCart size={15} className="text-gray-500 dark:text-zinc-400" />
                          <span className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                            SALES
                          </span>
                        </div>
                        <div className="space-y-1">
                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("clients");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Customer</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("quotes");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Quotes</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("invoices");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Delivery Challan</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("invoices");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Invoices</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("invoices");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Recurring Invoice</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("payments-tracker");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Customer Payment</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("sales");
                              setSalesSubTab("notes");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Credit Notes</span>
                          </button>
                        </div>
                      </div>

                      {/* Column 3: PURCHASES */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-zinc-800">
                          <ShoppingBag size={15} className="text-gray-500 dark:text-zinc-400" />
                          <span className="text-[11px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                            PURCHASES
                          </span>
                        </div>
                        <div className="space-y-1">
                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("expenses");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Expenses</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("purchases");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Purchase Bills</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("documents");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Upload Documents</span>
                          </button>

                          <button
                            onClick={() => {
                              setIsQuickAccessOpen(false);
                              setActiveTab("compliance-tracker");
                            }}
                            className="group w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition-all text-left"
                          >
                            <div className="w-4 h-4 rounded-full bg-gray-300/80 dark:bg-zinc-700 flex items-center justify-center text-white text-[10px] font-bold group-hover:bg-emerald-500 transition-colors flex-shrink-0">
                              <Plus size={10} strokeWidth={3} />
                            </div>
                            <span className="group-hover:translate-x-0.5 transition-transform">Compliance Task</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => alert("All statutory compliances and automated schedules are up to date.")}
              className="p-2 text-white/75 hover:text-white rounded-xl hover:bg-white/10 transition-colors relative"
              title="Notifications"
            >
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
            </button>

            {/* Settings Gear */}
            <button
              onClick={() => {
                if (!isTabAllowed("company-profile") && !isTabAllowed("settings")) {
                  showLockedToast("Settings & Company Profile");
                  return;
                }
                setIsCompanyProfileOpen(true);
              }}
              className={`p-2 rounded-xl transition-colors ${
                isTabAllowed("company-profile") || isTabAllowed("settings")
                  ? "text-white/75 hover:text-white hover:bg-white/10"
                  : "text-white/30 cursor-not-allowed"
              }`}
              title={isTabAllowed("company-profile") || isTabAllowed("settings") ? "Settings & Company Profile" : "Settings & Company Profile (Locked)"}
            >
              {isTabAllowed("company-profile") || isTabAllowed("settings") ? <Settings size={16} /> : <Lock size={15} />}
            </button>

            {/* Profile Avatar */}
            <div
              onClick={() => {
                if (!isTabAllowed("company-profile") && !isTabAllowed("settings")) {
                  showLockedToast("Company Profile");
                  return;
                }
                setIsCompanyProfileOpen(true);
              }}
              className="w-8 h-8 rounded-full border border-white/25 overflow-hidden bg-white/20 text-white font-bold text-xs flex items-center justify-center cursor-pointer shadow-xs hover:ring-2 hover:ring-white/30 transition-all uppercase"
              title={isWebStaff ? `${staffDisplayName || staffUsername} (${staffRole})` : "Profile Settings"}
            >
              {(isWebStaff ? (staffDisplayName || staffUsername || username) : username).charAt(0)}
            </div>

            {/* Grid Launcher Icon */}
            <button
              onClick={() => {
                if (!isTabAllowed("reports")) {
                  showLockedToast("Reports");
                  return;
                }
                setWorkspaceModule("all");
                setActiveTab("reports");
              }}
              className={`p-2 rounded-xl transition-colors hidden sm:block ${
                isTabAllowed("reports")
                  ? "text-white/75 hover:text-white hover:bg-white/10"
                  : "text-white/30 cursor-not-allowed"
              }`}
              title={isTabAllowed("reports") ? "Overview & Reports" : "Reports (Locked)"}
            >
              <LayoutGrid size={16} />
            </button>

            <ThemeToggle />
          </div>
        </header>

        {/* Dynamic Page Content with blunt/rounded top-left corner */}
        <main
          className={`relative flex-1 overflow-y-auto rounded-tl-[28px] shadow-sm ${
            workspaceModule === "hub"
              ? "bg-white dark:bg-zinc-950"
              : "px-6 sm:px-8 py-5 bg-slate-50/70 dark:bg-zinc-950"
          }`}
        >
          {lockedNotice && (
            <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-slate-900 text-white border border-amber-400/40 px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold">
              <Lock size={14} className="text-amber-300 flex-shrink-0" />
              <span>{lockedNotice}</span>
            </div>
          )}
          {workspaceModule === "hub" ? (
            <WorkspaceHub
              username={username}
              companyName={companyProfile?.companyName || ""}
              isWebStaff={isWebStaff}
              staffDisplayName={staffDisplayName}
              allowedTabs={staffPermissions}
              onSelectModule={(mod, targetTab) => {
                setWorkspaceModule(mod);
                setActiveTab(targetTab);
                window.history.pushState(null, "", `/${username}-user/${targetTab}`);
              }}
              onOpenDashboard={() => {
                setWorkspaceModule("all");
                setActiveTab("home");
                window.history.pushState(null, "", `/${username}-user/home`);
              }}
              onLockedClick={(label) => showLockedToast(label)}
              stats={{
                complianceTotal: Array.isArray(complianceTasks) ? complianceTasks.length : 0,
                complianceDone: Array.isArray(complianceTasks)
                  ? complianceTasks.filter((t: any) => {
                      const st = String(t?.status || "").toLowerCase();
                      return (
                        st.includes("done") ||
                        st.includes("complet") ||
                        t?.months?.[new Date().getMonth()] === "done"
                      );
                    }).length
                  : 0,
              }}
            />
          ) : activeTab === "books-home" ? (
            <BooksOverview
              companyName={companyProfile?.companyName || username}
              invoices={billingHistory}
              purchases={purchases}
              expenses={expenses}
              payments={payments}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
              onViewInvoice={(inv) => setActiveViewInvoice(inv)}
              onCreateInvoice={() => {
                setActiveTab("sales");
                setSalesSubTab("invoices");
              }}
              onCreateCustomer={() => {
                setActiveTab("sales");
                setSalesSubTab("clients");
              }}
              onCreatePurchase={() => {
                setActiveTab("purchases");
                setIsAddPurchaseOpen(true);
              }}
              onCreateExpense={() => {
                setActiveTab("expenses");
                setIsAddExpenseOpen(true);
              }}
              onCreatePayment={() => {
                setActiveTab("payments-tracker");
                setIsAddPaymentOpen(true);
              }}
            />
          ) : activeTab === "people-home" ? (
            <PeopleOverview
              employees={employees}
              attendanceRecords={attendanceRecords}
              leaveRequests={leaveRequests}
              salaryAdvances={salaryAdvances}
              reimbursements={reimbursements}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
              onAddEmployee={(newEmp) => {
                const updated = [newEmp, ...employees];
                setEmployees(updated);
                saveAllData({ employees: updated });
              }}
            />
          ) : activeTab === "people-employees" ? (
            <PeopleEmployees
              employees={employees}
              onAddEmployee={(newEmp) => {
                const updated = [newEmp, ...employees];
                setEmployees(updated);
                saveAllData({ employees: updated });
              }}
              onDeleteEmployee={handleDeleteEmployee}
              onToggleStatus={handleToggleEmpStatus}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "people-attendance" ? (
            <PeopleAttendance
              employees={employees}
              attendanceRecords={attendanceRecords}
              onSaveAttendance={(next) => {
                setAttendanceRecords(next);
                saveAllData({ attendanceRecords: next });
              }}
            />
          ) : activeTab === "people-leaves" ? (
            <PeopleLeaves
              employees={employees}
              leaveRequests={leaveRequests}
              onSaveLeaves={(next) => {
                setLeaveRequests(next);
                saveAllData({ leaveRequests: next });
              }}
            />
          ) : activeTab === "people-advances" ? (
            <PeopleAdvances
              employees={employees}
              salaryAdvances={salaryAdvances}
              onSaveAdvances={(next) => {
                setSalaryAdvances(next);
                saveAllData({ salaryAdvances: next });
              }}
            />
          ) : activeTab === "people-reimbursements" ? (
            <PeopleReimbursements
              employees={employees}
              reimbursements={reimbursements}
              onSaveReimbursements={(next) => {
                setReimbursements(next);
                saveAllData({ reimbursements: next });
              }}
            />
          ) : activeTab === "people-payslips" ? (
            <PeoplePayslips
              companyName={companyProfile?.companyName || username}
              companyAddress={companyProfile?.address || ""}
              employees={employees}
            />
          ) : activeTab === "people-reports" ? (
            <PeopleReports
              companyName={companyProfile?.companyName || username}
              employees={employees}
              attendanceRecords={attendanceRecords}
              leaveRequests={leaveRequests}
              salaryAdvances={salaryAdvances}
              reimbursements={reimbursements}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-home" ? (
            <ComplianceOverview
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-gst" ? (
            <ComplianceCategoryView
              categoryKey="gst"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-tds" ? (
            <ComplianceCategoryView
              categoryKey="tds"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-itr-roc" ? (
            <ComplianceCategoryView
              categoryKey="itr-roc"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-pf-esi" ? (
            <ComplianceCategoryView
              categoryKey="pf-esi"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-licences" ? (
            <ComplianceCategoryView
              categoryKey="licences"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-labour" ? (
            <ComplianceCategoryView
              categoryKey="labour"
              complianceTasks={complianceTasks}
              onSaveTasks={(next) => {
                setComplianceTasks(next);
                saveAllData({ complianceTasks: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-calendar" ? (
            <ComplianceCalendar
              complianceTasks={complianceTasks}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "compliance-reports" ? (
            <ComplianceReports
              companyName={companyProfile?.companyName || username}
              complianceTasks={complianceTasks}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "docs-home" ? (
            <DocsOverview
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
              onNavigateTab={(t) => {
                setActiveTab(t);
                window.history.pushState(null, "", `/${username}-user/${t}`);
              }}
            />
          ) : activeTab === "docs-certificates" ? (
            <DocsCategoryView
              sectionKey="certificates"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : activeTab === "docs-agreements" ? (
            <DocsCategoryView
              sectionKey="agreements"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : activeTab === "docs-employees" ? (
            <DocsCategoryView
              sectionKey="employees"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : activeTab === "docs-shared" ? (
            <DocsCategoryView
              sectionKey="shared"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : activeTab === "docs-approvals" ? (
            <DocsCategoryView
              sectionKey="approvals"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : activeTab === "docs-others" ? (
            <DocsCategoryView
              sectionKey="others"
              documents={documents}
              uploadedByName={isWebStaff ? staffDisplayName || username : username}
              onSaveDocuments={(next) => {
                setDocuments(next);
                saveAllData({ documents: next });
              }}
            />
          ) : isWebStaff && !isTabAllowed(activeTab) ? (
            <div className="relative min-h-[70vh] flex items-center justify-center">
              <div className="absolute inset-0 pointer-events-none select-none blur-md opacity-25 overflow-hidden">
                {renderContent()}
              </div>
              <div className="relative z-10 max-w-md w-full bg-white/95 dark:bg-zinc-900/95 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-2xl p-8 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-300">
                  <Lock size={26} />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">Access Locked</h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Your <span className="font-semibold text-slate-700 dark:text-zinc-200">{staffRole || "Staff"}</span> account does not have permission to view this section. Ask the business owner to unlock it in the TrioTax Owner mobile app.
                  </p>
                </div>
                {firstAllowedTab && (
                  <button
                    onClick={() => {
                      setActiveTab(firstAllowedTab);
                      if (firstAllowedTab !== "company-profile" && firstAllowedTab !== "settings") {
                        window.history.pushState(null, "", `/${username}-user/${firstAllowedTab}`);
                      }
                    }}
                    className="inline-flex items-center gap-2 bg-[#003153] hover:bg-[#00253f] text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                  >
                    Go to Allowed Section
                  </button>
                )}
              </div>
            </div>
          ) : (
            renderContent()
          )}
        </main>

        {/* Monthly Financial Pie Chart Full-Screen Modal */}
        {pieModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setPieModalOpen(false)}>
            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-auto p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Monthly Financial Breakdown — {pieSelected || "All"}</h2>
                <button onClick={() => setPieModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white text-xl cursor-pointer">✕</button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={120}
                        onClick={(d) => setPieSelected(d.name)}
                        style={{ cursor: "pointer" }}
                        label={(props) => `${props.name} ${((props.value / pieTotal) * 100).toFixed(1)}%`}
                      >
                        {pieData.map((d, i) => (
                          <Cell key={i} fill={d.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 overflow-auto max-h-80">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{pieSelected || "Select a slice"} details</p>
                  {pieSelected && (() => {
                    const d = pieData.find(x => x.name === pieSelected);
                    if (!d) return <p className="text-xs text-slate-400">No data.</p>;
                    if (d.name === "Payroll") {
                      return (
                        <table className="w-full text-xs">
                          <thead className="text-slate-400 uppercase text-[10px]"><tr><th className="py-1 text-left">Employee</th><th className="py-1 text-right">Net Salary</th></tr></thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                            {d.details.map((e, i) => (
                              <tr key={i}><td className="py-1">{e.name || e.employeeName || "-"}</td><td className="py-1 text-right">₹{Number(e.netSalary || 0).toLocaleString('en-IN')}</td></tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    }
                    return (
                      <table className="w-full text-xs">
                        <thead className="text-slate-400 uppercase text-[10px]"><tr><th className="py-1 text-left">Ref</th><th className="py-1 text-left">Party</th><th className="py-1 text-right">Amount</th></tr></thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                          {d.details.map((r, i) => (
                            <tr key={i}>
                              <td className="py-1">{r.invoiceNumber || r.id || r.ref || "-"}</td>
                              <td className="py-1">{r.customer || r.party || r.title || "-"}</td>
                              <td className="py-1 text-right">₹{Number(r.amount || r.balanceDue || 0).toLocaleString('en-IN')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>


      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODALS & DRAWERS */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isCompanyProfileOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsCompanyProfileOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-gray-50/50 dark:bg-zinc-800/40">
                <div>
                  <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                    <Building size={20} className="text-blue-600" /> Company Master Profile & GST Setup
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Defines your legal entity identity, tax calculations, and dynamic UPI payment QR codes.</p>
                </div>
                <button onClick={() => setIsCompanyProfileOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveCompanyProfile} className="p-6 overflow-y-auto space-y-6 text-sm flex-1">
                {/* 1. Legal & Identity */}
                <div className="space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b pb-1">1. Legal Entity & Tax Identifiers</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Legal Entity Name *</label>
                      <input
                        type="text"
                        required
                        value={companyProfile.legalName}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, legalName: e.target.value })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g. Triotax Advisors Pvt Ltd"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Trade Name (Brand Name)</label>
                      <input
                        type="text"
                        value={companyProfile.tradeName}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, tradeName: e.target.value })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                        placeholder="e.g. TrioTax"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Entity Type *</label>
                      <select
                        value={companyProfile.entityType}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, entityType: e.target.value as any })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      >
                        <option value="Proprietorship">Proprietorship</option>
                        <option value="Partnership">Partnership</option>
                        <option value="LLP">LLP</option>
                        <option value="Pvt Ltd">Pvt Ltd</option>
                        <option value="Public Ltd">Public Ltd</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Company PAN (10 chars) *</label>
                      <input
                        type="text"
                        required
                        maxLength={10}
                        value={companyProfile.pan}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, pan: e.target.value.toUpperCase() })}
                        className="w-full font-mono uppercase border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                        placeholder="AAAAA9999A"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">GSTIN (15 chars) *</label>
                      <input
                        type="text"
                        required
                        maxLength={15}
                        value={companyProfile.gstin}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          const detectedState = getStateFromGSTIN(val);
                          setCompanyProfile({
                            ...companyProfile,
                            gstin: val,
                            state: detectedState || companyProfile.state
                          });
                        }}
                        className="w-full font-mono uppercase border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                        placeholder="29AAAAA9999A1Z5"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Home State (Auto-detected from GSTIN) *</label>
                      <select
                        value={companyProfile.state}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, state: e.target.value })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      >
                        {Object.entries(INDIAN_STATES).map(([code, sName]) => (
                          <option key={code} value={sName}>({code}) {sName}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">CIN / LLPIN (For Companies / LLPs)</label>
                      <input
                        type="text"
                        value={companyProfile.cinLlpin}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, cinLlpin: e.target.value.toUpperCase() })}
                        className="w-full font-mono uppercase border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                        placeholder="e.g. U72900KA2024PTC123456"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Registered Address */}
                <div className="space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b pb-1">2. Registered Address</h4>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Street Address</label>
                    <input
                      type="text"
                      value={companyProfile.registeredAddress.street}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, registeredAddress: { ...companyProfile.registeredAddress, street: e.target.value } })}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      placeholder="Building, Street, Landmark"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">City</label>
                      <input
                        type="text"
                        value={companyProfile.registeredAddress.city}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, registeredAddress: { ...companyProfile.registeredAddress, city: e.target.value } })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">State</label>
                      <input
                        type="text"
                        value={companyProfile.registeredAddress.state}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, registeredAddress: { ...companyProfile.registeredAddress, state: e.target.value } })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">PIN Code (6 digits)</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={companyProfile.registeredAddress.pinCode}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, registeredAddress: { ...companyProfile.registeredAddress, pinCode: e.target.value } })}
                        className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Bank & UPI Configuration */}
                <div className="space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b pb-1">3. Bank Account & Dynamic UPI QR Code</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Account Holder Name</label>
                      <input
                        type="text"
                        value={companyProfile.bankDetails.accountName}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, bankDetails: { ...companyProfile.bankDetails, accountName: e.target.value } })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Bank Name</label>
                      <input
                        type="text"
                        value={companyProfile.bankDetails.bankName}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, bankDetails: { ...companyProfile.bankDetails, bankName: e.target.value } })}
                        className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Account Number</label>
                      <input
                        type="text"
                        value={companyProfile.bankDetails.accountNumber}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, bankDetails: { ...companyProfile.bankDetails, accountNumber: e.target.value } })}
                        className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">IFSC Code (AAAA0999999)</label>
                      <input
                        type="text"
                        maxLength={11}
                        value={companyProfile.bankDetails.ifscCode}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, bankDetails: { ...companyProfile.bankDetails, ifscCode: e.target.value.toUpperCase() } })}
                        className="w-full font-mono uppercase border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">UPI ID (For Invoice QR Code)</label>
                      <input
                        type="text"
                        value={companyProfile.bankDetails.upiId}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, bankDetails: { ...companyProfile.bankDetails, upiId: e.target.value } })}
                        className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                        placeholder="e.g. business@hdfcbank"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Numbering Series Config */}
                <div className="space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-600 dark:text-blue-400 border-b pb-1">4. Document Numbering Configuration (Per Financial Year)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Invoice Prefix</label>
                      <input
                        type="text"
                        value={companyProfile.numberingConfig.invoicePrefix}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, numberingConfig: { ...companyProfile.numberingConfig, invoicePrefix: e.target.value } })}
                        className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Quotation Prefix</label>
                      <input
                        type="text"
                        value={companyProfile.numberingConfig.quotePrefix}
                        onChange={(e) => setCompanyProfile({ ...companyProfile, numberingConfig: { ...companyProfile.numberingConfig, quotePrefix: e.target.value } })}
                        className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t flex justify-end gap-3">
                  <button type="button" onClick={() => setIsCompanyProfileOpen(false)} className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 rounded-lg font-medium">Cancel</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md">Save Company Profile</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 2: ADD CLIENT MASTER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isAddClientOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddClientOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden relative z-10 p-6 flex flex-col max-h-[90vh]">
              <div className="flex justify-between items-center mb-5 border-b pb-3">
                <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                  <Users size={20} className="text-blue-600" /> Add Customer / Client Master
                </h3>
                <button onClick={() => setIsAddClientOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveClient} className="space-y-4 text-sm overflow-y-auto flex-1 p-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Customer / Business Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Acme Enterprises Pvt Ltd"
                      value={clientNameInput}
                      onChange={(e) => setClientNameInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">GST Treatment *</label>
                    <select
                      value={clientGstTreatment}
                      onChange={(e) => setClientGstTreatment(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Registered Business (B2B)">Registered Business (B2B)</option>
                      <option value="Unregistered Business (B2C)">Unregistered Business (B2C)</option>
                      <option value="Consumer">Consumer</option>
                      <option value="Overseas (Export/SEZ)">Overseas (Export / SEZ)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">GSTIN {clientGstTreatment === "Registered Business (B2B)" && "*"}</label>
                    <input
                      type="text"
                      required={clientGstTreatment === "Registered Business (B2B)"}
                      maxLength={15}
                      placeholder="e.g. 29AAAAA9999A1Z5"
                      value={clientGstinInput}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        const st = getStateFromGSTIN(val);
                        setClientGstinInput(val);
                        if (st) setClientStateInput(st);
                      }}
                      className="w-full font-mono uppercase border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Place of Supply (State) *</label>
                    <select
                      value={clientStateInput}
                      onChange={(e) => setClientStateInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      {Object.entries(INDIAN_STATES).map(([code, sName]) => (
                        <option key={code} value={sName}>({code}) {sName}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="Building, Road, Industrial Area"
                    value={clientStreetInput}
                    onChange={(e) => setClientStreetInput(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">City</label>
                    <input
                      type="text"
                      value={clientCityInput}
                      onChange={(e) => setClientCityInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={clientPinInput}
                      onChange={(e) => setClientPinInput(e.target.value)}
                      className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={clientContactName}
                      onChange={(e) => setClientContactName(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Email</label>
                    <input
                      type="email"
                      value={clientEmailInput}
                      onChange={(e) => setClientEmailInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={clientPhoneInput}
                      onChange={(e) => setClientPhoneInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddClientOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm">Save Client</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 3: ADD ITEM MASTER */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isAddItemOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddItemOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center mb-5 border-b pb-3">
                <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                  <Package size={20} className="text-emerald-600" /> Add Product / Service Master
                </h3>
                <button onClick={() => setIsAddItemOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveItem} className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Item / Service Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Secretarial Audit"
                    value={itemNameInput}
                    onChange={(e) => setItemNameInput(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type</label>
                    <select
                      value={itemTypeInput}
                      onChange={(e) => setItemTypeInput(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Service">Service</option>
                      <option value="Goods">Goods</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">HSN / SAC Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 9982"
                      value={itemHsnInput}
                      onChange={(e) => setItemHsnInput(e.target.value)}
                      className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Selling Rate (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="15000"
                      value={itemRateInput}
                      onChange={(e) => setItemRateInput(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Unit</label>
                    <input
                      type="text"
                      placeholder="Service / Units"
                      value={itemUnitInput}
                      onChange={(e) => setItemUnitInput(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">GST Rate (%)</label>
                    <select
                      value={itemGstInput}
                      onChange={(e) => setItemGstInput(Number(e.target.value))}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value={0}>0% (Exempt)</option>
                      <option value={5}>5%</option>
                      <option value={12}>12%</option>
                      <option value={18}>18%</option>
                      <option value={28}>28%</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddItemOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm">Save Item</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 4: CREATE QUOTATION / ESTIMATE */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isCreateQuoteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsCreateQuoteOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-gray-50/50 dark:bg-zinc-800/40">
                <div>
                  <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                    <FileEdit size={20} className="text-emerald-600" /> Create Quotation / Estimate
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">Quote #{companyProfile.numberingConfig.quotePrefix}{companyProfile.numberingConfig.quoteNext}</p>
                </div>
                <button onClick={() => setIsCreateQuoteOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleCreateQuotation} className="p-6 space-y-5 text-sm overflow-y-auto flex-1">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Select Customer *</label>
                    <select
                      value={quoteClientId}
                      onChange={(e) => setQuoteClientId(Number(e.target.value))}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 font-medium text-gray-800 dark:text-white outline-none"
                    >
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.placeOfSupply})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Validity (Expiry Days)</label>
                    <div className="flex gap-2">
                      {[15, 30, 60].map(d => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setQuoteValidDays(d)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${quoteValidDays === d ? "bg-emerald-600 text-white border-emerald-600" : "bg-gray-50 text-gray-600 border-gray-200"}`}
                        >
                          +{d} Days
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Items in Quotation */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">Quote Line Items</h4>
                    <button
                      type="button"
                      onClick={() => setQuoteItems([...quoteItems, { id: Date.now(), itemId: itemsCatalog[0]?.id || 1, description: itemsCatalog[0]?.name || "", hsnSac: itemsCatalog[0]?.hsnSac || "9982", quantity: 1, rate: itemsCatalog[0]?.rate || 10000, discount: 0, gstRate: itemsCatalog[0]?.gstRate || 18 }])}
                      className="text-xs font-semibold text-emerald-600 flex items-center gap-1"
                    >
                      <Plus size={14} /> Add Line Item
                    </button>
                  </div>

                  {quoteItems.map((it, idx) => (
                    <div key={it.id || idx} className="p-3 bg-gray-50 dark:bg-zinc-800/60 rounded-xl space-y-2 border border-gray-100 dark:border-zinc-800">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <input
                            type="text"
                            placeholder="Description"
                            value={it.description}
                            onChange={(e) => {
                              const updated = [...quoteItems];
                              updated[idx].description = e.target.value;
                              setQuoteItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="text"
                            placeholder="HSN/SAC"
                            value={it.hsnSac}
                            onChange={(e) => {
                              const updated = [...quoteItems];
                              updated[idx].hsnSac = e.target.value;
                              setQuoteItems(updated);
                            }}
                            className="w-full text-xs font-mono border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Qty"
                            value={it.quantity}
                            onChange={(e) => {
                              const updated = [...quoteItems];
                              updated[idx].quantity = Math.max(1, parseInt(e.target.value) || 1);
                              setQuoteItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Rate (₹)"
                            value={it.rate}
                            onChange={(e) => {
                              const updated = [...quoteItems];
                              updated[idx].rate = parseFloat(e.target.value) || 0;
                              setQuoteItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-1 text-center">
                          <button
                            type="button"
                            onClick={() => setQuoteItems(quoteItems.filter((_, i) => i !== idx))}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t flex justify-end gap-3">
                  <button type="button" onClick={() => setIsCreateQuoteOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md">Generate Quotation</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 5: CREATE TAX INVOICE */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsCreateInvoiceOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden relative z-10 flex flex-col max-h-[90vh]">
              <div className="p-6 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-gray-50/50 dark:bg-zinc-800/40">
                <div>
                  <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                    <FileText size={20} className="text-blue-600" /> Generate GST Tax Invoice
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">Invoice #{currentInvoiceNumber}</p>
                </div>
                <button onClick={() => setIsCreateInvoiceOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleCreateTaxInvoice} className="p-6 space-y-5 text-sm overflow-y-auto flex-1">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Select Customer *</label>
                    <select
                      value={invoiceClientId}
                      onChange={(e) => setInvoiceClientId(Number(e.target.value))}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 font-medium text-gray-800 dark:text-white outline-none"
                    >
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.placeOfSupply})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Payment Terms</label>
                    <select
                      value={invoiceTerms}
                      onChange={(e) => setInvoiceTerms(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Due on Receipt">Due on Receipt</option>
                      <option value="Net 15">Net 15 Days</option>
                      <option value="Net 30">Net 30 Days</option>
                      <option value="Net 45">Net 45 Days</option>
                      <option value="Net 60">Net 60 Days</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Client PO Reference #</label>
                    <input
                      type="text"
                      placeholder="e.g. PO-2026-99"
                      value={invoicePoNumber}
                      onChange={(e) => setInvoicePoNumber(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {/* Supply Type & Reverse Charge */}
                <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-100 dark:border-blue-900/40 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-gray-800 dark:text-white">Auto Tax Detection: </span>
                    <span className="font-semibold text-blue-600">
                      {isInterStateSupply(clients.find(c => c.id === invoiceClientId)?.placeOfSupply || "", companyProfile.state)
                        ? "Inter-State Supply (IGST Applicable)"
                        : "Intra-State Supply (CGST + SGST Split 50/50)"}
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={invoiceReverseCharge}
                      onChange={(e) => setInvoiceReverseCharge(e.target.checked)}
                      className="rounded"
                    />
                    Reverse Charge (RCM)?
                  </label>
                </div>

                {/* Line Items */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-700 dark:text-gray-300">Invoice Items</h4>
                    <button
                      type="button"
                      onClick={() => setInvoiceItems([...invoiceItems, { id: Date.now(), itemId: itemsCatalog[0]?.id || 1, description: itemsCatalog[0]?.name || "", hsnSac: itemsCatalog[0]?.hsnSac || "9982", quantity: 1, price: itemsCatalog[0]?.rate || 10000, discount: 0, gstRate: itemsCatalog[0]?.gstRate || 18 }])}
                      className="text-xs font-semibold text-blue-600 flex items-center gap-1"
                    >
                      <Plus size={14} /> Add Line Item
                    </button>
                  </div>

                  {invoiceItems.map((it, idx) => (
                    <div key={it.id || idx} className="p-3 bg-gray-50 dark:bg-zinc-800/60 rounded-xl space-y-2 border border-gray-100 dark:border-zinc-800">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-5">
                          <input
                            type="text"
                            placeholder="Description"
                            value={it.description}
                            onChange={(e) => {
                              const updated = [...invoiceItems];
                              updated[idx].description = e.target.value;
                              setInvoiceItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="text"
                            placeholder="HSN/SAC"
                            value={it.hsnSac}
                            onChange={(e) => {
                              const updated = [...invoiceItems];
                              updated[idx].hsnSac = e.target.value;
                              setInvoiceItems(updated);
                            }}
                            className="w-full text-xs font-mono border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Qty"
                            value={it.quantity}
                            onChange={(e) => {
                              const updated = [...invoiceItems];
                              updated[idx].quantity = Math.max(1, parseInt(e.target.value) || 1);
                              setInvoiceItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Price (₹)"
                            value={it.price}
                            onChange={(e) => {
                              const updated = [...invoiceItems];
                              updated[idx].price = parseFloat(e.target.value) || 0;
                              setInvoiceItems(updated);
                            }}
                            className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white dark:bg-zinc-800"
                          />
                        </div>
                        <div className="col-span-1 text-center">
                          <button
                            type="button"
                            onClick={() => setInvoiceItems(invoiceItems.filter((_, i) => i !== idx))}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t flex justify-end gap-3">
                  <button type="button" onClick={() => setIsCreateInvoiceOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md">Create GST Invoice</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MODAL 6: CREATE CREDIT / DEBIT NOTE */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {isAddNoteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddNoteOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center mb-5 border-b pb-3">
                <h3 className="font-bold text-xl text-gray-800 dark:text-white flex items-center gap-2">
                  <Receipt size={20} className="text-indigo-600" /> Issue Credit / Debit Note
                </h3>
                <button onClick={() => setIsAddNoteOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
              </div>

              <form onSubmit={handleSaveNote} className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Note Type *</label>
                    <select
                      value={noteType}
                      onChange={(e) => setNoteType(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Credit Note">Credit Note</option>
                      <option value="Debit Note">Debit Note</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Select Client *</label>
                    <select
                      value={noteClientId}
                      onChange={(e) => setNoteClientId(Number(e.target.value))}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Original Invoice Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. INV/26-27/100"
                      value={noteOrigInv}
                      onChange={(e) => setNoteOrigInv(e.target.value)}
                      className="w-full font-mono border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Original Invoice Date</label>
                    <input
                      type="date"
                      value={noteOrigDate}
                      onChange={(e) => setNoteOrigDate(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Reason for Note</label>
                    <select
                      value={noteReason}
                      onChange={(e) => setNoteReason(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Sales Return">Sales Return</option>
                      <option value="Post-sale Discount">Post-sale Discount</option>
                      <option value="Deficiency in Services">Deficiency in Services</option>
                      <option value="Correction in Invoice">Correction in Invoice</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Taxable Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 5000"
                      value={noteAmount}
                      onChange={(e) => setNoteAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddNoteOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm">Issue Note</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL 7: RECORD PURCHASE BILL */}
        {/* ───────────────────────────────────────────────────────────── */}
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddPurchaseOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <ShoppingBag className="text-emerald-600" size={20} /> Record Purchase Bill
                </h3>
                <button onClick={() => setIsAddPurchaseOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSavePurchase} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Vendor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Hardware Ltd"
                    value={purchaseVendor}
                    onChange={(e) => setPurchaseVendor(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Bill Number</label>
                    <input
                      type="text"
                      placeholder="e.g. PUR-2024-004"
                      value={purchaseBillNo}
                      onChange={(e) => setPurchaseBillNo(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Category</label>
                    <select
                      value={purchaseCategory}
                      onChange={(e) => setPurchaseCategory(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Hardware & Equipment">Hardware & Equipment</option>
                      <option value="Cloud & Servers">Cloud & Servers</option>
                      <option value="Office Supplies">Office Supplies</option>
                      <option value="Professional Fees">Professional Fees</option>
                      <option value="Raw Materials">Raw Materials</option>
                      <option value="Logistics & Shipping">Logistics & Shipping</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Bill Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 25000"
                      value={purchaseAmount}
                      onChange={(e) => setPurchaseAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">GST Paid / ITC (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 4500 (Optional)"
                      value={purchaseGst}
                      onChange={(e) => setPurchaseGst(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Bill Date</label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Payment Status</label>
                    <select
                      value={purchaseStatus}
                      onChange={(e) => setPurchaseStatus(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Paid">Paid</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddPurchaseOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm">Save Purchase Bill</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL 8: ADD BUSINESS EXPENSE */}
        {/* ───────────────────────────────────────────────────────────── */}
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddExpenseOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <DollarSign className="text-blue-600" size={20} /> Add Business Expense
                </h3>
                <button onClick={() => setIsAddExpenseOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveExpense} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Expense Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Office Rent or Team Lunch"
                    value={expenseTitle}
                    onChange={(e) => setExpenseTitle(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Category</label>
                    <select
                      value={expenseCategory}
                      onChange={(e) => setExpenseCategory(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Rent & Facilities">Rent & Facilities</option>
                      <option value="Utilities & Internet">Utilities & Internet</option>
                      <option value="Meals & Entertainment">Meals & Entertainment</option>
                      <option value="Software & Subscriptions">Software & Subscriptions</option>
                      <option value="Marketing & Ads">Marketing & Ads</option>
                      <option value="Travel & Commute">Travel & Commute</option>
                      <option value="Office Supplies">Office Supplies</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 3500"
                      value={expenseAmount}
                      onChange={(e) => setExpenseAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Payment Date</label>
                    <input
                      type="date"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Payment Mode</label>
                    <select
                      value={expenseMode}
                      onChange={(e) => setExpenseMode(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer (NEFT/IMPS)</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddExpenseOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm">Record Expense</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL 9: RECORD PAYMENT TRANSACTION */}
        {/* ───────────────────────────────────────────────────────────── */}
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddPaymentOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <Wallet className="text-indigo-600" size={20} /> Record Cash Flow Transaction
                </h3>
                <button onClick={() => setIsAddPaymentOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSavePayment} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Transaction Type *</label>
                    <select
                      value={paymentType}
                      onChange={(e) => setPaymentType(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none font-bold"
                    >
                      <option value="Inflow">Inflow (+ Collection/Income)</option>
                      <option value="Outflow">Outflow (- Disbursement/Expense)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Amount (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 50000"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Transaction Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Client Invoice Settlement"
                    value={paymentTitle}
                    onChange={(e) => setPaymentTitle(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Counterparty (Client / Vendor)</label>
                  <input
                    type="text"
                    placeholder="e.g. Acme Enterprises India"
                    value={paymentParty}
                    onChange={(e) => setPaymentParty(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="UPI">UPI</option>
                      <option value="NEFT/RTGS">NEFT / RTGS</option>
                      <option value="IMPS">IMPS</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Reference / UTR Number</label>
                    <input
                      type="text"
                      placeholder="e.g. UTR92847291"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Date</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Status</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as any)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    >
                      <option value="Cleared">Cleared</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddPaymentOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm">Save Transaction</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL 10: ADD EMPLOYEE TO PAYROLL */}
        {/* ───────────────────────────────────────────────────────────── */}
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddEmpOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <Users className="text-blue-600" size={20} /> Add Employee to Payroll
                </h3>
                <button onClick={() => setIsAddEmpOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveEmployee} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Employee Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rohit Verma"
                      value={empName}
                      onChange={(e) => setEmpName(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Designation / Role</label>
                    <input
                      type="text"
                      placeholder="e.g. Accounts Manager"
                      value={empRole}
                      onChange={(e) => setEmpRole(e.target.value)}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Basic Salary (₹) *</label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 40000"
                      value={empBasic}
                      onChange={(e) => setEmpBasic(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">HRA (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 8000"
                      value={empHra}
                      onChange={(e) => setEmpHra(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Deductions (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 2400 (PF/PT)"
                      value={empDeductions}
                      onChange={(e) => setEmpDeductions(e.target.value ? parseFloat(e.target.value) : "")}
                      className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                    />
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg flex justify-between items-center text-xs">
                  <span className="font-semibold text-blue-800 dark:text-blue-300">Estimated Net Salary:</span>
                  <span className="font-bold text-sm text-blue-900 dark:text-blue-200">
                    ₹{((Number(empBasic) || 0) + (Number(empHra) || 0) - (Number(empDeductions) || 0)).toFixed(2)}
                  </span>
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddEmpOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm">Save Employee</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL 11: UPLOAD DOCUMENT */}
        {/* ───────────────────────────────────────────────────────────── */}
        {false && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddDocOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden relative z-10 p-6">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  <Upload className="text-blue-600" size={20} /> Upload & Store Document
                </h3>
                <button onClick={() => setIsAddDocOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveDoc} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Document Title / Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GSTR-3B Acknowledgement Oct 2026"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    className="w-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg px-3 py-2 text-gray-800 dark:text-white outline-none"
                  >
                    <option value="Tax Filings">Tax Filings (GST, TDS, ITR)</option>
                    <option value="Registrations">Registrations (COI, PAN, MSME)</option>
                    <option value="Legal & Licenses">Legal & Licenses (FSSAI, Trade, TM)</option>
                    <option value="Financial Statements">Financial Statements & Balance Sheet</option>
                    <option value="Audit Reports">Audit Reports</option>
                    <option value="Invoices & Vouchers">Invoices & Vouchers</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Select File (PDF, DOCX, PNG, JPG)</label>
                  <input
                    type="file"
                    className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>

                <div className="pt-4 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsAddDocOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                  <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-sm">Upload & Save</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* HIDDEN PRINTABLE GST TAX INVOICE TEMPLATE (PDF EXPORT) */}
      {/* ───────────────────────────────────────────────────────────── */}
      {previewInvoice && (
        <div className="fixed left-[-9999px] top-[-9999px]">
          <div ref={invoicePdfRef} className="w-[595px] min-h-[842px] bg-white text-black p-8 font-sans space-y-5 text-xs">
            {/* Header */}
            <div className="border-b-2 border-black pb-4 flex justify-between items-start">
              <div>
                <h1 className="text-xl font-bold text-gray-900 uppercase">{companyProfile.legalName}</h1>
                <p className="font-semibold text-gray-700">{companyProfile.tradeName}</p>
                <p className="text-[11px] text-gray-600 mt-1 max-w-[280px]">
                  {companyProfile.registeredAddress.street}, {companyProfile.registeredAddress.city}, {companyProfile.registeredAddress.state} - {companyProfile.registeredAddress.pinCode}
                </p>
                <p className="font-mono text-[11px] mt-1"><strong>GSTIN:</strong> {companyProfile.gstin}</p>
                <p className="font-mono text-[11px]"><strong>PAN:</strong> {companyProfile.pan} • <strong>CIN:</strong> {companyProfile.cinLlpin}</p>
              </div>

              <div className="text-right">
                <span className="text-lg font-extrabold text-blue-700 uppercase tracking-wider">TAX INVOICE</span>
                <p className="font-mono font-bold text-sm mt-1">#{previewInvoice.invoiceNumber}</p>
                <p className="text-gray-500 mt-0.5">Date: {previewInvoice.invoiceDate}</p>
                <p className="text-gray-500">Due Date: {previewInvoice.dueDate}</p>
                {previewInvoice.poNumber && <p className="text-gray-500 font-mono mt-0.5">PO Ref: {previewInvoice.poNumber}</p>}
              </div>
            </div>

            {/* Billed To & Place of Supply */}
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-3 rounded border border-gray-200">
              <div>
                <span className="text-gray-500 font-bold uppercase text-[10px]">Details of Receiver (Billed To)</span>
                <p className="font-bold text-sm text-gray-900 mt-0.5">{previewInvoice.customer}</p>
                <p className="text-gray-600 mt-0.5">{previewInvoice.billingAddress}</p>
                <p className="font-mono mt-1"><strong>GSTIN:</strong> {previewInvoice.clientGstin || "Unregistered (B2C)"}</p>
              </div>

              <div className="text-right">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Tax & Regulatory Data</span>
                <p className="mt-1"><strong>Place of Supply:</strong> {previewInvoice.placeOfSupply}</p>
                <p><strong>Supply Type:</strong> {previewInvoice.supplyType}</p>
                <p><strong>Reverse Charge:</strong> {previewInvoice.reverseCharge ? "Applicable" : "No"}</p>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full text-left border border-black border-collapse text-[11px]">
              <thead className="bg-gray-100 font-bold border-b border-black">
                <tr>
                  <th className="p-2 border-r border-black">#</th>
                  <th className="p-2 border-r border-black">Item Description</th>
                  <th className="p-2 border-r border-black">HSN/SAC</th>
                  <th className="p-2 border-r border-black text-center">Qty</th>
                  <th className="p-2 border-r border-black text-right">Rate (₹)</th>
                  <th className="p-2 border-r border-black text-right">Taxable</th>
                  <th className="p-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {previewInvoice.items.map((it, idx) => (
                  <tr key={idx} className="border-b border-gray-300">
                    <td className="p-2 border-r border-black">{idx + 1}</td>
                    <td className="p-2 border-r border-black font-medium">{it.description}</td>
                    <td className="p-2 border-r border-black font-mono">{it.hsnSac}</td>
                    <td className="p-2 border-r border-black text-center">{it.quantity}</td>
                    <td className="p-2 border-r border-black text-right">₹{it.price.toFixed(2)}</td>
                    <td className="p-2 border-r border-black text-right">₹{it.taxableAmount.toFixed(2)}</td>
                    <td className="p-2 text-right font-bold">₹{it.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* HSN / SAC Summary Table */}
            <div>
              <span className="font-bold text-[10px] uppercase text-gray-600">HSN / SAC Tax Breakdown (Mandatory under GST)</span>
              <table className="w-full text-left border border-gray-400 border-collapse text-[10px] mt-1">
                <thead className="bg-gray-100 font-semibold border-b border-gray-400">
                  <tr>
                    <th className="p-1 border-r border-gray-400">HSN/SAC</th>
                    <th className="p-1 border-r border-gray-400 text-right">Taxable (₹)</th>
                    {previewInvoice.supplyType.includes("Intra") ? (
                      <>
                        <th className="p-1 border-r border-gray-400 text-right">CGST</th>
                        <th className="p-1 border-r border-gray-400 text-right">SGST</th>
                      </>
                    ) : (
                      <th className="p-1 border-r border-gray-400 text-right">IGST</th>
                    )}
                    <th className="p-1 text-right">Total Tax (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {getHsnSummary(previewInvoice.items, !previewInvoice.supplyType.includes("Intra")).map((h, i) => (
                    <tr key={i} className="border-b border-gray-200">
                      <td className="p-1 border-r border-gray-400 font-mono">{h.hsn}</td>
                      <td className="p-1 border-r border-gray-400 text-right">₹{h.taxable.toFixed(2)}</td>
                      {previewInvoice.supplyType.includes("Intra") ? (
                        <>
                          <td className="p-1 border-r border-gray-400 text-right">₹{h.cgst.toFixed(2)}</td>
                          <td className="p-1 border-r border-gray-400 text-right">₹{h.sgst.toFixed(2)}</td>
                        </>
                      ) : (
                        <td className="p-1 border-r border-gray-400 text-right">₹{h.igst.toFixed(2)}</td>
                      )}
                      <td className="p-1 text-right font-bold">₹{h.totalTax.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Dynamic UPI QR Section */}
            <div className="flex justify-between items-start pt-2 border-t border-black">
              {/* Bank Details & QR */}
              <div className="flex gap-3 items-center">
                {companyProfile.bankDetails.upiId && (
                  <div className="p-2 border border-black rounded text-center">
                    <img
                      src={getUpiQrUrl(companyProfile.bankDetails.upiId, companyProfile.legalName, previewInvoice.amount, previewInvoice.invoiceNumber) || ""}
                      alt="UPI QR"
                      className="w-20 h-20 mx-auto"
                    />
                    <span className="text-[9px] font-bold block mt-1">Scan & Pay via UPI</span>
                  </div>
                )}
                <div className="text-[10px] space-y-0.5">
                  <span className="font-bold uppercase text-gray-500">Bank Settlement Details</span>
                  <p><strong>A/C Name:</strong> {companyProfile.bankDetails.accountName}</p>
                  <p><strong>Bank:</strong> {companyProfile.bankDetails.bankName}</p>
                  <p><strong>A/C No:</strong> {companyProfile.bankDetails.accountNumber}</p>
                  <p><strong>IFSC:</strong> {companyProfile.bankDetails.ifscCode}</p>
                  <p><strong>UPI ID:</strong> {companyProfile.bankDetails.upiId}</p>
                </div>
              </div>

              {/* Financial Totals */}
              <div className="w-56 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Taxable Subtotal:</span>
                  <span>₹{previewInvoice.subtotal.toFixed(2)}</span>
                </div>
                {previewInvoice.supplyType.includes("Intra") ? (
                  <>
                    <div className="flex justify-between text-gray-600">
                      <span>CGST (Central Tax):</span>
                      <span>₹{previewInvoice.cgstTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>SGST (State Tax):</span>
                      <span>₹{previewInvoice.sgstTotal.toFixed(2)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-gray-600">
                    <span>IGST (Integrated Tax):</span>
                    <span>₹{previewInvoice.igstTotal.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm border-t-2 border-black pt-1 mt-1">
                  <span>Grand Total (INR):</span>
                  <span>₹{previewInvoice.amount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Terms & Signatory */}
            <div className="flex justify-between items-end pt-4 border-t border-gray-300 text-[10px]">
              <div className="max-w-[320px] whitespace-pre-line text-gray-500">
                <strong>Terms & Conditions:</strong><br />
                {previewInvoice.terms || companyProfile.defaultTerms}
              </div>
              <div className="text-right">
                <p className="font-bold uppercase text-gray-900">{companyProfile.legalName}</p>
                <div className="h-10"></div>
                <p className="border-t border-black pt-1 inline-block min-w-[140px] text-center font-semibold">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* VISIBLE INVOICE PREVIEW MODAL (EXACT EXCEL FORMAT) */}
      {/* ───────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {activeViewInvoice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveViewInvoice(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden relative z-10 flex flex-col max-h-[92vh]"
            >
              <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-zinc-800 flex justify-between items-center bg-gray-50/50 dark:bg-zinc-800/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center font-bold text-xs">
                    <FileText size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-gray-800 dark:text-white">
                      Tax Invoice #{activeViewInvoice.invoiceNumber}
                    </h3>
                    <p className="text-[11px] text-gray-400">Exact Excel GST Tax Invoice Format</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadInvoicePDF(activeViewInvoice)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Download PDF</span>
                  </button>
                  <button
                    onClick={() => setActiveViewInvoice(null)}
                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Invoice Paper Body */}
              <div className="overflow-y-auto p-6 sm:p-8 bg-slate-100 dark:bg-zinc-950 flex justify-center">
                <div className="w-[720px] bg-white text-slate-900 p-8 rounded shadow-lg border border-slate-300 text-xs font-sans space-y-4">
                  {/* Header: Logo, Company & Invoice Meta */}
                  <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3">
                    <div className="space-y-0.5 max-w-[400px]">
                      {companyProfile.logo && (
                        <img src={companyProfile.logo} alt="Company Logo" className="h-12 max-w-[150px] object-contain mb-1 rounded" />
                      )}
                      <h1 className="font-black text-base uppercase text-slate-900">{companyProfile.legalName}</h1>
                      <p className="text-slate-700 text-xs">{companyProfile.registeredAddress.street}</p>
                      <p className="text-slate-700 text-xs">{companyProfile.registeredAddress.city}, {companyProfile.registeredAddress.state} {companyProfile.registeredAddress.pinCode}</p>
                      <p className="text-slate-700 text-xs">Mobile: {companyProfile.phone || "9108712717"}</p>
                      <p className="text-slate-700 text-xs">Email: {companyProfile.email || "support@triotax.in"}</p>
                      <p className="font-mono text-[11px] text-slate-800 pt-0.5">
                        <strong>GSTIN:</strong> {companyProfile.gstin} | <strong>PAN:</strong> {companyProfile.pan}
                      </p>
                    </div>

                    <div className="text-right space-y-1 min-w-[220px]">
                      <h2 className="text-xl font-black uppercase tracking-wider text-slate-900">TAX INVOICE</h2>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 pb-1">ORIGINAL FOR RECIPIENT</p>
                      <div className="border border-slate-300 rounded text-xs text-left bg-slate-50/50">
                        <div className="grid grid-cols-2 p-1 border-b border-slate-200">
                          <span className="font-bold text-slate-600">Invoice No.:</span>
                          <span className="font-mono font-bold text-right text-slate-900">{activeViewInvoice.invoiceNumber}</span>
                        </div>
                        <div className="grid grid-cols-2 p-1 border-b border-slate-200">
                          <span className="font-semibold text-slate-600">Invoice Date:</span>
                          <span className="text-right font-medium text-slate-800">{activeViewInvoice.invoiceDate}</span>
                        </div>
                        <div className="grid grid-cols-2 p-1 border-b border-slate-200">
                          <span className="font-semibold text-slate-600">Due Date:</span>
                          <span className="text-right font-medium text-slate-800">{activeViewInvoice.dueDate}</span>
                        </div>
                        <div className="grid grid-cols-2 p-1">
                          <span className="font-semibold text-slate-600">Place of Supply:</span>
                          <span className="text-right font-bold text-blue-700">{activeViewInvoice.placeOfSupply}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recipient details (BILL TO & SHIP TO) */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-slate-300 rounded p-3 space-y-0.5 bg-white">
                      <div className="font-extrabold text-[11px] uppercase tracking-wider text-slate-800 pb-1 border-b border-slate-200">BILL TO</div>
                      <p className="font-bold text-sm text-slate-900">{activeViewInvoice.customer}</p>
                      <p className="text-slate-600 text-xs">{activeViewInvoice.billingAddress}</p>
                      <p className="font-mono text-[11px] text-slate-800 pt-1">
                        <strong>GSTIN:</strong> {activeViewInvoice.clientGstin || "Unregistered (B2C)"}
                      </p>
                    </div>

                    <div className="border border-slate-300 rounded p-3 space-y-0.5 bg-white">
                      <div className="font-extrabold text-[11px] uppercase tracking-wider text-slate-800 pb-1 border-b border-slate-200">SHIP TO</div>
                      <p className="font-bold text-sm text-slate-900">{activeViewInvoice.customer}</p>
                      <p className="text-slate-600 text-xs">{activeViewInvoice.billingAddress}</p>
                      <p className="text-[11px] text-slate-400 italic pt-1">Direct destination per GST billing declaration.</p>
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="border border-slate-900 rounded-sm overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white text-[11px] font-bold uppercase tracking-wider">
                          <th className="py-2 px-2 border-r border-slate-700 w-8 text-center">#</th>
                          <th className="py-2 px-2 border-r border-slate-700">ITEM DESCRIPTION</th>
                          <th className="py-2 px-2 border-r border-slate-700 w-24 text-center">HSN</th>
                          <th className="py-2 px-2 border-r border-slate-700 w-14 text-center">QTY</th>
                          <th className="py-2 px-2 border-r border-slate-700 w-24 text-right">RATE (₹)</th>
                          <th className="py-2 px-2 border-r border-slate-700 w-20 text-right">DISCOUNT</th>
                          <th className="py-2 px-2 border-r border-slate-700 w-16 text-center">TAX (%)</th>
                          <th className="py-2 px-2 w-28 text-right">AMOUNT (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300">
                        {activeViewInvoice.items.map((it, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="p-2 border-r border-slate-300 text-center font-bold text-slate-500">{idx + 1}</td>
                            <td className="p-2 border-r border-slate-300 font-semibold text-slate-900">{it.description}</td>
                            <td className="p-2 border-r border-slate-300 text-center font-mono font-bold">{it.hsnSac}</td>
                            <td className="p-2 border-r border-slate-300 text-center font-semibold">{it.quantity}</td>
                            <td className="p-2 border-r border-slate-300 text-right font-semibold">₹{it.price.toFixed(2)}</td>
                            <td className="p-2 border-r border-slate-300 text-right text-slate-600">₹{it.discount.toFixed(2)}</td>
                            <td className="p-2 border-r border-slate-300 text-center font-semibold">{it.gstRate}%</td>
                            <td className="p-2 text-right font-black text-slate-900">₹{it.total.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals Summary */}
                  <div className="flex justify-end pt-1">
                    <div className="w-72 border border-slate-900 rounded-sm overflow-hidden text-xs bg-white">
                      <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                        <span className="font-bold">Taxable Amount</span>
                        <span className="font-bold font-mono">₹{activeViewInvoice.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                        <span>CGST</span>
                        <span className="font-mono">₹{activeViewInvoice.cgstTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                        <span>SGST</span>
                        <span className="font-mono">₹{activeViewInvoice.sgstTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2 border-b border-slate-200 text-slate-700">
                        <span>IGST</span>
                        <span className="font-mono">₹{activeViewInvoice.igstTotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between p-2.5 bg-slate-100 font-black text-sm text-slate-900 border-t-2 border-slate-900">
                        <span>Total Amount</span>
                        <span className="font-mono text-base text-blue-700">₹{activeViewInvoice.amount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bank Details & Signatory */}
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t-2 border-slate-900">
                    <div className="space-y-1">
                      <div className="font-black uppercase tracking-wider text-slate-900 text-xs">BANK DETAILS</div>
                      <p className="text-xs text-slate-700"><strong>Account Name:</strong> {companyProfile.bankDetails.accountName}</p>
                      <p className="text-xs text-slate-700"><strong>Bank:</strong> {companyProfile.bankDetails.bankName}</p>
                      <p className="text-xs text-slate-700 font-mono"><strong>Account No.:</strong> {companyProfile.bankDetails.accountNumber}</p>
                      <p className="text-xs text-slate-700 font-mono"><strong>IFSC Code:</strong> {companyProfile.bankDetails.ifscCode}</p>
                    </div>

                    <div className="text-right flex flex-col justify-between h-full pt-1">
                      <div>
                        <p className="font-bold text-[11px] uppercase text-slate-600">AUTHORISED SIGNATORY FOR</p>
                        <p className="font-black uppercase text-xs text-slate-900 mt-0.5">For {companyProfile.legalName}</p>
                      </div>
                      <div className="pt-8">
                        <div className="inline-block border-t border-slate-900 pt-1 min-w-[180px] text-center font-semibold text-xs text-slate-800">
                          Authorized Signatory
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Terms */}
                  <div className="pt-3 border-t border-slate-300 text-[11px] text-slate-600">
                    <p className="font-bold uppercase text-slate-800 text-[10px] mb-0.5">Terms & Conditions:</p>
                    <p>{activeViewInvoice.terms || companyProfile.defaultTerms}</p>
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

export default UserDashboard;
