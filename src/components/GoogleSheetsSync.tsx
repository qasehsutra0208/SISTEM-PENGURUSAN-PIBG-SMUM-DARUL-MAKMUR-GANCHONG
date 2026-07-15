import React, { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { 
  FileSpreadsheet, Sparkles, UploadCloud, DownloadCloud, CheckCircle2, 
  AlertTriangle, Loader2, ArrowRight, ExternalLink, LogOut, Info, 
  Check, RefreshCw, HelpCircle, Layers, Clipboard, Database, ShieldCheck
} from "lucide-react";
import { Student, Teacher, Parent, Fee, Payment, Transaction, Invoice, CashVoucher } from "../types";
import { googleSignIn, initAuth, logoutGoogle, getAccessToken } from "../firebase";

interface GoogleSheetsSyncProps {
  students: Student[];
  teachers: Teacher[];
  parents: Parent[];
  fees: Fee[];
  payments: Payment[];
  transactions: Transaction[];
  invoices: Invoice[];
  vouchers: CashVoucher[];
  onRefreshData: () => void;
}

type SyncModuleKey = "pelajar" | "guru" | "ibu-bapa" | "yuran" | "kewangan" | "invois" | "baucer" | "rekod-bayaran";

interface ModuleSyncConfig {
  label: string;
  payloadKey: string;
  endpoint: string;
  fields: {
    key: string;
    label: string;
    required: boolean;
    description: string;
    matchKeywords: string[];
  }[];
}

const MODULES_SYNC_CONFIG: Record<SyncModuleKey, ModuleSyncConfig> = {
  "pelajar": {
    label: "Pelajar (Students)",
    payloadKey: "studentsList",
    endpoint: "/api/students/import",
    fields: [
      { key: "nama", label: "Nama Pelajar", required: true, description: "Nama penuh pelajar (HURUF BESAR)", matchKeywords: ["nama", "pelajar", "student", "name"] },
      { key: "noKP", label: "No KP / MyKad", required: true, description: "No Kad Pengenalan (contoh: 120101-06-0351)", matchKeywords: ["kp", "ic", "nokp", "mykad", "identification"] },
      { key: "tingkatan", label: "Tingkatan", required: true, description: "Tingkatan (1, 2, 3, 4, 5)", matchKeywords: ["tingkatan", "form", "level", "year"] },
      { key: "kelas", label: "Nama Kelas", required: true, description: "Nama kelas (contoh: Ibnu Sina)", matchKeywords: ["kelas", "class"] },
      { key: "namaPenjaga", label: "Nama Penjaga", required: false, description: "Nama penuh penjaga", matchKeywords: ["penjaga", "parent", "guardian", "ibu", "bapa"] },
      { key: "noTelPenjaga", label: "No Tel Penjaga", required: false, description: "Nombor telefon penjaga", matchKeywords: ["tel", "phone", "hp", "contact", "telepon"] },
      { key: "alamat", label: "Alamat Kediaman", required: false, description: "Alamat rumah lengkap", matchKeywords: ["alamat", "address", "rumah"] },
    ]
  },
  "guru": {
    label: "Guru (Teachers)",
    payloadKey: "teachersList",
    endpoint: "/api/teachers/import",
    fields: [
      { key: "nama", label: "Nama Guru", required: true, description: "Nama penuh guru", matchKeywords: ["nama", "guru", "teacher", "name"] },
      { key: "noKP", label: "No KP / IC", required: true, description: "No Kad Pengenalan guru", matchKeywords: ["kp", "ic", "nokp", "mykad"] },
      { key: "noTel", label: "No Tel Guru", required: true, description: "No telefon bimbit guru", matchKeywords: ["tel", "phone", "hp", "contact", "mobile"] },
      { key: "kelasMengajar", label: "Kelas Mengajar", required: false, description: "Kelas seliaan (contoh: 5 Al-Khawarizmi)", matchKeywords: ["kelas", "class", "mengajar", "form"] },
    ]
  },
  "ibu-bapa": {
    label: "Ibu Bapa / Penjaga (Parents)",
    payloadKey: "parentsList",
    endpoint: "/api/parents/import",
    fields: [
      { key: "nama", label: "Nama Penjaga", required: true, description: "Nama penuh bapa/ibu/penjaga", matchKeywords: ["nama", "penjaga", "bapa", "ibu", "parent", "guardian"] },
      { key: "noKP", label: "No KP / IC", required: true, description: "No Kad Pengenalan penjaga", matchKeywords: ["kp", "ic", "nokp"] },
      { key: "noTel", label: "No Tel Penjaga", required: true, description: "No telefon bimbit", matchKeywords: ["tel", "phone", "hp", "contact"] },
      { key: "alamat", label: "Alamat", required: false, description: "Alamat rumah", matchKeywords: ["alamat", "address"] },
    ]
  },
  "yuran": {
    label: "Ketetapan Yuran (Fees)",
    payloadKey: "feesList",
    endpoint: "/api/fees/import",
    fields: [
      { key: "nama", label: "Nama Yuran / Perkara", required: true, description: "Nama yuran (contoh: Yuran Kebajikan Ting 5)", matchKeywords: ["nama", "yuran", "fee", "perkara", "item"] },
      { key: "kategori", label: "Kategori Yuran", required: true, description: "Contoh: Yuran PIBG, Yuran Asrama, Sumbangan", matchKeywords: ["kategori", "category", "jenis"] },
      { key: "jumlah", label: "Jumlah Amaun (RM)", required: true, description: "Nilai angka (contoh: 50.00)", matchKeywords: ["jumlah", "amount", "rm", "harga", "value"] },
      { key: "sasaran", label: "Sasaran Kelayakan", required: true, description: "Mesti 'Semua' ATAU 'Tingkatan Spesifik' ATAU 'Asrama sahaja'", matchKeywords: ["sasaran", "target", "kelayakan"] },
      { key: "tingkatanSpesifik", label: "Tingkatan Spesifik", required: false, description: "Gunakan koma jika berbilang (contoh: 1,3,5)", matchKeywords: ["spesifik", "tingkatan", "levels"] },
    ]
  },
  "kewangan": {
    label: "Transaksi Aliran Tunai (Cashflow)",
    payloadKey: "transactionsList",
    endpoint: "/api/transactions/import",
    fields: [
      { key: "tarikh", label: "Tarikh Transaksi", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date", "day"] },
      { key: "jenis", label: "Jenis Aliran", required: true, description: "Mesti 'Masuk' atau 'Keluar'", matchKeywords: ["jenis", "type", "flow", "aliran"] },
      { key: "jumlah", label: "Jumlah (RM)", required: true, description: "Nilai transaksi dalam RM", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "kategori", label: "Kategori Aliran", required: true, description: "Contoh: Yuran, Sumbangan, Belanja Sukan", matchKeywords: ["kategori", "category"] },
      { key: "penerangan", label: "Butiran / Penerangan", required: true, description: "Keterangan transaksi", matchKeywords: ["penerangan", "butiran", "desc", "description", "details"] },
      { key: "rujukan", label: "Rujukan Dokumen", required: false, description: "No resit atau rujukan bank", matchKeywords: ["rujukan", "ref", "reference", "nombor"] },
      { key: "lajur", label: "Lajur Ledger", required: false, description: "Pilihan: Kebajikan, Keceriaan, Kecemerlangan, Am / Lain-lain", matchKeywords: ["lajur", "fund", "ledger", "kumpulan", "column", "lajur ledger"] },
    ]
  },
  "invois": {
    label: "Invois Syarikat (Invoices)",
    payloadKey: "invoicesList",
    endpoint: "/api/invoices/import",
    fields: [
      { key: "invoisNo", label: "No Invois", required: true, description: "No rujukan invois (contoh: INV-2026-001)", matchKeywords: ["no", "inv", "invois", "invoice", "rujukan"] },
      { key: "tarikh", label: "Tarikh Invois", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date"] },
      { key: "kepada", label: "Penerima (Kepada)", required: true, description: "Syarikat pembekal atau individu", matchKeywords: ["kepada", "to", "penerima", "recipient", "pembekal"] },
      { key: "perkara", label: "Perkara / Tujuan", required: true, description: "Keperluan invois", matchKeywords: ["perkara", "item", "desc", "tujuan"] },
      { key: "jumlah", label: "Amaun (RM)", required: true, description: "Jumlah bayaran invois", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "status", label: "Status Bayaran", required: true, description: "Mesti 'Sudah Bayar' atau 'Belum Bayar'", matchKeywords: ["status", "payment_status"] },
      { key: "tarikhBayaran", label: "Tarikh Pembayaran", required: false, description: "Format: YYYY-MM-DD (jika sudah bayar)", matchKeywords: ["bayaran", "paid_date", "tarikh_bayar"] },
      { key: "lajur", label: "Lajur Ledger", required: false, description: "Pilihan: Kebajikan, Keceriaan, Kecemerlangan, Am / Lain-lain", matchKeywords: ["lajur", "fund", "ledger", "kumpulan", "column", "lajur ledger"] },
    ]
  },
  "baucer": {
    label: "Baucer Pembayaran (Vouchers)",
    payloadKey: "vouchersList",
    endpoint: "/api/vouchers/import",
    fields: [
      { key: "baucerNo", label: "No Baucer", required: true, description: "No rujukan baucer (contoh: PV-2026-001)", matchKeywords: ["no", "pv", "baucer", "voucher"] },
      { key: "tarikh", label: "Tarikh Baucer", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date"] },
      { key: "kepada", label: "Penerima Wang", required: true, description: "Nama penerima tunai", matchKeywords: ["kepada", "to", "penerima", "recipient"] },
      { key: "tujuan", label: "Tujuan Pembayaran", required: true, description: "Sebab perbelanjaan dibuat", matchKeywords: ["tujuan", "purpose", "sebab"] },
      { key: "jumlah", label: "Amaun (RM)", required: true, description: "Jumlah tunai diserah", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "diluluskanOleh", label: "Diluluskan Oleh", required: false, description: "Jawatan meluluskan (contoh: Bendahari)", matchKeywords: ["diluluskan", "approved", "approver"] },
      { key: "diterimaOleh", label: "Diterima Oleh", required: false, description: "Tandatangan penerima", matchKeywords: ["diterima", "received", "receiver"] },
      { key: "status", label: "Status Kelulusan", required: false, description: "Mesti 'Diluluskan' atau 'Deraf'", matchKeywords: ["status", "voucher_status"] },
      { key: "lajur", label: "Lajur Ledger", required: false, description: "Pilihan: Kebajikan, Keceriaan, Kecemerlangan, Am / Lain-lain", matchKeywords: ["lajur", "fund", "ledger", "kumpulan", "column", "lajur ledger"] },
    ]
  },
  "rekod-bayaran": {
    label: "Rekod Pembayaran Yuran (Payments)",
    payloadKey: "paymentsList",
    endpoint: "/api/payments/import", // Note: Payments is typically read-only or managed in DB but we list its fields for export/reference
    fields: [
      { key: "resitNo", label: "No Resit", required: true, description: "No rujukan resit", matchKeywords: ["resit", "no", "receipt"] },
      { key: "studentNama", label: "Nama Pelajar", required: true, description: "Nama pelajar", matchKeywords: ["pelajar", "nama", "student"] },
      { key: "studentKelas", label: "Kelas", required: true, description: "Kelas pelajar", matchKeywords: ["kelas", "class"] },
      { key: "feeNama", label: "Nama Yuran", required: true, description: "Yuran dibayar", matchKeywords: ["yuran", "fee"] },
      { key: "jumlah", label: "Jumlah (RM)", required: true, description: "Amaun bayaran", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "tarikh", label: "Tarikh", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date"] },
      { key: "kaedah", label: "Kaedah", required: true, description: "Tunai, FPX Online, dsb", matchKeywords: ["kaedah", "method"] },
      { key: "status", label: "Status", required: true, description: "Sudah Bayar, Menunggu dsb", matchKeywords: ["status", "state"] },
    ]
  }
};

export default function GoogleSheetsSync({
  students, teachers, parents, fees, payments, transactions, invoices, vouchers, onRefreshData
}: GoogleSheetsSyncProps) {

  // Auth States
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  // Spreadsheet selection
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [spreadsheetInput, setSpreadsheetInput] = useState("");
  const [spreadsheetTitle, setSpreadsheetTitle] = useState("");

  // Export Section States
  const [exportModules, setExportModules] = useState<Record<SyncModuleKey, boolean>>({
    pelajar: true,
    guru: true,
    "ibu-bapa": true,
    yuran: true,
    kewangan: true,
    invois: true,
    baucer: true,
    "rekod-bayaran": true
  });
  const [exporting, setExporting] = useState(false);
  const [exportLogs, setExportLogs] = useState<string[]>([]);
  const [exportProgress, setExportProgress] = useState(0);

  // Import Section States
  const [importModule, setImportModule] = useState<SyncModuleKey>("pelajar");
  const [importStep, setImportStep] = useState<"choose" | "sheet" | "map" | "preview">("choose");
  const [sheetsList, setSheetsList] = useState<{ title: string; sheetId: number }[]>([]);
  const [selectedSheetTab, setSelectedSheetTab] = useState("");
  const [fetchingSheets, setFetchingSheets] = useState(false);
  
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[][]>([]);
  const [mappings, setMappings] = useState<Record<string, number>>({});
  const [importingData, setImportingData] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Load spreadsheetId from LocalStorage on mount
  useEffect(() => {
    const savedId = localStorage.getItem("google_sheets_spreadsheet_id");
    if (savedId) {
      setSpreadsheetId(savedId);
      setSpreadsheetInput(savedId);
    }

    // Initialize Firebase Auth Listener
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setAuthChecked(true);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setAuthChecked(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage("");
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Log masuk Google gagal. Sila benarkan tetingkap popup di pelayar anda.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    if (window.confirm("Adakah anda pasti untuk keluar dari akaun Google? Token akses in-memory akan dipadamkan.")) {
      await logoutGoogle();
      setGoogleUser(null);
      setAccessToken(null);
    }
  };

  const extractSpreadsheetId = (input: string) => {
    const match = input.match(/\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : input.trim();
  };

  const handleSaveSpreadsheetId = () => {
    const cleanId = extractSpreadsheetId(spreadsheetInput);
    if (!cleanId) {
      alert("Sila masukkan ID Google Spreadsheet yang sah!");
      return;
    }
    setSpreadsheetId(cleanId);
    localStorage.setItem("google_sheets_spreadsheet_id", cleanId);
    alert("ID Spreadsheet berjaya disimpan!");
  };

  // 1-Click Create Spreadsheet
  const handleCreateSpreadsheet = async () => {
    if (!accessToken) {
      alert("Sila hubungkan Google Account terlebih dahulu!");
      return;
    }
    setExporting(true);
    setErrorMessage("");
    addLog("Sedang mencipta Google Spreadsheet baru...");

    try {
      const res = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          properties: { title: "PIBG SMUM Darul Makmur Ganchong - Database Sync" }
        })
      });

      if (!res.ok) {
        throw new Error(`Google API error: ${res.statusText}`);
      }

      const data = await res.json();
      const newId = data.spreadsheetId;
      setSpreadsheetId(newId);
      setSpreadsheetInput(newId);
      setSpreadsheetTitle(data.properties.title);
      localStorage.setItem("google_sheets_spreadsheet_id", newId);
      addLog(`Spreadsheet berjaya dicipta! ID: ${newId}`);
      alert("Google Spreadsheet baru berjaya dicipta dan dihubungkan!");
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Gagal mencipta spreadsheet baru: " + err.message);
    } finally {
      setExporting(false);
    }
  };

  const addLog = (msg: string) => {
    setExportLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  // Check and Add tab sheet via batchUpdate if missing
  const ensureSheetTabExists = async (sheetId: string, tabName: string, existingTabs: string[]): Promise<boolean> => {
    if (existingTabs.includes(tabName)) {
      return true;
    }
    addLog(`Tab "${tabName}" tidak wujud. Sedang mencipta tab...`);
    try {
      const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: { title: tabName }
              }
            }
          ]
        })
      });
      return res.ok;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Overwrite data into specific sheet tab
  const writeDataToSheetTab = async (sheetId: string, tabName: string, headersRow: string[], dataRows: any[][]): Promise<boolean> => {
    const range = `${tabName}!A1`;
    const fullValues = [headersRow, ...dataRows];
    
    try {
      // First, clear the existing data inside this tab to prevent leftover rows
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(tabName + "!A1:Z5000")}:clear`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`
        }
      });

      // Write fresh values
      const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          values: fullValues
        })
      });
      return res.ok;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // COMPREHENSIVE MULTI-MODULE EXPORT
  const handleExportToSheets = async () => {
    if (!accessToken) {
      alert("Sila hubungkan Google Account terlebih dahulu!");
      return;
    }
    if (!spreadsheetId) {
      alert("Sila tetapkan atau cipta Google Spreadsheet terlebih dahulu!");
      return;
    }

    const modulesToSync = (Object.keys(exportModules) as SyncModuleKey[]).filter(k => exportModules[k]);
    if (modulesToSync.length === 0) {
      alert("Sila pilih sekurang-kurangnya satu modul untuk dieksport!");
      return;
    }

    setExporting(true);
    setExportLogs([]);
    setExportProgress(0);
    setErrorMessage("");

    try {
      addLog("Memulakan sambungan ke Google Sheets API...");
      
      // 1. Fetch spreadsheet metadata to check existing sheets/tabs
      const metaRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties,properties.title`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });

      if (!metaRes.ok) {
        throw new Error(`ID Spreadsheet tidak sah atau tiada kebenaran akses. Ralat: ${metaRes.statusText}`);
      }

      const metaData = await metaRes.json();
      setSpreadsheetTitle(metaData.properties.title);
      const existingTabs = metaData.sheets.map((s: any) => s.properties.title);
      addLog(`Mengakses spreadsheet: "${metaData.properties.title}"`);
      addLog(`Ditemui tab sedia ada: ${existingTabs.join(", ")}`);

      let completedCount = 0;

      for (const mKey of modulesToSync) {
        addLog(`=== Memproses Eksport Modul: ${mKey.toUpperCase()} ===`);
        
        let headersRow: string[] = [];
        let dataRows: any[][] = [];
        let tabName = "";

        switch (mKey) {
          case "pelajar":
            tabName = "Pelajar";
            headersRow = ["Nama Pelajar", "No KP / MyKad", "Tingkatan", "Nama Kelas", "Nama Penjaga", "No Tel Penjaga", "Alamat Kediaman"];
            dataRows = students.map(s => [s.nama, s.noKP, s.tingkatan, s.kelas, s.namaPenjaga || "", s.noTelPenjaga || "", s.alamat || ""]);
            break;
          case "guru":
            tabName = "Guru";
            headersRow = ["Nama Guru", "No KP / IC", "No Tel Guru", "Kelas Mengajar"];
            dataRows = teachers.map(t => [t.nama, t.noKP, t.noTel, t.kelasMengajar || ""]);
            break;
          case "ibu-bapa":
            tabName = "Ibu Bapa";
            headersRow = ["Nama Penjaga", "No KP / IC", "No Tel Penjaga", "Alamat"];
            dataRows = parents.map(p => [p.nama, p.noKP, p.noTel, p.alamat || ""]);
            break;
          case "yuran":
            tabName = "Ketetapan Yuran";
            headersRow = ["Nama Yuran / Perkara", "Kategori Yuran", "Jumlah Amaun (RM)", "Sasaran Kelayakan", "Tingkatan Spesifik"];
            dataRows = fees.map(f => [f.nama, f.kategori, f.jumlah.toFixed(2), f.sasaran, f.tingkatanSpesifik || ""]);
            break;
          case "kewangan":
            tabName = "Aliran Tunai";
            headersRow = ["Tarikh Transaksi", "Jenis Aliran", "Jumlah (RM)", "Kategori Aliran", "Butiran / Penerangan", "Rujukan Dokumen", "Lajur Ledger"];
            dataRows = transactions.map(t => [t.tarikh, t.jenis, t.jumlah.toFixed(2), t.kategori, t.penerangan, t.rujukan || "", t.lajur || "Am / Lain-lain"]);
            break;
          case "invois":
            tabName = "Invois Syarikat";
            headersRow = ["No Invois", "Tarikh Invois", "Penerima (Kepada)", "Perkara / Tujuan", "Jumlah (RM)", "Status Bayaran", "Tarikh Pembayaran", "Lajur Ledger"];
            dataRows = invoices.map(i => [i.invoisNo, i.tarikh, i.kepada, i.perkara, i.jumlah.toFixed(2), i.status, i.tarikhBayaran || "", i.lajur || "Am / Lain-lain"]);
            break;
          case "baucer":
            tabName = "Baucer Pembayaran";
            headersRow = ["No Baucer", "Tarikh Baucer", "Penerima Wang", "Tujuan Pembayaran", "Jumlah (RM)", "Diluluskan Oleh", "Diterima Oleh", "Status Kelulusan", "Lajur Ledger"];
            dataRows = vouchers.map(v => [v.baucerNo, v.tarikh, v.kepada, v.tujuan, v.jumlah.toFixed(2), v.diluluskanOleh || "", v.diterimaOleh || "", v.status || "", v.lajur || "Am / Lain-lain"]);
            break;
          case "rekod-bayaran":
            tabName = "Rekod Pembayaran";
            headersRow = ["No Resit", "Nama Pelajar", "Kelas", "Nama Yuran", "Jumlah (RM)", "Tarikh", "Kaedah", "Status"];
            dataRows = payments.map(p => [p.resitNo, p.studentNama, p.studentKelas, p.feeNama, p.jumlah.toFixed(2), p.tarikh, p.kaedah, p.status]);
            break;
        }

        // A. Ensure tab sheet exists
        const okTab = await ensureSheetTabExists(spreadsheetId, tabName, existingTabs);
        if (!okTab) {
          addLog(`❌ Gagal mencipta atau mengesahkan tab "${tabName}"!`);
          continue;
        }

        // B. Write values
        addLog(`Menulis ${dataRows.length} rekod ke tab "${tabName}"...`);
        const okWrite = await writeDataToSheetTab(spreadsheetId, tabName, headersRow, dataRows);
        if (okWrite) {
          addLog(`✅ Berjaya memuat naik modul "${tabName}"!`);
        } else {
          addLog(`❌ Gagal memuat naik data ke tab "${tabName}"!`);
        }

        completedCount++;
        setExportProgress(Math.round((completedCount / modulesToSync.length) * 100));
      }

      addLog("=== PROSES EKSPORT SELESAI ===");
      alert("Tahniah! Data terpilih berjaya dieksport ke Google Sheets!");
    } catch (err: any) {
      console.error(err);
      setErrorMessage("Ralat proses eksport: " + err.message);
      addLog("❌ Ralat besar melanda eksport data.");
    } finally {
      setExporting(false);
    }
  };

  // IMPORT STEP 1: FETCH SHEET TAB NAMES
  const handleFetchSpreadsheetTabs = async () => {
    if (!accessToken) {
      alert("Sila hubungkan Google Account terlebih dahulu!");
      return;
    }
    if (!spreadsheetId) {
      alert("Sila masukkan ID Google Spreadsheet!");
      return;
    }

    setFetchingSheets(true);
    setErrorMessage("");
    try {
      const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties,properties.title`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });

      if (!res.ok) {
        throw new Error("Gagal membaca spreadsheet. Sila pastikan ID betul.");
      }

      const data = await res.json();
      setSpreadsheetTitle(data.properties.title);
      const list = data.sheets.map((s: any) => ({
        title: s.properties.title,
        sheetId: s.properties.sheetId
      }));
      setSheetsList(list);
      if (list.length > 0) {
        setSelectedSheetTab(list[0].title);
      }
      setImportStep("sheet");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Ralat gagal memuat senarai tab.");
    } finally {
      setFetchingSheets(false);
    }
  };

  // IMPORT STEP 2: LOAD SHEET VALUES
  const handleLoadSheetValues = async () => {
    if (!selectedSheetTab) {
      alert("Sila pilih satu tab!");
      return;
    }
    setFetchingSheets(true);
    setErrorMessage("");
    
    // Fetch up to 1000 rows
    const range = `${selectedSheetTab}!A1:Z1000`;

    try {
      const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });

      if (!res.ok) {
        throw new Error("Gagal memuat turun data dari Google Sheets.");
      }

      const data = await res.json();
      const rows: any[][] = data.values || [];

      if (rows.length === 0) {
        setErrorMessage("Tab fail kelihatan kosong. Tiada baris dikesan.");
        return;
      }

      const parsedHeaders = rows[0].map(h => String(h || "").trim());
      const dataRows = rows.slice(1).filter(r => r.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== ""));

      if (dataRows.length === 0) {
        setErrorMessage("Hanya baris pengepala dikesan di Google Sheets anda.");
        return;
      }

      setHeaders(parsedHeaders);
      setRawRows(dataRows);

      // Perform auto matching!
      const config = MODULES_SYNC_CONFIG[importModule];
      const initialMappings: Record<string, number> = {};

      config.fields.forEach(field => {
        let matchedIndex = -1;
        for (let i = 0; i < parsedHeaders.length; i++) {
          const hLower = parsedHeaders[i].toLowerCase();
          const matchesKeyword = field.matchKeywords.some(keyword => hLower.includes(keyword));
          if (matchesKeyword) {
            matchedIndex = i;
            break;
          }
        }
        if (matchedIndex === -1) {
          matchedIndex = parsedHeaders.findIndex(h => h.toLowerCase() === field.label.toLowerCase() || h.toLowerCase().includes(field.label.toLowerCase()));
        }
        initialMappings[field.key] = matchedIndex;
      });

      setMappings(initialMappings);
      setImportStep("map");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Gagal membaca rekod data Google Sheets.");
    } finally {
      setFetchingSheets(false);
    }
  };

  const getMappedData = () => {
    const config = MODULES_SYNC_CONFIG[importModule];
    return rawRows.map(row => {
      const obj: Record<string, any> = {};
      config.fields.forEach(f => {
        const colIdx = mappings[f.key];
        if (colIdx !== undefined && colIdx !== -1) {
          let val = row[colIdx];
          if (val === undefined || val === null) val = "";
          obj[f.key] = typeof val === "string" ? val.trim() : val;
        } else {
          obj[f.key] = "";
        }
      });
      return obj;
    });
  };

  // IMPORT STEP 3: SUBMIT DATA TO BACKEND
  const handleImportSubmit = async () => {
    const config = MODULES_SYNC_CONFIG[importModule];
    const missingRequired = config.fields.filter(f => f.required && (mappings[f.key] === undefined || mappings[f.key] === -1));

    if (missingRequired.length > 0) {
      setErrorMessage(`Sila petakan lajur wajib ini sebelum meneruskan: ${missingRequired.map(f => f.label).join(", ")}`);
      setImportStep("map");
      return;
    }

    setImportingData(true);
    setErrorMessage("");

    try {
      const payload = getMappedData();
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [config.payloadKey]: payload })
      });

      const result = await res.json();
      if (result.success) {
        alert(`BERJAYA! Sebanyak ${result.count} rekod telah berjaya diimport terus dari Google Sheets ke modul ${config.label}!`);
        onRefreshData();
        // Reset steps
        setImportStep("choose");
        setRawRows([]);
        setHeaders([]);
      } else {
        setErrorMessage(result.message || "Ralat pemprosesan sistem backend.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Ralat sambungan rangkaian ke pelayan.");
    } finally {
      setImportingData(false);
    }
  };

  const mappedPreviewData = getMappedData();
  const config = MODULES_SYNC_CONFIG[importModule];

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: Google Account connection status */}
      <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-red-50 text-red-500 rounded-2xl shrink-0">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-base uppercase tracking-tight flex items-center gap-2">
              Google Workspace & Sheets Integration
              <span className="bg-indigo-50 text-indigo-700 text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" />
                Durable Sync
              </span>
            </h3>
            <p className="text-xs text-gray-500 font-semibold leading-relaxed mt-1 max-w-2xl">
              Sambungkan sistem PIBG sekolah terus ke Google Sheets peribadi anda. Anda boleh mengeksport keseluruhan data sekolah sebagai sandaran dinamik, atau mengimport pelajar & transaksi secara terus dalam beberapa saat.
            </p>
          </div>
        </div>

        {/* Auth status box */}
        {!authChecked ? (
          <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Sedang memeriksa sambungan...</span>
          </div>
        ) : googleUser ? (
          <div className="bg-emerald-50 border border-emerald-150 p-3.5 rounded-2xl flex items-center gap-3 shrink-0">
            {googleUser.photoURL ? (
              <img src={googleUser.photoURL} alt="Avatar" referrerpolicy="no-referrer" className="w-9 h-9 rounded-full border border-emerald-200" />
            ) : (
              <div className="w-9 h-9 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                {googleUser.displayName?.charAt(0) || "G"}
              </div>
            )}
            <div className="text-left">
              <span className="text-[9px] font-extrabold text-emerald-700 uppercase tracking-wider block">BERJAYA DISAMBUNG</span>
              <span className="text-xs font-black text-slate-800 block truncate max-w-[150px]">{googleUser.displayName}</span>
              <span className="text-[10px] text-gray-500 font-medium block truncate max-w-[150px]">{googleUser.email}</span>
            </div>
            <button
              onClick={handleGoogleLogout}
              className="p-1.5 hover:bg-emerald-100 text-slate-400 hover:text-red-600 rounded-xl transition-colors cursor-pointer"
              title="Putus Sambungan Google"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            className="flex items-center gap-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-2xl font-black text-xs transition-all shadow-sm disabled:opacity-60 shrink-0 cursor-pointer"
          >
            {isLoggingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
            )}
            <span>Sambung Akaun Google</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <span className="font-bold uppercase block text-[10px] tracking-wide text-rose-700">RALAT INTEGRASI</span>
            <p className="font-semibold leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* SECTION 2: Spreadsheet Selection / Creation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Connection Setup Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-150 p-6 space-y-4 shadow-xs">
          <div>
            <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              1. Tetapan Hubungan Fail
            </h4>
            <p className="text-[10px] text-gray-500 mt-1 font-semibold leading-relaxed">
              Tentukan Google Spreadsheet mana yang ingin dihubungkan untuk membaca & menulis data.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">ID Google Spreadsheet / URL</label>
              <input
                type="text"
                value={spreadsheetInput}
                onChange={(e) => setSpreadsheetInput(e.target.value)}
                placeholder="cth: 1aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveSpreadsheetId}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold rounded-xl transition-colors cursor-pointer"
              >
                Simpan ID
              </button>
              <button
                type="button"
                disabled={!accessToken || exporting}
                onClick={handleCreateSpreadsheet}
                className="flex-1 py-2 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-40 text-indigo-700 text-[11px] font-bold rounded-xl transition-colors cursor-pointer"
                title="Cipta Spreadsheet Baru"
              >
                Cipta Fail Baru
              </button>
            </div>

            {spreadsheetId && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 text-[11px] text-indigo-950 font-bold space-y-1 text-left">
                  <span className="text-[9px] text-indigo-500 uppercase font-black block">FAIL DIHUBUNGKAN</span>
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate max-w-[180px]" title={spreadsheetTitle || "Spreadsheet Aktif"}>
                      {spreadsheetTitle || "Spreadsheet Aktif"}
                    </span>
                    <a
                      href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 shrink-0 flex items-center gap-0.5"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <span className="text-[9px] text-slate-400 block truncate font-mono">{spreadsheetId}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: EXPORT PANEL */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-150 p-6 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-emerald-500" />
                  Eksport Pangkalan Data Ke Google Sheets
                </h4>
                <p className="text-[10px] text-gray-500 mt-1 font-semibold">
                  Eksport rekod di bawah sebagai tab yang berasingan dalam Google Spreadsheet anda. Jika tab tidak wujud, ia akan dicipta secara automatik.
                </p>
              </div>
              <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2.5 py-0.5 rounded-full">Backup</span>
            </div>

            {/* Checkboxes grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(Object.keys(exportModules) as SyncModuleKey[]).map((key) => {
                const isSelected = exportModules[key];
                let count = 0;
                switch (key) {
                  case "pelajar": count = students.length; break;
                  case "guru": count = teachers.length; break;
                  case "ibu-bapa": count = parents.length; break;
                  case "yuran": count = fees.length; break;
                  case "kewangan": count = transactions.length; break;
                  case "invois": count = invoices.length; break;
                  case "baucer": count = vouchers.length; break;
                  case "rekod-bayaran": count = payments.length; break;
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setExportModules({ ...exportModules, [key]: !isSelected })}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between h-20 transition-all cursor-pointer ${
                      isSelected 
                        ? "border-emerald-500 bg-emerald-50/50 text-slate-800 ring-1 ring-emerald-500" 
                        : "border-slate-150 bg-slate-50/50 hover:bg-slate-50 text-slate-400"
                    }`}
                  >
                    <span className="text-[9px] font-extrabold uppercase tracking-wide block truncate">
                      {MODULES_SYNC_CONFIG[key].label.split(" (")[0]}
                    </span>
                    <span className="text-sm font-black text-slate-800">
                      {count} <span className="text-[10px] text-slate-400 font-bold">rekod</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col md:flex-row items-center gap-4 mt-4">
            <button
              type="button"
              disabled={exporting || !accessToken || !spreadsheetId}
              onClick={handleExportToSheets}
              className="w-full md:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-45 cursor-pointer"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sedang Eksport ({exportProgress}%)</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Mula Eksport Data Terpilih</span>
                </>
              )}
            </button>

            {spreadsheetId && (
              <a
                href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                <Clipboard className="w-4 h-4" />
                <span>Buka Google Spreadsheet</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

      </div>

      {/* Progress & Logs (When exporting) */}
      {(exporting || exportLogs.length > 0) && (
        <div className="bg-slate-900 text-emerald-400 p-4 rounded-3xl font-mono text-[10px] space-y-2 border border-slate-800 shadow-lg text-left">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 text-slate-400 font-bold">
            <span>Log Aktiviti Google Sheets API</span>
            <button onClick={() => setExportLogs([])} className="text-slate-500 hover:text-slate-300">Kosongkan</button>
          </div>
          <div className="max-h-[150px] overflow-y-auto space-y-1">
            {exportLogs.map((log, index) => (
              <div key={index}>{log}</div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: IMPORT PANEL (5-Step wizard) */}
      <div className="bg-white rounded-3xl border border-slate-150 p-6 shadow-xs space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="font-black text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <DownloadCloud className="w-4 h-4 text-indigo-500" />
              Import Pangkalan Data Dari Google Sheets
            </h4>
            <p className="text-[10px] text-gray-500 mt-1 font-semibold">
              Ambil data dari mana-mana tab spreadsheet Google, petakan lajur, dan import terus ke dalam pangkalan data modul sistem.
            </p>
          </div>
          <span className="bg-indigo-50 text-indigo-700 text-[10px] font-black px-2.5 py-0.5 rounded-full">Integrasi Pintar</span>
        </div>

        {/* Step Guide bar */}
        <div className="bg-slate-50 px-4 py-2.5 rounded-2xl flex flex-wrap items-center gap-4 text-[10px] font-bold text-slate-400 border border-slate-100">
          <div className={`flex items-center gap-1 ${importStep === "choose" ? "text-indigo-600" : "text-emerald-600"}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${importStep === "choose" ? "bg-indigo-600 text-white" : "bg-emerald-100 text-emerald-700"}`}>1</span>
            <span>Pilih Modul</span>
          </div>
          <ArrowRight className="w-3 h-3 text-slate-300" />
          <div className={`flex items-center gap-1 ${importStep === "sheet" ? "text-indigo-600" : importStep !== "choose" ? "text-emerald-600" : ""}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${importStep === "sheet" ? "bg-indigo-600 text-white" : importStep !== "choose" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>2</span>
            <span>Pilih Tab</span>
          </div>
          <ArrowRight className="w-3 h-3 text-slate-300" />
          <div className={`flex items-center gap-1 ${importStep === "map" ? "text-indigo-600" : importStep === "preview" ? "text-emerald-600" : ""}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${importStep === "map" ? "bg-indigo-600 text-white" : importStep === "preview" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>3</span>
            <span>Petakan Lajur</span>
          </div>
          <ArrowRight className="w-3 h-3 text-slate-300" />
          <div className={`flex items-center gap-1 ${importStep === "preview" ? "text-indigo-600 font-black" : ""}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] ${importStep === "preview" ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"}`}>4</span>
            <span>Sahkan Import</span>
          </div>
        </div>

        {/* STEP 4.1: CHOOSE MODULE */}
        {importStep === "choose" && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">Pilih Sasaran Modul Pengurusan</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(Object.keys(MODULES_SYNC_CONFIG) as SyncModuleKey[]).map((key) => {
                  const isActive = importModule === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setImportModule(key)}
                      className={`p-3 rounded-2xl border text-left flex flex-col justify-between h-20 transition-all cursor-pointer ${
                        isActive 
                          ? "border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs ring-1 ring-indigo-600" 
                          : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 text-slate-500"
                      }`}
                    >
                      <span className="text-[9px] font-black text-slate-400 block">MODUL</span>
                      <span className="text-xs font-black truncate w-full">{MODULES_SYNC_CONFIG[key].label.split(" (")[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={fetchingSheets || !accessToken || !spreadsheetId}
                onClick={handleFetchSpreadsheetTabs}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-40 cursor-pointer"
              >
                {fetchingSheets ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>Seterusnya: Hubungkan Spreadsheet</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4.2: CHOOSE SHEET TAB */}
        {importStep === "sheet" && (
          <div className="space-y-4 text-left">
            <div className="p-3 bg-indigo-50/40 rounded-2xl border border-indigo-100 flex gap-2.5 text-xs text-indigo-950">
              <Info className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">Membaca Spreadsheet: <span className="font-mono text-indigo-700">{spreadsheetTitle || "Spreadsheet"}</span></p>
                <p className="text-[10px] text-gray-500 font-semibold mt-0.5">Kami berjaya membaca fail. Sila pilih tab atau lembaran kerja (tab) yang mengandungi data mentah anda.</p>
              </div>
            </div>

            <div className="max-w-md">
              <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-2">Pilih Tab Helaian</label>
              <select
                value={selectedSheetTab}
                onChange={(e) => setSelectedSheetTab(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-250 rounded-xl text-xs font-bold focus:ring-1 focus:ring-indigo-500"
              >
                {sheetsList.map((s) => (
                  <option key={s.title} value={s.title}>{s.title}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportStep("choose")}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={fetchingSheets}
                onClick={handleLoadSheetValues}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                {fetchingSheets && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Seterusnya: Pratonton Data & Pemetaan</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 4.3: MAP COLUMNS */}
        {importStep === "map" && (
          <div className="space-y-4">
            <div className="p-3 bg-indigo-50 rounded-xl flex gap-2.5 text-xs text-indigo-950 text-left">
              <Info className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider text-[9px] block">Padankan Lajur Google Sheets</span>
                <p className="font-semibold text-gray-600 mt-0.5 leading-relaxed text-[11px]">
                  Tentukan lajur dari tab Google Sheets <strong>"{selectedSheetTab}"</strong> yang mewakili medan sistem wajib kami.
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-inner">
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 grid grid-cols-12 gap-3 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                <div className="col-span-4">Lajur Sistem</div>
                <div className="col-span-4">Lajur Google Sheets</div>
                <div className="col-span-4">Penerangan Data</div>
              </div>

              <div className="divide-y divide-slate-150">
                {config.fields.map((field) => {
                  const mappedIdx = mappings[field.key];
                  return (
                    <div key={field.key} className="p-3 grid grid-cols-12 gap-3 items-center hover:bg-slate-50/20 text-xs text-left">
                      <div className="col-span-4 flex items-center gap-1.5">
                        <span className="font-bold text-slate-800">{field.label}</span>
                        {field.required && (
                          <span className="bg-rose-100 text-rose-700 font-extrabold text-[8px] px-1.5 py-0.5 rounded-sm uppercase">WAJIB</span>
                        )}
                      </div>
                      <div className="col-span-4">
                        <select
                          value={mappedIdx === undefined ? -1 : mappedIdx}
                          onChange={(e) => setMappings({ ...mappings, [field.key]: parseInt(e.target.value) })}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white"
                        >
                          <option value={-1}>-- Abaikan --</option>
                          {headers.map((h, i) => (
                            <option key={i} value={i}>Lajur {i + 1}: {h}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-4 text-[10px] text-gray-400">
                        {field.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportStep("sheet")}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => setImportStep("preview")}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black cursor-pointer"
              >
                Seterusnya: Semakan Baris Data
              </button>
            </div>
          </div>
        )}

        {/* STEP 4.4: SEMAKAN & PREVIEW */}
        {importStep === "preview" && (
          <div className="space-y-4 text-left">
            <div className="p-3.5 bg-emerald-50 border border-emerald-150 rounded-2xl flex gap-3 text-xs text-emerald-950">
              <Check className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />
              <div>
                <span className="font-bold uppercase tracking-wider text-[9px] text-emerald-800 block">Semakan Sedia Untuk Diimport</span>
                <p className="font-semibold mt-0.5 text-[11px] leading-relaxed">
                  Semak {mappedPreviewData.length} baris rekod di bawah. Klik butang <strong>"Lancar Import Google Sheets"</strong> jika data sepadan dengan sempurna.
                </p>
              </div>
            </div>

            {/* Table preview */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-[250px] overflow-y-auto">
              <table className="w-full text-left text-[10px] border-collapse bg-white font-semibold">
                <thead className="bg-slate-800 text-white font-bold uppercase tracking-wider sticky top-0">
                  <tr>
                    <th className="p-2 w-12 text-center bg-slate-900">Bil</th>
                    {config.fields.map(f => (
                      <th key={f.key} className="p-2 border-r border-slate-700">{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 font-mono text-slate-800">
                  {mappedPreviewData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 border-r border-slate-200 text-center text-slate-400 bg-slate-50/10 font-bold">{idx + 1}</td>
                      {config.fields.map(f => {
                        const val = row[f.key];
                        return (
                          <td key={f.key} className="p-2 border-r border-slate-200 max-w-[150px] truncate" title={String(val)}>
                            {val === "" ? (
                              <span className="text-gray-300 italic font-normal">tiada</span>
                            ) : (
                              String(val)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImportStep("map")}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-600 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={importingData}
                onClick={handleImportSubmit}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                {importingData ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sedang Mengimport...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Lancar Import Google Sheets</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Security notice footer */}
      <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-3xl flex gap-3 text-[10px] text-gray-500 font-semibold items-start text-left max-w-4xl mx-auto">
        <ShieldCheck className="w-5 h-5 text-indigo-500 mt-0.5 shrink-0" />
        <div>
          <span className="text-slate-800 font-bold uppercase tracking-wider block text-[9px] mb-0.5">Nota Keselamatan & Privasi Google OAuth</span>
          <p className="leading-relaxed">
            Sistem PIBG SMUM Darul Makmur Ganchong mematuhi prinsip kedaulatan data minimum. Token akses Google anda disimpan secara eksklusif dalam memori pelayar anda (in-memory caching) dan dipadamkan sepenuhnya sejurus sahaja tetingkap pelayar ditutup atau selepas anda menekan "Log Keluar". Tiada maklumat kelayakan Google anda atau kandungan peribadi Drive dihantar ke mana-mana pelayan luaran selain daripada Google API rasmi secara langsung.
          </p>
        </div>
      </div>

    </div>
  );
}
