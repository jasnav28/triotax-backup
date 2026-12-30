// Exact Indian GST calculation utility (paisawise rounding)
// Same State (isInterState = false)  -> Intra-State: CGST (50%) + SGST (50%), IGST = 0
// Different State (isInterState = true) -> Inter-State: IGST (100%), CGST = 0, SGST = 0

export interface GstSplitResult {
  taxableAmount: number;
  gstRate: number;
  isInterState: boolean;
  supplyType: "INTER_STATE" | "INTRA_STATE";
  supplyLabel: "Different State" | "Same State";
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  total: number;
}

export function round2(n: number): number {
  const safe = Number(n);
  if (!Number.isFinite(safe)) return 0;
  return Number(safe.toFixed(2));
}

export function computeGstSplit(
  taxableAmount: number,
  gstRate: number,
  isInterState: boolean
): GstSplitResult {
  const taxable = round2(Math.max(0, Number(taxableAmount) || 0));
  const rate = Math.max(0, Number(gstRate) || 0);
  const gstAmount = round2((taxable * rate) / 100);

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (rate > 0) {
    if (isInterState) {
      igst = gstAmount;
    } else {
      cgst = round2(gstAmount / 2);
      // Subtract cgst from gstAmount to prevent 1-paisa rounding mismatch (e.g., 9.01 -> 4.51 + 4.50)
      sgst = round2(gstAmount - cgst);
    }
  }

  const tax = round2(cgst + sgst + igst);
  const total = round2(taxable + tax);

  return {
    taxableAmount: taxable,
    gstRate: rate,
    isInterState,
    supplyType: isInterState ? "INTER_STATE" : "INTRA_STATE",
    supplyLabel: isInterState ? "Different State" : "Same State",
    cgst,
    sgst,
    igst,
    tax,
    total,
  };
}

export interface SalesGstAuditRow {
  key: string;
  username: string;
  companyName: string;
  sellerGstin: string;
  sellerState: string;
  date: string;
  refNumber: string;
  docType: "Invoice" | "Credit Note" | "Debit Note";
  isReturn: boolean;
  customerName: string;
  customerGstin: string;
  placeOfSupply: string;
  isInterState: boolean;
  supplyType: "INTER_STATE" | "INTRA_STATE";
  supplyLabel: "Different State" | "Same State";
  taxableValue: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  grandTotal: number;
  status: string;
  items?: any[];
}

export interface SalesGstAuditSummary {
  totalTaxable: number;
  totalCGST: number;
  totalSGST: number;
  totalIGST: number;
  totalTax: number;
  totalSales: number;
  invoiceCount: number;
  returnCount: number;
}

export function inferInterState(record: any, sellerState?: string): boolean {
  if (typeof record?.isInterState === "boolean") return record.isInterState;
  const st = String(record?.supplyType || "").toLowerCase();
  if (st.includes("inter")) return true;
  if (st.includes("intra")) return false;
  if (Number(record?.igstTotal || record?.igst || 0) > 0) return true;
  if (Number(record?.cgstTotal || record?.cgst || 0) > 0 || Number(record?.sgstTotal || record?.sgst || 0) > 0) {
    return false;
  }
  const pos = String(record?.placeOfSupply || record?.customerState || "").trim().toLowerCase();
  const seller = String(sellerState || "").trim().toLowerCase();
  if (pos && seller) return pos !== seller;
  return false;
}

export function buildSalesGstRowsFromUser(user: any, data: any): SalesGstAuditRow[] {
  const rows: SalesGstAuditRow[] = [];
  const username = String(user?.username || "");
  const profile = data?.companyProfile || {};
  const companyName = String(profile.companyName || user?.company_name || user?.companyName || username);
  const sellerGstin = String(profile.gstin || profile.gstNumber || "");
  const sellerState = String(profile.state || "");

  const invoices: any[] = Array.isArray(data?.billingHistory) ? data.billingHistory : [];
  const notes: any[] = Array.isArray(data?.creditDebitNotes) ? data.creditDebitNotes : [];

  invoices.forEach((inv, idx) => {
    const isInter = inferInterState(inv, sellerState);
    const items = Array.isArray(inv?.items) ? inv.items : [];
    const rawSubtotal = Number(inv?.subtotal);
    const rawDiscount = Number(inv?.totalDiscount || inv?.discount || 0);
    const fallbackTaxable = items.reduce(
      (s, it) => s + Math.max(0, (Number(it?.quantity) || 1) * (Number(it?.price ?? it?.rate) || 0) - (Number(it?.discount) || 0)),
      0
    );
    const taxableValue = round2(
      Number.isFinite(inv?.taxableAmount)
        ? Number(inv.taxableAmount)
        : Number.isFinite(rawSubtotal) && rawSubtotal > 0
        ? Math.max(0, rawSubtotal - rawDiscount)
        : fallbackTaxable > 0
        ? fallbackTaxable
        : Math.max(0, (Number(inv?.amount) || 0) - (Number(inv?.taxTotal) || 0))
    );

    const effectiveRate = Number.isFinite(inv?.gstRate) && Number(inv.gstRate) >= 0
      ? Number(inv.gstRate)
      : items.length > 0 && Number(items[0]?.gstRate) > 0
      ? Number(items[0].gstRate)
      : taxableValue > 0 && Number(inv?.taxTotal) > 0
      ? round2((Number(inv.taxTotal) / taxableValue) * 100)
      : 0;

    let cgst = round2(Number(inv?.cgstTotal ?? inv?.cgst ?? 0));
    let sgst = round2(Number(inv?.sgstTotal ?? inv?.sgst ?? 0));
    let igst = round2(Number(inv?.igstTotal ?? inv?.igst ?? 0));

    // Recompute exact paisawise split if stored splits are missing or mismatched
    if (cgst + sgst + igst === 0 && (effectiveRate > 0 || Number(inv?.taxTotal) > 0)) {
      const split = computeGstSplit(taxableValue, effectiveRate, isInter);
      cgst = split.cgst;
      sgst = split.sgst;
      igst = split.igst;
    } else if (!isInter && cgst > 0 && sgst > 0) {
      const totalTaxStored = round2(cgst + sgst);
      cgst = round2(totalTaxStored / 2);
      sgst = round2(totalTaxStored - cgst);
    }

    const totalTax = round2(cgst + sgst + igst);
    const grandTotal = round2(Number(inv?.amount) > 0 ? Number(inv.amount) : taxableValue + totalTax);

    rows.push({
      key: `inv-${username}-${inv?.id ?? idx}`,
      username,
      companyName,
      sellerGstin,
      sellerState,
      date: String(inv?.invoiceDate || inv?.date || ""),
      refNumber: String(inv?.invoiceNumber || `INV-${idx + 1}`),
      docType: "Invoice",
      isReturn: false,
      customerName: String(inv?.customer || inv?.clientName || "Customer"),
      customerGstin: String(inv?.clientGstin || inv?.customerGstin || "URP"),
      placeOfSupply: String(inv?.placeOfSupply || inv?.customerState || (isInter ? "Other State" : sellerState || "—")),
      isInterState: isInter,
      supplyType: isInter ? "INTER_STATE" : "INTRA_STATE",
      supplyLabel: isInter ? "Different State" : "Same State",
      taxableValue,
      gstRate: effectiveRate,
      cgst,
      sgst,
      igst,
      totalTax,
      grandTotal,
      status: String(inv?.status || "Unpaid"),
      items,
    });
  });

  notes.forEach((note, idx) => {
    const isCredit = String(note?.type || "").toLowerCase().includes("credit");
    const matchedInv = invoices.find((i) => i.invoiceNumber === note?.originalInvoiceNumber);
    const isInter = inferInterState(
      typeof note?.isInterState === "boolean" ? note : matchedInv || note,
      sellerState
    );
    const baseTaxable = round2(Math.max(0, Number(note?.taxableValue ?? note?.amount ?? 0)));
    const rate =
      Number.isFinite(note?.gstRate) && Number(note.gstRate) >= 0
        ? Number(note.gstRate)
        : matchedInv && Number(matchedInv?.taxTotal) > 0 && Number(matchedInv?.subtotal) > 0
        ? round2((Number(matchedInv.taxTotal) / Math.max(1, Number(matchedInv.subtotal) - Number(matchedInv.totalDiscount || 0))) * 100)
        : baseTaxable > 0 && Number(note?.taxAmount) > 0
        ? round2((Number(note.taxAmount) / baseTaxable) * 100)
        : 18;

    const split =
      Number(note?.cgst || note?.sgst || note?.igst) > 0
        ? {
            cgst: round2(Number(note.cgst || 0)),
            sgst: round2(Number(note.sgst || 0)),
            igst: round2(Number(note.igst || 0)),
            tax: round2(Number(note.cgst || 0) + Number(note.sgst || 0) + Number(note.igst || 0)),
          }
        : computeGstSplit(baseTaxable, rate, isInter);

    const sign = isCredit ? -1 : 1;
    const grand = round2(Number(note?.grandTotal) > 0 ? Number(note.grandTotal) : baseTaxable + split.tax);

    rows.push({
      key: `note-${username}-${note?.id ?? idx}`,
      username,
      companyName,
      sellerGstin,
      sellerState,
      date: String(note?.date || ""),
      refNumber: String(note?.noteNumber || `NOTE-${idx + 1}`),
      docType: isCredit ? "Credit Note" : "Debit Note",
      isReturn: isCredit,
      customerName: String(note?.clientName || matchedInv?.customer || "Customer"),
      customerGstin: String(note?.customerGstin || matchedInv?.clientGstin || "URP"),
      placeOfSupply: String(note?.placeOfSupply || matchedInv?.placeOfSupply || (isInter ? "Other State" : sellerState || "—")),
      isInterState: isInter,
      supplyType: isInter ? "INTER_STATE" : "INTRA_STATE",
      supplyLabel: isInter ? "Different State" : "Same State",
      taxableValue: round2(sign * baseTaxable),
      gstRate: rate,
      cgst: round2(sign * split.cgst),
      sgst: round2(sign * split.sgst),
      igst: round2(sign * split.igst),
      totalTax: round2(sign * split.tax),
      grandTotal: round2(sign * grand),
      status: String(note?.status || "Issued"),
    });
  });

  return rows;
}

export function summarizeSalesGstRows(rows: SalesGstAuditRow[]): SalesGstAuditSummary {
  return rows.reduce<SalesGstAuditSummary>(
    (acc, r) => {
      acc.totalTaxable = round2(acc.totalTaxable + r.taxableValue);
      acc.totalCGST = round2(acc.totalCGST + r.cgst);
      acc.totalSGST = round2(acc.totalSGST + r.sgst);
      acc.totalIGST = round2(acc.totalIGST + r.igst);
      acc.totalTax = round2(acc.totalTax + r.totalTax);
      acc.totalSales = round2(acc.totalSales + r.grandTotal);
      if (r.isReturn) acc.returnCount += 1;
      else acc.invoiceCount += 1;
      return acc;
    },
    {
      totalTaxable: 0,
      totalCGST: 0,
      totalSGST: 0,
      totalIGST: 0,
      totalTax: 0,
      totalSales: 0,
      invoiceCount: 0,
      returnCount: 0,
    }
  );
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadSalesGstCsv(rows: SalesGstAuditRow[], label = "all-users") {
  const header = [
    "COMPANY NAME",
    "USERNAME",
    "SELLER GSTIN",
    "DATE",
    "INVOICE / NOTE #",
    "DOCUMENT TYPE",
    "CUSTOMER NAME",
    "CUSTOMER GSTIN",
    "PLACE OF SUPPLY",
    "SUPPLY TYPE",
    "TAXABLE VALUE (INR)",
    "GST RATE (%)",
    "CGST (INR)",
    "SGST (INR)",
    "IGST (INR)",
    "TOTAL TAX (INR)",
    "INVOICE TOTAL (INR)",
    "STATUS",
  ];

  const dataRows = rows.map((r) => [
    r.companyName,
    r.username,
    r.sellerGstin || "-",
    r.date,
    r.refNumber,
    r.docType,
    r.customerName,
    r.customerGstin || "URP",
    r.placeOfSupply,
    r.supplyLabel,
    r.taxableValue.toFixed(2),
    String(r.gstRate),
    r.cgst.toFixed(2),
    r.sgst.toFixed(2),
    r.igst.toFixed(2),
    r.totalTax.toFixed(2),
    r.grandTotal.toFixed(2),
    r.status,
  ]);

  const summary = summarizeSalesGstRows(rows);
  dataRows.push([
    "TOTAL (NET AFTER RETURNS)",
    "",
    "",
    "",
    `${summary.invoiceCount} inv / ${summary.returnCount} ret`,
    "",
    "",
    "",
    "",
    "",
    summary.totalTaxable.toFixed(2),
    "",
    summary.totalCGST.toFixed(2),
    summary.totalSGST.toFixed(2),
    summary.totalIGST.toFixed(2),
    summary.totalTax.toFixed(2),
    summary.totalSales.toFixed(2),
    "",
  ]);

  const csv = [header, ...dataRows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safe = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "all-users";
  a.href = url;
  a.download = `triotax-users-sales-gst-${safe}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
