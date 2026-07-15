import React, { useState } from "react";
import { 
  X, 
  Download, 
  Landmark, 
  ShieldAlert, 
  FileSpreadsheet, 
  Image, 
  FileText,
  User,
  Calendar,
  Settings,
  Sliders,
  CheckCircle2
} from "lucide-react";
import { Transaction, Invoice, CashVoucher, SystemSettings, Payment } from "../types";
import { downloadPDF, downloadWord, downloadImage, downloadExcelFormatted } from "../utils/exportUtils";

interface CetakKewanganModalProps {
  isOpen: boolean;
  onClose: () => void;
  subTab: "aliran-tunai" | "invois" | "baucer";
  transactions: Transaction[];
  invoices: Invoice[];
  vouchers: CashVoucher[];
  payments?: Payment[];
  settings: SystemSettings;
}

interface UnifiedReportItem {
  id: string;
  perkara: string;
  tarikh: string;
  kebajikan: number | null;
  keceriaan: number | null;
  kecemerlangan: number | null;
  lain_lain: number | null;
  jumlah: number;
}

// Map any lajur, kategori, or description keyword to the exact 4 columns requested
function mapLajurToColumn(
  lajur?: string, 
  kategori?: string, 
  description?: string
): "kebajikan" | "keceriaan" | "kecemerlangan" | "lain_lain" {
  const cleanLajur = (lajur || "").toLowerCase();
  const cleanKategori = (kategori || "").toLowerCase();
  const cleanDesc = (description || "").toLowerCase();

  // 1. Kebajikan
  if (
    cleanLajur.includes("kebajikan") || 
    cleanKategori.includes("kebajikan") || 
    cleanDesc.includes("kebajikan") || 
    cleanDesc.includes("bantuan") || 
    cleanDesc.includes("anak yatim") || 
    cleanDesc.includes("fakir") || 
    cleanDesc.includes("miskin") || 
    cleanDesc.includes("asnaf")
  ) {
    return "kebajikan";
  }

  // 2. Keceriaan
  if (
    cleanLajur.includes("keceriaan") || 
    cleanLajur.includes("pbs") ||
    cleanKategori.includes("keceriaan") || 
    cleanKategori.includes("pbs") ||
    cleanDesc.includes("keceriaan") || 
    cleanDesc.includes("ceria") || 
    cleanDesc.includes("hias") || 
    cleanDesc.includes("cat ") || 
    cleanDesc.includes("pembangunan") ||
    cleanDesc.includes("kemudahan") ||
    cleanDesc.includes("sukan") || 
    cleanDesc.includes("bola") || 
    cleanDesc.includes("merentas desa") || 
    cleanDesc.includes("padang") ||
    cleanDesc.includes("piala") ||
    cleanDesc.includes("kejohanan")
  ) {
    return "keceriaan";
  }

  // 3. Kecemerlangan (includes Akademik, Agama, ICT)
  if (
    cleanLajur.includes("kecemerlangan") || 
    cleanLajur.includes("akademik") || 
    cleanLajur.includes("ict") || 
    cleanLajur.includes("komputer") || 
    cleanLajur.includes("agama") || 
    cleanKategori.includes("kecemerlangan") || 
    cleanKategori.includes("akademik") || 
    cleanKategori.includes("ict") || 
    cleanKategori.includes("agama") || 
    cleanKategori.includes("peperiksaan") || 
    cleanDesc.includes("kecemerlangan") || 
    cleanDesc.includes("akademik") || 
    cleanDesc.includes("spm") || 
    cleanDesc.includes("buku") || 
    cleanDesc.includes("latih tubi") || 
    cleanDesc.includes("kertas") || 
    cleanDesc.includes("modul") || 
    cleanDesc.includes("peperiksaan") || 
    cleanDesc.includes("kelas tambahan") || 
    cleanDesc.includes("seminar") ||
    cleanDesc.includes("stpm") ||
    cleanDesc.includes("ict") || 
    cleanDesc.includes("komputer") || 
    cleanDesc.includes("printer") || 
    cleanDesc.includes("internet") || 
    cleanDesc.includes("wifi") || 
    cleanDesc.includes("papan pintar") || 
    cleanDesc.includes("makmal") || 
    cleanDesc.includes("sistem") ||
    cleanDesc.includes("agama") || 
    cleanDesc.includes("surau") || 
    cleanDesc.includes("solat") || 
    cleanDesc.includes("ramadhan") || 
    cleanDesc.includes("ustaz") || 
    cleanDesc.includes("penceramah") || 
    cleanDesc.includes("ihya") || 
    cleanDesc.includes("maulidur") ||
    cleanDesc.includes("bacaan yasin")
  ) {
    return "kecemerlangan";
  }

  // 4. Lain-lain (Default / General / Am)
  return "lain_lain";
}

// Helper function to consolidate transactions list and combine individual student payments or similar descriptions
function consolidateTransactionsList(txs: Transaction[]): Transaction[] {
  const grouped: { [key: string]: Transaction & { count: number; dates: string[] } } = {};

  txs.forEach((t) => {
    let key = "";
    let displayPenerangan = t.penerangan;

    // Detect individual student payments (synced from payments)
    const isPayment = t.id.startsWith("tx_pay_") || 
                      t.penerangan.startsWith("Bayaran Yuran:") || 
                      t.penerangan.includes(" - Pelajar:");

    if (isPayment) {
      // Group all student payments under their respective Fee Name
      let feeNama = "Yuran PIBG";
      const match = t.penerangan.match(/Bayaran Yuran:\s*(.*?)\s*-\s*Pelajar:/);
      if (match && match[1]) {
        feeNama = match[1].trim();
      } else {
        const secondMatch = t.penerangan.match(/Bayaran Yuran:\s*(.*)/);
        if (secondMatch && secondMatch[1]) {
          feeNama = secondMatch[1].trim();
        }
      }
      key = `pay_${t.jenis}_${feeNama}`;
      displayPenerangan = `Kutipan Yuran: ${feeNama}`;
    } else {
      // Group other normal transactions with identical details (description, type, category, and ledger column)
      key = `normal_${t.jenis}_${t.kategori || ""}_${t.lajur || ""}_${t.penerangan.trim()}`;
    }

    if (!grouped[key]) {
      grouped[key] = {
        id: isPayment ? `grouped_pay_${key}` : t.id,
        tarikh: t.tarikh,
        jenis: t.jenis,
        jumlah: 0,
        kategori: t.kategori || "Lain-lain",
        penerangan: displayPenerangan,
        rujukan: isPayment ? "Konsolidasikan" : (t.rujukan || "-"),
        oleh: t.oleh || "Sistem",
        lajur: t.lajur || "Lain-lain",
        count: 0,
        dates: []
      };
    }

    grouped[key].jumlah += t.jumlah;
    grouped[key].count += 1;
    if (t.tarikh) {
      grouped[key].dates.push(t.tarikh);
    }
  });

  // Convert map back to array and sort by type (Masuk first, then Keluar) and latest date
  return Object.values(grouped).map((g) => {
    if (g.dates.length > 0) {
      const sorted = [...g.dates].sort();
      g.tarikh = sorted[sorted.length - 1]; // Use the latest transaction date
    }
    if (g.count > 1) {
      if (g.penerangan.startsWith("Kutipan Yuran:")) {
        g.penerangan = `${g.penerangan} (Terkumpul - ${g.count} Pelajar)`;
        g.rujukan = "Pelbagai Resit";
      } else {
        g.penerangan = `${g.penerangan} (Gabungan ${g.count} rekod)`;
        g.rujukan = "Ruj. Pelbagai";
      }
    }
    return g;
  });
}

export default function CetakKewanganModal({
  isOpen,
  onClose,
  subTab,
  transactions,
  invoices,
  vouchers,
  payments = [],
  settings,
}: CetakKewanganModalProps) {
  if (!isOpen) return null;

  // Local state for active tab within print preview
  const [activeReportType, setActiveReportType] = useState<"penyata-rasmi" | "aliran-tunai" | "invois" | "baucer">(
    subTab === "aliran-tunai" ? "penyata-rasmi" : subTab
  );

  // Auto-consolidate similar items and student payments to prevent print out bloat (default to true)
  const [autoConsolidate, setAutoConsolidate] = useState<boolean>(true);

  // Signatures and Dates Customizable State
  const [tarikhBerakhir, setTarikhBerakhir] = useState<string>(() => {
    const currentYear = new Date().getFullYear();
    return `31 DISEMBER ${currentYear}`;
  });
  const [namaBendahari, setNamaBendahari] = useState<string>("PN. SUHARNI BINTI HUSSIN");
  const [namaPemeriksaGuru, setNamaPemeriksaGuru] = useState<string>("EN. MOHD JAFRI BIN OTHMAN");
  const [namaPemeriksaIbubapa, setNamaPemeriksaIbubapa] = useState<string>("EN. ABDUL WAHAB BIN ABDUL RAHMAN");
  const [namaYDP, setNamaYDP] = useState<string>("EN. ABDUL MANAN BIN ABDUL HAMID");

  const today = new Date().toLocaleDateString("ms-MY", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Function to create standard 4-column values
  const getColumnValues = (jumlah: number, lajur?: string, kategori?: string, description?: string) => {
    const col = mapLajurToColumn(lajur, kategori, description);
    return {
      kebajikan: col === "kebajikan" ? jumlah : null,
      keceriaan: col === "keceriaan" ? jumlah : null,
      kecemerlangan: col === "kecemerlangan" ? jumlah : null,
      lain_lain: col === "lain_lain" ? jumlah : null,
    };
  };

  // 1. CONSOLIDATE INCOME (PENDAPATAN)
  const incomeItems: UnifiedReportItem[] = [];

  // A. Add cash/manual inflow transactions (ALWAYS exclude individual student payments because they are consolidated cleanly in Part B)
  const rawInflows = transactions.filter(
    (t) => t.jenis === "Masuk" && !t.id.startsWith("tx_pay_") && !t.penerangan.startsWith("Bayaran Yuran:")
  );

  if (autoConsolidate) {
    // Group manual inflows with exact same description to avoid pollution
    const groupedInflows: { [key: string]: UnifiedReportItem & { count: number; dates: string[] } } = {};
    rawInflows.forEach((t) => {
      const key = `${t.penerangan.trim()}_${t.kategori || ""}_${t.lajur || ""}`;
      const vals = getColumnValues(t.jumlah, t.lajur, t.kategori, t.penerangan);
      if (!groupedInflows[key]) {
        groupedInflows[key] = {
          id: `grouped_in_${t.id}`,
          perkara: t.penerangan,
          tarikh: t.tarikh,
          kebajikan: vals.kebajikan,
          keceriaan: vals.keceriaan,
          kecemerlangan: vals.kecemerlangan,
          lain_lain: vals.lain_lain,
          jumlah: t.jumlah,
          count: 1,
          dates: [t.tarikh],
        };
      } else {
        groupedInflows[key].jumlah += t.jumlah;
        groupedInflows[key].count += 1;
        if (vals.kebajikan !== null) groupedInflows[key].kebajikan = (groupedInflows[key].kebajikan || 0) + vals.kebajikan;
        if (vals.keceriaan !== null) groupedInflows[key].keceriaan = (groupedInflows[key].keceriaan || 0) + vals.keceriaan;
        if (vals.kecemerlangan !== null) groupedInflows[key].kecemerlangan = (groupedInflows[key].kecemerlangan || 0) + vals.kecemerlangan;
        if (vals.lain_lain !== null) groupedInflows[key].lain_lain = (groupedInflows[key].lain_lain || 0) + vals.lain_lain;
        groupedInflows[key].dates.push(t.tarikh);
      }
    });

    Object.values(groupedInflows).forEach((g) => {
      const sorted = [...g.dates].sort();
      const latestDate = sorted[sorted.length - 1] || new Date().toISOString().split("T")[0];
      incomeItems.push({
        id: g.id,
        perkara: g.count > 1 ? `${g.perkara} (Gabungan ${g.count} rekod)` : g.perkara,
        tarikh: latestDate,
        kebajikan: g.kebajikan,
        keceriaan: g.keceriaan,
        kecemerlangan: g.kecemerlangan,
        lain_lain: g.lain_lain,
        jumlah: g.jumlah,
      });
    });
  } else {
    rawInflows.forEach((t) => {
      incomeItems.push({
        id: `tx_${t.id}`,
        perkara: t.penerangan,
        tarikh: t.tarikh,
        ...getColumnValues(t.jumlah, t.lajur, t.kategori, t.penerangan),
        jumlah: t.jumlah,
      });
    });
  }

  // B. Group paid student fees to avoid individual row pollution (aggregate cleanly)
  const feeGroups: { [key: string]: { jumlah: number; dates: string[] } } = {};
  payments
    .filter((p) => p.status === "Sudah Bayar")
    .forEach((p) => {
      if (!feeGroups[p.feeNama]) {
        feeGroups[p.feeNama] = { jumlah: 0, dates: [] };
      }
      feeGroups[p.feeNama].jumlah += p.jumlah;
      if (p.tarikh) feeGroups[p.feeNama].dates.push(p.tarikh);
    });

  Object.keys(feeGroups).forEach((feeNama) => {
    const group = feeGroups[feeNama];
    const sortedDates = [...group.dates].sort();
    const latestDate = sortedDates[sortedDates.length - 1] || new Date().toISOString().split("T")[0];
    incomeItems.push({
      id: `fee_${feeNama}`,
      perkara: `Kutipan yuran: ${feeNama}`,
      tarikh: latestDate,
      ...getColumnValues(group.jumlah, undefined, "Sumbangan", feeNama),
      jumlah: group.jumlah,
    });
  });

  // C. Add paid invoices (revenue from vendor/canteen)
  invoices
    .filter((i) => i.status === "Sudah Bayar")
    .forEach((i) => {
      incomeItems.push({
        id: `inv_${i.id}`,
        perkara: `Sumbangan Invois (${i.invoisNo}): ${i.perkara} - ${i.kepada}`,
        tarikh: i.tarikhBayaran || i.tarikh,
        ...getColumnValues(i.jumlah, i.lajur, undefined, i.perkara),
        jumlah: i.jumlah,
      });
    });

  // 2. CONSOLIDATE EXPENSES (PENGELUARAN / PERBELANJAAN)
  const expenseItems: UnifiedReportItem[] = [];

  // A. Add cash/manual outflow transactions
  const rawOutflows = transactions.filter((t) => t.jenis === "Keluar");

  if (autoConsolidate) {
    // Group manual outflows with exact same description to avoid pollution
    const groupedOutflows: { [key: string]: UnifiedReportItem & { count: number; dates: string[] } } = {};
    rawOutflows.forEach((t) => {
      const key = `${t.penerangan.trim()}_${t.kategori || ""}_${t.lajur || ""}`;
      const vals = getColumnValues(t.jumlah, t.lajur, t.kategori, t.penerangan);
      if (!groupedOutflows[key]) {
        groupedOutflows[key] = {
          id: `grouped_out_${t.id}`,
          perkara: t.penerangan,
          tarikh: t.tarikh,
          kebajikan: vals.kebajikan,
          keceriaan: vals.keceriaan,
          kecemerlangan: vals.kecemerlangan,
          lain_lain: vals.lain_lain,
          jumlah: t.jumlah,
          count: 1,
          dates: [t.tarikh],
        };
      } else {
        groupedOutflows[key].jumlah += t.jumlah;
        groupedOutflows[key].count += 1;
        if (vals.kebajikan !== null) groupedOutflows[key].kebajikan = (groupedOutflows[key].kebajikan || 0) + vals.kebajikan;
        if (vals.keceriaan !== null) groupedOutflows[key].keceriaan = (groupedOutflows[key].keceriaan || 0) + vals.keceriaan;
        if (vals.kecemerlangan !== null) groupedOutflows[key].kecemerlangan = (groupedOutflows[key].kecemerlangan || 0) + vals.kecemerlangan;
        if (vals.lain_lain !== null) groupedOutflows[key].lain_lain = (groupedOutflows[key].lain_lain || 0) + vals.lain_lain;
        groupedOutflows[key].dates.push(t.tarikh);
      }
    });

    Object.values(groupedOutflows).forEach((g) => {
      const sorted = [...g.dates].sort();
      const latestDate = sorted[sorted.length - 1] || new Date().toISOString().split("T")[0];
      expenseItems.push({
        id: g.id,
        perkara: g.count > 1 ? `${g.perkara} (Gabungan ${g.count} rekod)` : g.perkara,
        tarikh: latestDate,
        kebajikan: g.kebajikan,
        keceriaan: g.keceriaan,
        kecemerlangan: g.kecemerlangan,
        lain_lain: g.lain_lain,
        jumlah: g.jumlah,
      });
    });
  } else {
    rawOutflows.forEach((t) => {
      expenseItems.push({
        id: `tx_${t.id}`,
        perkara: t.penerangan,
        tarikh: t.tarikh,
        ...getColumnValues(t.jumlah, t.lajur, t.kategori, t.penerangan),
        jumlah: t.jumlah,
      });
    });
  }

  // B. Add approved cash vouchers (official expenditures)
  vouchers
    .filter((v) => v.status === "Diluluskan")
    .forEach((v) => {
      expenseItems.push({
        id: `vch_${v.id}`,
        perkara: `${v.tujuan} (${v.baucerNo}) - Penerima: ${v.kepada}`,
        tarikh: v.tarikh,
        ...getColumnValues(v.jumlah, v.lajur, undefined, v.tujuan),
        jumlah: v.jumlah,
      });
    });

  // Calculate Column Totals for Income (Pendapatan)
  const total_kebajikan_in = incomeItems.reduce((sum, item) => sum + (item.kebajikan || 0), 0);
  const total_keceriaan_in = incomeItems.reduce((sum, item) => sum + (item.keceriaan || 0), 0);
  const total_kecemerlangan_in = incomeItems.reduce((sum, item) => sum + (item.kecemerlangan || 0), 0);
  const total_lain_lain_in = incomeItems.reduce((sum, item) => sum + (item.lain_lain || 0), 0);
  const grand_total_in = incomeItems.reduce((sum, item) => sum + item.jumlah, 0);

  // Calculate Column Totals for Expenses (Perbelanjaan)
  const total_kebajikan_out = expenseItems.reduce((sum, item) => sum + (item.kebajikan || 0), 0);
  const total_keceriaan_out = expenseItems.reduce((sum, item) => sum + (item.keceriaan || 0), 0);
  const total_kecemerlangan_out = expenseItems.reduce((sum, item) => sum + (item.kecemerlangan || 0), 0);
  const total_lain_lain_out = expenseItems.reduce((sum, item) => sum + (item.lain_lain || 0), 0);
  const grand_total_out = expenseItems.reduce((sum, item) => sum + item.jumlah, 0);

  // Detailed sub-tab specific calculations (Original lists)
  const totalInflow = transactions
    .filter((t) => t.jenis === "Masuk")
    .reduce((sum, t) => sum + t.jumlah, 0);
  const totalOutflow = transactions
    .filter((t) => t.jenis === "Keluar")
    .reduce((sum, t) => sum + t.jumlah, 0);
  const netBalance = totalInflow - totalOutflow;

  const displayTransactions = autoConsolidate ? consolidateTransactionsList(transactions) : transactions;

  const totalInvs = invoices.reduce((sum, i) => sum + i.jumlah, 0);
  const paidInvs = invoices.filter((i) => i.status === "Sudah Bayar").reduce((sum, i) => sum + i.jumlah, 0);
  const unpaidInvs = invoices.filter((i) => i.status === "Belum Bayar").reduce((sum, i) => sum + i.jumlah, 0);

  const totalVchs = vouchers.reduce((sum, v) => sum + v.jumlah, 0);
  const approvedVchs = vouchers.filter((v) => v.status === "Diluluskan").reduce((sum, v) => sum + v.jumlah, 0);
  const draftVchs = vouchers.filter((v) => v.status === "Deraf").reduce((sum, v) => sum + v.jumlah, 0);

  let docTitle = "Penyata_Kewangan_Rasmi_PIBG";
  if (activeReportType === "aliran-tunai") docTitle = "Penyata_Aliran_Tunai_PIBG";
  if (activeReportType === "invois") docTitle = "Penyata_Invois_PIBG";
  if (activeReportType === "baucer") docTitle = "Senarai_Baucer_Tunai_PIBG";

  const fileName = `${docTitle}_${new Date().toISOString().slice(0, 10)}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4" id="print-modal-container">
      
      {/* Modal Container */}
      <div className="bg-slate-50 rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col max-h-[95vh] overflow-hidden border border-slate-200">
        
        {/* Modal Header */}
        <div className="p-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Penjana Penyata Kewangan Rasmi PIBG</h3>
              <p className="text-[10px] text-gray-500">Sesuaikan penyata mengikut reka bentuk rasmi kertas dan cetak atau eksport dengan mudah.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic View Selector Tab Bar inside Modal */}
        <div className="bg-white px-4 py-2 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setActiveReportType("penyata-rasmi")}
            className={`px-3.5 py-1.5 text-xs font-extrabold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeReportType === "penyata-rasmi"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Penyata 4-Lajur Rasmi (Sama Gambar)</span>
          </button>

          <button
            onClick={() => setActiveReportType("aliran-tunai")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeReportType === "aliran-tunai"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Senarai Aliran Tunai Terperinci</span>
          </button>

          <button
            onClick={() => setActiveReportType("invois")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeReportType === "invois"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Penyata Invois Terperinci</span>
          </button>

          <button
            onClick={() => setActiveReportType("baucer")}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              activeReportType === "baucer"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Senarai Baucer Terperinci</span>
          </button>
        </div>

        {/* Configuration Card (Always visible to allow customization of all financial reports) */}
        <div className="mx-4 mt-4 p-4 bg-white rounded-xl border border-slate-200 shadow-3xs space-y-3">
          <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-xs uppercase tracking-wider">
            <Settings className="w-4 h-4" />
            <span>Kemaskini Maklumat Penyata & Pegawai Pentandatangan</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Berakhir Pada (Tarikh Penyata)</label>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={tarikhBerakhir}
                  onChange={(e) => setTarikhBerakhir(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs pl-8 pr-2.5 py-2 rounded-lg text-slate-700 font-extrabold uppercase"
                  placeholder="Contoh: 28 FEBRUARI 2026"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Nama Bendahari PIBG</label>
              <div className="relative">
                <User className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={namaBendahari}
                  onChange={(e) => setNamaBendahari(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs pl-8 pr-2.5 py-2 rounded-lg text-slate-700 font-bold uppercase"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pemeriksa (Wakil Guru)</label>
              <div className="relative">
                <User className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={namaPemeriksaGuru}
                  onChange={(e) => setNamaPemeriksaGuru(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs pl-8 pr-2.5 py-2 rounded-lg text-slate-700 font-bold uppercase"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Pemeriksa (Wakil Ibu Bapa)</label>
              <div className="relative">
                <User className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={namaPemeriksaIbubapa}
                  onChange={(e) => setNamaPemeriksaIbubapa(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs pl-8 pr-2.5 py-2 rounded-lg text-slate-700 font-bold uppercase"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">YDP PIBG</label>
              <div className="relative">
                <User className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  value={namaYDP}
                  onChange={(e) => setNamaYDP(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-xs pl-8 pr-2.5 py-2 rounded-lg text-slate-700 font-bold uppercase"
                />
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoConsolidate}
                onChange={(e) => setAutoConsolidate(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 transition-colors"
              />
              <div className="text-xs">
                <span className="font-extrabold text-slate-700">Gabungkan Yuran & Transaksi Serupa (Syor)</span>
                <span className="text-slate-500 ml-1.5 hidden sm:inline">- Menyatukan ratusan rekod pembayaran pelajar & transaksi sepadan menjadi satu baris mengikut kategori supaya laporan kemas & menjimatkan helaian cetakan.</span>
              </div>
            </label>
          </div>
        </div>

        {/* Action Export Toolbar */}
        <div className="mx-4 mt-4 p-3 bg-indigo-50 border border-indigo-100 rounded-xl grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            onClick={() => downloadPDF("kewangan-printable-area", fileName)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Muat Turun PDF</span>
          </button>
          
          <button
            onClick={() => downloadWord("kewangan-printable-area", fileName)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Dokumen Word</span>
          </button>

          <button
            onClick={() => downloadExcelFormatted("kewangan-printable-area", fileName)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Spreadsheet</span>
          </button>

          <button
            onClick={() => downloadImage("kewangan-printable-area", fileName, "png")}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Image className="w-4 h-4" />
            <span>Imej PNG</span>
          </button>
        </div>

        {/* Scrollable Printable Preview Area */}
        <div className="p-4 sm:p-6 overflow-auto flex-1 bg-slate-200/50 flex justify-start md:justify-center">
          <div className="min-w-[950px] mx-auto my-1">
            <div 
              id="kewangan-printable-area" 
              className="bg-white p-12 w-[950px] shadow-lg rounded-xl text-slate-900 border border-slate-300 font-sans"
            >
              
              {/* ========================================================= */}
              {/* VIEW 1: NEW OFFICIAL PENYATA KEWANGAN 4-LAJUR (SAMA GAMBAR) */}
              {/* ========================================================= */}
              {activeReportType === "penyata-rasmi" && (
                <div className="space-y-6">
                  {/* Official Letterhead */}
                  <div className="border-b-4 border-double border-slate-800 pb-5 mb-6 flex items-center justify-between gap-4">
                    {settings.logoSekolah ? (
                      <img
                        src={settings.logoSekolah}
                        alt="Logo Sekolah"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex flex-col items-center justify-center text-indigo-600 shrink-0 select-none">
                        <Landmark className="w-8 h-8" />
                        <span className="text-[8px] font-bold mt-1 text-center leading-none">LOGO<br/>PIBG</span>
                      </div>
                    )}

                    <div className="flex-1 text-center">
                      <h1 className="text-base sm:text-lg font-black text-slate-950 uppercase leading-none tracking-tight">
                        PERSATUAN IBU BAPA DAN GURU (PIBG)
                      </h1>
                      <h2 className="text-sm font-black text-slate-900 uppercase leading-snug mt-1">
                        SEKOLAH MENENGAH UGAMA (MUIP) DARUL MAKMUR GANCHONG
                      </h2>
                      <p className="text-[8.5px] sm:text-[9.5px] text-slate-600 font-semibold leading-relaxed uppercase mt-1">
                        {settings.alamat || "ALAMAT SEKOLAH"} <br />
                        No. Telefon: {settings.noTelefon || "-"} &bull; E-mel: pibg.smumdmg@gmail.com
                      </p>
                    </div>

                    {settings.logoSampingan ? (
                      <img
                        src={settings.logoSampingan}
                        alt="Logo Sampingan"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 select-none">
                        <span className="text-[7px] font-bold text-center leading-none uppercase">LOGO<br/>SAMPINGAN</span>
                      </div>
                    )}
                  </div>

                  {/* Header Titles */}
                  <div className="text-center space-y-1 mb-6">
                    <h3 className="text-xs sm:text-sm font-black text-slate-950 uppercase tracking-widest border-b-2 border-slate-950 inline-block px-8 pb-1">
                      LAPORAN PENYATA ALIRAN KEWANGAN PIBG
                    </h3>
                    <p className="text-[8.5px] sm:text-[9.5px] text-slate-500 font-bold">
                      BERAKHIR {tarikhBerakhir} &bull; DIJANA PADA {today}
                    </p>
                  </div>

                  {/* 1. PENERIMAAN / PENDAPATAN SECTION */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-slate-950 uppercase tracking-wide underline decoration-2">
                      PENERIMAAN / PENDAPATAN
                    </h4>

                    <div className="border-2 border-slate-800 overflow-hidden">
                      <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                        <thead>
                          <tr className="bg-slate-200/80 text-slate-900 font-black border-b-2 border-slate-800">
                            <th className="p-2 border-r border-slate-800 w-10 text-center uppercase">BI L</th>
                            <th className="p-2 border-r border-slate-800 text-left uppercase">PERKARA</th>
                            <th colSpan={4} className="p-2 text-center uppercase border-b border-slate-800 font-black">PENDAPATAN (RM)</th>
                          </tr>
                          <tr className="bg-slate-100 text-slate-800 font-black border-b border-slate-800 text-[8px] sm:text-[9px] uppercase">
                            <th className="p-1 border-r border-slate-800"></th>
                            <th className="p-1 border-r border-slate-800"></th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KEBAJIKAN</th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KECERIAAN</th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KECEMERLANGAN</th>
                            <th className="p-1.5 text-center w-36">LAIN-LAIN</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-400 font-medium text-slate-900">
                          {incomeItems.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-4 text-center text-slate-400 font-semibold italic">Tiada rekod penerimaan / pendapatan ditemui.</td>
                            </tr>
                          ) : (
                            incomeItems.map((item, index) => (
                              <tr key={item.id} className="hover:bg-slate-50 text-[9px] sm:text-[10px] leading-tight font-semibold">
                                <td className="p-2 border-r border-slate-800 text-center font-mono">{index + 1}</td>
                                <td className="p-2 border-r border-slate-800 max-w-sm leading-snug">{item.perkara}</td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.kebajikan !== null ? item.kebajikan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.keceriaan !== null ? item.keceriaan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.kecemerlangan !== null ? item.kecemerlangan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 text-right font-mono text-slate-950 font-bold">
                                  {item.lain_lain !== null ? item.lain_lain.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                              </tr>
                            ))
                          )}
                          
                          {/* Column Totals Row */}
                          <tr className="bg-slate-50 font-black border-t-2 border-b-2 border-slate-800 text-[9px] sm:text-[10px] uppercase">
                            <td colSpan={2} className="p-2 border-r border-slate-800 text-right tracking-tight font-extrabold text-slate-900">
                              JUMLAH IKUT BAHAGIAN
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_kebajikan_in > 0 ? total_kebajikan_in.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_keceriaan_in > 0 ? total_keceriaan_in.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_kecemerlangan_in > 0 ? total_kecemerlangan_in.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 text-right font-mono text-slate-950">
                              {total_lain_lain_in > 0 ? total_lain_lain_in.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                          </tr>

                          {/* Grand Total Row */}
                          <tr className="bg-slate-200/70 font-black border-b border-slate-800 text-[10px] sm:text-[11px] uppercase">
                            <td colSpan={2} className="p-2.5 border-r border-slate-800 text-right font-black text-slate-950 tracking-wider">
                              JUMLAH PENDAPATAN
                            </td>
                            <td colSpan={4} className="p-2.5 text-center font-mono font-black text-slate-950 text-xs tracking-wider bg-slate-200">
                              RM {grand_total_in.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. PENGELUARAN / PERBELANJAAN SECTION */}
                  <div className="space-y-2 pt-4">
                    <h4 className="text-xs font-black text-slate-950 uppercase tracking-wide underline decoration-2">
                      PENGELUARAN / PERBELANJAAN
                    </h4>

                    <div className="border-2 border-slate-800 overflow-hidden">
                      <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                        <thead>
                          <tr className="bg-slate-200/80 text-slate-900 font-black border-b-2 border-slate-800">
                            <th className="p-2 border-r border-slate-800 w-10 text-center uppercase">BI L</th>
                            <th className="p-2 border-r border-slate-800 text-left uppercase">PERKARA</th>
                            <th colSpan={4} className="p-2 text-center uppercase border-b border-slate-800 font-black">PERBELANJAAN (RM)</th>
                          </tr>
                          <tr className="bg-slate-100 text-slate-800 font-black border-b border-slate-800 text-[8px] sm:text-[9px] uppercase">
                            <th className="p-1 border-r border-slate-800"></th>
                            <th className="p-1 border-r border-slate-800"></th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KEBAJIKAN</th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KECERIAAN</th>
                            <th className="p-1.5 border-r border-slate-800 text-center w-36">KECEMERLANGAN</th>
                            <th className="p-1.5 text-center w-36">LAIN-LAIN</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-400 font-medium text-slate-900">
                          {expenseItems.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-4 text-center text-slate-400 font-semibold italic">Tiada rekod pengeluaran / perbelanjaan ditemui.</td>
                            </tr>
                          ) : (
                            expenseItems.map((item, index) => (
                              <tr key={item.id} className="hover:bg-slate-50 text-[9px] sm:text-[10px] leading-tight font-semibold">
                                <td className="p-2 border-r border-slate-800 text-center font-mono">{index + 1}</td>
                                <td className="p-2 border-r border-slate-800 max-w-sm leading-snug">{item.perkara}</td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.kebajikan !== null ? item.kebajikan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.keceriaan !== null ? item.keceriaan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950 font-bold">
                                  {item.kecemerlangan !== null ? item.kecemerlangan.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                                <td className="p-2 text-right font-mono text-slate-950 font-bold">
                                  {item.lain_lain !== null ? item.lain_lain.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""}
                                </td>
                              </tr>
                            ))
                          )}
                          
                          {/* Column Totals Row */}
                          <tr className="bg-slate-50 font-black border-t-2 border-b-2 border-slate-800 text-[9px] sm:text-[10px] uppercase">
                            <td colSpan={2} className="p-2 border-r border-slate-800 text-right tracking-tight font-extrabold text-slate-900">
                              JUMLAH PERBELANJAAN IKUT BAHAGIAN
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_kebajikan_out > 0 ? total_kebajikan_out.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_keceriaan_out > 0 ? total_keceriaan_out.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 border-r border-slate-800 text-right font-mono text-slate-950">
                              {total_kecemerlangan_out > 0 ? total_kecemerlangan_out.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                            <td className="p-2 text-right font-mono text-slate-950">
                              {total_lain_lain_out > 0 ? total_lain_lain_out.toLocaleString("ms-MY", { minimumFractionDigits: 2 }) : "-"}
                            </td>
                          </tr>

                          {/* Grand Total Row */}
                          <tr className="bg-slate-200/70 font-black border-b border-slate-800 text-[10px] sm:text-[11px] uppercase">
                            <td colSpan={2} className="p-2.5 border-r border-slate-800 text-right font-black text-slate-950 tracking-wider">
                              JUMLAH PERBELANJAAN KESELURUHAN
                            </td>
                            <td colSpan={4} className="p-2.5 text-center font-mono font-black text-slate-950 text-xs tracking-wider bg-slate-200">
                              RM {grand_total_out.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3. KUNCI KIRA-KIRA SECTION */}
                  <div className="pt-4 max-w-lg">
                    <h4 className="text-xs font-black text-slate-950 uppercase tracking-wide underline decoration-2 mb-2">
                      KUNCI KIRA-KIRA BERAKHIR {tarikhBerakhir}
                    </h4>
                    
                    <table className="w-full border-2 border-slate-800 text-[10px] font-bold border-collapse">
                      <tbody>
                        <tr className="border-b border-slate-800">
                          <td className="p-2.5 uppercase bg-slate-100 border-r border-slate-800 font-extrabold">PENDAPATAN</td>
                          <td className="p-2.5 text-right font-mono font-black text-slate-950 w-44 text-xs">
                            RM {grand_total_in.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="p-2.5 uppercase bg-slate-100 border-r border-slate-800 font-extrabold">PERBELANJAAN</td>
                          <td className="p-2.5 text-right font-mono font-black text-slate-950 text-xs">
                            RM {grand_total_out.toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="bg-slate-200 font-black">
                          <td className="p-2.5 uppercase border-r border-slate-800 font-black text-[11px]">LEBIHAN / BAKI</td>
                          <td className={`p-2.5 text-right font-mono font-black text-xs sm:text-sm border-double border-b-4 border-slate-950 ${(grand_total_in - grand_total_out) >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                            RM {(grand_total_in - grand_total_out).toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* VIEW 2: ORIGINAL DETAILED ALIRAN TUNAI TABLE             */}
              {/* ========================================================= */}
              {activeReportType === "aliran-tunai" && (
                <div className="space-y-6">
                  {/* Official Letterhead */}
                  <div className="border-b-4 border-double border-slate-800 pb-5 mb-4 flex items-center justify-between gap-4">
                    {settings.logoSekolah ? (
                      <img
                        src={settings.logoSekolah}
                        alt="Logo Sekolah"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex flex-col items-center justify-center text-indigo-600 shrink-0 select-none">
                        <Landmark className="w-8 h-8" />
                        <span className="text-[8px] font-bold mt-1 text-center leading-none">LOGO<br/>PIBG</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <h1 className="text-sm sm:text-base font-black text-slate-900 uppercase leading-tight tracking-tight">
                        PERSATUAN IBU BAPA DAN GURU (PIBG)
                      </h1>
                      <h2 className="text-[10px] sm:text-xs font-bold text-slate-800 uppercase leading-snug">
                        SEKOLAH MENENGAH UGAMA (MUIP) DARUL MAKMUR GANCHONG
                      </h2>
                      <p className="text-[9px] sm:text-[10px] text-slate-500 leading-relaxed font-semibold mt-1">
                        {settings.alamat} <br />
                        No. Telefon: {settings.noTelefon || "-"}
                      </p>
                    </div>
                    {settings.logoSampingan ? (
                      <img
                        src={settings.logoSampingan}
                        alt="Logo Sampingan"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 select-none">
                        <span className="text-[7px] font-bold text-center leading-none uppercase">LOGO<br/>SAMPINGAN</span>
                      </div>
                    )}
                  </div>

                  <div className="text-center mb-6">
                    <h3 className="text-xs sm:text-sm font-black text-slate-950 uppercase tracking-wider border-b-2 border-slate-800 inline-block px-4 pb-1">
                      LAPORAN PENYATA ALIRAN TUNAI PIBG
                    </h3>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-1.5">
                      Tarikh Dokumen: <span className="text-slate-800">{today}</span> &bull; Dijana Oleh: <span className="text-slate-800">Bendahari PIBG / Pentadbir Sistem</span>
                    </p>
                  </div>

                  {/* Summary Cards inside PDF */}
                  <div className="grid grid-cols-3 gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Jumlah Wang Masuk (In)</span>
                      <span className="text-xs sm:text-sm font-black text-emerald-600 font-mono">RM {totalInflow.toFixed(2)}</span>
                    </div>
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Jumlah Wang Keluar (Out)</span>
                      <span className="text-xs sm:text-sm font-black text-rose-600 font-mono">RM {totalOutflow.toFixed(2)}</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Baki Bersih Semasa</span>
                      <span className={`text-xs sm:text-sm font-black font-mono ${netBalance >= 0 ? "text-indigo-600" : "text-rose-600"}`}>
                        RM {netBalance.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-300 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300">
                        <tr>
                          <th className="p-2 border-r border-slate-300 w-20">Tarikh</th>
                          <th className="p-2 border-r border-slate-300 w-16">Jenis</th>
                          <th className="p-2 border-r border-slate-300 w-28">Kategori</th>
                          <th className="p-2 border-r border-slate-300 w-28">Lajur Ledger</th>
                          <th className="p-2 border-r border-slate-300">Butiran / Penerangan</th>
                          <th className="p-2 border-r border-slate-300 w-24">Rujukan</th>
                          <th className="p-2 text-right w-24">Jumlah (RM)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                        {displayTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-4 text-center text-slate-400">Tiada rekod aliran tunai ditemui.</td>
                          </tr>
                        ) : (
                          displayTransactions.map((t) => (
                            <tr key={t.id} className="hover:bg-slate-50/10">
                              <td className="p-2 border-r border-slate-200 font-mono text-[8px] sm:text-[9px]">{t.tarikh}</td>
                              <td className="p-2 border-r border-slate-200 text-center uppercase font-bold text-[8px] sm:text-[9px]">
                                <span className={t.jenis === "Masuk" ? "text-emerald-700" : "text-rose-700"}>
                                  {t.jenis}
                                </span>
                              </td>
                              <td className="p-2 border-r border-slate-200 text-slate-600">{t.kategori}</td>
                              <td className="p-2 border-r border-slate-200 font-semibold text-[8px] sm:text-[9px]">
                                <span className={`px-1.5 py-0.5 rounded-sm font-extrabold uppercase ${
                                  t.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                  t.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                  t.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                  "bg-slate-100 text-slate-700"
                                }`}>
                                  {t.lajur || "Am / Lain-lain"}
                                </span>
                              </td>
                              <td className="p-2 border-r border-slate-200 font-normal leading-tight">{t.penerangan}</td>
                              <td className="p-2 border-r border-slate-200 font-mono text-slate-500 text-[8px] sm:text-[9px]">{t.rujukan || "-"}</td>
                              <td className={`p-2 text-right font-bold font-mono text-[8px] sm:text-[9px] ${t.jenis === "Masuk" ? "text-emerald-600" : "text-rose-600"}`}>
                                {t.jenis === "Masuk" ? "+" : "-"} RM {t.jumlah.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                        <tr className="bg-slate-50 font-black border-t border-slate-300 text-[8px] sm:text-[9px]">
                          <td colSpan={6} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Wang Masuk (A)</td>
                          <td className="p-2 text-right font-mono text-emerald-600">+ RM {totalInflow.toFixed(2)}</td>
                        </tr>
                        <tr className="bg-slate-50 font-black text-[8px] sm:text-[9px]">
                          <td colSpan={6} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Wang Keluar (B)</td>
                          <td className="p-2 text-right font-mono text-rose-600">- RM {totalOutflow.toFixed(2)}</td>
                        </tr>
                        <tr className="bg-slate-100 font-black border-t border-slate-400 text-[8px] sm:text-[9px]">
                          <td colSpan={6} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Baki Bersih (A - B)</td>
                          <td className={`p-2 text-right font-mono ${netBalance >= 0 ? "text-indigo-700" : "text-rose-600"}`}>
                            RM {netBalance.toFixed(2)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* VIEW 3: ORIGINAL DETAILED INVOIS TABLE                    */}
              {/* ========================================================= */}
              {activeReportType === "invois" && (
                <div className="space-y-6">
                  {/* Official Letterhead */}
                  <div className="border-b-4 border-double border-slate-800 pb-5 mb-4 flex items-center justify-between gap-4">
                    {settings.logoSekolah ? (
                      <img
                        src={settings.logoSekolah}
                        alt="Logo Sekolah"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex flex-col items-center justify-center text-indigo-600 shrink-0 select-none">
                        <Landmark className="w-8 h-8" />
                        <span className="text-[8px] font-bold mt-1 text-center leading-none">LOGO<br/>PIBG</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <h1 className="text-sm sm:text-base font-black text-slate-900 uppercase leading-tight tracking-tight">
                        PERSATUAN IBU BAPA DAN GURU (PIBG)
                      </h1>
                      <h2 className="text-[10px] sm:text-xs font-bold text-slate-800 uppercase leading-snug">
                        SEKOLAH MENENGAH UGAMA (MUIP) DARUL MAKMUR GANCHONG
                      </h2>
                      <p className="text-[9px] sm:text-[10px] text-slate-500 leading-relaxed font-semibold mt-1">
                        {settings.alamat} <br />
                        No. Telefon: {settings.noTelefon || "-"}
                      </p>
                    </div>
                    {settings.logoSampingan ? (
                      <img
                        src={settings.logoSampingan}
                        alt="Logo Sampingan"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 select-none">
                        <span className="text-[7px] font-bold text-center leading-none uppercase">LOGO<br/>SAMPINGAN</span>
                      </div>
                    )}
                  </div>

                  <div className="text-center mb-6">
                    <h3 className="text-xs sm:text-sm font-black text-slate-950 uppercase tracking-wider border-b-2 border-slate-800 inline-block px-4 pb-1">
                      LAPORAN PENYATA INVOIS SYARIKAT & KANTIN PIBG
                    </h3>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-1.5">
                      Tarikh Dokumen: <span className="text-slate-800">{today}</span> &bull; Dijana Oleh: <span className="text-slate-800">Bendahari PIBG / Pentadbir Sistem</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Jumlah Keseluruhan</span>
                      <span className="text-xs sm:text-sm font-black text-slate-700 font-mono">RM {totalInvs.toFixed(2)}</span>
                    </div>
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase font-sans">Telah Dibayar</span>
                      <span className="text-xs sm:text-sm font-black text-emerald-600 font-mono">RM {paidInvs.toFixed(2)}</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Belum Dibayar</span>
                      <span className="text-xs sm:text-sm font-black text-amber-600 font-mono">RM {unpaidInvs.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="border border-slate-300 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300">
                        <tr>
                          <th className="p-2 border-r border-slate-300 w-24">No. Invois</th>
                          <th className="p-2 border-r border-slate-300 w-20">Tarikh</th>
                          <th className="p-2 border-r border-slate-300 w-32">Penerima (Kepada)</th>
                          <th className="p-2 border-r border-slate-300 w-28">Lajur Ledger</th>
                          <th className="p-2 border-r border-slate-300">Perkara / Keperluan</th>
                          <th className="p-2 border-r border-slate-300 w-24 text-center">Status</th>
                          <th className="p-2 text-right w-24">Jumlah (RM)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                        {invoices.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-4 text-center text-slate-400">Tiada rekod invois ditemui.</td>
                          </tr>
                        ) : (
                          invoices.map((i) => (
                            <tr key={i.id} className="hover:bg-slate-50/10">
                              <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900 text-[8px] sm:text-[9px]">{i.invoisNo}</td>
                              <td className="p-2 border-r border-slate-200 font-mono text-[8px] sm:text-[9px]">{i.tarikh}</td>
                              <td className="p-2 border-r border-slate-200 font-bold uppercase">{i.kepada}</td>
                              <td className="p-2 border-r border-slate-200 font-semibold text-[8px] sm:text-[9px]">
                                <span className={`px-1.5 py-0.5 rounded-sm font-extrabold uppercase ${
                                  i.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                  i.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                  i.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                  "bg-slate-100 text-slate-700"
                                }`}>
                                  {i.lajur || "Am / Lain-lain"}
                                </span>
                              </td>
                              <td className="p-2 border-r border-slate-200 font-normal leading-tight">{i.perkara}</td>
                              <td className="p-2 border-r border-slate-200 text-center font-bold text-[8px] sm:text-[9px] uppercase">
                                <span className={
                                  i.status === "Sudah Bayar" ? "text-emerald-700 font-bold" :
                                  i.status === "Belum Bayar" ? "text-amber-700 font-bold" : "text-slate-400"
                                }>
                                  {i.status}
                                </span>
                              </td>
                              <td className="p-2 text-right font-mono font-bold text-slate-950 text-[8px] sm:text-[9px]">
                                RM {i.jumlah.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                        <tr className="bg-slate-50 font-black border-t border-slate-300 text-[8px] sm:text-[9px]">
                          <td colSpan={6} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Keseluruhan Invois</td>
                          <td className="p-2 text-right font-mono text-slate-950 font-bold">RM {totalInvs.toFixed(2)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* VIEW 4: ORIGINAL DETAILED BAUCER TABLE                    */}
              {/* ========================================================= */}
              {activeReportType === "baucer" && (
                <div className="space-y-6">
                  {/* Official Letterhead */}
                  <div className="border-b-4 border-double border-slate-800 pb-5 mb-4 flex items-center justify-between gap-4">
                    {settings.logoSekolah ? (
                      <img
                        src={settings.logoSekolah}
                        alt="Logo Sekolah"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex flex-col items-center justify-center text-indigo-600 shrink-0 select-none">
                        <Landmark className="w-8 h-8" />
                        <span className="text-[8px] font-bold mt-1 text-center leading-none">LOGO<br/>PIBG</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <h1 className="text-sm sm:text-base font-black text-slate-900 uppercase leading-tight tracking-tight">
                        PERSATUAN IBU BAPA DAN GURU (PIBG)
                      </h1>
                      <h2 className="text-[10px] sm:text-xs font-bold text-slate-800 uppercase leading-snug">
                        SEKOLAH MENENGAH UGAMA (MUIP) DARUL MAKMUR GANCHONG
                      </h2>
                      <p className="text-[9px] sm:text-[10px] text-slate-500 leading-relaxed font-semibold mt-1">
                        {settings.alamat} <br />
                        No. Telefon: {settings.noTelefon || "-"}
                      </p>
                    </div>
                    {settings.logoSampingan ? (
                      <img
                        src={settings.logoSampingan}
                        alt="Logo Sampingan"
                        className="w-20 h-20 object-contain shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 select-none">
                        <span className="text-[7px] font-bold text-center leading-none uppercase">LOGO<br/>SAMPINGAN</span>
                      </div>
                    )}
                  </div>

                  <div className="text-center mb-6">
                    <h3 className="text-xs sm:text-sm font-black text-slate-950 uppercase tracking-wider border-b-2 border-slate-800 inline-block px-4 pb-1">
                      LAPORAN SENARAI BAUCER TUNAI KELUAR PIBG
                    </h3>
                    <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-1.5">
                      Tarikh Dokumen: <span className="text-slate-800">{today}</span> &bull; Dijana Oleh: <span className="text-slate-800">Bendahari PIBG / Pentadbir Sistem</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Jumlah Baucer</span>
                      <span className="text-xs sm:text-sm font-black text-slate-700 font-mono">RM {totalVchs.toFixed(2)}</span>
                    </div>
                    <div className="text-center border-r border-slate-200">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase font-sans">Baucer Diluluskan</span>
                      <span className="text-xs sm:text-sm font-black text-emerald-600 font-mono">RM {approvedVchs.toFixed(2)}</span>
                    </div>
                    <div className="text-center">
                      <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Baucer Deraf</span>
                      <span className="text-xs sm:text-sm font-black text-gray-500 font-mono">RM {draftVchs.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="border border-slate-300 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300">
                        <tr>
                          <th className="p-2 border-r border-slate-300 w-24">No. Baucer</th>
                          <th className="p-2 border-r border-slate-300 w-20">Tarikh</th>
                          <th className="p-2 border-r border-slate-300 w-32">Kepada (Penerima)</th>
                          <th className="p-2 border-r border-slate-300 w-28">Lajur Ledger</th>
                          <th className="p-2 border-r border-slate-300">Tujuan Pembayaran</th>
                          <th className="p-2 border-r border-slate-300 w-24 text-center">Status Kelulusan</th>
                          <th className="p-2 text-right w-24">Jumlah (RM)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                        {vouchers.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-4 text-center text-slate-400">Tiada rekod baucer ditemui.</td>
                          </tr>
                        ) : (
                          vouchers.map((v) => (
                            <tr key={v.id} className="hover:bg-slate-50/10">
                              <td className="p-2 border-r border-slate-200 font-mono font-bold text-slate-900 text-[8px] sm:text-[9px]">{v.baucerNo}</td>
                              <td className="p-2 border-r border-slate-200 font-mono text-[8px] sm:text-[9px]">{v.tarikh}</td>
                              <td className="p-2 border-r border-slate-200 font-bold uppercase">{v.kepada}</td>
                              <td className="p-2 border-r border-slate-200 font-semibold text-[8px] sm:text-[9px]">
                                <span className={`px-1.5 py-0.5 rounded-sm font-extrabold uppercase ${
                                  v.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                  v.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                  v.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                  "bg-slate-100 text-slate-700"
                                }`}>
                                  {v.lajur || "Am / Lain-lain"}
                                </span>
                              </td>
                              <td className="p-2 border-r border-slate-200 font-normal leading-tight">{v.tujuan}</td>
                              <td className="p-2 border-r border-slate-200 text-center font-bold text-[8px] sm:text-[9px] uppercase">
                                <span className={
                                  v.status === "Diluluskan" ? "text-emerald-700 font-bold" :
                                  v.status === "Deraf" ? "text-slate-500 font-bold" : "text-rose-500"
                                }>
                                  {v.status}
                                </span>
                              </td>
                              <td className="p-2 text-right font-mono font-bold text-slate-950 text-[8px] sm:text-[9px]">
                                RM {v.jumlah.toFixed(2)}
                              </td>
                            </tr>
                          ))
                        )}
                        <tr className="bg-slate-50 font-black border-t border-slate-300 text-[8px] sm:text-[9px]">
                          <td colSpan={6} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Keseluruhan Baucer</td>
                          <td className="p-2 text-right font-mono text-slate-950 font-bold">RM {totalVchs.toFixed(2)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* UNIFIED SIGNATURES & STAMP PANEL FOR ALL FINANCIAL REPORTS */}
              {/* ========================================================= */}
              <div className="grid grid-cols-4 gap-6 text-[8px] sm:text-[9px] font-bold text-slate-800 pt-8 mt-10 border-t border-slate-300">
                <div className="space-y-12">
                  <p className="leading-snug text-slate-500 uppercase text-[7.5px] tracking-wider">Disediakan Oleh:</p>
                  <div className="pt-2">
                    <p className="font-extrabold text-slate-400">.....................................................</p>
                    <p className="font-black text-slate-950 mt-1 uppercase text-[8.5px] sm:text-[9.5px]">({namaBendahari})</p>
                    <p className="text-slate-500 font-extrabold text-[8px] tracking-wide mt-0.5 uppercase">Bendahari PIBG</p>
                    <p className="text-slate-400 font-bold text-[8px] uppercase leading-none mt-0.5">{settings.namaSekolah || "SMUM DARUL MAKMUR GANCHONG"}</p>
                  </div>
                </div>

                <div className="space-y-12">
                  <p className="leading-snug text-slate-500 uppercase text-[7.5px] tracking-wider">Disemak Oleh:</p>
                  <div className="pt-2">
                    <p className="font-extrabold text-slate-400">.....................................................</p>
                    <p className="font-black text-slate-950 mt-1 uppercase text-[8.5px] sm:text-[9.5px]">({namaPemeriksaGuru})</p>
                    <p className="text-slate-500 font-extrabold text-[8px] tracking-wide mt-0.5 uppercase">Pemeriksa Kunci Kira-kira</p>
                    <p className="text-slate-400 font-bold text-[8px] uppercase leading-none mt-0.5">Wakil Guru</p>
                  </div>
                </div>

                <div className="space-y-12">
                  <p className="leading-snug text-slate-500 uppercase text-[7.5px] tracking-wider">Disemak Oleh:</p>
                  <div className="pt-2">
                    <p className="font-extrabold text-slate-400">.....................................................</p>
                    <p className="font-black text-slate-950 mt-1 uppercase text-[8.5px] sm:text-[9.5px]">({namaPemeriksaIbubapa})</p>
                    <p className="text-slate-500 font-extrabold text-[8px] tracking-wide mt-0.5 uppercase">Pemeriksa Kunci Kira-kira</p>
                    <p className="text-slate-400 font-bold text-[8px] uppercase leading-none mt-0.5">Wakil Ibu bapa</p>
                  </div>
                </div>

                <div className="space-y-12">
                  <p className="leading-snug text-slate-500 uppercase text-[7.5px] tracking-wider">Disahkan Oleh:</p>
                  <div className="pt-2">
                    <p className="font-extrabold text-slate-400">.....................................................</p>
                    <p className="font-black text-slate-950 mt-1 uppercase text-[8.5px] sm:text-[9.5px]">({namaYDP})</p>
                    <p className="text-slate-500 font-extrabold text-[8px] tracking-wide mt-0.5 uppercase">Yang Dipertua PIBG</p>
                    <p className="text-slate-400 font-bold text-[8px] uppercase leading-none mt-0.5">SMUM DARUL MAKMUR GANCHONG</p>
                  </div>
                </div>
              </div>

              {/* Document Legal Stamp / Disclaimer */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-300 mt-8 leading-snug">
                <h5 className="font-extrabold text-[8px] sm:text-[9px] text-slate-800 uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Sijil Pengesahan Sistem & Pematuhan Audit Rasmi</span>
                </h5>
                <p className="text-[7.5px] sm:text-[8px] text-slate-500 font-semibold leading-relaxed">
                  Laporan kewangan ini dijana secara automatik oleh <strong>Sistem Pengurusan Kewangan & Yuran Pintar (e-PIBG)</strong>. Semua kemasukan data aliran tunai, invois dan baucer tunai diselaraskan secara selamat dengan rekod pembayaran digital PIBG untuk menjamin ketelusan akaun. Pengesahan akhir oleh Yang Dipertua (YDP) PIBG memperakui kesahihan aliran dana persatuan demi kebajikan dan kecemerlangan warga sekolah.
                </p>
              </div>

              {/* Universal Report Footer */}
              <div className="text-center text-[8px] text-gray-400 mt-14 border-t border-slate-200 pt-3">
                <p>{settings.footerText || "PIBG SMK ABC"}</p>
                <p className="mt-0.5 font-mono text-[7px]">Sistem dihoskan di bawah AI Studio Build Container &bull; Mukasurat 1 daripada 1</p>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
