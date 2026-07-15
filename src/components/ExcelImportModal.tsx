import React, { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import { 
  X, UploadCloud, FileSpreadsheet, ArrowRight, CheckCircle2, 
  AlertTriangle, Play, HelpCircle, Download, FileText, 
  Info, Loader2, Check 
} from "lucide-react";

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultModule?: ModuleKey;
}

type ModuleKey = "pelajar" | "guru" | "ibu-bapa" | "yuran" | "kewangan" | "invois" | "baucer" | "pembayaran";

interface ModuleConfig {
  label: string;
  endpoint: string;
  payloadKey: string;
  fields: {
    key: string;
    label: string;
    required: boolean;
    description: string;
    matchKeywords: string[];
  }[];
}

const MODULES_CONFIG: Record<ModuleKey, ModuleConfig> = {
  "pelajar": {
    label: "Pelajar (Students)",
    endpoint: "/api/students/import",
    payloadKey: "studentsList",
    fields: [
      { key: "nama", label: "Nama Pelajar", required: true, description: "Nama penuh pelajar (HURUF BESAR)", matchKeywords: ["nama", "pelajar", "student", "name"] },
      { key: "noKP", label: "No KP / MyKad", required: false, description: "No Kad Pengenalan (contoh: 120101-06-0351)", matchKeywords: ["kp", "ic", "nokp", "mykad", "identification"] },
      { key: "tingkatan", label: "Tingkatan", required: true, description: "Tingkatan (1, 2, 3, 4, 5)", matchKeywords: ["tingkatan", "form", "level", "year"] },
      { key: "kelas", label: "Nama Kelas", required: true, description: "Nama kelas (contoh: Ibnu Sina)", matchKeywords: ["kelas", "class"] },
      { key: "namaPenjaga", label: "Nama Penjaga", required: false, description: "Nama penuh penjaga", matchKeywords: ["penjaga", "parent", "guardian", "ibu", "bapa"] },
      { key: "noTelPenjaga", label: "No Tel Penjaga", required: false, description: "Nombor telefon penjaga", matchKeywords: ["tel", "phone", "hp", "contact", "telepon"] },
      { key: "alamat", label: "Alamat Kediaman", required: false, description: "Alamat rumah lengkap", matchKeywords: ["alamat", "address", "rumah"] },
      { key: "tahunBelajar", label: "Tahun Sesi Belajar", required: false, description: "Tahun/Sesi Belajar semasa (contoh: 2026)", matchKeywords: ["sesi", "tahun belajar", "tahun sesi", "session", "academic year"] },
      { key: "tahunDaftar", label: "Tahun Daftar", required: false, description: "Tahun pendaftaran masuk sekolah (contoh: 2025)", matchKeywords: ["tahun daftar", "daftar", "registration year", "register"] },
      { key: "status", label: "Status Pelajar", required: false, description: "Status: Aktif, Berhenti, Berpindah, Lain-lain (Default: Aktif)", matchKeywords: ["status", "keaktifan", "aktif"] },
    ]
  },
  "guru": {
    label: "Guru (Teachers)",
    endpoint: "/api/teachers/import",
    payloadKey: "teachersList",
    fields: [
      { key: "nama", label: "Nama Guru", required: true, description: "Nama penuh guru", matchKeywords: ["nama", "guru", "teacher", "name"] },
      { key: "noKP", label: "No KP / IC", required: false, description: "No Kad Pengenalan guru", matchKeywords: ["kp", "ic", "nokp", "mykad"] },
      { key: "noTel", label: "No Tel Guru", required: true, description: "No telefon bimbit guru", matchKeywords: ["tel", "phone", "hp", "contact", "mobile"] },
      { key: "kelasMengajar", label: "Kelas Mengajar", required: false, description: "Kelas seliaan (contoh: 5 Al-Khawarizmi)", matchKeywords: ["kelas", "class", "mengajar", "form"] },
    ]
  },
  "ibu-bapa": {
    label: "Ibu Bapa / Penjaga (Parents)",
    endpoint: "/api/parents/import",
    payloadKey: "parentsList",
    fields: [
      { key: "nama", label: "Nama Penjaga", required: true, description: "Nama penuh bapa/ibu/penjaga", matchKeywords: ["nama", "penjaga", "bapa", "ibu", "parent", "guardian"] },
      { key: "noKP", label: "No KP / IC", required: false, description: "No Kad Pengenalan penjaga", matchKeywords: ["kp", "ic", "nokp"] },
      { key: "noTel", label: "No Tel Penjaga", required: true, description: "No telefon bimbit", matchKeywords: ["tel", "phone", "hp", "contact"] },
      { key: "alamat", label: "Alamat", required: false, description: "Alamat rumah", matchKeywords: ["alamat", "address"] },
    ]
  },
  "yuran": {
    label: "Ketetapan Yuran (Fees)",
    endpoint: "/api/fees/import",
    payloadKey: "feesList",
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
    endpoint: "/api/transactions/import",
    payloadKey: "transactionsList",
    fields: [
      { key: "tarikh", label: "Tarikh Transaksi", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date", "day"] },
      { key: "jenis", label: "Jenis Aliran", required: true, description: "Mesti 'Masuk' atau 'Keluar'", matchKeywords: ["jenis", "type", "flow", "aliran"] },
      { key: "jumlah", label: "Jumlah (RM)", required: true, description: "Nilai transaksi dalam RM", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "kategori", label: "Kategori Aliran", required: true, description: "Contoh: Yuran, Sumbangan, Belanja Sukan", matchKeywords: ["kategori", "category"] },
      { key: "penerangan", label: "Butiran / Penerangan", required: true, description: "Keterangan transaksi", matchKeywords: ["penerangan", "butiran", "desc", "description", "details"] },
      { key: "rujukan", label: "Rujukan Dokumen", required: false, description: "No resit atau rujukan bank", matchKeywords: ["rujukan", "ref", "reference", "nombor"] },
    ]
  },
  "invois": {
    label: "Invois Syarikat (Invoices)",
    endpoint: "/api/invoices/import",
    payloadKey: "invoicesList",
    fields: [
      { key: "invoisNo", label: "No Invois", required: true, description: "No rujukan invois (contoh: INV-2026-001)", matchKeywords: ["no", "inv", "invois", "invoice", "rujukan"] },
      { key: "tarikh", label: "Tarikh Invois", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date"] },
      { key: "kepada", label: "Penerima (Kepada)", required: true, description: "Syarikat pembekal atau individu", matchKeywords: ["kepada", "to", "penerima", "recipient", "pembekal"] },
      { key: "perkara", label: "Perkara / Tujuan", required: true, description: "Keperluan invois", matchKeywords: ["perkara", "item", "desc", "tujuan"] },
      { key: "jumlah", label: "Amaun (RM)", required: true, description: "Jumlah bayaran invois", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "status", label: "Status Bayaran", required: true, description: "Mesti 'Sudah Bayar' atau 'Belum Bayar'", matchKeywords: ["status", "payment_status"] },
      { key: "tarikhBayaran", label: "Tarikh Pembayaran", required: false, description: "Format: YYYY-MM-DD (jika sudah bayar)", matchKeywords: ["bayaran", "paid_date", "tarikh_bayar"] },
    ]
  },
  "baucer": {
    label: "Baucer Pembayaran (Vouchers)",
    endpoint: "/api/vouchers/import",
    payloadKey: "vouchersList",
    fields: [
      { key: "baucerNo", label: "No Baucer", required: true, description: "No rujukan baucer (contoh: PV-2026-001)", matchKeywords: ["no", "pv", "baucer", "voucher"] },
      { key: "tarikh", label: "Tarikh Baucer", required: true, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date"] },
      { key: "kepada", label: "Penerima Wang", required: true, description: "Nama penerima tunai", matchKeywords: ["kepada", "to", "penerima", "recipient"] },
      { key: "tujuan", label: "Tujuan Pembayaran", required: true, description: "Sebab perbelanjaan dibuat", matchKeywords: ["tujuan", "purpose", "sebab"] },
      { key: "jumlah", label: "Amaun (RM)", required: true, description: "Jumlah tunai diserah", matchKeywords: ["jumlah", "amount", "rm"] },
      { key: "diluluskanOleh", label: "Diluluskan Oleh", required: false, description: "Jawatan meluluskan (contoh: Bendahari)", matchKeywords: ["diluluskan", "approved", "approver"] },
      { key: "diterimaOleh", label: "Diterima Oleh", required: false, description: "Tandatangan penerima", matchKeywords: ["diterima", "received", "receiver"] },
      { key: "status", label: "Status Kelulusan", required: false, description: "Mesti 'Diluluskan' atau 'Deraf'", matchKeywords: ["status", "voucher_status"] },
    ]
  },
  "pembayaran": {
    label: "Rekod Pembayaran (Payments)",
    endpoint: "/api/payments/import",
    payloadKey: "paymentsList",
    fields: [
      { key: "namaPelajar", label: "Nama Pelajar", required: true, description: "Nama penuh pelajar (HURUF BESAR)", matchKeywords: ["nama", "pelajar", "student", "name"] },
      { key: "noKP", label: "No KP / MyKad", required: false, description: "No Kad Pengenalan (contoh: 120101-06-0351)", matchKeywords: ["kp", "ic", "nokp", "mykad", "identification"] },
      { key: "namaYuran", label: "Nama Yuran / Perkara", required: true, description: "Nama yuran (contoh: Yuran Kebajikan Ting 5)", matchKeywords: ["yuran", "fee", "perkara", "item", "yuran_nama"] },
      { key: "jumlah", label: "Jumlah Amaun (RM)", required: true, description: "Amaun bayaran (contoh: 50.00)", matchKeywords: ["jumlah", "amount", "rm", "harga", "value", "bayar", "paid"] },
      { key: "status", label: "Status Bayaran", required: true, description: "Mesti 'Sudah Bayar' atau 'Belum Bayar'", matchKeywords: ["status", "payment_status", "bayaran", "keadaan"] },
      { key: "tarikh", label: "Tarikh Bayaran", required: false, description: "Format: YYYY-MM-DD", matchKeywords: ["tarikh", "date", "day"] },
      { key: "kaedah", label: "Kaedah Bayaran", required: false, description: "Contoh: Tunai, FPX Online, Manual Upload", matchKeywords: ["kaedah", "method", "cara"] },
      { key: "resitNo", label: "No Resit", required: false, description: "Nombor resit pembayaran", matchKeywords: ["resit", "receipt", "no_resit", "ref"] }
    ]
  }
};

export default function ExcelImportModal({ isOpen, onClose, onSuccess, defaultModule }: ExcelImportModalProps) {
  if (!isOpen) return null;

  const [selectedModule, setSelectedModule] = useState<ModuleKey>(defaultModule || "pelajar");

  useEffect(() => {
    if (isOpen && defaultModule) {
      setSelectedModule(defaultModule);
    }
  }, [isOpen, defaultModule]);
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState<"upload" | "map" | "preview">("upload");
  
  // SheetJS parsing results
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[][]>([]);
  
  // Field mappings state (Field Key -> Excel Column Index)
  const [mappings, setMappings] = useState<Record<string, number>>({});
  
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Generate and download template Excel on the fly!
  const handleDownloadTemplate = () => {
    const config = MODULES_CONFIG[selectedModule];
    const headerRow = config.fields.map(f => `${f.label} (${f.required ? 'WAJIB' : 'OPSYENAL'})`);
    
    // Sample rows for each module to help guide users
    let sampleRow: string[] = [];
    if (selectedModule === "pelajar") {
      sampleRow = ["AHMAD FARHAN BIN SHAFIE", "110304-06-0311", "5", "Al-Khawarizmi", "SHAFIE BIN RAMLI", "019-9483321", "No 4, Kampung Ganchong, Pekan", "2026", "2025", "Aktif"];
    } else if (selectedModule === "guru") {
      sampleRow = ["CIKGU SALMAH BINTI AWANG", "860405-06-5324", "012-9854321", "4 Ibnu Sina"];
    } else if (selectedModule === "ibu-bapa") {
      sampleRow = ["SULAIMAN BIN ISMAIL", "750812-06-5211", "013-9111444", "Lot 102, Kampung Kuala Ganchong, Pekan"];
    } else if (selectedModule === "yuran") {
      sampleRow = ["Yuran Kebajikan PIBG 2026", "Yuran PIBG", "50.00", "Semua", ""];
    } else if (selectedModule === "kewangan") {
      sampleRow = ["2026-07-06", "Masuk", "1250.00", "Sumbangan", "Kutipan sumbangan PIBG daripada Alumni", "RESIT-ALUMNI-2026"];
    } else if (selectedModule === "invois") {
      sampleRow = ["INV-2026-009", "2026-07-01", "Kantin SMUM", "Pembekalan makanan program sukaneka sekolah", "350.00", "Belum Bayar", ""];
    } else if (selectedModule === "baucer") {
      sampleRow = ["PV-2026-015", "2026-07-05", "Encik Hashim bin Zain", "Pembelian cat hiasan dewan PIBG", "180.00", "Bendahari PIBG", "Hashim", "Diluluskan"];
    } else if (selectedModule === "pembayaran") {
      sampleRow = ["AHMAD FARHAN BIN SHAFIE", "110304-06-0311", "Yuran PIBG 2026", "50.00", "Sudah Bayar", "2026-07-11", "Tunai", "R-20260711-123"];
    }

    const ws = XLSX.utils.aoa_to_sheet([headerRow, sampleRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Templat");
    
    // Auto-adjust column widths
    const maxCols = headerRow.length;
    const wscols = [];
    for (let i = 0; i < maxCols; i++) {
      wscols.push({ wch: Math.max(headerRow[i].length + 4, 18) });
    }
    ws["!cols"] = wscols;

    XLSX.writeFile(wb, `Templat_Import_${selectedModule}.xlsx`);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  // Parse Excel / CSV using XLSX
  const processFile = (selectedFile: File) => {
    setErrorMessage("");
    const fileExtension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (fileExtension !== "xlsx" && fileExtension !== "xls" && fileExtension !== "csv") {
      setErrorMessage("Sila masukkan fail format Excel (.xlsx, .xls) atau CSV (.csv) sahaja.");
      return;
    }

    setFile(selectedFile);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Read as 2D array: row 0 is headers, subsequent rows are values
        const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (!rows || rows.length === 0) {
          setErrorMessage("Fail ini kelihatan kosong.");
          return;
        }

        const firstRow = rows[0] || [];
        const parsedHeaders = firstRow.map(h => String(h || "").trim());
        const dataRows = rows.slice(1).filter(r => r && r.some(cell => cell !== undefined && cell !== null && String(cell).trim() !== ""));

        if (dataRows.length === 0) {
          setErrorMessage("Tiada baris data dikesan (hanya baris pengepala dikesan).");
          return;
        }

        setHeaders(parsedHeaders);
        setRawRows(dataRows);

        // Perform smart auto-matching of column headings to target fields
        const config = MODULES_CONFIG[selectedModule];
        const initialMappings: Record<string, number> = {};

        config.fields.forEach(field => {
          // Find if any parsed header matches keywords
          let matchedIndex = -1;
          for (let i = 0; i < parsedHeaders.length; i++) {
            const headerLower = parsedHeaders[i].toLowerCase();
            const hasKeyword = field.matchKeywords.some(keyword => headerLower.includes(keyword));
            if (hasKeyword) {
              matchedIndex = i;
              break;
            }
          }
          // Fallback check: exact match of label
          if (matchedIndex === -1) {
            matchedIndex = parsedHeaders.findIndex(h => h.toLowerCase() === field.label.toLowerCase() || h.toLowerCase().includes(field.label.toLowerCase()));
          }
          
          if (matchedIndex !== -1) {
            initialMappings[field.key] = matchedIndex;
          } else {
            initialMappings[field.key] = -1; // unmapped
          }
        });

        setMappings(initialMappings);
        setStep("map");
      } catch (err) {
        setErrorMessage("Format fail ralat atau rosak semasa membaca.");
        console.error(err);
      }
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  // Convert the mapped excel rows to JSON payload based on mapping
  const getMappedData = () => {
    const config = MODULES_CONFIG[selectedModule];
    if (!rawRows || rawRows.length === 0) return [];
    
    return rawRows.map(row => {
      const obj: Record<string, any> = {};
      if (!row) return obj;
      
      config.fields.forEach(f => {
        const columnIndex = mappings[f.key];
        if (columnIndex !== undefined && columnIndex !== -1 && columnIndex < row.length) {
          let cellValue = row[columnIndex];
          // Handle numbers, dates, string cleanup
          if (cellValue === undefined || cellValue === null) {
            cellValue = "";
          }
          if (typeof cellValue === "string") {
            cellValue = cellValue.trim();
          }
          obj[f.key] = cellValue;
        } else {
          obj[f.key] = ""; // default empty
        }
      });
      return obj;
    }).filter(item => Object.keys(item).length > 0);
  };

  // Trigger actual server submission
  const handleImportSubmit = async () => {
    // Validate that all required fields are mapped!
    const config = MODULES_CONFIG[selectedModule];
    const missingRequired = config.fields.filter(f => f.required && (mappings[f.key] === undefined || mappings[f.key] === -1));
    
    if (missingRequired.length > 0) {
      setErrorMessage(`Sila petakan lajur wajib berikut sebelum meneruskan: ${missingRequired.map(f => f.label).join(", ")}`);
      setStep("map");
      return;
    }

    setLoading(true);
    setErrorMessage("");
    try {
      const payload = getMappedData();
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [config.payloadKey]: payload })
      });
      const data = await res.json();
      
      if (data.success) {
        alert(`BERJAYA! ${data.count} rekod telah berjaya diimport ke dalam modul ${config.label}.`);
        onSuccess();
        onClose();
      } else {
        setErrorMessage(data.message || "Gagal menyimpan rekod di pelayan.");
      }
    } catch (err) {
      setErrorMessage("Ralat rangkaian atau pelayan gagal bertindak balas.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const mappedPreviewData = getMappedData();
  const config = MODULES_CONFIG[selectedModule];

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-[60] animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-150">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-2xl">
              <FileSpreadsheet className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Pusat Integrasi Fail Excel & CSV Pukal</h3>
              <p className="text-[10px] text-gray-500 font-semibold">Muat naik dan petakan fail hamparan data terus ke pangkalan data sekolah & PIBG.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps indicator */}
        <div className="bg-slate-50 border-b border-slate-150 px-8 py-3 flex items-center gap-4 text-xs font-bold text-slate-400">
          <div className={`flex items-center gap-1.5 ${step === "upload" ? "text-indigo-600" : "text-emerald-600"}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === "upload" ? "bg-indigo-600 text-white" : "bg-emerald-100 text-emerald-700"}`}>1</span>
            <span>Muat Naik Fail</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-300" />
          <div className={`flex items-center gap-1.5 ${step === "map" ? "text-indigo-600 font-black" : step === "preview" ? "text-emerald-600" : ""}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === "map" ? "bg-indigo-600 text-white" : step === "preview" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>2</span>
            <span>Pemetaan Lajur</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-300" />
          <div className={`flex items-center gap-1.5 ${step === "preview" ? "text-indigo-600 font-black" : ""}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === "preview" ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"}`}>3</span>
            <span>Semakan & Sahkan</span>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto bg-white">
          {errorMessage && (
            <div className="mb-5 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold uppercase tracking-wider block text-[10px] mb-0.5">Ralat Dikesan</span>
                <p className="font-semibold">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* STEP 1: UPLOAD */}
          {step === "upload" && (
            <div className="space-y-6">
              
              {/* Select target module */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih Sasaran Modul Pengurusan</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                  {(Object.keys(MODULES_CONFIG) as ModuleKey[]).map((mKey) => {
                    const isActive = selectedModule === mKey;
                    return (
                      <button
                        key={mKey}
                        type="button"
                        onClick={() => setSelectedModule(mKey)}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between h-20 cursor-pointer ${
                          isActive 
                            ? "border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs ring-1 ring-indigo-600" 
                            : "border-slate-200 bg-slate-50/50 hover:bg-slate-50 text-slate-600"
                        }`}
                      >
                        <span className="text-[9px] font-bold text-slate-400 block uppercase">MODUL</span>
                        <span className="text-xs font-black truncate w-full">{MODULES_CONFIG[mKey].label.split(" (")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Template Download Prompt */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-indigo-100 text-indigo-700 rounded-lg shrink-0">
                    <Download className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wide">Gunakan Templat Rasmi Excel</h4>
                    <p className="text-[10px] text-gray-500 mt-0.5">Muat turun hamparan templat yang telah diprogramkan mengikut lajur sistem agar import berjalan lancar.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold rounded-lg flex items-center gap-1.5 shrink-0 transition-all shadow-sm cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Muat Turun Templat Excel</span>
                </button>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-3 border-dashed border-slate-200 hover:border-indigo-500 rounded-3xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-slate-50/50 hover:bg-indigo-50/10 min-h-[220px]"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />
                <UploadCloud className="w-12 h-12 text-slate-400 mb-3 animate-bounce" />
                <h4 className="font-bold text-xs text-slate-700">Tarik & Lepas fail di sini, atau klik untuk pilih fail</h4>
                <p className="text-[10px] text-gray-400 mt-1.5 max-w-sm">Menerima format <strong>.xlsx</strong>, <strong>.xls</strong>, atau <strong>.csv</strong> yang dieksport dari Microsoft Excel, Google Sheets, atau perisian hamparan lain.</p>
              </div>

            </div>
          )}

          {/* STEP 2: MAP COLUMNS */}
          {step === "map" && (
            <div className="space-y-6">
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl flex gap-3 text-xs text-indigo-950">
                <Info className="w-5 h-5 shrink-0 mt-0.5 text-indigo-600" />
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-[10px]">Langkah 2: Sambungkan Lajur Excel</h4>
                  <p className="font-semibold leading-relaxed mt-0.5">
                    Sistem cuba memadankan lajur fail anda secara automatik. Sila buat semakan dan betulkan mana-mana pemetaan jika tidak sepadan menggunakan menu dropdown pilihan lajur fail di bawah.
                  </p>
                </div>
              </div>

              <div className="border border-slate-250 rounded-2xl overflow-hidden shadow-xs">
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 grid grid-cols-12 gap-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <div className="col-span-4">Lajur Sistem (Target)</div>
                  <div className="col-span-4">Pilih Lajur Excel Fail Anda</div>
                  <div className="col-span-4">Keterangan / Keperluan Data</div>
                </div>

                <div className="divide-y divide-slate-150">
                  {config.fields.map((field) => {
                    const mappedColIdx = mappings[field.key];
                    return (
                      <div key={field.key} className="p-4 grid grid-cols-12 gap-3 items-center hover:bg-slate-50/30 text-xs">
                        <div className="col-span-4 flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{field.label}</span>
                          {field.required && (
                            <span className="bg-rose-100 text-rose-700 font-extrabold text-[8px] px-1.5 py-0.5 rounded-sm uppercase tracking-wide">WAJIB</span>
                          )}
                        </div>
                        <div className="col-span-4">
                          <select
                            value={mappedColIdx === undefined ? -1 : mappedColIdx}
                            onChange={(e) => {
                              const val = parseInt(e.target.value);
                              setMappings({ ...mappings, [field.key]: val });
                            }}
                            className="w-full p-2 bg-slate-50 border border-slate-250 rounded-lg text-xs text-gray-800 font-bold focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                          >
                            <option value={-1}>-- Abaikan (Tidak Dipetakan) --</option>
                            {headers.map((h, index) => (
                              <option key={index} value={index}>Lajur {index + 1}: {h}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4 text-[10px] text-gray-400 font-medium">
                          {field.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* STEP 3: PREVIEW */}
          {step === "preview" && (
            <div className="space-y-6">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex gap-3 text-xs text-emerald-950">
                <Check className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-[10px] text-emerald-800">Langkah 3: Pratonton & Pengesahan Data</h4>
                  <p className="font-semibold leading-relaxed mt-0.5">
                    Sila semak semula {mappedPreviewData.length} baris rekod yang akan dimasukkan ke dalam modul <strong>{config.label}</strong>. Jika semuanya nampak tersusun betul, klik butang <strong>"Sahkan & Lancarkan Import"</strong> di bawah.
                  </p>
                </div>
              </div>

              {/* Data Table Preview */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[350px] overflow-y-auto shadow-inner">
                <table className="w-full text-left text-[10px] border-collapse bg-white">
                  <thead className="bg-slate-800 text-white font-bold uppercase tracking-wider sticky top-0 z-10">
                    <tr>
                      <th className="p-2.5 w-12 text-center bg-slate-900 border-r border-slate-700">Bil</th>
                      {config.fields.map(f => (
                        <th key={f.key} className="p-2.5 border-r border-slate-700">{f.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 text-slate-800 font-semibold font-mono">
                    {mappedPreviewData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-2 border-r border-slate-200 text-center text-slate-400 bg-slate-50/20 font-bold">{idx + 1}</td>
                        {config.fields.map(f => {
                          const val = row[f.key];
                          return (
                            <td key={f.key} className="p-2 border-r border-slate-200 truncate max-w-[150px]" title={String(val)}>
                              {val === "" ? (
                                <span className="text-gray-300 font-normal italic">tiada</span>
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

            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center no-print">
          <div>
            {step !== "upload" && (
              <button
                type="button"
                onClick={() => {
                  if (step === "map") {
                    setStep("upload");
                    setFile(null);
                  } else if (step === "preview") {
                    setStep("map");
                  }
                }}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-250 rounded-xl text-xs font-bold transition-all text-slate-700 cursor-pointer"
              >
                Kembali
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 transition-colors cursor-pointer"
            >
              Batal
            </button>

            {step === "map" && (
              <button
                type="button"
                onClick={() => setStep("preview")}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <span>Pratonton Mapped Data</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === "preview" && (
              <button
                type="button"
                disabled={loading}
                onClick={handleImportSubmit}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sedang Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Sahkan & Lancarkan Import</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
