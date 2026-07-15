import React, { useState, useEffect } from "react";
import { 
  LogOut, School, Users, CheckCircle, AlertCircle, Search, 
  Banknote, Receipt, Filter, Plus, Check, RefreshCw, Shield, 
  GraduationCap, Calendar, Settings, Send, FileSpreadsheet, 
  Trash2, Edit, CheckSquare, X, Info, HelpCircle, Mail, Phone, MapPin,
  TrendingUp, TrendingDown, FileText, FileCheck, Landmark, DollarSign,
  Upload, Image, Printer, Lock, Eye, EyeOff, XCircle, Download, Sparkles
} from "lucide-react";
import { Student, Teacher, Parent, Fee, Payment, NotificationLog, SystemSettings, Transaction, Invoice, CashVoucher } from "../types";
import ReceiptModal from "./ReceiptModal";
import CetakKewanganModal from "./CetakKewanganModal";
import ExcelImportModal from "./ExcelImportModal";
import GoogleSheetsSync from "./GoogleSheetsSync";
import CetakRekodPembayaranModal from "./CetakRekodPembayaranModal";
import CetakPelajarModal from "./CetakPelajarModal";
import CetakGuruModal from "./CetakGuruModal";
import CetakIbuBapaModal from "./CetakIbuBapaModal";
import CetakYuranModal from "./CetakYuranModal";

const ALL_CLASSES = [
  "AL-KINDI", "AR-RAZI", "AL-FARABI", "AL-BIRUNI", "IBN KHALDUN", "IBN SINA", "IBN RUSHD", "IBN HAZM", "AL-KHAWARIZMI",
  "Al-Khawarizmi", "Ibnu Sina", "Al-Biruni", "Ibnu Khaldun"
];

const TEACHER_CLASSES = [
  "1 AL-KINDI", "1 AR-RAZI", "2 AL-FARABI", "2 AL-BIRUNI", "3 IBN KHALDUN", "3 IBN SINA", "4 IBN RUSHD", "4 IBN HAZM", "5 AL-KHAWARIZMI",
  "1 Al-Khawarizmi", "2 Ibnu Khaldun", "3 Al-Biruni", "4 Ibnu Sina", "5 Al-Khawarizmi"
];

const YEARS_LIST = Array.from({ length: 3000 - 2025 + 1 }, (_, i) => String(2025 + i));

const formatWhatsAppPhone = (phone: string): string => {
  if (!phone) return "";
  let clean = phone.replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) {
    clean = "6" + clean;
  } else if (clean.startsWith("1") && clean.length >= 9) {
    clean = "60" + clean;
  }
  return clean;
};

export function getEffectivePaymentAmount(p: Payment, allStudents: Student[]): number {
  const isPIBGFee = 
    (p.feeKategori || "").toUpperCase().includes("PIBG") || 
    (p.feeNama || "").toUpperCase().includes("PIBG");

  if (!isPIBGFee) {
    return p.jumlah;
  }

  // 1. If paid and it is an auto-sync sibling payment, it is RM0
  if (p.status === "Sudah Bayar") {
    if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) {
      return 0;
    }
    return p.jumlah;
  }

  // 2. If unpaid or pending, check siblings to see if this is the primary sibling
  const student = allStudents.find(s => s.id === p.studentId);
  if (!student) {
    return p.jumlah;
  }

  const phoneNormal = (student.noTelPenjaga || "").replace(/[^0-9]/g, "");
  const nameNormal = (student.namaPenjaga || "").trim().toUpperCase();
  const hasValidPhone = phoneNormal && phoneNormal.length >= 7;
  const hasValidName = nameNormal && nameNormal.length >= 4 && !nameNormal.includes("TIADA") && !nameNormal.includes("N/A");

  if (!hasValidPhone && !hasValidName) {
    return p.jumlah;
  }

  // Find all sibling students (including this student)
  const siblings = allStudents.filter(s => {
    const sPhoneNormal = (s.noTelPenjaga || "").replace(/[^0-9]/g, "");
    const sNameNormal = (s.namaPenjaga || "").trim().toUpperCase();
    const matchesPhone = hasValidPhone && sPhoneNormal && phoneNormal === sPhoneNormal;
    const matchesName = hasValidName && sNameNormal && nameNormal === sNameNormal;
    return s.id === student.id || matchesPhone || matchesName;
  });

  if (siblings.length <= 1) {
    return p.jumlah;
  }

  // Sort siblings by ID to have a deterministic order
  siblings.sort((a, b) => a.id.localeCompare(b.id));
  const primarySibling = siblings[0];

  // If this student is NOT the primary sibling, their unpaid/pending PIBG fee has 0 effective amount
  if (student.id !== primarySibling.id) {
    return 0;
  }

  return p.jumlah;
}

interface AdminDashboardProps {
  user: any;
  settings: SystemSettings;
  onLogout: () => void;
  onSettingsUpdate: (newSettings: SystemSettings) => void;
}

export default function AdminDashboard({ user, settings, onLogout, onSettingsUpdate }: AdminDashboardProps) {
  // Navigation
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "pelajar" | "guru" | "ibu-bapa" | "yuran" | "rekod-bayaran" | "kewangan" | "laporan" | "notifikasi" | "google-sheets" | "tetapan" | "tukar-password" | "tunggakan"
  >("dashboard");

  // Database lists
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  
  // Kewangan lists
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [vouchers, setVouchers] = useState<CashVoucher[]>([]);
  
  // Kewangan UI state modals
  const [showTxModal, setShowTxModal] = useState(false);
  const [currentTx, setCurrentTx] = useState<Partial<Transaction>>({ jenis: "Masuk", tarikh: new Date().toISOString().split("T")[0], lajur: "Lain-lain" });
  
  const [showInvModal, setShowInvModal] = useState(false);
  const [currentInv] = useState<Partial<Invoice>>({ status: "Belum Bayar", tarikh: new Date().toISOString().split("T")[0], lajur: "Lain-lain" });
  const [currentInvoiceData, setCurrentInvoiceData] = useState<Partial<Invoice>>({ status: "Belum Bayar", tarikh: new Date().toISOString().split("T")[0], lajur: "Lain-lain" });

  const [showVchModal, setShowVchModal] = useState(false);
  const [currentVch, setCurrentVch] = useState<Partial<CashVoucher>>({ status: "Deraf", tarikh: new Date().toISOString().split("T")[0], lajur: "Lain-lain" });

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showMasterExcelModal, setShowMasterExcelModal] = useState(false);

  // Kewangan Search/Filters
  const [txSearch, setTxSearch] = useState("");
  const [txJenisFilter, setTxJenisFilter] = useState("Semua");
  const [txKategoriFilter, setTxKategoriFilter] = useState("Semua");
  const [txLajurFilter, setTxLajurFilter] = useState("Semua");

  const [invSearch, setInvSearch] = useState("");
  const [invStatusFilter, setInvStatusFilter] = useState("Semua");
  const [invLajurFilter, setInvLajurFilter] = useState("Semua");

  const [vchSearch, setVchSearch] = useState("");
  const [vchStatusFilter, setVchStatusFilter] = useState("Semua");
  const [vchLajurFilter, setVchLajurFilter] = useState("Semua");

  const [kewanganSubTab, setKewanganSubTab] = useState<"aliran-tunai" | "invois" | "baucer">("aliran-tunai");
  
  const [loading, setLoading] = useState(false);

  // Search/Filters states
  const [studentSearch, setStudentSearch] = useState("");
  const [studentTingkatanFilter, setStudentTingkatanFilter] = useState("Semua");
  const [studentTahunBelajarFilter, setStudentTahunBelajarFilter] = useState("Semua");
  const [studentTahunDaftarFilter, setStudentTahunDaftarFilter] = useState("Semua");
  
  const [teacherSearch, setTeacherSearch] = useState("");
  const [parentSearch, setParentSearch] = useState("");
  const [feeSearch, setFeeSearch] = useState("");

  const [adminCurrentPassword, setAdminCurrentPassword] = useState("");
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [adminConfirmPassword, setAdminConfirmPassword] = useState("");
  const [showAdminCurrentPassword, setShowAdminCurrentPassword] = useState(false);
  const [showAdminNewPassword, setShowAdminNewPassword] = useState(false);
  const [showAdminConfirmPassword, setShowAdminConfirmPassword] = useState(false);

  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentClassFilter, setPaymentClassFilter] = useState("Semua");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("Semua");
  const [paymentYearFilter, setPaymentYearFilter] = useState("Semua");
  const [paymentFormFilter, setPaymentFormFilter] = useState("Semua");
  const [paymentDateFilter, setPaymentDateFilter] = useState("");
  const [paymentCategoryFilter, setPaymentCategoryFilter] = useState("Semua");

  // Custom student charging state
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [chargeStudentId, setChargeStudentId] = useState("");
  const [chargeFeeId, setChargeFeeId] = useState("");
  const [chargeStatus, setChargeStatus] = useState<"Belum Bayar" | "Sudah Bayar">("Belum Bayar");
  const [chargeKaedah, setChargeKaedah] = useState<"Tunai" | "FPX Online" | "Kad Kredit/Debit" | "Manual Upload">("Tunai");
  const [chargeAmount, setChargeAmount] = useState<number>(0);
  const [chargeTahun, setChargeTahun] = useState("2026");
  const [customChargeNama, setCustomChargeNama] = useState("");
  const [customChargeKategori, setCustomChargeKategori] = useState("Lain-lain");
  const [chargeStudentSearch, setChargeStudentSearch] = useState("");
  
  // Tunggakan Lepas page filters
  const [tunggakanSearch, setTunggakanSearch] = useState("");
  const [tunggakanKelasFilter, setTunggakanKelasFilter] = useState("Semua");
  const [tunggakanTingkatanFilter, setTunggakanTingkatanFilter] = useState("Semua");
  const [tunggakanStatusFilter, setTunggakanStatusFilter] = useState<"Semua" | "Ada Tunggakan" | "Selesai">("Semua");
  
  // Reports page filters
  const [reportFilterType, setReportFilterType] = useState<"Tarikh" | "Kelas" | "Guru" | "Tingkatan" | "Bulan" | "Tahun">("Tarikh");
  const [reportFilterValue, setReportFilterValue] = useState("");

  // CRUD Dialog Modals
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [currentStudent, setCurrentStudent] = useState<Partial<Student>>({});

  const handleStudentPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Saiz gambar melebihi 2MB. Sila muat naik gambar yang lebih kecil.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setCurrentStudent(prev => ({ ...prev, foto: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState("");

  const [showImportPDFModal, setShowImportPDFModal] = useState(false);
  const [isParsingPDF, setIsParsingPDF] = useState(false);
  const [pdfFileName, setPdfFileName] = useState("");
  const [pdfPreviewStudents, setPdfPreviewStudents] = useState<Student[]>([]);

  const [showImportPaymentPDFModal, setShowImportPaymentPDFModal] = useState(false);
  const [isParsingPaymentPDF, setIsParsingPaymentPDF] = useState(false);
  const [paymentPdfFileName, setPaymentPdfFileName] = useState("");
  const [pdfPreviewPayments, setPdfPreviewPayments] = useState<any[]>([]);

  const [showImportPaymentPDFLocalModal, setShowImportPaymentPDFLocalModal] = useState(false);
  const [isParsingPaymentPDFLocal, setIsParsingPaymentPDFLocal] = useState(false);
  const [localPdfFileName, setLocalPdfFileName] = useState("");
  const [localPdfPreviewPayments, setLocalPdfPreviewPayments] = useState<any[]>([]);

  const handlePaymentPDFChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Sila pilih fail berformat PDF sahaja.");
      return;
    }

    setPaymentPdfFileName(file.name);
    setIsParsingPaymentPDF(true);
    setPdfPreviewPayments([]);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const res = await fetch("/api/payments/import-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfBase64: base64String })
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.payments)) {
          setPdfPreviewPayments(data.payments);
        } else {
          alert("Gagal menganalisis PDF Pembayaran: " + (data.message || "Pastikan fail PDF mengandungi jadual/senarai pembayaran yang jelas."));
        }
      } catch (err) {
        alert("Ralat pelayan semasa menghantar fail PDF untuk dianalisis.");
      } finally {
        setIsParsingPaymentPDF(false);
      }
    };
    reader.onerror = () => {
      alert("Gagal membaca fail PDF.");
      setIsParsingPaymentPDF(false);
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPaymentPDFImport = async () => {
    if (pdfPreviewPayments.length === 0) {
      alert("Tiada data rekod pembayaran untuk diimport.");
      return;
    }

    try {
      const res = await fetch("/api/payments/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentsList: pdfPreviewPayments })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Berjaya merekodkan secara automatik ${pdfPreviewPayments.length} status pembayaran daripada fail PDF!`);
        setShowImportPaymentPDFModal(false);
        setPdfPreviewPayments([]);
        setPaymentPdfFileName("");
        loadDatabase();
      } else {
        alert("Gagal mengimport rekod pembayaran: " + (data.message || "Ralat tidak diketahui."));
      }
    } catch (err) {
      alert("Ralat sambungan rangkaian.");
    }
  };

  // Function to load pdf.js from CDN dynamically
  const loadPdfJs = () => {
    return new Promise<any>((resolve, reject) => {
      if ((window as any).pdfjsLib) {
        resolve((window as any).pdfjsLib);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js";
      script.onload = () => {
        (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js";
        resolve((window as any).pdfjsLib);
      };
      script.onerror = () => reject(new Error("Gagal memuat turun pustaka PDF.js dari CDN. Sila periksa sambungan internet anda."));
      document.head.appendChild(script);
    });
  };

  const handleLocalPaymentPDFChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Sila pilih fail berformat PDF sahaja.");
      return;
    }

    setLocalPdfFileName(file.name);
    setIsParsingPaymentPDFLocal(true);
    setLocalPdfPreviewPayments([]);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const arrayBuffer = reader.result as ArrayBuffer;
        const pdfjsLib = await loadPdfJs();
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map((item: any) => item.str).join(" ");
          fullText += pageText + "\n";
        }

        // Parse text to payments list
        const parsed = parseTextToPaymentsLocal(fullText);
        
        if (parsed.length > 0) {
          setLocalPdfPreviewPayments(parsed);
        } else {
          alert("Tiada rekod pembayaran yang sah ditemui dalam dokumen PDF tersebut. Sila pastikan dokumen PDF mengandungi nama pelajar, No KP, dan amaun yuran.");
        }
      } catch (err: any) {
        alert("Ralat memproses fail PDF: " + (err.message || "Ralat tidak diketahui."));
        console.error(err);
      } finally {
        setIsParsingPaymentPDFLocal(false);
      }
    };
    reader.onerror = () => {
      alert("Gagal membaca fail PDF.");
      setIsParsingPaymentPDFLocal(false);
    };
    reader.readAsArrayBuffer(file);
  };

  const parseTextToPaymentsLocal = (text: string): any[] => {
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
    const foundPayments: any[] = [];

    const isPaidWord = (str: string) => {
      const s = str.toLowerCase();
      return s.includes("sudah") || s.includes("lunas") || s.includes("paid") || s.includes("berjaya") || s.includes("success") || s.includes("telah") || s === "ya" || s === "yes";
    };

    lines.forEach((line) => {
      const icMatch = line.match(/\b\d{6}-?\d{2}-?\d{4}\b/);
      const amountMatch = line.match(/(?:RM\s*)?(\d+(?:\.\d{2})?)/i);
      const dateMatch = line.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}\/\d{2}\/\d{4})\b/);
      const cleanLine = line.replace(/\s+/g, " ");

      if (icMatch && amountMatch) {
        const icStr = icMatch[0];
        const icIndex = cleanLine.indexOf(icStr);
        let namePart = cleanLine.substring(0, icIndex).trim();
        namePart = namePart.replace(/[^A-Za-z\s'\/]/g, "").trim();
        let name = namePart.toUpperCase().replace(/\s+/g, " ");
        
        if (name.length < 3) {
          const uppercaseMatches = cleanLine.match(/[A-Z]{3,}(?:\s+[A-Z]{3,})+/g);
          if (uppercaseMatches && uppercaseMatches.length > 0) {
            name = uppercaseMatches[0];
          }
        }

        let amountStr = amountMatch[1];
        let amount = parseFloat(amountStr) || 50;
        const status = isPaidWord(line) ? "Sudah Bayar" : "Belum Bayar";

        let tarikh = "";
        if (dateMatch) {
          const dStr = dateMatch[0];
          if (dStr.includes("/")) {
            const parts = dStr.split("/");
            if (parts.length === 3) {
              tarikh = `${parts[2]}-${parts[1]}-${parts[0]}`;
            }
          } else {
            tarikh = dStr;
          }
        } else if (status === "Sudah Bayar") {
          tarikh = new Date().toISOString().split("T")[0];
        }

        if (name.length >= 3 && name !== "NAMA PELAJAR" && name !== "NAMA") {
          foundPayments.push({
            namaPelajar: name,
            noKP: icStr.replace(/-/g, ""),
            namaYuran: "Yuran PIBG 2026",
            jumlah: amount,
            status: status,
            tarikh: tarikh,
            kaedah: line.toLowerCase().includes("tunai") ? "Tunai" : line.toLowerCase().includes("fpx") ? "FPX Online" : "Manual Upload",
            resitNo: "R-" + Math.floor(100000 + Math.random() * 900000)
          });
        }
      }
    });

    if (foundPayments.length === 0) {
      lines.forEach((line) => {
        const amountMatch = line.match(/(?:RM\s*)?(\b\d+(?:\.\d{2})?\b)/i);
        if (!amountMatch) return;

        const amt = parseFloat(amountMatch[1]);
        if (isNaN(amt) || amt < 5 || amt > 1000) return;

        const words = line.replace(/[^A-Za-z\s]/g, " ").trim().split(/\s+/);
        const uppercaseWords = words.filter(w => w.length >= 2 && w === w.toUpperCase() && !["RM", "YURAN", "PIBG", "BAYAR", "SUDAH", "BELUM", "LUNAS", "SENARAI", "KELAS", "TINGKATAN"].includes(w));
        
        if (uppercaseWords.length >= 2) {
          const name = uppercaseWords.join(" ");
          foundPayments.push({
            namaPelajar: name,
            noKP: "",
            namaYuran: "Yuran PIBG 2026",
            jumlah: amt,
            status: isPaidWord(line) ? "Sudah Bayar" : "Belum Bayar",
            tarikh: isPaidWord(line) ? new Date().toISOString().split("T")[0] : "",
            kaedah: "Tunai",
            resitNo: isPaidWord(line) ? "R-" + Math.floor(100000 + Math.random() * 900000) : ""
          });
        }
      });
    }

    return foundPayments;
  };

  const handleConfirmLocalPaymentPDFImport = async () => {
    if (localPdfPreviewPayments.length === 0) {
      alert("Tiada data rekod pembayaran untuk diimport.");
      return;
    }

    try {
      const res = await fetch("/api/payments/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentsList: localPdfPreviewPayments })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Berjaya merekodkan secara automatik ${localPdfPreviewPayments.length} status pembayaran daripada fail PDF (Sistem)!`);
        setShowImportPaymentPDFLocalModal(false);
        setLocalPdfPreviewPayments([]);
        setLocalPdfFileName("");
        loadDatabase();
      } else {
        alert("Gagal mengimport rekod pembayaran: " + (data.message || "Ralat tidak diketahui."));
      }
    } catch (err) {
      alert("Ralat sambungan rangkaian.");
    }
  };

  const handlePDFChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      alert("Sila pilih fail berformat PDF sahaja.");
      return;
    }

    setPdfFileName(file.name);
    setIsParsingPDF(true);
    setPdfPreviewStudents([]);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const res = await fetch("/api/students/import-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfBase64: base64String })
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.students)) {
          setPdfPreviewStudents(data.students);
        } else {
          alert("Gagal menganalisis PDF: " + (data.message || "Pastikan fail PDF mengandungi senarai nama pelajar yang jelas."));
        }
      } catch (err) {
        alert("Ralat pelayan semasa menghantar fail PDF untuk dianalisis.");
      } finally {
        setIsParsingPDF(false);
      }
    };
    reader.onerror = () => {
      alert("Gagal membaca fail PDF.");
      setIsParsingPDF(false);
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmPDFImport = async () => {
    if (pdfPreviewStudents.length === 0) {
      alert("Tiada data pelajar untuk diimport.");
      return;
    }

    try {
      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentsList: pdfPreviewStudents })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Berjaya mengimport ${pdfPreviewStudents.length} rekod pelajar daripada fail PDF!`);
        setShowImportPDFModal(false);
        setPdfPreviewStudents([]);
        setPdfFileName("");
        loadDatabase();
      } else {
        alert("Gagal mengimport pelajar: " + (data.message || "Ralat tidak diketahui."));
      }
    } catch (err) {
      alert("Ralat menyambung ke pelayan semasa mengimport pelajar.");
    }
  };

  const [showImportTunggakanModal, setShowImportTunggakanModal] = useState(false);
  const [importTunggakanText, setImportTunggakanText] = useState("");

  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [currentTeacher, setCurrentTeacher] = useState<Partial<Teacher>>({});

  const [showParentModal, setShowParentModal] = useState(false);
  const [currentParent, setCurrentParent] = useState<Partial<Parent>>({});

  const [showFeeModal, setShowFeeModal] = useState(false);
  const [currentFee, setCurrentFee] = useState<Partial<Fee>>({ sasaran: "Semua", jumlah: 0 });
  const [customCategory, setCustomCategory] = useState("");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [currentPayment, setCurrentPayment] = useState<Partial<Payment>>({});

  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [showCetakPembayaranModal, setShowCetakPembayaranModal] = useState(false);
  const [showCetakPelajarModal, setShowCetakPelajarModal] = useState(false);
  const [showCetakGuruModal, setShowCetakGuruModal] = useState(false);
  const [showCetakIbuBapaModal, setShowCetakIbuBapaModal] = useState(false);
  const [showCetakYuranModal, setShowCetakYuranModal] = useState(false);
  const [excelImportDefaultModule, setExcelImportDefaultModule] = useState<any>("pelajar");

  // Notification Send Modal
  const [notifJenis, setNotifJenis] = useState<"WhatsApp" | "SMS" | "Email">("WhatsApp");
  const [notifPenerima, setNotifPenerima] = useState<"Semua Ibu Bapa" | "Mengikut kelas" | "Pelajar belum bayar" | "Individu (Pilih Pelajar)">("Semua Ibu Bapa");
  const [notifKelasSelect, setNotifKelasSelect] = useState("");
  const [notifMesej, setNotifMesej] = useState("");
  const [notifStudentId, setNotifStudentId] = useState("");
  const [notifSearchQuery, setNotifSearchQuery] = useState("");

  // System Settings local copy
  const [localSettings, setLocalSettings] = useState<SystemSettings>({ ...settings });
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState("");
  const [adminPasswordConfirmInput, setAdminPasswordConfirmInput] = useState("");

  // Logo upload state & helper handlers
  const [logoSourceType, setLogoSourceType] = useState<"upload" | "url">("upload");
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [logoSampinganSourceType, setLogoSampinganSourceType] = useState<"upload" | "url">("upload");
  const [isDraggingLogoSampingan, setIsDraggingLogoSampingan] = useState(false);
  const [bgSourceType, setBgSourceType] = useState<"upload" | "url">("upload");
  const [isDraggingBg, setIsDraggingBg] = useState(false);

  const handleLogoUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Sila pilih fail gambar sahaja (PNG, JPG, JPEG, GIF, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Saiz gambar terlalu besar. Sila pilih gambar bersaiz kurang daripada 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setLocalSettings(prev => ({ ...prev, logoSekolah: e.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogoSampinganUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Sila pilih fail gambar sahaja (PNG, JPG, JPEG, GIF, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Saiz gambar terlalu besar. Sila pilih gambar bersaiz kurang daripada 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setLocalSettings(prev => ({ ...prev, logoSampingan: e.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBgUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Sila pilih fail gambar sahaja (PNG, JPG, JPEG, GIF, WEBP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Saiz gambar terlalu besar. Sila pilih gambar bersaiz kurang daripada 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setLocalSettings(prev => ({ ...prev, backgroundImage: e.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingLogo(true);
  };

  const handleDragLeave = () => {
    setIsDraggingLogo(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingLogo(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleLogoUpload(e.dataTransfer.files[0]);
    }
  };

  // Load database tables from backend on mount
  const loadDatabase = async () => {
    setLoading(true);
    try {
      const [std, tch, prt, fe, pay, not, txs, invs, vchs] = await Promise.all([
        fetch("/api/students").then(r => r.json()),
        fetch("/api/teachers").then(r => r.json()),
        fetch("/api/parents").then(r => r.json()),
        fetch("/api/fees").then(r => r.json()),
        fetch("/api/payments").then(r => r.json()),
        fetch("/api/notifications").then(r => r.json()),
        fetch("/api/transactions").then(r => r.json()),
        fetch("/api/invoices").then(r => r.json()),
        fetch("/api/vouchers").then(r => r.json()),
      ]);
      setStudents(std);
      setTeachers(tch);
      setParents(prt);
      setFees(fe);
      
      // Filter out non-PIBG payments for Tingkatan 1, 2, and 3 students
      const filteredPay = pay.filter((p: any) => {
        const student = std.find((s: any) => s.id === p.studentId);
        if (!student) return true;

        const isPIBG = (p.feeKategori || "").toUpperCase().includes("PIBG") || 
                       (p.feeNama || "").toUpperCase().includes("PIBG");

        // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
        const studentYear = parseInt(student.tahunBelajar || "2026");
        const paymentYear = parseInt(p.tahunBelajar || "2026");
        if (String(student.tingkatan) === "5" && paymentYear > studentYear) {
          return false;
        }

        if (["1", "2", "3"].includes(String(student.tingkatan))) {
          return isPIBG;
        }
        return true;
      });
      setPayments(filteredPay);
      setNotifications(not);
      setTransactions(txs || []);
      setInvoices(invs || []);
      setVouchers(vchs || []);
    } catch (err) {
      console.error("Gagal memuatkan pangkalan data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDatabase();
  }, []);

  useEffect(() => {
    setLocalSettings({ ...settings });
  }, [settings]);

  // Statistics Computations
  const totalStudents = students.length;
  const totalTeachers = teachers.length;
  const totalParents = parents.length;
  
  const totalCollectedFees = payments
    .filter(p => p.status === "Sudah Bayar" && !(p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")))
    .reduce((sum, p) => sum + p.jumlah, 0);

  // Computed year-based collections
  const totalCollectedBefore = payments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) < 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const totalCollectedCurrent = payments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) === 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const totalCollectedAfter = payments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) > 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const todayStr = new Date().toISOString().split("T")[0];
  const todayCollectedFees = payments
    .filter(p => p.status === "Sudah Bayar" && !(p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) && p.tarikh === todayStr)
    .reduce((sum, p) => sum + p.jumlah, 0);

  // Student counts by payment status
  // A student is considered fully paid if they have 0 Unpaid fees
  const studentPaidStatusMap = students.reduce((acc, student) => {
    const studentYear = student.tahunBelajar || "2026";
    const studentPays = payments.filter(p => p.studentId === student.id && (p.tahunBelajar || "2026") === studentYear);
    const hasUnpaid = studentPays.some(p => p.status === "Belum Bayar" || p.status === "Menunggu Pengesahan");
    acc[student.id] = !hasUnpaid;
    return acc;
  }, {} as Record<string, boolean>);

  const studentsPaidCount = Object.values(studentPaidStatusMap).filter(v => v === true).length;
  const studentsUnpaidCount = totalStudents - studentsPaidCount;

  // Monthly breakdown for Chart (Jan - Dec 2026)
  const monthsList = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const monthlyCollections = monthsList.map((month, idx) => {
    const monthNumStr = String(idx + 1).padStart(2, "0"); // "01", "02", etc
    const amount = payments
      .filter(p => p.status === "Sudah Bayar" && !(p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) && p.tarikh && p.tarikh.startsWith(`2026-${monthNumStr}`))
      .reduce((sum, p) => sum + p.jumlah, 0);
    return { name: month, value: amount };
  });

  // Level payment percentages (Tingkatan 1-5)
  const formsList = ["1", "2", "3", "4", "5"];
  const formPaymentRates = formsList.map(form => {
    const formStudents = students.filter(s => s.tingkatan === form);
    if (formStudents.length === 0) return { name: `T${form}`, percent: 0, total: 0, paid: 0 };
    
    const formStudentIds = formStudents.map(fs => fs.id);
    const formPayments = payments.filter(p => formStudentIds.includes(p.studentId));
    
    const totalCount = formPayments.length;
    const paidCount = formPayments.filter(p => p.status === "Sudah Bayar").length;
    const percent = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 100;
    
    return { name: `Ting. ${form}`, percent, total: totalCount, paid: paidCount };
  });

  // Excel Import Simulation
  const handleImportCSV = async () => {
    if (!importText.trim()) return;
    
    // Parse JSON or clean CSV
    try {
      let parsed: any[] = [];
      if (importText.trim().startsWith("[")) {
        parsed = JSON.parse(importText);
      } else {
        // Parse simple CSV (Nama, NoKP, Tingkatan, Kelas, NamaPenjaga, NoTel, Alamat)
        const lines = importText.split("\n");
        lines.forEach((line, index) => {
          if (index === 0 && line.toLowerCase().includes("nama")) return; // skip header
          const cols = line.split(",");
          if (cols.length >= 4) {
            parsed.push({
              nama: cols[0]?.trim(),
              noKP: cols[1]?.trim(),
              tingkatan: cols[2]?.trim(),
              kelas: cols[3]?.trim(),
              namaPenjaga: cols[4]?.trim() || "PENJAGA " + (cols[0] || "").split(" ")[0],
              noTelPenjaga: cols[5]?.trim() || "011-0000000",
              alamat: cols[6]?.trim() || "Alamat Ganchong"
            });
          }
        });
      }

      if (parsed.length === 0) {
        alert("Tiada rekod sah dikesan dalam teks yang dimasukkan.");
        return;
      }

      const res = await fetch("/api/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentsList: parsed })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Berjaya mengimport ${data.count} rekod pelajar!`);
        setShowImportModal(false);
        setImportText("");
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal mengimport. Sila semak format JSON / CSV anda.");
    }
  };

  // Excel Import Tunggakan Sesi Lepas
  const handleImportTunggakanCSV = async () => {
    if (!importTunggakanText.trim()) return;

    try {
      let parsed: any[] = [];
      if (importTunggakanText.trim().startsWith("[")) {
        parsed = JSON.parse(importTunggakanText);
      } else {
        // Parse simple CSV (Nama, NoKP, Tingkatan, Kelas, NamaPenjaga, NoTel, Alamat, TahunTunggakan, NamaYuran, JumlahTunggakan)
        const lines = importTunggakanText.split("\n");
        lines.forEach((line, index) => {
          const trimmedLine = line.trim();
          if (!trimmedLine) return;
          if (index === 0 && trimmedLine.toLowerCase().includes("nama")) return; // skip header
          const cols = trimmedLine.split(",");
          if (cols.length >= 4) {
            parsed.push({
              nama: cols[0]?.trim(),
              noKP: cols[1]?.trim(),
              tingkatan: cols[2]?.trim(),
              kelas: cols[3]?.trim(),
              namaPenjaga: cols[4]?.trim() || "PENJAGA " + (cols[0] || "").split(" ")[0],
              noTelPenjaga: cols[5]?.trim() || "011-0000000",
              alamat: cols[6]?.trim() || "Alamat Ganchong",
              tahunTunggakan: cols[7]?.trim() || "2025",
              namaYuran: cols[8]?.trim() || "Tunggakan Yuran Sesi Lepas",
              jumlahTunggakan: Number(cols[9]?.trim()) || 0
            });
          }
        });
      }

      if (parsed.length === 0) {
        alert("Tiada rekod sah dikesan dalam teks yang dimasukkan.");
        return;
      }

      const res = await fetch("/api/tunggakan/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tunggakanList: parsed })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Berjaya mengimport ${data.count} rekod tunggakan sesi lepas dan disegerakan dengan Pengurusan Pelajar!`);
        setShowImportTunggakanModal(false);
        setImportTunggakanText("");
        loadDatabase();
      } else {
        alert("Gagal mengimport: " + (data.message || "Ralat tidak diketahui"));
      }
    } catch (err) {
      alert("Gagal mengimport. Sila semak format JSON / CSV anda.");
    }
  };

  // Generate PIBG 2025 fees for 2025 registered students
  const handleGeneratePIBG2025 = async () => {
    try {
      const res = await fetch("/api/payments/generate-pibg-2025", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      const data = await res.json();
      if (data.success) {
        alert(`Selesai! Berjaya menjana/menyelaraskan ${data.createdCount} rekod pembayaran baru bagi yuran "${data.feeNama}" (RM ${data.feeJumlah}) untuk pelajar berdaftar 2025.\n\nSebanyak ${data.existCount} rekod sedia ada dikekalkan.`);
        loadDatabase();
      } else {
        alert("Gagal menjana yuran: " + (data.message || "Ralat tidak diketahui"));
      }
    } catch (err) {
      alert("Sistem gagal menghubungi server bagi menjana rekod yuran PIBG 2025.");
    }
  };

  // Excel Export Simulation
  const handleExportCSV = () => {
    const headers = ["Nama Pelajar", "No KP", "Tingkatan", "Kelas", "Nama Penjaga", "No Tel Penjaga", "Alamat"];
    const rows = students.map(s => [
      s.nama,
      s.noKP,
      s.tingkatan,
      s.kelas,
      s.namaPenjaga,
      s.noTelPenjaga,
      s.alamat.replace(/,/g, ";")
    ]);
    
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Senarai_Pelajar_PIBG_SMUMDMG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export Simulation for Guru
  const handleExportGuruCSV = () => {
    const headers = ["Nama Guru", "No KP (Username)", "No Telefon", "Kelas Mengajar"];
    const rows = teachers.map(t => [
      t.nama,
      t.noKP,
      t.noTel,
      t.kelasMengajar
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Senarai_Guru_Kakitangan_ePIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export Simulation for Ibu Bapa
  const handleExportIbuBapaCSV = () => {
    const headers = ["Nama Penjaga", "No KP (Username)", "No Telefon", "Alamat"];
    const rows = parents.map(p => [
      p.nama,
      p.noKP,
      p.noTel,
      p.alamat.replace(/,/g, ";")
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Senarai_Ibu_Bapa_Penjaga_ePIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export Simulation for Yuran
  const handleExportYuranCSV = () => {
    const headers = ["Nama Yuran", "Kategori", "Sasaran Kelayakan", "Jumlah (RM)", "Sesi"];
    const rows = fees.map(f => [
      f.nama,
      f.kategori,
      f.sasaran,
      f.jumlah,
      f.tahunBelajar || "2026"
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Struktur_Yuran_PIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export for Aliran Tunai
  const handleExportAliranTunaiCSV = (filteredList: Transaction[]) => {
    const headers = ["Tarikh", "Jenis", "Kategori", "Penerangan", "Rujukan", "Jumlah (RM)", "Direkod Oleh"];
    const rows = filteredList.map(t => [
      t.tarikh,
      t.jenis,
      t.kategori,
      t.penerangan.replace(/,/g, ";"),
      (t.rujukan || "").replace(/,/g, ";"),
      t.jumlah,
      t.oleh
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Penyata_Aliran_Tunai_PIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export for Invois
  const handleExportInvoisCSV = (filteredList: Invoice[]) => {
    const headers = ["No Invois", "Tarikh", "Kepada", "Perkara", "Jumlah (RM)", "Status", "Tarikh Bayaran"];
    const rows = filteredList.map(i => [
      i.invoisNo,
      i.tarikh,
      i.kepada.replace(/,/g, ";"),
      i.perkara.replace(/,/g, ";"),
      i.jumlah,
      i.status,
      i.tarikhBayaran || "-"
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Senarai_Invois_PIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Export for Baucer
  const handleExportBaucerCSV = (filteredList: CashVoucher[]) => {
    const headers = ["No Baucer", "Tarikh", "Kepada (Penerima)", "Tujuan", "Jumlah (RM)", "Status", "Dikemaskini Oleh"];
    const rows = filteredList.map(v => [
      v.baucerNo,
      v.tarikh,
      v.kepada.replace(/,/g, ";"),
      v.tujuan.replace(/,/g, ";"),
      v.jumlah,
      v.status,
      v.diluluskanOleh
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Senarai_Baucer_Tunai_PIBG.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to filter payments based on UI filters
  const getFilteredPayments = () => {
    return payments.filter(p => {
      const student = students.find(s => s.id === p.studentId);
      if (student) {
        const regYear = parseInt(student.tahunDaftar || "2025");
        const payYear = parseInt(p.tahunBelajar || "2026");
        if (payYear < regYear) return false;
      }

      const matchesSearch = p.studentNama.toLowerCase().includes(paymentSearch.toLowerCase()) || p.feeNama.toLowerCase().includes(paymentSearch.toLowerCase());
      const matchesClass = paymentClassFilter === "Semua" || p.studentKelas === paymentClassFilter;
      const matchesStatus = paymentStatusFilter === "Semua" || p.status === paymentStatusFilter;
      
      const standardCategories = ["Yuran PIBG", "Yuran Asrama", "Sumbangan", "Bayaran Aktiviti", "Bayaran Tambahan"];
      const matchesCategory = paymentCategoryFilter === "Semua" || 
        (paymentCategoryFilter === "Lain-lain" 
          ? (!p.feeKategori || !standardCategories.includes(p.feeKategori) || p.feeKategori.toLowerCase().includes("lain") || p.feeKategori.toLowerCase().includes("khas") || p.feeKategori.toLowerCase().includes("custom")) 
          : p.feeKategori === paymentCategoryFilter);

      const matchesYear = paymentYearFilter === "Semua" || (p.tahunBelajar || "2026") === paymentYearFilter;
      const matchesForm = paymentFormFilter === "Semua" || String(p.studentTingkatan) === paymentFormFilter;
      const matchesDate = !paymentDateFilter || p.tarikh === paymentDateFilter;
      return matchesSearch && matchesClass && matchesStatus && matchesCategory && matchesYear && matchesForm && matchesDate;
    });
  };

  // Excel Export for Payments
  const handleExportPaymentsExcel = () => {
    const headers = [
      "Nama Pelajar",
      "Tingkatan",
      "Kelas",
      "Nama Yuran",
      "Kategori Yuran",
      "Sesi/Tahun",
      "Jumlah (RM)",
      "Tarikh Bayaran",
      "Kaedah Bayaran",
      "Status",
      "No Resit",
      "Dikemaskini Oleh"
    ];
    
    const matchingPayments = getFilteredPayments();

    const rows = matchingPayments.map(p => [
      p.studentNama,
      p.studentTingkatan,
      p.studentKelas,
      p.feeNama,
      p.feeKategori || "Lain-lain",
      p.tahunBelajar || "2026",
      p.jumlah.toFixed(2),
      p.tarikh || "-",
      p.kaedah || "-",
      p.status,
      p.resitNo || "-",
      p.dikemaskiniOleh || "-"
    ]);

    // Use proper BOM (\uFEFF) so Excel opens Malay characters correctly
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Rekod_Pembayaran_PIBG_SMUMDMG_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Student CRUD Save
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentStudent.id;
    const url = isEdit ? `/api/students/${currentStudent.id}` : "/api/students";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentStudent)
      });
      const data = await res.json();
      if (data.success) {
        setShowStudentModal(false);
        setCurrentStudent({});
        loadDatabase();
      }
    } catch (err) {
      alert("Ralat menyimpan maklumat pelajar.");
    }
  };

  const checkDeletionLock = () => {
    if (settings.lockDeletion !== false) {
      alert("PEMADAMAN REKOD DISEKAT!\n\nUntuk tujuan keselamatan audit kewangan & integriti data, sistem mengaktifkan 'Kunci Pemadaman Rekod' secara lalai.\n\nSila pergi ke tab 'Tetapan' (Tetapan Sistem Sekolah & PIBG) dan nyahaktifkan (OFF) 'Kunci Pemadaman Rekod' terlebih dahulu jika anda ingin memadam rekod ini.");
      return true;
    }
    return false;
  };

  const handleDeleteStudent = async (id: string) => {
    if (checkDeletionLock()) return;
    if (!confirm("Adakah anda pasti untuk memadam pelajar ini? Semua rekod pembayaran tertunggak mereka akan dibuang.")) return;
    try {
      await fetch(`/api/students/${id}`, { method: "DELETE" });
      loadDatabase();
    } catch (e) {
      alert("Gagal memadam.");
    }
  };

  // Transaction CRUD handlers
  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentTx)
      });
      const data = await res.json();
      if (data.success) {
        setShowTxModal(false);
        setCurrentTx({ jenis: "Masuk", tarikh: new Date().toISOString().split("T")[0], jumlah: 0, kategori: "", penerangan: "", rujukan: "", lajur: "Lain-lain" });
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menyimpan transaksi.");
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (checkDeletionLock()) return;
    if (!confirm("Adakah anda pasti untuk memadam transaksi ini?")) return;
    try {
      await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      loadDatabase();
    } catch (err) {
      alert("Gagal memadam transaksi.");
    }
  };

  // Invoice CRUD handlers
  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentInvoiceData.id;
    const url = isEdit ? `/api/invoices/${currentInvoiceData.id}` : "/api/invoices";
    const method = isEdit ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentInvoiceData)
      });
      const data = await res.json();
      if (data.success) {
        setShowInvModal(false);
        setCurrentInvoiceData({ status: "Belum Bayar", tarikh: new Date().toISOString().split("T")[0], jumlah: 0, kepada: "", perkara: "", invoisNo: "", lajur: "Lain-lain" });
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menyimpan invois.");
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (checkDeletionLock()) return;
    if (!confirm("Adakah anda pasti untuk memadam invois ini?")) return;
    try {
      await fetch(`/api/invoices/${id}`, { method: "DELETE" });
      loadDatabase();
    } catch (err) {
      alert("Gagal memadam invois.");
    }
  };

  // Cash Voucher CRUD handlers
  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentVch.id;
    const url = isEdit ? `/api/vouchers/${currentVch.id}` : "/api/vouchers";
    const method = isEdit ? "PUT" : "POST";
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentVch)
      });
      const data = await res.json();
      if (data.success) {
        setShowVchModal(false);
        setCurrentVch({ status: "Deraf", tarikh: new Date().toISOString().split("T")[0], jumlah: 0, kepada: "", tujuan: "", diluluskanOleh: "", diterimaOleh: "", baucerNo: "", lajur: "Lain-lain" });
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menyimpan baucer tunai.");
    }
  };

  const handleDeleteVoucher = async (id: string) => {
    if (checkDeletionLock()) return;
    if (!confirm("Adakah anda pasti untuk memadam baucer tunai ini?")) return;
    try {
      await fetch(`/api/vouchers/${id}`, { method: "DELETE" });
      loadDatabase();
    } catch (err) {
      alert("Gagal memadam baucer.");
    }
  };

  // Teacher CRUD Save
  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentTeacher.id;
    const url = isEdit ? `/api/teachers/${currentTeacher.id}` : "/api/teachers";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentTeacher)
      });
      const data = await res.json();
      if (data.success) {
        setShowTeacherModal(false);
        setCurrentTeacher({});
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menyimpan guru.");
    }
  };

  // Parent CRUD Save
  const handleSaveParent = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentParent.id;
    const url = isEdit ? `/api/parents/${currentParent.id}` : "/api/parents";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentParent)
      });
      const data = await res.json();
      if (data.success) {
        setShowParentModal(false);
        setCurrentParent({});
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menyimpan ibu bapa.");
    }
  };

  // Fee CRUD Save
  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!currentFee.id;
    const url = isEdit ? `/api/fees/${currentFee.id}` : "/api/fees";
    const method = isEdit ? "PUT" : "POST";

    const payload = {
      ...currentFee,
      kategori: currentFee.kategori === "Lain-lain / Custom" ? customCategory : currentFee.kategori
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setShowFeeModal(false);
        setCurrentFee({ sasaran: "Semua", jumlah: 0 });
        setCustomCategory("");
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menetapkan yuran.");
    }
  };

  // Payment update (Admin edit payment status / date)
  const handleSavePaymentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/payments/${currentPayment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentPayment)
      });
      const data = await res.json();
      if (data.success) {
        setShowPaymentModal(false);
        setCurrentPayment({});
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal mengemaskini.");
    }
  };

  const handleSaveCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chargeStudentId) {
      alert("Sila pilih pelajar.");
      return;
    }

    let feeNama = "";
    let feeKategori = "Lain-lain";
    let feeIdVal = chargeFeeId;

    if (chargeFeeId === "custom") {
      feeNama = customChargeNama;
      feeKategori = customChargeKategori;
      if (!feeNama.trim()) {
        alert("Sila masukkan nama yuran khas.");
        return;
      }
    } else {
      const f = fees.find(x => x.id === chargeFeeId);
      if (f) {
        feeNama = f.nama;
        feeKategori = f.kategori;
      } else {
        alert("Sila pilih yuran.");
        return;
      }
    }

    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: chargeStudentId,
          feeId: feeIdVal,
          feeNama,
          feeKategori,
          jumlah: chargeAmount,
          status: chargeStatus,
          kaedah: chargeKaedah,
          tahunBelajar: chargeTahun,
          tarikh: chargeStatus === "Sudah Bayar" ? new Date().toISOString().split("T")[0] : ""
        })
      });

      const data = await res.json();
      if (data.success) {
        setShowChargeModal(false);
        setChargeStudentId("");
        setChargeFeeId("");
        setChargeAmount(0);
        setCustomChargeNama("");
        setCustomChargeKategori("Lain-lain");
        loadDatabase();
        alert("Yuran berjaya dikenakan kepada pelajar.");
      } else {
        alert(data.message || "Gagal mengenakan yuran.");
      }
    } catch (err) {
      alert("Ralat sistem ketika memproses.");
    }
  };

  const handleResetPayment = async (id: string) => {
    if (!confirm("Set semula rekod bayaran ini kepada BELUM BAYAR?")) return;
    try {
      await fetch(`/api/payments/${id}/reset`, { method: "POST" });
      loadDatabase();
    } catch (e) {
      alert("Gagal memproses.");
    }
  };

  // Report Generator Filter & Computation
  const getFilteredReportRecords = () => {
    return payments.filter(p => {
      if (p.status !== "Sudah Bayar") return false;

      const student = students.find(s => s.id === p.studentId);
      if (student) {
        const regYear = parseInt(student.tahunDaftar || "2025");
        const payYear = parseInt(p.tahunBelajar || "2026");
        if (payYear < regYear) return false;
      }
      
      if (!reportFilterValue) return true; // Show all if filter empty

      const val = reportFilterValue.toLowerCase();

      switch (reportFilterType) {
        case "Tarikh":
          return p.tarikh === reportFilterValue;
        case "Kelas":
          return p.studentKelas.toLowerCase().includes(val);
        case "Guru":
          return p.dikemaskiniOleh.toLowerCase().includes(val);
        case "Tingkatan":
          return p.studentTingkatan === reportFilterValue;
        case "Bulan":
          // check if tarikh starts with 2026-X
          return p.tarikh && p.tarikh.startsWith(`2026-${reportFilterValue}`);
        case "Tahun":
          return p.tarikh && p.tarikh.startsWith(reportFilterValue);
        default:
          return true;
      }
    });
  };

  const reportRecords = getFilteredReportRecords();
  const reportTotalCollected = reportRecords.reduce((sum, r) => sum + r.jumlah, 0);

  const handleExportReportCSV = () => {
    const headers = ["Nama Pelajar", "Kelas", "Kategori Yuran", "Nama Yuran", "Tarikh Bayaran", "Kaedah", "Jumlah (RM)"];
    const rows = reportRecords.map(r => [
      r.studentNama,
      `Tingkatan ${r.studentTingkatan} ${r.studentKelas}`,
      r.feeKategori,
      r.feeNama,
      r.tarikh,
      r.kaedah,
      r.jumlah
    ]);
    const csv = [headers.join(","), ...rows.map(ro => ro.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_PIBG_${reportFilterType}_${reportFilterValue || "Semua"}.csv`;
    link.click();
  };

  // Notifications Dispatch Simulation
  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifMesej.trim()) return;

    let targetAudience = notifPenerima;
    let targetPhone = "";
    if (notifPenerima === "Mengikut kelas") {
      targetAudience = `Ibu Bapa Kelas ${notifKelasSelect}` as any;
    } else if (notifPenerima === "Individu (Pilih Pelajar)") {
      const selectedStudent = students.find(s => s.id === notifStudentId);
      if (!selectedStudent) {
        alert("Sila pilih pelajar terlebih dahulu!");
        return;
      }
      targetAudience = `Individu: ${selectedStudent.nama} (Penjaga: ${selectedStudent.namaPenjaga})` as any;
      targetPhone = selectedStudent.noTelPenjaga || "";
    }

    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenis: notifJenis,
          penerima: targetAudience,
          mesej: notifMesej
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        
        // Open WhatsApp in new tab if WhatsApp and targetPhone is present
        if (notifJenis === "WhatsApp" && targetPhone) {
          const cleanPhone = formatWhatsAppPhone(targetPhone);
          const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(notifMesej)}`;
          window.open(waUrl, "_blank", "noopener,noreferrer");
        }

        setNotifMesej("");
        // Keep student selected if they want to send multiple, but we can clear or keep. Let's keep or reset. Let's reset search only.
        setNotifSearchQuery("");
        loadDatabase();
      }
    } catch (err) {
      alert("Gagal menghantar notifikasi.");
    }
  };

  // Settings Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();

    let updatedSettings = { ...localSettings };
    if (adminPasswordInput) {
      if (adminPasswordInput !== adminPasswordConfirmInput) {
        alert("Sila pastikan Kata Laluan Baru dan Sahkan Kata Laluan Baru adalah sama!");
        return;
      }
      if (adminPasswordInput.length < 4) {
        alert("Kata laluan baru mestilah sekurang-kurangnya 4 aksara!");
        return;
      }
      updatedSettings.adminPassword = adminPasswordInput;
    }

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedSettings)
      });
      const data = await res.json();
      if (data.success) {
        onSettingsUpdate(data.settings);
        alert("Tetapan sistem sekolah dan kata laluan admin berjaya disimpan!");
        setAdminPasswordInput("");
        setAdminPasswordConfirmInput("");
      }
    } catch (err) {
      alert("Gagal mengemaskini tetapan.");
    }
  };

  const handleAdminChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminNewPassword !== adminConfirmPassword) {
      alert("Kata laluan baru dan pengesahan kata laluan tidak sepadan!");
      return;
    }
    if (adminNewPassword.length < 4) {
      alert("Kata laluan baharu mestilah sekurang-kurangnya 4 aksara!");
      return;
    }

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "admin",
          userId: "admin",
          currentPassword: adminCurrentPassword,
          newPassword: adminNewPassword
        })
      });
      const data = await res.json();
      if (data.success) {
        alert("Kata laluan Admin berjaya ditukar!");
        setAdminCurrentPassword("");
        setAdminNewPassword("");
        setAdminConfirmPassword("");
        setActiveTab("dashboard");
      } else {
        alert(data.message || "Gagal menukar kata laluan.");
      }
    } catch (err) {
      console.error(err);
      alert("Ralat semasa menyambung ke pelayan.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex" id="admin-workspace-root">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between border-r border-slate-800 shrink-0 hidden lg:flex">
        <div>
          {/* Logo Brand Header */}
          <div className="p-5 bg-slate-950 border-b border-slate-800 flex items-center gap-3">
            <img 
              src={settings.logoSekolah || "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=60&h=60"} 
              alt="Logo Sekolah" 
              className="w-8 h-8 object-contain rounded-md bg-white/10 p-0.5"
              referrerPolicy="no-referrer"
            />
            <div className="overflow-hidden">
              <span className="font-extrabold text-xs tracking-wider block text-white uppercase truncate">ADMIN PIBG PORTAL</span>
              <span className="text-[10px] text-gray-500 block truncate font-medium">{settings.namaSekolah}</span>
            </div>
          </div>

          {/* Menus */}
          <nav className="p-4 space-y-1 text-xs">
            <span className="px-3 py-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Menu Sistem</span>
            
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "dashboard" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Dashboard Analitis</span>
            </button>

            <button
              onClick={() => setActiveTab("pelajar")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "pelajar" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Pengurusan Pelajar</span>
            </button>

            <button
              onClick={() => setActiveTab("guru")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "guru" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Pengurusan Guru</span>
            </button>

            <button
              onClick={() => setActiveTab("ibu-bapa")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "ibu-bapa" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Pengurusan Ibu Bapa</span>
            </button>

            <span className="px-3 py-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-widest block pt-3">Kewangan</span>

            <button
              onClick={() => setActiveTab("yuran")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "yuran" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Tetapan Yuran</span>
            </button>

            <button
              onClick={() => setActiveTab("rekod-bayaran")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "rekod-bayaran" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Rekod Pembayaran</span>
            </button>

            <button
              onClick={() => setActiveTab("kewangan")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "kewangan" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>Akaun, Invois & Baucer</span>
            </button>

            <button
              onClick={() => setActiveTab("laporan")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "laporan" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Laporan Kewangan</span>
            </button>

            <button
              onClick={() => setActiveTab("tunggakan")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "tunggakan" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <AlertCircle className="w-4 h-4 text-rose-400" />
              <span>Tunggakan Sesi Lepas</span>
            </button>

            <span className="px-3 py-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-widest block pt-3">Komunikasi & Tetapan</span>

            <button
              onClick={() => setActiveTab("notifikasi")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "notifikasi" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Send className="w-4 h-4" />
              <span>Hantar Notifikasi</span>
            </button>

            <button
              onClick={() => setActiveTab("google-sheets")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "google-sheets" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Google Sheets Sync</span>
            </button>

            <button
              onClick={() => setActiveTab("tetapan")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "tetapan" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Tetapan Sistem</span>
            </button>

            <button
              onClick={() => setActiveTab("tukar-password")}
              className={`w-full text-left px-3 py-2.5 rounded-lg font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                activeTab === "tukar-password" ? "bg-indigo-600 text-white" : "hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Lock className="w-4 h-4 text-amber-400" />
              <span>Tukar Kata Laluan</span>
            </button>
          </nav>
        </div>

        {/* User profile details at bottom */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-xs">
          <p className="font-bold text-white uppercase">{user.nama}</p>
          <p className="text-[10px] text-indigo-400 font-semibold uppercase">{user.role}</p>
          <button 
            onClick={onLogout}
            className="w-full mt-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors cursor-pointer flex justify-center items-center gap-1 text-[11px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header Mobile Navigation & Quick Info */}
        <header className="bg-slate-900 lg:bg-white text-white lg:text-slate-800 border-b border-slate-200 p-4 flex justify-between items-center z-10">
          <div className="flex items-center gap-2">
            {/* Mobile Sidebar Trigger (simulated tabs list on mobile top bar) */}
            <img 
              src={settings.logoSekolah || "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=80&h=80"} 
              alt="School Logo" 
              className="w-7 h-7 object-contain rounded-md"
              referrerPolicy="no-referrer"
            />
            <h1 className="font-extrabold text-sm uppercase tracking-tight hidden sm:block">
              {activeTab.replace("-", " ").toUpperCase()}
            </h1>
            <h1 className="font-black text-xs uppercase tracking-wider block sm:hidden">
              PIBG SMUM GANCHONG
            </h1>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-semibold">
            {/* Excel Master Upload Trigger */}
            <button
              onClick={() => setShowMasterExcelModal(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1.5 shadow-sm transition-all"
              title="Muat Naik Excel Data Pukal"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Excel</span>
            </button>

            {/* Quick Action Refresh */}
            <button 
              onClick={loadDatabase} 
              className="p-1.5 bg-slate-800 lg:bg-slate-100 rounded-lg hover:opacity-85"
              title="Refresh Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-300 lg:text-slate-600 ${loading ? "animate-spin" : ""}`} />
            </button>
            <span className="bg-emerald-500 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase">
              Sistem Aktif
            </span>
            <button 
              onClick={onLogout}
              className="lg:hidden px-2.5 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Menu bar */}
        <div className="bg-slate-800 text-white p-2 flex overflow-x-auto gap-1 border-b border-slate-700 lg:hidden text-[10px] whitespace-nowrap">
          <button onClick={() => setActiveTab("dashboard")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "dashboard" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Dashboard</button>
          <button onClick={() => setActiveTab("pelajar")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "pelajar" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Pelajar</button>
          <button onClick={() => setActiveTab("guru")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "guru" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Guru</button>
          <button onClick={() => setActiveTab("ibu-bapa")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "ibu-bapa" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Ibu Bapa</button>
          <button onClick={() => setActiveTab("yuran")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "yuran" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Yuran</button>
          <button onClick={() => setActiveTab("rekod-bayaran")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "rekod-bayaran" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Rekod</button>
          <button onClick={() => setActiveTab("kewangan")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "kewangan" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Kewangan</button>
          <button onClick={() => setActiveTab("laporan")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "laporan" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Laporan</button>
          <button onClick={() => setActiveTab("tunggakan")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "tunggakan" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Tunggakan Lepas</button>
          <button onClick={() => setActiveTab("notifikasi")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "notifikasi" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Notifikasi</button>
          <button onClick={() => setActiveTab("google-sheets")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "google-sheets" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Google Sheets</button>
          <button onClick={() => setActiveTab("tetapan")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "tetapan" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Tetapan</button>
          <button onClick={() => setActiveTab("tukar-password")} className={`px-3 py-1.5 rounded-md font-bold ${activeTab === "tukar-password" ? "bg-indigo-600 text-white" : "text-gray-300"}`}>Tukar Password</button>
        </div>

        {/* Main Content Area */}
        <main className="p-6 flex-1 overflow-y-auto space-y-6">
          
          {/* ==================== 1. ANALYTICAL DASHBOARD VIEW ==================== */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              
              {/* Statistic Cards Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Pelajar</span>
                    <span className="bg-indigo-50 text-indigo-600 p-1 rounded-md"><Users className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-slate-800 mt-2 block font-mono">{totalStudents}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block">Aktif berdaftar</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kutipan Sesi Semasa (2026)</span>
                    <span className="bg-emerald-50 text-emerald-600 p-1 rounded-md"><Banknote className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-emerald-600 mt-2 block font-mono">RM {totalCollectedCurrent}</span>
                  <span className="text-[10px] text-emerald-600 mt-1 block font-semibold">Terkumpul sesi 2026</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kutipan Sesi Sebelum</span>
                    <span className="bg-amber-50 text-amber-600 p-1 rounded-md"><Banknote className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-amber-600 mt-2 block font-mono">RM {totalCollectedBefore}</span>
                  <span className="text-[10px] text-amber-600 mt-1 block font-semibold">Sesi sebelum 2026</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kutipan Sesi Seterusnya</span>
                    <span className="bg-indigo-50 text-indigo-600 p-1 rounded-md"><Banknote className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-indigo-600 mt-2 block font-mono">RM {totalCollectedAfter}</span>
                  <span className="text-[10px] text-indigo-600 mt-1 block font-semibold">Sesi 2027 &amp; seterusnya</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kutipan Hari Ini</span>
                    <span className="bg-indigo-50 text-indigo-600 p-1 rounded-md"><Calendar className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-indigo-600 mt-2 block font-mono">RM {todayCollectedFees}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block">Transaksi hari ini</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sudah Selesai Yuran</span>
                    <span className="bg-emerald-50 text-emerald-600 p-1 rounded-md"><CheckCircle className="w-4 h-4" /></span>
                  </div>
                  <span className="text-2xl font-black text-emerald-700 mt-2 block font-mono">{studentsPaidCount}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block font-medium">{studentsUnpaidCount} murid masih tertunggak</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Belum Bayar Yuran</span>
                  <span className="text-2xl font-black text-rose-600 mt-2 block font-mono">{studentsUnpaidCount}</span>
                  <span className="text-[10px] text-rose-500 mt-1 block font-semibold">Pelajar tertunggak</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bilangan Guru</span>
                  <span className="text-2xl font-black text-slate-800 mt-2 block font-mono">{totalTeachers}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block">Kakitangan pendidik</span>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs col-span-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Bilangan Ibu Bapa / Penjaga</span>
                  <span className="text-2xl font-black text-slate-800 mt-2 block font-mono">{totalParents}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block font-medium">Akaun penjaga diaktifkan</span>
                </div>
              </div>

              {/* Custom SVG Charts Section (Kutipan Bulanan & Peratus Pembayaran Mengikut Tingkatan) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Chart 1: Kutipan Bulanan */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="mb-4">
                    <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Graf Kutipan Yuran Bulanan (RM)</h3>
                    <p className="text-[10px] text-gray-400 font-medium">Kutipan terkumpul mengikut bulan pembayaran bagi sesi 2026</p>
                  </div>

                  {/* Custom Rendered SVG Bar Chart */}
                  <div className="h-64 flex items-end justify-between pt-4 pb-2 px-2 border-b border-l border-slate-200 relative">
                    {/* Background helper gridlines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-5">
                      <div className="border-b border-black w-full h-0"></div>
                      <div className="border-b border-black w-full h-0"></div>
                      <div className="border-b border-black w-full h-0"></div>
                      <div className="border-b border-black w-full h-0"></div>
                    </div>

                    {monthlyCollections.map((m, i) => {
                      // Max collection base to scale bar (say RM200)
                      const maxVal = Math.max(...monthlyCollections.map(mo => mo.value), 200);
                      const barHeightPercent = (m.value / maxVal) * 100;

                      return (
                        <div key={i} className="flex flex-col items-center flex-1 group relative">
                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[9px] font-bold px-2 py-1 rounded transition-opacity whitespace-nowrap z-20 shadow-md">
                            RM {m.value}
                          </div>

                          {/* Bar */}
                          <div 
                            style={{ height: `${Math.max(barHeightPercent, 4)}%` }}
                            className={`w-4 sm:w-6 rounded-t-sm transition-all duration-500 ${
                              m.value > 0 
                                ? "bg-indigo-600 group-hover:bg-indigo-700 shadow-xs" 
                                : "bg-slate-100"
                            }`}
                          ></div>
                          
                          {/* Month Label */}
                          <span className="text-[9px] text-gray-500 font-bold mt-2 font-mono uppercase">{m.name}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between items-center text-[10px] mt-2 font-mono text-gray-500">
                    <span>* Purata bulanan kukuh</span>
                    <span>Kutipan Maks: RM {Math.max(...monthlyCollections.map(mo => mo.value), 0)}</span>
                  </div>
                </div>

                {/* Chart 2: Peratus Pembayaran Mengikut Tingkatan */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="mb-4">
                    <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider">Peratus Kelulusan Pembayaran Mengikut Tingkatan</h3>
                    <p className="text-[10px] text-gray-400 font-medium">Bandingan kadar pembayaran yuran murid dari Tingkatan 1 hingga 5</p>
                  </div>

                  {/* Custom Progress Bars Chart */}
                  <div className="space-y-4 pt-2">
                    {formPaymentRates.map((f, index) => (
                      <div key={index} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-800 uppercase font-bold">{f.name}</span>
                          <span className="text-indigo-600 font-bold font-mono">{f.percent}% ({f.paid}/{f.total} selesai)</span>
                        </div>
                        {/* Progress track */}
                        <div className="w-full bg-slate-100 rounded-full h-3.5 border border-slate-200 overflow-hidden relative">
                          <div 
                            style={{ width: `${f.percent}%` }}
                            className={`h-full transition-all duration-500 rounded-full ${
                              f.percent >= 80 
                                ? "bg-gradient-to-r from-emerald-500 to-emerald-600" 
                                : f.percent >= 50 
                                ? "bg-gradient-to-r from-indigo-500 to-indigo-600" 
                                : "bg-gradient-to-r from-rose-500 to-rose-600"
                            }`}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 bg-indigo-50 text-[10px] text-indigo-900 rounded-xl mt-6 border border-indigo-150 font-semibold leading-relaxed">
                    💡 <strong>Analisis:</strong> Kadar kutipan terbaik kini dipimpin oleh Tingkatan 5 hasil daripada susulan proaktif guru kelas dan kesedaran tinggi ibu bapa untuk kemudahan pembelajaran peperiksaan SPM.
                  </div>
                </div>

              </div>

              {/* Informative quick actions for first-time use */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center md:text-left">
                  <h4 className="font-extrabold text-sm uppercase text-indigo-400 tracking-wider">🎯 Tindakan Susulan Kutipan Pantas</h4>
                  <p className="text-xs text-gray-400 max-w-xl">
                    Adakah terdapat ramai pelajar yang masih belum membayar? Anda boleh terus ke tab <strong>Hantar Notifikasi</strong> untuk menghantar peringatan pembayaran yuran (SMS/Email) mengikut kelas murid secara automatik.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("notifikasi")}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer whitespace-nowrap uppercase"
                >
                  Hantar Peringatan Sekarang
                </button>
              </div>

            </div>
          )}

          {/* ==================== 2. STUDENT MANAGEMENT VIEW ==================== */}
          {activeTab === "pelajar" && (
            <div className="space-y-4">
              
              {/* Header section with actions */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Pengurusan Profil Pelajar</h2>
                  <p className="text-xs text-gray-400">Tambah, sunting, padam atau import data senarai murid dari excel</p>
                </div>
                
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setCurrentStudent({ tahunBelajar: "2026", tahunDaftar: "2025", status: "Aktif" });
                      setShowStudentModal(true);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Tambah Pelajar
                  </button>

                  <button
                    onClick={() => {
                      setExcelImportDefaultModule("pelajar");
                      setShowMasterExcelModal(true);
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Import Excel
                  </button>

                  <button
                    onClick={() => setShowImportPDFModal(true)}
                    className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" /> Import PDF (AI)
                  </button>

                  <button
                    onClick={() => setShowCetakPelajarModal(true)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Muat Turun PDF
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="px-3.5 py-2 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    Export Excel
                  </button>
                </div>
              </div>

              {/* Filters / Search box */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Cari murid mengikut Nama, No KP, Nama Penjaga..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs w-full text-gray-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <select
                  value={studentTingkatanFilter}
                  onChange={(e) => setStudentTingkatanFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden"
                >
                  <option value="Semua">Semua Tingkatan</option>
                  <option value="1">Tingkatan 1</option>
                  <option value="2">Tingkatan 2</option>
                  <option value="3">Tingkatan 3</option>
                  <option value="4">Tingkatan 4</option>
                  <option value="5">Tingkatan 5</option>
                </select>

                <select
                  value={studentTahunBelajarFilter}
                  onChange={(e) => setStudentTahunBelajarFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden font-bold"
                >
                  <option value="Semua">Semua Sesi / Tahun</option>
                  {YEARS_LIST.map(yr => (
                    <option key={yr} value={yr}>Sesi {yr}</option>
                  ))}
                </select>

                <select
                  value={studentTahunDaftarFilter}
                  onChange={(e) => setStudentTahunDaftarFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden font-bold"
                >
                  <option value="Semua">Semua Tahun Daftar</option>
                  {YEARS_LIST.map(yr => (
                    <option key={yr} value={yr}>Daftar {yr}</option>
                  ))}
                </select>
              </div>

              {/* Students Grid/Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Nama Pelajar</th>
                        <th className="p-4">No. KP</th>
                        <th className="p-4">Tingkatan / Kelas</th>
                        <th className="p-4">Tahun Belajar</th>
                        <th className="p-4">Tahun Daftar</th>
                        <th className="p-4">Nama Penjaga</th>
                        <th className="p-4">No. Telefon</th>
                        <th className="p-4">Alamat</th>
                        <th className="p-4 text-center">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {students
                        .filter(s => {
                          const matchesSearch = s.nama.toLowerCase().includes(studentSearch.toLowerCase()) ||
                            s.noKP.includes(studentSearch) ||
                            s.namaPenjaga.toLowerCase().includes(studentSearch.toLowerCase());
                          const matchesForm = studentTingkatanFilter === "Semua" || s.tingkatan === studentTingkatanFilter;
                          const matchesYear = studentTahunBelajarFilter === "Semua" || (s.tahunBelajar || "2026") === studentTahunBelajarFilter;
                          const matchesRegYear = studentTahunDaftarFilter === "Semua" || (s.tahunDaftar || "2025") === studentTahunDaftarFilter;
                          return matchesSearch && matchesForm && matchesYear && matchesRegYear;
                        })
                        .map(s => {
                          const unpaid = payments.filter(p => {
                            if (p.studentId !== s.id) return false;
                            if (p.status === "Sudah Bayar") return false;
                            const regYear = parseInt(s.tahunDaftar || "2025");
                            const payYear = parseInt(p.tahunBelajar || "2026");
                            return payYear >= regYear;
                          });
                          const totalOwed = unpaid.reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
                          const waText = totalOwed > 0 
                            ? `Assalamualaikum dan salam sejahtera tuan/puan ${s.namaPenjaga}, ini adalah peringatan yuran daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong (No. Tel Sekolah: 011-58802490) mengenai tunggakan yuran anak anda (${s.nama}) berjumlah RM ${totalOwed.toFixed(2)}. Sila layari portal sekolah atau hubungi kami untuk tindakan lanjut. Terima kasih.`
                            : `Assalamualaikum dan salam sejahtera tuan/puan ${s.namaPenjaga}, ini adalah daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong (No. Tel Sekolah: 011-58802490). Sila hubungi kami kembali sekiranya ada kelapangan. Terima kasih.`;
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  {s.foto ? (
                                    <img 
                                      src={s.foto} 
                                      alt={s.nama} 
                                      referrerPolicy="no-referrer"
                                      className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 font-extrabold text-[11px] font-mono">
                                      {s.nama ? s.nama.split(" ").filter(Boolean).slice(0, 2).map(n => n[0]).join("") : "PL"}
                                    </div>
                                  )}
                                  <div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-extrabold text-slate-900 uppercase">{s.nama}</span>
                                      {s.status && s.status !== "Aktif" ? (
                                        <span className="bg-rose-100 text-rose-800 border border-rose-200 font-bold px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider leading-none">
                                          {s.status}
                                        </span>
                                      ) : (
                                        <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-1.5 py-0.5 rounded text-[8px] uppercase tracking-wider leading-none">
                                          Aktif
                                        </span>
                                      )}
                                    </div>
                                    {s.noPendaftaran && (
                                      <span className="text-[9px] text-indigo-600 font-mono font-extrabold block uppercase mt-0.5">No Daftar: {s.noPendaftaran}</span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 font-mono font-bold text-gray-600">{s.noKP}</td>
                              <td className="p-4">
                                <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase">
                                  Ting. {s.tingkatan} {s.kelas}
                                </span>
                              </td>
                              <td className="p-4 font-bold text-emerald-600">Sesi {s.tahunBelajar || "2026"}</td>
                              <td className="p-4 font-bold text-indigo-600 font-mono">{s.tahunDaftar || "2025"}</td>
                              <td className="p-4 uppercase font-semibold text-gray-700">{s.namaPenjaga}</td>
                              <td className="p-4 font-mono font-bold text-gray-600">
                                <div className="flex items-center gap-1.5">
                                  <span>{s.noTelPenjaga}</span>
                                  <a 
                                    href={`https://wa.me/${formatWhatsAppPhone(s.noTelPenjaga)}?text=${encodeURIComponent(waText)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-emerald-600 hover:text-emerald-700 p-1 hover:bg-emerald-50 rounded transition-colors flex items-center"
                                    title={totalOwed > 0 ? `WhatsApp Peringatan Tunggakan RM ${totalOwed.toFixed(2)}` : "Hubungi WhatsApp (No Sekolah: 011-58802490)"}
                                  >
                                    <Send className="w-3 h-3 text-emerald-600" />
                                  </a>
                              </div>
                            </td>
                            <td className="p-4 text-gray-500 truncate max-w-xs" title={s.alamat}>{s.alamat}</td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setCurrentStudent(s);
                                    setShowStudentModal(true);
                                  }}
                                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors"
                                  title="Edit"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteStudent(s.id)}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                                  title="Padam"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ==================== 3. TEACHER MANAGEMENT VIEW ==================== */}
          {activeTab === "guru" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Pengurusan Guru & Kakitangan</h2>
                  <p className="text-xs text-gray-400">Urus akaun log masuk guru kelas bagi membolehkan kutipan bersemuka</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setCurrentTeacher({ kelasMengajar: "1 Al-Khawarizmi" });
                      setShowTeacherModal(true);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Tambah Akaun Guru
                  </button>

                  <button
                    onClick={() => {
                      setExcelImportDefaultModule("guru");
                      setShowMasterExcelModal(true);
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Import Excel
                  </button>

                  <button
                    onClick={() => setShowCetakGuruModal(true)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Muat Turun PDF
                  </button>

                  <button
                    onClick={handleExportGuruCSV}
                    className="px-3.5 py-2 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    Export Excel
                  </button>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Cari guru mengikut nama, no KP atau telefon..."
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs w-full text-gray-800 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Nama Pendidik</th>
                        <th className="p-4">No. KP (Username)</th>
                        <th className="p-4">No. Telefon</th>
                        <th className="p-4">Guru Kelas Mengajar</th>
                        <th className="p-4 text-center">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {teachers
                        .filter(t => t.nama.toLowerCase().includes(teacherSearch.toLowerCase()) || t.noKP.includes(teacherSearch))
                        .map(t => (
                          <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4">
                              <span className="font-extrabold text-slate-900 uppercase block">{t.nama}</span>
                            </td>
                            <td className="p-4 font-mono font-bold text-gray-600">{t.noKP}</td>
                            <td className="p-4 font-mono font-bold text-gray-600">{t.noTel}</td>
                            <td className="p-4">
                              <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold px-2 py-0.5 rounded">
                                Kelas {t.kelasMengajar}
                              </span>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={async () => {
                                    if (confirm(`Set semula kata laluan Cikgu ${t.nama} ke lalai 'guru123'?`)) {
                                      const res = await fetch(`/api/teachers/${t.id}/reset-password`, { method: "POST" });
                                      const data = await res.json();
                                      alert(data.message);
                                    }
                                  }}
                                  className="px-2.5 py-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors cursor-pointer"
                                >
                                  Reset Password
                                </button>
                                <button
                                  onClick={() => {
                                    setCurrentTeacher(t);
                                    setShowTeacherModal(true);
                                  }}
                                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (checkDeletionLock()) return;
                                    if (confirm("Padam akaun guru ini?")) {
                                      await fetch(`/api/teachers/${t.id}`, { method: "DELETE" });
                                      loadDatabase();
                                    }
                                  }}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
          )}

          {/* ==================== 4. PARENT MANAGEMENT VIEW ==================== */}
          {activeTab === "ibu-bapa" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Pengurusan Ibu Bapa / Penjaga</h2>
                  <p className="text-xs text-gray-400">Pendaftaran akaun ibu bapa untuk sistem perbankan dalam talian pibg</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setCurrentParent({});
                      setShowParentModal(true);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Tambah Penjaga
                  </button>

                  <button
                    onClick={() => {
                      setExcelImportDefaultModule("ibu-bapa");
                      setShowMasterExcelModal(true);
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Import Excel
                  </button>

                  <button
                    onClick={() => setShowCetakIbuBapaModal(true)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Muat Turun PDF
                  </button>

                  <button
                    onClick={handleExportIbuBapaCSV}
                    className="px-3.5 py-2 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    Export Excel
                  </button>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Cari penjaga mengikut Nama, Telefon atau No KP..."
                    value={parentSearch}
                    onChange={(e) => setParentSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs w-full text-gray-800 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Nama Penjaga</th>
                        <th className="p-4">No. KP (Username)</th>
                        <th className="p-4">No. Telefon</th>
                        <th className="p-4">Alamat Rumah</th>
                        <th className="p-4 text-center">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {parents
                        .filter(p => p.nama.toLowerCase().includes(parentSearch.toLowerCase()) || p.noKP.includes(parentSearch))
                        .map(p => (
                          <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4">
                              <span className="font-extrabold text-slate-900 uppercase block">{p.nama}</span>
                            </td>
                            <td className="p-4 font-mono font-bold text-gray-600">{p.noKP}</td>
                            <td className="p-4 font-mono font-bold text-gray-600">
                              <div className="flex items-center gap-1.5">
                                <span>{p.noTel}</span>
                                <a 
                                  href={`https://wa.me/${formatWhatsAppPhone(p.noTel)}?text=${encodeURIComponent(
                                    `Assalamualaikum dan salam sejahtera tuan/puan ${p.nama}, ini adalah daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong (No. Tel Sekolah: 011-58802490). Sila hubungi kami kembali sekiranya ada kelapangan. Terima kasih.`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-emerald-600 hover:text-emerald-700 p-1 hover:bg-emerald-50 rounded transition-colors flex items-center"
                                  title="Hubungi WhatsApp (No Sekolah: 011-58802490)"
                                >
                                  <Send className="w-3 h-3 text-emerald-600" />
                                </a>
                              </div>
                            </td>
                            <td className="p-4 text-gray-500 truncate max-w-xs">{p.alamat}</td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={async () => {
                                    if (confirm(`Set semula kata laluan ${p.nama} ke lalai 'parent123'?`)) {
                                      const res = await fetch(`/api/parents/${p.id}/reset-password`, { method: "POST" });
                                      const data = await res.json();
                                      alert(data.message);
                                    }
                                  }}
                                  className="px-2.5 py-1 text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                                >
                                  Reset Password
                                </button>
                                <button
                                  onClick={() => {
                                    setCurrentParent(p);
                                    setShowParentModal(true);
                                  }}
                                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (checkDeletionLock()) return;
                                    if (confirm("Padam penjaga ini?")) {
                                      await fetch(`/api/parents/${p.id}`, { method: "DELETE" });
                                      loadDatabase();
                                    }
                                  }}
                                  className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
          )}

          {/* ==================== 5. FEE MANAGEMENT VIEW ==================== */}
          {activeTab === "yuran" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Kategori & Penetapan Kadar Yuran Persekolahan</h2>
                  <p className="text-xs text-gray-400">Sediakan kadar bayaran yuran wajib, asrama, bayaran aktiviti atau sumbangan sukarela bagi semua sesi persekolahan</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      setCurrentFee({ sasaran: "Semua", jumlah: 10, kategori: "Yuran PIBG", tahunBelajar: "2026" });
                      setShowFeeModal(true);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Tetapkan Yuran Baru
                  </button>

                  <button
                    onClick={() => {
                      setExcelImportDefaultModule("yuran");
                      setShowMasterExcelModal(true);
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Import Excel
                  </button>

                  <button
                    onClick={() => setShowCetakYuranModal(true)}
                    className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Muat Turun PDF
                  </button>

                  <button
                    onClick={handleExportYuranCSV}
                    className="px-3.5 py-2 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    Export Excel
                  </button>
                </div>
              </div>

              {/* Ringkasan Kutipan Yuran Sesi-Sesi */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="bg-white p-3.5 rounded-lg border border-slate-150 flex items-center gap-3">
                  <div className="bg-amber-50 text-amber-600 p-2 rounded-md">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Sebelum (&lt; 2026)</span>
                    <span className="text-base font-black text-amber-600 font-mono">RM {totalCollectedBefore.toFixed(2)}</span>
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-lg border border-slate-150 flex items-center gap-3">
                  <div className="bg-emerald-50 text-emerald-600 p-2 rounded-md">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Semasa (2026)</span>
                    <span className="text-base font-black text-emerald-600 font-mono">RM {totalCollectedCurrent.toFixed(2)}</span>
                  </div>
                </div>
                <div className="bg-white p-3.5 rounded-lg border border-slate-150 flex items-center gap-3">
                  <div className="bg-indigo-50 text-indigo-600 p-2 rounded-md">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Seterusnya (&gt; 2026)</span>
                    <span className="text-base font-black text-indigo-600 font-mono">RM {totalCollectedAfter.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Keterangan Yuran</th>
                        <th className="p-4">Kategori Bayaran</th>
                        <th className="p-4">Tahun Belajar</th>
                        <th className="p-4">Sasaran Penerima</th>
                        <th className="p-4 text-center">Jumlah Kadar (RM)</th>
                        <th className="p-4 text-center">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {fees.map(f => (
                        <tr key={f.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 font-extrabold text-slate-800 uppercase">{f.nama}</td>
                          <td className="p-4">
                            <span className="bg-indigo-50 border border-indigo-150 text-indigo-700 font-extrabold px-2 py-0.5 rounded text-[10px] uppercase font-mono">
                              {f.kategori}
                            </span>
                          </td>
                          <td className="p-4 text-emerald-600 font-bold">Sesi {f.tahunBelajar || "2026"}</td>
                          <td className="p-4 text-gray-500 font-bold">{f.sasaran}</td>
                          <td className="p-4 text-center font-bold text-slate-900 font-mono">RM {f.jumlah.toFixed(2)}</td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  setCurrentFee(f);
                                  setShowFeeModal(true);
                                }}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 border border-indigo-200 rounded-lg transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={async () => {
                                  if (checkDeletionLock()) return;
                                  if (confirm("Adakah anda pasti? Semua rekod pembayaran belum bayar yang berkaitan akan dikeluarkan.")) {
                                    await fetch(`/api/fees/${f.id}`, { method: "DELETE" });
                                    loadDatabase();
                                  }
                                }}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
          )}

          {/* ==================== 6. PAYMENT RECORDS VIEW ==================== */}
          {activeTab === "rekod-bayaran" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Rekod Transaksi Pembayaran Yuran Keseluruhan</h2>
                  <p className="text-xs text-gray-400">Lihat semua status, tapis mengikut kelas, tarikh bayaran, lakukan carian dan cetak resit rasmi komputer</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setChargeStudentId("");
                      setChargeFeeId("");
                      setChargeAmount(0);
                      setChargeStatus("Belum Bayar");
                      setChargeKaedah("Tunai");
                      setChargeTahun("2026");
                      setShowChargeModal(true);
                    }}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Kenakan Yuran Terhadap Pelajar
                  </button>
                  <button
                    onClick={handleExportPaymentsExcel}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Muat Turun Excel
                  </button>
                  <button
                    onClick={() => {
                      setExcelImportDefaultModule("pembayaran");
                      setShowMasterExcelModal(true);
                    }}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" /> Import Excel Pembayaran
                  </button>
                  <button
                    onClick={() => setShowImportPaymentPDFLocalModal(true)}
                    className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" /> Import PDF Pembayaran
                  </button>
                  <button
                    onClick={() => setShowImportPaymentPDFModal(true)}
                    className="px-3 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" /> Import PDF Pembayaran (AI)
                  </button>
                  <button
                    onClick={() => setShowCetakPembayaranModal(true)}
                    className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Muat Turun PDF
                  </button>
                </div>
              </div>

              {/* Special Section: 2025 PIBG Fees for 2025 Registered Students */}
              {(() => {
                const students2025 = students.filter(s => s.tahunDaftar === "2025" || s.tahunBelajar === "2025");
                const payments2025PIBG = payments.filter(p => p.tahunBelajar === "2025" && (p.feeKategori === "Yuran PIBG" || p.feeNama.toUpperCase().includes("PIBG")));
                const filteredPayments2025PIBG = payments2025PIBG.filter(p => students2025.some(s => s.id === p.studentId));
                const totalAmount2025PIBG = filteredPayments2025PIBG.reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
                const collected2025PIBG = filteredPayments2025PIBG.filter(p => p.status === "Sudah Bayar").reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
                const pending2025PIBG = totalAmount2025PIBG - collected2025PIBG;

                return (
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-5 rounded-2xl border border-amber-200/60 shadow-3xs space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="bg-amber-100 text-amber-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">Sesi 2025</span>
                          <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight font-sans">Kutipan Yuran PIBG Sesi 2025 (Pendaftaran Sesi 2025)</h3>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Bahagian khas pengurusan rekod bayaran yuran PIBG 2025 bagi pelajar yang berdaftar pada sesi 2025.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={handleGeneratePIBG2025}
                          className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        >
                          <Plus className="w-3.5 h-3.5" /> Jana & Kemaskini Rekod Yuran 2025
                        </button>
                        <button
                          onClick={() => {
                            setPaymentSearch("");
                            setPaymentCategoryFilter("Yuran PIBG");
                            setPaymentYearFilter("2025");
                            setPaymentClassFilter("Semua");
                            setPaymentStatusFilter("Semua");
                            setPaymentFormFilter("Semua");
                            setPaymentDateFilter("");
                          }}
                          className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        >
                          <Search className="w-3.5 h-3.5" /> Tapis & Paparkan Senarai 2025
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-white/80 backdrop-blur-xs p-3.5 rounded-xl border border-amber-200/30">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Pelajar Berdaftar 2025</span>
                        <span className="text-lg font-black text-slate-800 mt-1 block font-mono">{students2025.length} Murid</span>
                      </div>
                      <div className="bg-white/80 backdrop-blur-xs p-3.5 rounded-xl border border-amber-200/30">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Yuran PIBG 2025 Dituntut</span>
                        <span className="text-lg font-black text-slate-800 mt-1 block font-mono">RM {totalAmount2025PIBG.toFixed(2)}</span>
                      </div>
                      <div className="bg-white/80 backdrop-blur-xs p-3.5 rounded-xl border border-amber-200/30">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Berjaya Dikutip</span>
                        <span className="text-lg font-black text-emerald-600 mt-1 block font-mono">RM {collected2025PIBG.toFixed(2)}</span>
                      </div>
                      <div className="bg-white/80 backdrop-blur-xs p-3.5 rounded-xl border border-amber-200/30">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Tunggakan Sesi Lepas</span>
                        <span className="text-lg font-black text-rose-600 mt-1 block font-mono">RM {pending2025PIBG.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Filters Panel */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs grid grid-cols-1 md:grid-cols-6 gap-3">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Search className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    placeholder="Carian nama pelajar / yuran..."
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs w-full text-gray-800 focus:outline-hidden"
                  />
                </div>

                <select
                  value={paymentClassFilter}
                  onChange={(e) => setPaymentClassFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                >
                  <option value="Semua">Semua Kelas</option>
                  {ALL_CLASSES.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>

                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="Sudah Bayar">Sudah Bayar</option>
                  <option value="Belum Bayar">Belum Bayar</option>
                  <option value="Menunggu Pengesahan">Menunggu Pengesahan</option>
                </select>

                <select
                  value={paymentCategoryFilter}
                  onChange={(e) => setPaymentCategoryFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-semibold"
                >
                  <option value="Semua">Semua Jenis Yuran</option>
                  <option value="Yuran PIBG">Yuran PIBG</option>
                  <option value="Yuran Asrama">Yuran Asrama</option>
                  <option value="Sumbangan">Sumbangan</option>
                  <option value="Bayaran Aktiviti">Bayaran Aktiviti</option>
                  <option value="Bayaran Tambahan">Bayaran Tambahan</option>
                  <option value="Lain-lain">Lain-lain</option>
                </select>

                <select
                  value={paymentYearFilter}
                  onChange={(e) => setPaymentYearFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                >
                  <option value="Semua">Semua Sesi / Tahun</option>
                  {YEARS_LIST.map(yr => (
                    <option key={yr} value={yr}>Sesi {yr}</option>
                  ))}
                </select>

                <select
                  value={paymentFormFilter}
                  onChange={(e) => setPaymentFormFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                >
                  <option value="Semua">Semua Tingkatan</option>
                  <option value="1">Tingkatan 1</option>
                  <option value="2">Tingkatan 2</option>
                  <option value="3">Tingkatan 3</option>
                  <option value="4">Tingkatan 4</option>
                  <option value="5">Tingkatan 5</option>
                </select>

                <input
                  type="date"
                  value={paymentDateFilter}
                  onChange={(e) => setPaymentDateFilter(e.target.value)}
                  className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden"
                />
              </div>

              {/* Table wrapper */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Pelajar & Kelas</th>
                        <th className="p-4">Keterangan Yuran</th>
                        <th className="p-4 text-center">Jumlah (RM)</th>
                        <th className="p-4">Tarikh Bayaran</th>
                        <th className="p-4">Kaedah</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 text-center">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {payments
                        .filter(p => {
                          const student = students.find(s => s.id === p.studentId);
                          if (student) {
                            const regYear = parseInt(student.tahunDaftar || "2025");
                            const payYear = parseInt(p.tahunBelajar || "2026");
                            if (payYear < regYear) return false;
                          }

                          const matchesSearch = p.studentNama.toLowerCase().includes(paymentSearch.toLowerCase()) || p.feeNama.toLowerCase().includes(paymentSearch.toLowerCase());
                          const matchesClass = paymentClassFilter === "Semua" || p.studentKelas === paymentClassFilter;
                          const matchesStatus = paymentStatusFilter === "Semua" || p.status === paymentStatusFilter;
                          
                          const standardCategories = ["Yuran PIBG", "Yuran Asrama", "Sumbangan", "Bayaran Aktiviti", "Bayaran Tambahan"];
                          const matchesCategory = paymentCategoryFilter === "Semua" || 
                            (paymentCategoryFilter === "Lain-lain" 
                              ? (!p.feeKategori || !standardCategories.includes(p.feeKategori) || p.feeKategori.toLowerCase().includes("lain") || p.feeKategori.toLowerCase().includes("khas") || p.feeKategori.toLowerCase().includes("custom")) 
                              : p.feeKategori === paymentCategoryFilter);

                          const matchesYear = paymentYearFilter === "Semua" || (p.tahunBelajar || "2026") === paymentYearFilter;
                          const matchesForm = paymentFormFilter === "Semua" || String(p.studentTingkatan) === paymentFormFilter;
                          const matchesDate = !paymentDateFilter || p.tarikh === paymentDateFilter;
                          return matchesSearch && matchesClass && matchesStatus && matchesCategory && matchesYear && matchesForm && matchesDate;
                        })
                        .map(p => (
                          <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="p-4">
                              <span className="font-extrabold text-slate-900 uppercase block">{p.studentNama}</span>
                              <span className="text-[9px] text-gray-500 font-bold uppercase mt-0.5">Tingkatan {p.studentTingkatan} {p.studentKelas}</span>
                            </td>
                            <td className="p-4">
                              <span className="font-semibold text-slate-800 block">{p.feeNama}</span>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[9px] text-indigo-500 font-bold uppercase">{p.feeKategori}</span>
                                <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 font-bold px-1.5 py-0.2 rounded font-mono">Sesi {p.tahunBelajar || "2026"}</span>
                              </div>
                            </td>
                            <td className="p-4 text-center font-bold text-slate-900 font-mono">RM {p.jumlah.toFixed(2)}</td>
                            <td className="p-4 font-mono font-bold text-gray-600">{p.tarikh || "-"}</td>
                            <td className="p-4 uppercase text-slate-600 font-semibold font-mono">{p.status === "Sudah Bayar" ? p.kaedah : "-"}</td>
                            <td className="p-4 text-center">
                              <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${
                                p.status === "Sudah Bayar" 
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                                  : p.status === "Menunggu Pengesahan" 
                                  ? "bg-amber-50 text-amber-700 border-amber-200" 
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}>
                                {p.status}
                              </span>
                              {p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik:") && (
                                <span className="block text-[8px] text-teal-600 font-extrabold mt-0.5 uppercase tracking-wide">
                                  Kongsi Keluarga
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                {p.status === "Sudah Bayar" ? (
                                  <>
                                    <button
                                      onClick={() => setReceiptPayment(p)}
                                      className="px-2 py-1 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                      title="Papar & Muat Turun Resit PDF"
                                    >
                                      <Receipt className="w-3 h-3" /> Resit
                                    </button>
                                    <button
                                      onClick={() => handleResetPayment(p.id)}
                                      className="px-2 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                      title="Batal Resit & Bayaran"
                                    >
                                      <XCircle className="w-3 h-3" /> Batal Resit
                                    </button>
                                  </>
                                ) : p.status === "Menunggu Pengesahan" ? (
                                  <>
                                    <button
                                      onClick={() => {
                                        setCurrentPayment(p);
                                        setShowPaymentModal(true);
                                      }}
                                      className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] shadow-sm cursor-pointer"
                                    >
                                      Sahkan
                                    </button>
                                    <button
                                      onClick={() => handleResetPayment(p.id)}
                                      className="px-2 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                      title="Batal Pengesahan"
                                    >
                                      <XCircle className="w-3 h-3" /> Batal
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => {
                                        setCurrentPayment(p);
                                        setShowPaymentModal(true);
                                      }}
                                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] shadow-sm flex items-center gap-0.5 cursor-pointer"
                                    >
                                      Luluskan
                                    </button>
                                    <button
                                      onClick={() => handleResetPayment(p.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                                      title="Reset Belum Bayar"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ==================== 6B. KEWANGAN (AKAUN KELUAR MASUK, INVOIS, BAUCER TUNAI) ==================== */}
          {activeTab === "kewangan" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-indigo-600" />
                    <span>Modul Pengurusan Kewangan PIBG</span>
                  </h2>
                  <p className="text-xs text-gray-400">Urus akaun keluar masuk, invois syarikat/kantin, serta baucer tunai PIBG {settings.namaSekolah}</p>
                </div>
                
                {/* Tab selectors for sub-tabs */}
                <div className="flex bg-slate-200 p-1 rounded-lg text-xs font-semibold gap-1 shrink-0">
                  <button
                    onClick={() => setKewanganSubTab("aliran-tunai")}
                    className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                      kewanganSubTab === "aliran-tunai" ? "bg-white text-indigo-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Aliran Tunai (In/Out)
                  </button>
                  <button
                    onClick={() => setKewanganSubTab("invois")}
                    className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                      kewanganSubTab === "invois" ? "bg-white text-indigo-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Invois (Invoices)
                  </button>
                  <button
                    onClick={() => setKewanganSubTab("baucer")}
                    className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                      kewanganSubTab === "baucer" ? "bg-white text-indigo-700 shadow-xs" : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    Baucer Tunai (Vouchers)
                  </button>
                </div>
              </div>

              {/* SECTION 1: ALIRAN TUNAI SUBTAB */}
              {kewanganSubTab === "aliran-tunai" && (() => {
                const totalInflow = transactions
                  .filter(t => t.jenis === "Masuk")
                  .reduce((sum, t) => sum + t.jumlah, 0);

                const totalOutflow = transactions
                  .filter(t => t.jenis === "Keluar")
                  .reduce((sum, t) => sum + t.jumlah, 0);

                const netBalance = totalInflow - totalOutflow;

                // Categories listing
                const txCategories = ["Semua", "Yuran PIBG", "Sumbangan Orang Awam", "Penyelenggaraan", "Sukan/Kokurikulum", "Bantuan Kebajikan", "Lain-lain"];

                // Filtering transactions
                const filteredTx = transactions.filter(t => {
                  const matchSearch = t.penerangan.toLowerCase().includes(txSearch.toLowerCase()) || 
                                      (t.rujukan && t.rujukan.toLowerCase().includes(txSearch.toLowerCase()));
                  const matchJenis = txJenisFilter === "Semua" ? true : t.jenis === txJenisFilter;
                  const matchKategori = txKategoriFilter === "Semua" ? true : t.kategori === txKategoriFilter;
                  const matchLajur = txLajurFilter === "Semua" ? true : ((t.lajur || "Lain-lain") === txLajurFilter || (txLajurFilter === "Lain-lain" && t.lajur === "Am / Lain-lain"));
                  return matchSearch && matchJenis && matchKategori && matchLajur;
                });

                return (
                  <div className="space-y-6">
                    {/* Financial KPI stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                          <TrendingUp className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Aliran Masuk (Pendapatan)</span>
                          <span className="text-xl font-black text-emerald-600 font-mono">RM {totalInflow.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-rose-50 rounded-lg text-rose-600 shrink-0">
                          <TrendingDown className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Aliran Keluar (Perbelanjaan)</span>
                          <span className="text-xl font-black text-rose-600 font-mono">RM {totalOutflow.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">
                          <Landmark className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Baki Bersih (Dana PIBG)</span>
                          <span className={`text-xl font-black font-mono ${netBalance >= 0 ? "text-indigo-600" : "text-rose-600"}`}>
                            RM {netBalance.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Pecahan 4 Lajur Ledger */}
                    <div className="bg-slate-50 border border-slate-200/80 p-4.5 rounded-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-indigo-600" /> Lajur Ledger / Dana Kewangan
                        </span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">4 Lajur Utama</span>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">1. Kebajikan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Masuk: RM {transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Kebajikan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-rose-600 font-medium">Keluar: RM {transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Kebajikan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Bersih: RM {(transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Kebajikan").reduce((sum, t) => sum + t.jumlah, 0) - transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Kebajikan").reduce((sum, t) => sum + t.jumlah, 0)).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">2. Keceriaan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Masuk: RM {transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Keceriaan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-rose-600 font-medium">Keluar: RM {transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Keceriaan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Bersih: RM {(transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Keceriaan").reduce((sum, t) => sum + t.jumlah, 0) - transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Keceriaan").reduce((sum, t) => sum + t.jumlah, 0)).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">3. Kecemerlangan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Masuk: RM {transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Kecemerlangan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-rose-600 font-medium">Keluar: RM {transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Kecemerlangan").reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Bersih: RM {(transactions.filter(t => t.jenis === "Masuk" && t.lajur === "Kecemerlangan").reduce((sum, t) => sum + t.jumlah, 0) - transactions.filter(t => t.jenis === "Keluar" && t.lajur === "Kecemerlangan").reduce((sum, t) => sum + t.jumlah, 0)).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">4. Lain-lain</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Masuk: RM {transactions.filter(t => t.jenis === "Masuk" && (t.lajur === "Lain-lain" || t.lajur === "Am / Lain-lain" || !t.lajur)).reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-rose-600 font-medium">Keluar: RM {transactions.filter(t => t.jenis === "Keluar" && (t.lajur === "Lain-lain" || t.lajur === "Am / Lain-lain" || !t.lajur)).reduce((sum, t) => sum + t.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Bersih: RM {(transactions.filter(t => t.jenis === "Masuk" && (t.lajur === "Lain-lain" || t.lajur === "Am / Lain-lain" || !t.lajur)).reduce((sum, t) => sum + t.jumlah, 0) - transactions.filter(t => t.jenis === "Keluar" && (t.lajur === "Lain-lain" || t.lajur === "Am / Lain-lain" || !t.lajur)).reduce((sum, t) => sum + t.jumlah, 0)).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Filter and Add Row */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative w-full sm:w-60">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <Search className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="Cari penerangan / rujukan..."
                            value={txSearch}
                            onChange={(e) => setTxSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <select
                            value={txJenisFilter}
                            onChange={(e) => setTxJenisFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold"
                          >
                            <option value="Semua">Semua Jenis</option>
                            <option value="Masuk">Wang Masuk</option>
                            <option value="Keluar">Wang Keluar</option>
                          </select>
                        </div>

                        <div>
                          <select
                            value={txKategoriFilter}
                            onChange={(e) => setTxKategoriFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold"
                          >
                            {txCategories.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <select
                            value={txLajurFilter}
                            onChange={(e) => setTxLajurFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold text-indigo-700 bg-indigo-50/50"
                          >
                            <option value="Semua">Semua Lajur Ledger</option>
                            <option value="Kebajikan">Lajur Kebajikan</option>
                            <option value="Keceriaan">Lajur Keceriaan</option>
                            <option value="Kecemerlangan">Lajur Kecemerlangan</option>
                            <option value="Lain-lain">Lajur Lain-lain</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowPrintModal(true)}
                          className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Muat Turun Penyata Aliran Tunai PDF"
                        >
                          <Download className="w-4 h-4" />
                          <span>Penyata PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setExcelImportDefaultModule("kewangan");
                            setShowMasterExcelModal(true);
                          }}
                          className="py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Import Aliran Tunai daripada Excel"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Import Excel</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportAliranTunaiCSV(filteredTx)}
                          className="py-2 px-3 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Export Aliran Tunai ke Excel/CSV"
                        >
                          <Download className="w-4 h-4" />
                          <span>Export Excel</span>
                        </button>

                        <button
                          onClick={() => {
                            setCurrentTx({ jenis: "Masuk", tarikh: new Date().toISOString().split("T")[0], jumlah: 0, kategori: "Sumbangan Orang Awam", penerangan: "", rujukan: "", lajur: "Am / Lain-lain" });
                            setShowTxModal(true);
                          }}
                          className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Rekod Aliran Masuk/Keluar</span>
                        </button>
                      </div>
                    </div>

                    {/* Table View */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                            <tr>
                              <th className="p-3.5">Tarikh</th>
                              <th className="p-3.5">Jenis</th>
                              <th className="p-3.5">Kategori</th>
                              <th className="p-3.5">Lajur Ledger</th>
                              <th className="p-3.5">Penerangan / Butiran</th>
                              <th className="p-3.5">Rujukan</th>
                              <th className="p-3.5 text-right">Jumlah (RM)</th>
                              <th className="p-3.5 text-center">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredTx.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">
                                  Tiada rekod aliran tunai ditemui mengikut tapisan semasa.
                                </td>
                              </tr>
                            ) : (
                              filteredTx.map(t => (
                                <tr key={t.id} className="hover:bg-slate-50/50">
                                  <td className="p-3.5 whitespace-nowrap font-mono">{t.tarikh}</td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                      t.jenis === "Masuk" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                    }`}>
                                      {t.jenis}
                                    </span>
                                  </td>
                                  <td className="p-3.5 whitespace-nowrap font-semibold text-slate-600">{t.kategori}</td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                      t.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                      t.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                      t.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                      "bg-slate-100 text-slate-700"
                                    }`}>
                                      {t.lajur || "Am / Lain-lain"}
                                    </span>
                                  </td>
                                  <td className="p-3.5 font-normal max-w-xs sm:max-w-md truncate" title={t.penerangan}>
                                    {t.penerangan}
                                  </td>
                                  <td className="p-3.5 whitespace-nowrap font-mono text-gray-500">{t.rujukan || "-"}</td>
                                  <td className={`p-3.5 whitespace-nowrap text-right font-bold font-mono text-sm ${
                                    t.jenis === "Masuk" ? "text-emerald-600" : "text-rose-600"
                                  }`}>
                                    {t.jenis === "Masuk" ? "+" : "-"} RM {t.jumlah.toFixed(2)}
                                  </td>
                                  <td className="p-3.5 text-center whitespace-nowrap">
                                    <button
                                      onClick={() => handleDeleteTransaction(t.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer inline-flex items-center"
                                      title="Padam"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* SECTION 2: INVOIS SUBTAB */}
              {kewanganSubTab === "invois" && (() => {
                const totalInvs = invoices.reduce((sum, i) => sum + i.jumlah, 0);
                const paidInvs = invoices.filter(i => i.status === "Sudah Bayar").reduce((sum, i) => sum + i.jumlah, 0);
                const unpaidInvs = invoices.filter(i => i.status === "Belum Bayar").reduce((sum, i) => sum + i.jumlah, 0);

                const filteredInvs = invoices.filter(i => {
                  const matchSearch = i.kepada.toLowerCase().includes(invSearch.toLowerCase()) ||
                                      i.perkara.toLowerCase().includes(invSearch.toLowerCase()) ||
                                      i.invoisNo.toLowerCase().includes(invSearch.toLowerCase());
                  const matchStatus = invStatusFilter === "Semua" ? true : i.status === invStatusFilter;
                  const matchLajur = invLajurFilter === "Semua" ? true : ((i.lajur || "Lain-lain") === invLajurFilter || (invLajurFilter === "Lain-lain" && i.lajur === "Am / Lain-lain"));
                  return matchSearch && matchStatus && matchLajur;
                });

                return (
                  <div className="space-y-6">
                    {/* Invoice stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-slate-50 rounded-lg text-slate-600 shrink-0">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Keseluruhan Invois</span>
                          <span className="text-xl font-black text-slate-700 font-mono">RM {totalInvs.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                          <CheckCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Invois Telah Dibayar</span>
                          <span className="text-xl font-black text-emerald-600 font-mono">RM {paidInvs.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Invois Belum Dibayar</span>
                          <span className="text-xl font-black text-amber-600 font-mono">RM {unpaidInvs.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Pecahan 4 Lajur Ledger Invois */}
                    <div className="bg-slate-50 border border-slate-200/80 p-4.5 rounded-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-indigo-600" /> Lajur Ledger / Dana Invois
                        </span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">4 Lajur Utama</span>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">1. Kebajikan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Telah Bayar: RM {invoices.filter(i => i.status === "Sudah Bayar" && i.lajur === "Kebajikan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-amber-600 font-medium">Belum Bayar: RM {invoices.filter(i => i.status === "Belum Bayar" && i.lajur === "Kebajikan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {invoices.filter(i => i.lajur === "Kebajikan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">2. Keceriaan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Telah Bayar: RM {invoices.filter(i => i.status === "Sudah Bayar" && i.lajur === "Keceriaan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-amber-600 font-medium">Belum Bayar: RM {invoices.filter(i => i.status === "Belum Bayar" && i.lajur === "Keceriaan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {invoices.filter(i => i.lajur === "Keceriaan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">3. Kecemerlangan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Telah Bayar: RM {invoices.filter(i => i.status === "Sudah Bayar" && i.lajur === "Kecemerlangan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-amber-600 font-medium">Belum Bayar: RM {invoices.filter(i => i.status === "Belum Bayar" && i.lajur === "Kecemerlangan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {invoices.filter(i => i.lajur === "Kecemerlangan").reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">4. Lain-lain</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Telah Bayar: RM {invoices.filter(i => i.status === "Sudah Bayar" && (i.lajur === "Lain-lain" || i.lajur === "Am / Lain-lain" || !i.lajur)).reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-amber-600 font-medium">Belum Bayar: RM {invoices.filter(i => i.status === "Belum Bayar" && (i.lajur === "Lain-lain" || i.lajur === "Am / Lain-lain" || !i.lajur)).reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {invoices.filter(i => i.lajur === "Lain-lain" || i.lajur === "Am / Lain-lain" || !i.lajur).reduce((sum, i) => sum + i.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Filters & Actions */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative w-full sm:w-60">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <Search className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="Cari penerima / perkara / no invois..."
                            value={invSearch}
                            onChange={(e) => setInvSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <select
                            value={invStatusFilter}
                            onChange={(e) => setInvStatusFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold"
                          >
                            <option value="Semua">Semua Status</option>
                            <option value="Belum Bayar">Belum Bayar</option>
                            <option value="Sudah Bayar">Sudah Bayar</option>
                            <option value="Batal">Batal</option>
                          </select>
                        </div>

                        <div>
                          <select
                            value={invLajurFilter}
                            onChange={(e) => setInvLajurFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold text-indigo-700 bg-indigo-50/50"
                          >
                            <option value="Semua">Semua Lajur Ledger</option>
                            <option value="Kebajikan">Lajur Kebajikan</option>
                            <option value="Keceriaan">Lajur Keceriaan</option>
                            <option value="Kecemerlangan">Lajur Kecemerlangan</option>
                            <option value="Lain-lain">Lajur Lain-lain</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowPrintModal(true)}
                          className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Muat Turun Penyata Invois PDF"
                        >
                          <Download className="w-4 h-4" />
                          <span>Penyata PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setExcelImportDefaultModule("invois");
                            setShowMasterExcelModal(true);
                          }}
                          className="py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Import Invois daripada Excel"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Import Excel</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportInvoisCSV(filteredInvs)}
                          className="py-2 px-3 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Export Invois ke Excel/CSV"
                        >
                          <Download className="w-4 h-4" />
                          <span>Export Excel</span>
                        </button>

                        <button
                          onClick={() => {
                            const nextNo = invoices.length + 1;
                            const generatedNo = `INV-2026-${String(nextNo).padStart(3, "0")}`;
                            setCurrentInvoiceData({
                              id: "",
                              invoisNo: generatedNo,
                              tarikh: new Date().toISOString().split("T")[0],
                              kepada: "",
                              perkara: "",
                              jumlah: 0,
                              status: "Belum Bayar",
                              tarikhBayaran: "",
                              lajur: "Am / Lain-lain"
                            });
                            setShowInvModal(true);
                          }}
                          className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Sediakan Invois Baru</span>
                        </button>
                      </div>
                    </div>

                    {/* Invoices list */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                            <tr>
                              <th className="p-3.5">No Invois</th>
                              <th className="p-3.5">Tarikh</th>
                              <th className="p-3.5">Kepada / Ditujukan</th>
                              <th className="p-3.5">Lajur Ledger</th>
                              <th className="p-3.5">Perkara / Penerangan</th>
                              <th className="p-3.5 text-right">Jumlah (RM)</th>
                              <th className="p-3.5">Status</th>
                              <th className="p-3.5 text-center">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredInvs.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 font-medium">
                                  Tiada rekod invois ditemui.
                                </td>
                              </tr>
                            ) : (
                              filteredInvs.map(inv => (
                                <tr key={inv.id} className="hover:bg-slate-50/50">
                                  <td className="p-3.5 whitespace-nowrap font-mono font-bold text-indigo-700">{inv.invoisNo}</td>
                                  <td className="p-3.5 whitespace-nowrap font-mono">{inv.tarikh}</td>
                                  <td className="p-3.5 font-bold text-slate-800">{inv.kepada}</td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                      inv.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                      inv.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                      inv.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                      "bg-slate-100 text-slate-700"
                                    }`}>
                                      {inv.lajur || "Am / Lain-lain"}
                                    </span>
                                  </td>
                                  <td className="p-3.5 font-normal max-w-xs sm:max-w-md truncate" title={inv.perkara}>
                                    {inv.perkara}
                                  </td>
                                  <td className="p-3.5 whitespace-nowrap text-right font-black font-mono text-sm">
                                    RM {inv.jumlah.toFixed(2)}
                                  </td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                      inv.status === "Sudah Bayar" ? "bg-emerald-50 text-emerald-700" :
                                      inv.status === "Batal" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                                    }`}>
                                      {inv.status}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-center whitespace-nowrap space-x-1.5">
                                    {inv.status === "Belum Bayar" && (
                                      <button
                                        onClick={async () => {
                                          if (confirm(`Sahkan pembayaran untuk invois ${inv.invoisNo}? Ini akan merekod aliran masuk secara automatik.`)) {
                                            // update invoice status
                                            await fetch(`/api/invoices/${inv.id}`, {
                                              method: "PUT",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ status: "Sudah Bayar", tarikhBayaran: new Date().toISOString().split("T")[0] })
                                            });
                                            // create associated cash flow transaction
                                            await fetch("/api/transactions", {
                                              method: "POST",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({
                                                tarikh: new Date().toISOString().split("T")[0],
                                                jenis: "Masuk",
                                                jumlah: inv.jumlah,
                                                kategori: "Sumbangan Orang Awam",
                                                penerangan: `Bayaran Invois ${inv.invoisNo} - ${inv.kepada}`,
                                                rujukan: inv.invoisNo,
                                                lajur: inv.lajur || "Am / Lain-lain",
                                                oleh: "Admin"
                                              })
                                            });
                                            loadDatabase();
                                          }
                                        }}
                                        className="py-1 px-2 bg-emerald-600 text-white rounded text-[10px] font-bold cursor-pointer transition-colors hover:bg-emerald-700"
                                        title="Sahkan Bayar"
                                      >
                                        Bayar
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        setCurrentInvoiceData(inv);
                                        setShowInvModal(true);
                                      }}
                                      className="p-1 text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer inline-flex items-center"
                                      title="Kemaskini"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteInvoice(inv.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer inline-flex items-center"
                                      title="Padam"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* SECTION 3: BAUCER TUNAI SUBTAB */}
              {kewanganSubTab === "baucer" && (() => {
                const totalVchs = vouchers.reduce((sum, v) => sum + v.jumlah, 0);
                const approvedVchs = vouchers.filter(v => v.status === "Diluluskan").reduce((sum, v) => sum + v.jumlah, 0);
                const draftVchs = vouchers.filter(v => v.status === "Deraf").reduce((sum, v) => sum + v.jumlah, 0);

                const filteredVchs = vouchers.filter(v => {
                  const matchSearch = v.kepada.toLowerCase().includes(vchSearch.toLowerCase()) ||
                                      v.tujuan.toLowerCase().includes(vchSearch.toLowerCase()) ||
                                      v.baucerNo.toLowerCase().includes(vchSearch.toLowerCase());
                  const matchStatus = vchStatusFilter === "Semua" ? true : v.status === vchStatusFilter;
                  const matchLajur = vchLajurFilter === "Semua" ? true : ((v.lajur || "Lain-lain") === vchLajurFilter || (vchLajurFilter === "Lain-lain" && v.lajur === "Am / Lain-lain"));
                  return matchSearch && matchStatus && matchLajur;
                });

                return (
                  <div className="space-y-6">
                    {/* Voucher stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-slate-50 rounded-lg text-slate-600 shrink-0">
                          <FileCheck className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Keseluruhan Baucer</span>
                          <span className="text-xl font-black text-slate-700 font-mono">RM {totalVchs.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                          <CheckCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Baucer Diluluskan & Dibayar</span>
                          <span className="text-xl font-black text-emerald-600 font-mono">RM {approvedVchs.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-4">
                        <div className="p-3 bg-gray-100 rounded-lg text-gray-600 shrink-0">
                          <Settings className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Baucer Deraf (Belum Lulus)</span>
                          <span className="text-xl font-black text-gray-600 font-mono">RM {draftVchs.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Pecahan 4 Lajur Ledger Baucer */}
                    <div className="bg-slate-50 border border-slate-200/80 p-4.5 rounded-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <Landmark className="w-4 h-4 text-indigo-600" /> Lajur Ledger / Dana Baucer Tunai
                        </span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">4 Lajur Utama</span>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">1. Kebajikan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Lulus: RM {vouchers.filter(v => v.status === "Diluluskan" && v.lajur === "Kebajikan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-gray-500 font-medium">Deraf: RM {vouchers.filter(v => v.status === "Deraf" && v.lajur === "Kebajikan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {vouchers.filter(v => v.lajur === "Kebajikan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">2. Keceriaan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Lulus: RM {vouchers.filter(v => v.status === "Diluluskan" && v.lajur === "Keceriaan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-gray-500 font-medium">Deraf: RM {vouchers.filter(v => v.status === "Deraf" && v.lajur === "Keceriaan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {vouchers.filter(v => v.lajur === "Keceriaan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">3. Kecemerlangan</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Lulus: RM {vouchers.filter(v => v.status === "Diluluskan" && v.lajur === "Kecemerlangan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-gray-500 font-medium">Deraf: RM {vouchers.filter(v => v.status === "Deraf" && v.lajur === "Kecemerlangan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {vouchers.filter(v => v.lajur === "Kecemerlangan").reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-3xs hover:shadow-2xs transition-all">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">4. Lain-lain</span>
                          <div className="flex flex-col">
                            <span className="text-xs text-emerald-600 font-medium">Lulus: RM {vouchers.filter(v => v.status === "Diluluskan" && (v.lajur === "Lain-lain" || v.lajur === "Am / Lain-lain" || !v.lajur)).reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-xs text-gray-500 font-medium">Deraf: RM {vouchers.filter(v => v.status === "Deraf" && (v.lajur === "Lain-lain" || v.lajur === "Am / Lain-lain" || !v.lajur)).reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}</span>
                            <span className="text-sm font-black text-slate-700 font-mono mt-1 border-t border-slate-100 pt-1">
                              Jumlah: RM {vouchers.filter(v => v.lajur === "Lain-lain" || v.lajur === "Am / Lain-lain" || !v.lajur).reduce((sum, v) => sum + v.jumlah, 0).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Filters & Actions */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative w-full sm:w-60">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <Search className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="Cari penerima / tujuan / no baucer..."
                            value={vchSearch}
                            onChange={(e) => setVchSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <select
                            value={vchStatusFilter}
                            onChange={(e) => setVchStatusFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold"
                          >
                            <option value="Semua">Semua Status</option>
                            <option value="Deraf">Deraf / Belum Lulus</option>
                            <option value="Diluluskan">Diluluskan</option>
                            <option value="Batal">Batal</option>
                          </select>
                        </div>

                        <div>
                          <select
                            value={vchLajurFilter}
                            onChange={(e) => setVchLajurFilter(e.target.value)}
                            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold text-indigo-700 bg-indigo-50/50"
                          >
                            <option value="Semua">Semua Lajur Ledger</option>
                            <option value="Kebajikan">Lajur Kebajikan</option>
                            <option value="Keceriaan">Lajur Keceriaan</option>
                            <option value="Kecemerlangan">Lajur Kecemerlangan</option>
                            <option value="Lain-lain">Lajur Lain-lain</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowPrintModal(true)}
                          className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Muat Turun Penyata Baucer PDF"
                        >
                          <Download className="w-4 h-4" />
                          <span>Penyata PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setExcelImportDefaultModule("baucer");
                            setShowMasterExcelModal(true);
                          }}
                          className="py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Import Baucer daripada Excel"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Import Excel</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportBaucerCSV(filteredVchs)}
                          className="py-2 px-3 bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          title="Export Baucer ke Excel/CSV"
                        >
                          <Download className="w-4 h-4" />
                          <span>Export Excel</span>
                        </button>

                        <button
                          onClick={() => {
                            const nextNo = vouchers.length + 1;
                            const generatedNo = `PV-2026-${String(nextNo).padStart(3, "0")}`;
                            setCurrentVch({
                              id: "",
                              baucerNo: generatedNo,
                              tarikh: new Date().toISOString().split("T")[0],
                              kepada: "",
                              tujuan: "",
                              jumlah: 0,
                              diluluskanOleh: "Bendahari PIBG",
                              diterimaOleh: "",
                              status: "Deraf",
                              lajur: "Am / Lain-lain"
                            });
                            setShowVchModal(true);
                          }}
                          className="py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Baucer Tunai Baru</span>
                        </button>
                      </div>
                    </div>

                    {/* Vouchers list */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                            <tr>
                              <th className="p-3.5">No Baucer</th>
                              <th className="p-3.5">Tarikh</th>
                              <th className="p-3.5">Dibayar Kepada</th>
                              <th className="p-3.5">Lajur Ledger</th>
                              <th className="p-3.5">Tujuan Perbelanjaan</th>
                              <th className="p-3.5 text-right">Jumlah (RM)</th>
                              <th className="p-3.5">Diluluskan Oleh</th>
                              <th className="p-3.5">Status</th>
                              <th className="p-3.5 text-center">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredVchs.length === 0 ? (
                              <tr>
                                <td colSpan={9} className="p-8 text-center text-slate-400 font-medium">
                                  Tiada rekod baucer tunai ditemui.
                                </td>
                              </tr>
                            ) : (
                              filteredVchs.map(vch => (
                                <tr key={vch.id} className="hover:bg-slate-50/50">
                                  <td className="p-3.5 whitespace-nowrap font-mono font-bold text-indigo-700">{vch.baucerNo}</td>
                                  <td className="p-3.5 whitespace-nowrap font-mono">{vch.tarikh}</td>
                                  <td className="p-3.5 font-bold text-slate-800">{vch.kepada}</td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                      vch.lajur === "Kebajikan" ? "bg-cyan-50 text-cyan-700 border border-cyan-200" :
                                      vch.lajur === "Keceriaan" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                      vch.lajur === "Kecemerlangan" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                                      "bg-slate-100 text-slate-700"
                                    }`}>
                                      {vch.lajur || "Am / Lain-lain"}
                                    </span>
                                  </td>
                                  <td className="p-3.5 font-normal max-w-xs truncate" title={vch.tujuan}>
                                    {vch.tujuan}
                                  </td>
                                  <td className="p-3.5 whitespace-nowrap text-right font-black font-mono text-sm text-rose-600">
                                    RM {vch.jumlah.toFixed(2)}
                                  </td>
                                  <td className="p-3.5 font-semibold text-slate-600">{vch.diluluskanOleh || "-"}</td>
                                  <td className="p-3.5 whitespace-nowrap">
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                      vch.status === "Diluluskan" ? "bg-emerald-50 text-emerald-700" :
                                      vch.status === "Batal" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"
                                    }`}>
                                      {vch.status}
                                    </span>
                                  </td>
                                  <td className="p-3.5 text-center whitespace-nowrap space-x-1.5">
                                    {vch.status === "Deraf" && (
                                      <button
                                        onClick={async () => {
                                          if (confirm(`Luluskan baucer tunai ${vch.baucerNo}? Ini akan merekod aliran keluar secara automatik.`)) {
                                            // update status
                                            await fetch(`/api/vouchers/${vch.id}`, {
                                              method: "PUT",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({ status: "Diluluskan" })
                                            });
                                            // record transaction
                                            await fetch("/api/transactions", {
                                              method: "POST",
                                              headers: { "Content-Type": "application/json" },
                                              body: JSON.stringify({
                                                tarikh: vch.tarikh,
                                                jenis: "Keluar",
                                                jumlah: vch.jumlah,
                                                kategori: "Penyelenggaraan",
                                                penerangan: `Bayaran Tunai (Baucer ${vch.baucerNo}) - ${vch.kepada} (${vch.tujuan})`,
                                                rujukan: vch.baucerNo,
                                                lajur: vch.lajur || "Am / Lain-lain",
                                                oleh: "Admin"
                                              })
                                            });
                                            loadDatabase();
                                          }
                                        }}
                                        className="py-1 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer"
                                        title="Lulus"
                                      >
                                        Lulus
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        setCurrentVch(vch);
                                        setShowVchModal(true);
                                      }}
                                      className="p-1 text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer inline-flex items-center"
                                      title="Kemaskini"
                                    >
                                      <Edit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteVoucher(vch.id)}
                                      className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer inline-flex items-center"
                                      title="Padam"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Modal Aliran Tunai */}
              {showTxModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
                    <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
                      <h3 className="font-bold text-sm">Rekod Aliran Tunai Baru</h3>
                      <button onClick={() => setShowTxModal(false)} className="text-white hover:opacity-80 cursor-pointer">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleSaveTransaction} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
                      <div>
                        <label className="block text-slate-500 mb-1">Tarikh Transaksi</label>
                        <input
                          type="date"
                          required
                          value={currentTx.tarikh || ""}
                          onChange={(e) => setCurrentTx({ ...currentTx, tarikh: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Jenis Transaksi</label>
                          <select
                            value={currentTx.jenis || "Masuk"}
                            onChange={(e) => setCurrentTx({ ...currentTx, jenis: e.target.value as any })}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          >
                            <option value="Masuk">Wang Masuk (Inflow)</option>
                            <option value="Keluar">Wang Keluar (Outflow)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Jumlah (RM)</label>
                          <input
                            type="number"
                            step="0.01"
                            required
                            placeholder="0.00"
                            value={currentTx.jumlah || ""}
                            onChange={(e) => setCurrentTx({ ...currentTx, jumlah: Number(e.target.value) })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Kategori Perbelanjaan/Pendapatan</label>
                        <select
                          value={currentTx.kategori || "Sumbangan Orang Awam"}
                          onChange={(e) => setCurrentTx({ ...currentTx, kategori: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="Yuran PIBG">Yuran PIBG</option>
                          <option value="Sumbangan Orang Awam">Sumbangan Orang Awam</option>
                          <option value="Penyelenggaraan">Penyelenggaraan</option>
                          <option value="Sukan/Kokurikulum">Sukan/Kokurikulum</option>
                          <option value="Bantuan Kebajikan">Bantuan Kebajikan</option>
                          <option value="Lain-lain">Lain-lain</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Lajur Ledger (Kumpulan Dana)</label>
                        <select
                          value={currentTx.lajur || "Lain-lain"}
                          onChange={(e) => setCurrentTx({ ...currentTx, lajur: e.target.value as any })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="Kebajikan">Kebajikan</option>
                          <option value="Keceriaan">Keceriaan</option>
                          <option value="Kecemerlangan">Kecemerlangan</option>
                          <option value="Lain-lain">Lain-lain</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Penerangan / Butiran</label>
                        <textarea
                          required
                          placeholder="cth: Pembelian toner printer pejabat, sumbangan PIBG..."
                          value={currentTx.penerangan || ""}
                          onChange={(e) => setCurrentTx({ ...currentTx, penerangan: e.target.value })}
                          rows={3}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">No Rujukan / Cek / Baucer (Opsional)</label>
                        <input
                          type="text"
                          placeholder="cth: CHQ-99120, PV-2026-001"
                          value={currentTx.rujukan || ""}
                          onChange={(e) => setCurrentTx({ ...currentTx, rujukan: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-mono"
                        />
                      </div>

                      <div className="flex justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowTxModal(false)}
                          className="px-4 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold cursor-pointer"
                        >
                          Simpan Rekod
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Modal Invois */}
              {showInvModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
                    <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
                      <h3 className="font-bold text-sm">{currentInvoiceData.id ? "Kemaskini Rekod Invois" : "Sediakan Invois Baru"}</h3>
                      <button onClick={() => setShowInvModal(false)} className="text-white hover:opacity-80 cursor-pointer">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleSaveInvoice} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">No Invois</label>
                          <input
                            type="text"
                            required
                            placeholder="INV-2026-xxx"
                            value={currentInvoiceData.invoisNo || ""}
                            onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, invoisNo: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Tarikh Invois</label>
                          <input
                            type="date"
                            required
                            value={currentInvoiceData.tarikh || ""}
                            onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, tarikh: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Ditujukan Kepada (Syarikat / Individu)</label>
                        <input
                          type="text"
                          required
                          placeholder="cth: Kantin Sekolah, Syarikat Buku Maju, dsb"
                          value={currentInvoiceData.kepada || ""}
                          onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, kepada: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Perkara / Butiran Perkhidmatan/Barangan</label>
                        <textarea
                          required
                          placeholder="cth: Sewa Tapak Kantin Sekolah - Penggal 1..."
                          value={currentInvoiceData.perkara || ""}
                          onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, perkara: e.target.value })}
                          rows={3}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Lajur Ledger (Kumpulan Dana)</label>
                        <select
                          value={currentInvoiceData.lajur || "Lain-lain"}
                          onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, lajur: e.target.value as any })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="Kebajikan">Kebajikan</option>
                          <option value="Keceriaan">Keceriaan</option>
                          <option value="Kecemerlangan">Kecemerlangan</option>
                          <option value="Lain-lain">Lain-lain</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Jumlah Perlu Dibayar (RM)</label>
                          <input
                            type="number"
                            step="0.01"
                            required
                            placeholder="0.00"
                            value={currentInvoiceData.jumlah || ""}
                            onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, jumlah: Number(e.target.value) })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Status Bayaran</label>
                          <select
                            value={currentInvoiceData.status || "Belum Bayar"}
                            onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, status: e.target.value as any })}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          >
                            <option value="Belum Bayar">Belum Bayar</option>
                            <option value="Sudah Bayar">Sudah Bayar</option>
                            <option value="Batal">Dibatalkan</option>
                          </select>
                        </div>
                      </div>

                      {currentInvoiceData.status === "Sudah Bayar" && (
                        <div>
                          <label className="block text-slate-500 mb-1">Tarikh Bayaran Diterima</label>
                          <input
                            type="date"
                            value={currentInvoiceData.tarikhBayaran || ""}
                            onChange={(e) => setCurrentInvoiceData({ ...currentInvoiceData, tarikhBayaran: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      )}

                      <div className="flex justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowInvModal(false)}
                          className="px-4 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold cursor-pointer"
                        >
                          Simpan Invois
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Modal Baucer Tunai */}
              {showVchModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
                  <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
                    <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
                      <h3 className="font-bold text-sm">{currentVch.id ? "Kemaskini Rekod Baucer" : "Sediakan Baucer Tunai Baru"}</h3>
                      <button onClick={() => setShowVchModal(false)} className="text-white hover:opacity-80 cursor-pointer">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <form onSubmit={handleSaveVoucher} className="p-5 space-y-4 text-xs font-semibold text-slate-700">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">No Baucer (PV)</label>
                          <input
                            type="text"
                            required
                            placeholder="PV-2026-xxx"
                            value={currentVch.baucerNo || ""}
                            onChange={(e) => setCurrentVch({ ...currentVch, baucerNo: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Tarikh Baucer</label>
                          <input
                            type="date"
                            required
                            value={currentVch.tarikh || ""}
                            onChange={(e) => setCurrentVch({ ...currentVch, tarikh: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Dibayar Kepada (Penerima Wang)</label>
                        <input
                          type="text"
                          required
                          placeholder="cth: Cikgu Kamal, Kedai Elektrik Pekan, dsb"
                          value={currentVch.kepada || ""}
                          onChange={(e) => setCurrentVch({ ...currentVch, kepada: e.target.value })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Tujuan / Catatan Kegunaan</label>
                        <textarea
                          required
                          placeholder="cth: Pembelian barang sukan & saguhati murid..."
                          value={currentVch.tujuan || ""}
                          onChange={(e) => setCurrentVch({ ...currentVch, tujuan: e.target.value })}
                          rows={3}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-500 mb-1">Lajur Ledger (Kumpulan Dana)</label>
                        <select
                          value={currentVch.lajur || "Lain-lain"}
                          onChange={(e) => setCurrentVch({ ...currentVch, lajur: e.target.value as any })}
                          className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                        >
                          <option value="Kebajikan">Kebajikan</option>
                          <option value="Keceriaan">Keceriaan</option>
                          <option value="Kecemerlangan">Kecemerlangan</option>
                          <option value="Lain-lain">Lain-lain</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Jumlah Peruntukan (RM)</label>
                          <input
                            type="number"
                            step="0.01"
                            required
                            placeholder="0.00"
                            value={currentVch.jumlah || ""}
                            onChange={(e) => setCurrentVch({ ...currentVch, jumlah: Number(e.target.value) })}
                            className="w-full p-2 border border-slate-200 rounded-lg font-mono focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Status Lulus</label>
                          <select
                            value={currentVch.status || "Deraf"}
                            onChange={(e) => setCurrentVch({ ...currentVch, status: e.target.value as any })}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                          >
                            <option value="Deraf">Deraf (Belum Lulus)</option>
                            <option value="Diluluskan">Diluluskan & Dibayar</option>
                            <option value="Batal">Batal</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Diluluskan Oleh</label>
                          <input
                            type="text"
                            placeholder="cth: Bendahari PIBG / Pengerusi"
                            value={currentVch.diluluskanOleh || ""}
                            onChange={(e) => setCurrentVch({ ...currentVch, diluluskanOleh: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Diterima Oleh (Nama Pembawa)</label>
                          <input
                            type="text"
                            placeholder="cth: Fatimah Abu"
                            value={currentVch.diterimaOleh || ""}
                            onChange={(e) => setCurrentVch({ ...currentVch, diterimaOleh: e.target.value })}
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-1 focus:ring-indigo-500 focus:outline-hidden font-normal"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowVchModal(false)}
                          className="px-4 py-2 border border-slate-200 rounded-lg font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold cursor-pointer"
                        >
                          Simpan Baucer
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {showPrintModal && (() => {
                const filteredTransactionsToPrint = transactions.filter(t => {
                  const matchSearch = t.penerangan.toLowerCase().includes(txSearch.toLowerCase()) || 
                                      (t.rujukan && t.rujukan.toLowerCase().includes(txSearch.toLowerCase()));
                  const matchJenis = txJenisFilter === "Semua" ? true : t.jenis === txJenisFilter;
                  const matchKategori = txKategoriFilter === "Semua" ? true : t.kategori === txKategoriFilter;
                  const matchLajur = txLajurFilter === "Semua" ? true : ((t.lajur || "Lain-lain") === txLajurFilter || (txLajurFilter === "Lain-lain" && t.lajur === "Am / Lain-lain"));
                  return matchSearch && matchJenis && matchKategori && matchLajur;
                });

                const filteredInvoicesToPrint = invoices.filter(i => {
                  const matchSearch = i.kepada.toLowerCase().includes(invSearch.toLowerCase()) ||
                                      i.perkara.toLowerCase().includes(invSearch.toLowerCase()) ||
                                      i.invoisNo.toLowerCase().includes(invSearch.toLowerCase());
                  const matchStatus = invStatusFilter === "Semua" ? true : i.status === invStatusFilter;
                  const matchLajur = invLajurFilter === "Semua" ? true : ((i.lajur || "Lain-lain") === invLajurFilter || (invLajurFilter === "Lain-lain" && i.lajur === "Am / Lain-lain"));
                  return matchSearch && matchStatus && matchLajur;
                });

                const filteredVouchersToPrint = vouchers.filter(v => {
                  const matchSearch = v.kepada.toLowerCase().includes(vchSearch.toLowerCase()) ||
                                      v.tujuan.toLowerCase().includes(vchSearch.toLowerCase()) ||
                                      v.baucerNo.toLowerCase().includes(vchSearch.toLowerCase());
                  const matchStatus = vchStatusFilter === "Semua" ? true : v.status === vchStatusFilter;
                  const matchLajur = vchLajurFilter === "Semua" ? true : ((v.lajur || "Lain-lain") === vchLajurFilter || (vchLajurFilter === "Lain-lain" && v.lajur === "Am / Lain-lain"));
                  return matchSearch && matchStatus && matchLajur;
                });

                return (
                  <CetakKewanganModal
                    isOpen={showPrintModal}
                    onClose={() => setShowPrintModal(false)}
                    subTab={kewanganSubTab}
                    transactions={filteredTransactionsToPrint}
                    invoices={filteredInvoicesToPrint}
                    vouchers={filteredVouchersToPrint}
                    payments={payments}
                    settings={settings}
                  />
                );
              })()}
            </div>
          )}

          {/* ==================== 7. FINANCIAL REPORT VIEW ==================== */}
          {activeTab === "laporan" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight">Penjanaan Laporan Kewangan PIBG</h2>
                  <p className="text-xs text-gray-400">Pilih penapis untuk melihat jumlah kutipan, eksport sebagai format CSV Excel</p>
                </div>
                
                <button
                  onClick={handleExportReportCSV}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" /> Eksport Laporan (CSV)
                </button>
              </div>

              {/* Filtering Controls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-3xs grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Tapis Mengikut
                  </label>
                  <select
                    value={reportFilterType}
                    onChange={(e) => {
                      setReportFilterType(e.target.value as any);
                      setReportFilterValue("");
                    }}
                    className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                  >
                    <option value="Tarikh">Tarikh Spesifik</option>
                    <option value="Kelas">Nama Kelas</option>
                    <option value="Guru">Nama Guru / Penerima</option>
                    <option value="Tingkatan">Tingkatan (1-5)</option>
                    <option value="Bulan">Bulan (01-12)</option>
                    <option value="Tahun">Tahun (Contoh: 2026)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Nilai Penapis
                  </label>
                  
                  {reportFilterType === "Tarikh" && (
                    <input
                      type="date"
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                    />
                  )}

                  {reportFilterType === "Kelas" && (
                    <select
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                    >
                      <option value="">-- Pilih Kelas --</option>
                      {ALL_CLASSES.map(cls => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </select>
                  )}

                  {reportFilterType === "Guru" && (
                    <input
                      type="text"
                      placeholder="Masukkan nama Guru..."
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                    />
                  )}

                  {reportFilterType === "Tingkatan" && (
                    <select
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                    >
                      <option value="">-- Pilih Tingkatan --</option>
                      <option value="1">Tingkatan 1</option>
                      <option value="2">Tingkatan 2</option>
                      <option value="3">Tingkatan 3</option>
                      <option value="4">Tingkatan 4</option>
                      <option value="5">Tingkatan 5</option>
                    </select>
                  )}

                  {reportFilterType === "Bulan" && (
                    <select
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700"
                    >
                      <option value="">-- Pilih Bulan --</option>
                      <option value="01">Januari</option>
                      <option value="02">Februari</option>
                      <option value="03">Mac</option>
                      <option value="04">April</option>
                      <option value="05">Mei</option>
                      <option value="06">Jun</option>
                      <option value="07">Julai</option>
                      <option value="08">Ogos</option>
                      <option value="09">September</option>
                      <option value="10">Oktober</option>
                      <option value="11">November</option>
                      <option value="12">Disember</option>
                    </select>
                  )}

                  {reportFilterType === "Tahun" && (
                    <input
                      type="text"
                      placeholder="Contoh: 2026"
                      value={reportFilterValue}
                      onChange={(e) => setReportFilterValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-mono"
                    />
                  )}
                </div>

                <div className="flex flex-col justify-end">
                  <div className="bg-indigo-50 border border-indigo-150 rounded-lg p-2.5 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">TERKUMPUL:</span>
                    <span className="font-extrabold text-sm text-indigo-800 font-mono">RM {reportTotalCollected.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Generated Table View */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-700 uppercase">
                  Keputusan Penjana Laporan ({reportRecords.length} transaksi dijumpai)
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="p-4">Nama Pelajar</th>
                        <th className="p-4">Tingkatan / Kelas</th>
                        <th className="p-4">Nama Yuran / Kategori</th>
                        <th className="p-4">Tarikh Bayaran</th>
                        <th className="p-4">Kaedah</th>
                        <th className="p-4 text-right">Jumlah (RM)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {reportRecords.map(r => (
                        <tr key={r.id} className="hover:bg-slate-50/50">
                          <td className="p-4 uppercase font-bold text-slate-800">{r.studentNama}</td>
                          <td className="p-4">Tingkatan {r.studentTingkatan} {r.studentKelas}</td>
                          <td className="p-4">
                            <span className="font-semibold block">{r.feeNama}</span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase">{r.feeKategori}</span>
                          </td>
                          <td className="p-4 font-mono font-bold text-gray-600">{r.tarikh}</td>
                          <td className="p-4 font-bold uppercase text-[10px] font-mono text-gray-600">{r.kaedah}</td>
                          <td className="p-4 text-right font-bold text-slate-900 font-mono">RM {r.jumlah.toFixed(2)}</td>
                        </tr>
                      ))}
                      {reportRecords.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-gray-400 text-xs">
                            Tiada rekod bayaran dijumpai untuk kriteria tapis ini. Sila buat pilihan lain di atas.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ==================== 8. BULK NOTIFICATION SEND VIEW ==================== */}
          {activeTab === "notifikasi" && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Form to send */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm col-span-1 md:col-span-2 space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight">Hantar Notifikasi Peringatan</h3>
                    <p className="text-[11px] text-gray-400">Hantar mesej susulan secara pukal (simulasi) kepada ibu bapa pelajar</p>
                  </div>

                  <form onSubmit={handleSendNotification} className="space-y-4 text-xs">
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          PILIH SALURAN
                        </label>
                        <select
                          value={notifJenis}
                          onChange={(e) => setNotifJenis(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden font-bold"
                        >
                          <option value="WhatsApp">📱 WhatsApp Gateway (No. Sekolah: 011-58802490)</option>
                          <option value="SMS">💬 SMS Pukal</option>
                          <option value="Email">📧 Emel Sekolah</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          SASARAN PENERIMA
                        </label>
                        <select
                          value={notifPenerima}
                          onChange={(e) => setNotifPenerima(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 focus:outline-hidden font-bold"
                        >
                          <option value="Semua Ibu Bapa">👥 Semua Ibu Bapa</option>
                          <option value="Mengikut kelas">🏫 Mengikut Kelas Spesifik</option>
                          <option value="Pelajar belum bayar">⚠️ Pelajar Belum Bayar Sahaja</option>
                          <option value="Individu (Pilih Pelajar)">👤 Individu (Mengikut Nama & Tunggakan)</option>
                        </select>
                      </div>
                    </div>

                    {notifPenerima === "Mengikut kelas" && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                          Nama Kelas Spesifik
                        </label>
                        <select
                          required
                          value={notifKelasSelect}
                          onChange={(e) => setNotifKelasSelect(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                        >
                          <option value="">-- Pilih Kelas --</option>
                          {ALL_CLASSES.map(cls => (
                            <option key={cls} value={cls}>{cls}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {notifPenerima === "Individu (Pilih Pelajar)" && (
                      <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-150">
                        <div className="font-bold text-slate-700 text-xs uppercase mb-1">Carian & Pilih Pelajar</div>
                        
                        <div className="relative">
                          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Taip nama pelajar untuk tapis senarai di bawah..."
                            value={notifSearchQuery}
                            onChange={(e) => setNotifSearchQuery(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:ring-1 focus:ring-indigo-500 text-gray-700"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            PILIH PELAJAR
                          </label>
                          <select
                            required
                            value={notifStudentId}
                            onChange={(e) => {
                              const sId = e.target.value;
                              setNotifStudentId(sId);
                              
                              // Automatically generate a template for this student
                              const selected = students.find(s => s.id === sId);
                              if (selected) {
                                const unpaid = payments.filter(p => p.studentId === selected.id && p.status !== "Sudah Bayar");
                                const totalOwed = unpaid.reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
                                const unpaidDetails = unpaid
                                  .map(p => {
                                    const effAmt = getEffectivePaymentAmount(p, students);
                                    return `${p.feeNama} (RM ${effAmt.toFixed(2)}${effAmt === 0 && p.jumlah > 0 ? " - Kongsi Keluarga" : ""})`;
                                  })
                                  .join(", ");
                                
                                const msg = `Assalamualaikum tuan/puan ${selected.namaPenjaga}, ini adalah peringatan yuran daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong bagi anak anda ${selected.nama}. Beliau mempunyai tunggakan yuran berjumlah RM ${totalOwed.toFixed(2)} [${unpaidDetails || "Tiada rekod yuran tertunggak"}]. Sila jelaskan yuran tersebut secepat mungkin melalui portal sekolah atau hubungi talian sekolah 011-58802490. Terima kasih.`;
                                setNotifMesej(msg);
                              }
                            }}
                            className="w-full bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                          >
                            <option value="">-- Pilih Pelajar --</option>
                            {students
                              .filter(s => s.nama.toLowerCase().includes(notifSearchQuery.toLowerCase()) || s.namaPenjaga.toLowerCase().includes(notifSearchQuery.toLowerCase()))
                              .map(s => {
                                const unpaid = payments.filter(p => {
                             if (p.studentId !== s.id) return false;
                             if (p.status === "Sudah Bayar") return false;
                             const regYear = parseInt(s.tahunDaftar || "2025");
                             const payYear = parseInt(p.tahunBelajar || "2026");
                             return payYear >= regYear;
                           });
                                const totalOwed = unpaid.reduce((sum, p) => sum + p.jumlah, 0);
                                return (
                                  <option key={s.id} value={s.id}>
                                    {s.nama} ({s.kelas}) - Tunggakan: RM {totalOwed.toFixed(2)}
                                  </option>
                                );
                              })
                            }
                          </select>
                        </div>

                        {/* Selected Student Details Panel */}
                        {(() => {
                          const selected = students.find(s => s.id === notifStudentId);
                          if (!selected) return null;
                          const unpaid = payments.filter(p => p.studentId === selected.id && p.status !== "Sudah Bayar");
                          const totalOwed = unpaid.reduce((sum, p) => sum + p.jumlah, 0);
                          return (
                            <div className="bg-white p-3 rounded-lg border border-slate-200 space-y-2 mt-2">
                              <div className="flex justify-between border-b border-slate-100 pb-1.5">
                                <span className="font-extrabold text-slate-800">Butiran Tunggakan Pelajar</span>
                                <span className="text-[10px] text-gray-400 font-mono">ID: {selected.id}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-[11px]">
                                <div>
                                  <span className="text-gray-400 block">Nama Pelajar:</span>
                                  <strong className="text-slate-700 uppercase">{selected.nama} ({selected.tingkatan} {selected.kelas})</strong>
                                </div>
                                <div>
                                  <span className="text-gray-400 block">Nama Penjaga:</span>
                                  <strong className="text-slate-700 uppercase">{selected.namaPenjaga}</strong>
                                </div>
                                <div>
                                  <span className="text-gray-400 block">No. Telefon:</span>
                                  <strong className="text-slate-700 font-mono">{selected.noTelPenjaga}</strong>
                                </div>
                                <div>
                                  <span className="text-gray-400 block">Jumlah Tunggakan:</span>
                                  <strong className="text-rose-600 font-mono text-xs">RM {totalOwed.toFixed(2)}</strong>
                                </div>
                              </div>
                              {unpaid.length > 0 && (
                                <div className="pt-1 border-t border-slate-50">
                                  <span className="text-gray-400 text-[10px] block mb-1">Senarai Yuran Belum Dibayar:</span>
                                  <div className="space-y-1 max-h-24 overflow-y-auto">
                                    {unpaid.map(p => (
                                      <div key={p.id} className="flex justify-between text-[10px] bg-slate-50 px-2 py-1 rounded">
                                        <span className="text-gray-600">{p.feeNama} (Sesi {p.tahunBelajar})</span>
                                        <strong className="text-rose-600 font-mono">RM {p.jumlah.toFixed(2)}</strong>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const unpaidDetails = unpaid.map(p => `${p.feeNama} (RM ${p.jumlah.toFixed(2)})`).join(", ");
                                  const msg = `Assalamualaikum tuan/puan ${selected.namaPenjaga}, ini adalah peringatan yuran daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong bagi anak anda ${selected.nama}. Beliau mempunyai tunggakan yuran berjumlah RM ${totalOwed.toFixed(2)} [${unpaidDetails || "Tiada rekod yuran tertunggak"}]. Sila jelaskan yuran tersebut secepat mungkin melalui portal sekolah atau hubungi talian sekolah 011-58802490. Terima kasih.`;
                                  setNotifMesej(msg);
                                }}
                                className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-1 rounded hover:bg-indigo-100 transition-colors w-full text-center block mt-1 cursor-pointer"
                              >
                                Re-Generate / Tetapkan Semula Mesej Tunggakan Pelajar Ini
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          KANDUNGAN MESEJ NOTIFIKASI
                        </label>
                        <button
                          type="button"
                          onClick={() => setNotifMesej(`Assalamualaikum & Salam Sejahtera. Peringatan mesra daripada PIBG ${settings.namaSekolah}. Mohon ibu/bapa menyemak dan menjelaskan baki yuran persekolahan anak di portal PIBG kami secepat mungkin. Terima kasih.`)}
                          className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Gunakan Templat Lalai
                        </button>
                      </div>
                      
                      <textarea
                        required
                        rows={6}
                        placeholder="Tulis mesej peringatan di sini..."
                        value={notifMesej}
                        onChange={(e) => setNotifMesej(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-gray-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-semibold"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex justify-center items-center gap-2 uppercase tracking-wide"
                    >
                      <Send className="w-4 h-4" />
                      {notifPenerima === "Individu (Pilih Pelajar)" ? "HANTAR & BUKA WHATSAPP INDIVIDU" : "HANTAR NOTIFIKASI PUKAL SEKARANG"}
                    </button>

                  </form>
                </div>

                {/* History list */}
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight">Log Penghantaran</h3>
                    <p className="text-[11px] text-gray-400">Rekod notifikasi yang telah dilepaskan sebelum ini</p>
                  </div>

                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {notifications.map(n => (
                      <div key={n.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs shadow-2xs">
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-indigo-600 font-mono text-[9px] uppercase border border-indigo-150 bg-indigo-50 px-1 py-0.2 rounded">
                            {n.jenis}
                          </span>
                          <span className="text-[9px] text-gray-400 font-mono font-bold">{n.tarikh}</span>
                        </div>
                        <p className="text-gray-500"><strong className="text-slate-800">Penerima:</strong> {n.penerima}</p>
                        <p className="text-[11px] text-gray-700 italic line-clamp-2 leading-relaxed" title={n.mesej}>
                          &quot;{n.mesej}&quot;
                        </p>
                        <div className="text-right text-[10px]">
                          <span className="text-emerald-600 font-extrabold uppercase flex items-center justify-end gap-0.5">
                            <Check className="w-3 h-3" /> {n.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ==================== 8B. GOOGLE SHEETS SYNC VIEW ==================== */}
          {activeTab === "google-sheets" && (
            <GoogleSheetsSync
              students={students}
              teachers={teachers}
              parents={parents}
              fees={fees}
              payments={payments}
              transactions={transactions}
              invoices={invoices}
              vouchers={vouchers}
              onRefreshData={loadDatabase}
            />
          )}

          {/* ==================== 9. SYSTEM SETTINGS VIEW ==================== */}
          {activeTab === "tetapan" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-2xl mx-auto space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight">Tetapan Sistem Sekolah & PIBG</h3>
                <p className="text-[11px] text-gray-400">Kemaskini logo, nama, alamat, telefon dan teks footer pada resit dan cetakan portal</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
                
                {/* Visual Branding Section */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 space-y-4">
                  <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    Kemaskini Identiti & Jenama Portal (Logo & Latar Belakang)
                  </h4>
                  <p className="text-[10px] text-gray-500 leading-relaxed">
                    Kemaskini logo-logo dan latar belakang yang dipaparkan pada skrin utama log masuk portal e-PIBG. Fail imej boleh dimuat naik atau menggunakan pautan URL luar.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 1. LOGO SEKOLAH (UTAMA - KIRI) */}
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                        LOGO UTAMA SEKOLAH (KIRI SKRIN)
                      </label>
                      <div className="flex border-b border-slate-200 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setLogoSourceType("upload")}
                          className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                            logoSourceType === "upload" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                          }`}
                        >
                          Muat Naik
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoSourceType("url")}
                          className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                            logoSourceType === "url" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                          }`}
                        >
                          Pautan URL
                        </button>
                      </div>

                      {logoSourceType === "upload" ? (
                        <input
                          type="file"
                          accept="image/*"
                          className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              handleLogoUpload(e.target.files[0]);
                            }
                          }}
                        />
                      ) : (
                        <input
                          type="text"
                          value={localSettings.logoSekolah || ""}
                          onChange={(e) => setLocalSettings({ ...localSettings, logoSekolah: e.target.value })}
                          placeholder="cth: https://..."
                          className="w-full text-[11px] p-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-hidden"
                        />
                      )}

                      {localSettings.logoSekolah ? (
                        <div className="flex items-center gap-2.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <img
                            src={localSettings.logoSekolah}
                            alt="Logo Utama"
                            className="w-10 h-10 object-contain rounded bg-white border"
                            onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=40&h=40" }}
                          />
                          <div className="flex-1 min-w-0 text-[9px]">
                            <p className="font-bold text-slate-700 truncate">Logo Utama Semasa</p>
                            <button
                              type="button"
                              onClick={() => setLocalSettings({ ...localSettings, logoSekolah: "" })}
                              className="text-red-600 hover:text-red-700 font-bold"
                            >
                              Padam / Guna Lalai (SVG)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[9px] text-slate-400 italic">Menggunakan rekaan logo SVG asal SMUMDMG.</p>
                      )}
                    </div>

                    {/* 2. LOGO SAMPINGAN (KANAN SKRIN) */}
                    <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                        LOGO SAMPINGAN / MUIP (KANAN SKRIN)
                      </label>
                      <div className="flex border-b border-slate-200 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setLogoSampinganSourceType("upload")}
                          className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                            logoSampinganSourceType === "upload" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                          }`}
                        >
                          Muat Naik
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoSampinganSourceType("url")}
                          className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                            logoSampinganSourceType === "url" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                          }`}
                        >
                          Pautan URL
                        </button>
                      </div>

                      {logoSampinganSourceType === "upload" ? (
                        <input
                          type="file"
                          accept="image/*"
                          className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              handleLogoSampinganUpload(e.target.files[0]);
                            }
                          }}
                        />
                      ) : (
                        <input
                          type="text"
                          value={localSettings.logoSampingan || ""}
                          onChange={(e) => setLocalSettings({ ...localSettings, logoSampingan: e.target.value })}
                          placeholder="cth: https://..."
                          className="w-full text-[11px] p-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-hidden"
                        />
                      )}

                      {localSettings.logoSampingan ? (
                        <div className="flex items-center gap-2.5 bg-slate-50 p-2 rounded-lg border border-slate-100">
                          <img
                            src={localSettings.logoSampingan}
                            alt="Logo Sampingan"
                            className="w-10 h-10 object-contain rounded bg-white border"
                            onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=40&h=40" }}
                          />
                          <div className="flex-1 min-w-0 text-[9px]">
                            <p className="font-bold text-slate-700 truncate">Logo Sampingan Semasa</p>
                            <button
                              type="button"
                              onClick={() => setLocalSettings({ ...localSettings, logoSampingan: "" })}
                              className="text-red-600 hover:text-red-700 font-bold"
                            >
                              Padam / Guna Lalai (SVG)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[9px] text-slate-400 italic">Menggunakan rekaan logo SVG asal MUIP.</p>
                      )}
                    </div>
                  </div>

                  {/* 3. BACKGROUND PORTAL LOG IN */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                    <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider">
                      GAMBAR LATAR BELAKANG SKRIN UTAMA (LOGIN)
                    </label>
                    <div className="flex border-b border-slate-200 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setBgSourceType("upload")}
                        className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                          bgSourceType === "upload" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                        }`}
                      >
                        Muat Naik Fail Latar Belakang
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgSourceType("url")}
                        className={`flex-1 py-1 px-2 font-medium border-b-2 transition-all ${
                          bgSourceType === "url" ? "border-indigo-600 text-indigo-600 font-bold" : "border-transparent text-slate-500"
                        }`}
                      >
                        Pautan URL Latar Belakang
                      </button>
                    </div>

                    {bgSourceType === "upload" ? (
                      <input
                        type="file"
                        accept="image/*"
                        className="w-full text-[10px] text-slate-500 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleBgUpload(e.target.files[0]);
                          }
                        }}
                      />
                    ) : (
                      <input
                        type="text"
                        value={localSettings.backgroundImage || ""}
                        onChange={(e) => setLocalSettings({ ...localSettings, backgroundImage: e.target.value })}
                        placeholder="Masukkan URL gambar latar belakang (cth: https://...)"
                        className="w-full text-[11px] p-2 bg-slate-50 border border-slate-200 rounded-md focus:outline-hidden"
                      />
                    )}

                    {localSettings.backgroundImage ? (
                      <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <img
                          src={localSettings.backgroundImage}
                          alt="Latar Belakang"
                          className="w-24 h-12 object-cover rounded bg-white border"
                          onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=100&h=50" }}
                        />
                        <div className="flex-1 min-w-0 text-[9px]">
                          <p className="font-bold text-slate-700 truncate font-mono">Latar Belakang Semasa</p>
                          <button
                            type="button"
                            onClick={() => setLocalSettings({ ...localSettings, backgroundImage: "" })}
                            className="text-red-600 hover:text-red-700 font-bold block mt-1"
                          >
                            Padam / Guna Lalai (Unsplash)
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[9px] text-slate-400 italic">Menggunakan gambar latar belakang Lalai (Pendidikan / Sekolah).</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      NAMA PENUH SEKOLAH
                    </label>
                    <input
                      type="text"
                      required
                      value={localSettings.namaSekolah}
                      onChange={(e) => setLocalSettings({ ...localSettings, namaSekolah: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      NAMA PENYELARAS PIBG
                    </label>
                    <input
                      type="text"
                      required
                      value={localSettings.namaPIBG}
                      onChange={(e) => setLocalSettings({ ...localSettings, namaPIBG: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    ALAMAT SEKOLAH
                  </label>
                  <input
                    type="text"
                    required
                    value={localSettings.alamat}
                    onChange={(e) => setLocalSettings({ ...localSettings, alamat: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      NO. TELEFON PEJABAT
                    </label>
                    <input
                      type="text"
                      required
                      value={localSettings.noTelefon}
                      onChange={(e) => setLocalSettings({ ...localSettings, noTelefon: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      TEKS FOOTER RESIT
                    </label>
                    <input
                      type="text"
                      required
                      value={localSettings.footerText}
                      onChange={(e) => setLocalSettings({ ...localSettings, footerText: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                    />
                  </div>
                </div>

                {/* Admin Password Change Section */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 space-y-4">
                  <div>
                    <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-500" />
                      Tukar Kata Laluan Admin
                    </h4>
                    <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">
                      Lakukan pertukaran kata laluan log masuk untuk akaun pentadbir (admin). Tinggalkan kosong jika anda tidak mahu menukarnya.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Kata Laluan Admin Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showAdminPassword ? "text" : "password"}
                          value={adminPasswordInput}
                          onChange={(e) => setAdminPasswordInput(e.target.value)}
                          placeholder="Masukkan kata laluan baru..."
                          className="w-full text-xs p-2.5 pr-10 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPassword(!showAdminPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                        >
                          {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Sahkan Kata Laluan Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showAdminPassword ? "text" : "password"}
                          value={adminPasswordConfirmInput}
                          onChange={(e) => setAdminPasswordConfirmInput(e.target.value)}
                          placeholder="Sahkan kata laluan baru..."
                          className="w-full text-xs p-2.5 pr-10 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPassword(!showAdminPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                        >
                          {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Security & Audit Section */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/60 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider">Kunci Pemadaman Rekod (Audit Keselamatan)</h4>
                      <p className="text-[10px] text-gray-500 mt-0.5 leading-relaxed">
                        Apabila aktif, admin disekat daripada memadam sebarang rekod (pelajar, guru, transaksi, invois, dll) untuk mengelakkan manipulasi atau kehilangan data audit kewangan. Nyahaktifkan kunci ini jika anda benar-benar perlu memadam rekod secara manual.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={localSettings.lockDeletion ?? true}
                        onChange={(e) => setLocalSettings({ ...localSettings, lockDeletion: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm("Set semula pangkalan data sistem pibg ke tetapan asal (seed data)? Semua rekod baru akan dibuang.")) {
                        const res = await fetch("/api/db/reset", { method: "POST" });
                        const data = await res.json();
                        if (data.success) {
                          alert("Pangkalan data sistem berjaya di-reset ke data asal!");
                          window.location.reload();
                        }
                      }
                    }}
                    className="px-4 py-2 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-xl font-bold cursor-pointer"
                  >
                    Set Semula Pangkalan Data
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-all cursor-pointer"
                  >
                    Simpan Tetapan Sistem
                  </button>
                </div>

              </form>
            </div>
          )}

          {/* ==================== 10. CHANGE PASSWORD VIEW ==================== */}
          {activeTab === "tukar-password" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-500" />
                  Tukar Kata Laluan Admin
                </h3>
                <p className="text-[11px] text-gray-400">Kemaskini kata laluan keselamatan untuk akaun Pentadbir (Admin).</p>
              </div>

              <form onSubmit={handleAdminChangePassword} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Kata Laluan Semasa
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminCurrentPassword ? "text" : "password"}
                      required
                      value={adminCurrentPassword}
                      onChange={(e) => setAdminCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata laluan semasa..."
                      className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminCurrentPassword(!showAdminCurrentPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showAdminCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Kata Laluan Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminNewPassword ? "text" : "password"}
                      required
                      value={adminNewPassword}
                      onChange={(e) => setAdminNewPassword(e.target.value)}
                      placeholder="Masukkan kata laluan baru..."
                      className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminNewPassword(!showAdminNewPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showAdminNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Sahkan Kata Laluan Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showAdminConfirmPassword ? "text" : "password"}
                      required
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder="Masukkan semula kata laluan baru..."
                      className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminConfirmPassword(!showAdminConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showAdminConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Simpan Kata Laluan Baru
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==================== 11. TUNGGAKAN SESI LEPAS (2025+) ==================== */}
          {activeTab === "tunggakan" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-rose-500" />
                    Kesan & Semak Tunggakan Pelajar Berdaftar Tahun Sebelum
                  </h2>
                  <p className="text-xs text-gray-400">
                    Senarai nama murid yang berdaftar pada tahun/sesi sebelum ini. Gunakan senarai ini untuk mengesan (trace) tunggakan yuran atau menyemak rekod bayaran sesi lepas.
                  </p>
                </div>

                <button
                  onClick={() => setShowImportTunggakanModal(true)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer shrink-0"
                >
                  <Upload className="w-4 h-4" /> Import Tunggakan Sesi Lepas
                </button>
              </div>

              {/* Stats Overview */}
              {(() => {
                // Calculate stats based on students who registered before their current learning session year, including all registered in 2025 and session 2025
                const qualifiedStudents = students.filter(s => {
                  const startYear = parseInt(s.tahunDaftar || "2025");
                  const currentYear = parseInt(s.tahunBelajar || "2026");
                  return startYear < currentYear || (s.tahunDaftar === "2025" && s.tahunBelajar === "2025");
                });

                let totalOutstandingAmount = 0;
                let studentsWithArrearsCount = 0;
                let totalUnpaidFeesCount = 0;

                const studentsWithArrears = qualifiedStudents.map(s => {
                  const currentYear = parseInt(s.tahunBelajar || "2026");
                  const unpaidPreviousPayments = payments.filter(p => {
                    const isPrevious = s.tahunBelajar === "2025" 
                      ? parseInt(p.tahunBelajar || "2025") <= 2025 
                      : parseInt(p.tahunBelajar || "2026") < currentYear;
                    return p.studentId === s.id && 
                      p.status !== "Sudah Bayar" && 
                      isPrevious;
                  });

                  const totalOwed = unpaidPreviousPayments.reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
                  if (totalOwed > 0) {
                    studentsWithArrearsCount++;
                    const activeUnpaidCount = unpaidPreviousPayments.filter(p => getEffectivePaymentAmount(p, students) > 0).length;
                    totalUnpaidFeesCount += activeUnpaidCount;
                    totalOutstandingAmount += totalOwed;
                  }

                  return {
                    student: s,
                    unpaidPayments: unpaidPreviousPayments,
                    totalOwed: totalOwed,
                    status: totalOwed > 0 ? "Ada Tunggakan" : "Selesai"
                  };
                });

                return (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center gap-4">
                        <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
                          <Users className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Murid Memiliki Tunggakan</span>
                          <strong className="text-2xl font-black text-rose-600 block leading-none mt-1">{studentsWithArrearsCount} <span className="text-xs text-gray-400 font-normal">orang</span></strong>
                          <span className="text-[10px] text-gray-400 block mt-1">Daripada {qualifiedStudents.length} murid berdaftar tahun sebelum</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center gap-4">
                        <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
                          <AlertCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Rekod Yuran Tertunggak</span>
                          <strong className="text-2xl font-black text-amber-600 block leading-none mt-1">{totalUnpaidFeesCount} <span className="text-xs text-gray-400 font-normal">rekod</span></strong>
                          <span className="text-[10px] text-gray-400 block mt-1">Bilangan yuran belum berbayar sesi lepas</span>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-3xs flex items-center gap-4">
                        <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                          <Banknote className="w-6 h-6" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Jumlah Tunggakan Sesi Lepas</span>
                          <strong className="text-2xl font-black text-indigo-700 block leading-none mt-1">RM {totalOutstandingAmount.toFixed(2)}</strong>
                          <span className="text-[10px] text-gray-400 block mt-1">Jumlah kutipan yuran tertinggal</span>
                        </div>
                      </div>
                    </div>

                    {/* Filter and Table */}
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-3xs overflow-hidden">
                      <div className="p-4 border-b border-slate-150 bg-slate-50/50 flex flex-col md:flex-row gap-3 items-center justify-between">
                        <div className="relative w-full md:w-72">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Carian nama murid atau penjaga..."
                            value={tunggakanSearch}
                            onChange={(e) => setTunggakanSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold focus:outline-hidden focus:border-indigo-500 text-gray-700"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2 w-full md:w-auto">
                          <select
                            value={tunggakanStatusFilter}
                            onChange={(e) => setTunggakanStatusFilter(e.target.value as any)}
                            className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                          >
                            <option value="Semua">Semua Status</option>
                            <option value="Ada Tunggakan">Ada Tunggakan</option>
                            <option value="Selesai">Selesai (Tiada Tunggakan)</option>
                          </select>

                          <select
                            value={tunggakanTingkatanFilter}
                            onChange={(e) => setTunggakanTingkatanFilter(e.target.value)}
                            className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                          >
                            <option value="Semua">Semua Tingkatan</option>
                            <option value="1">Tingkatan 1</option>
                            <option value="2">Tingkatan 2</option>
                            <option value="3">Tingkatan 3</option>
                            <option value="4">Tingkatan 4</option>
                            <option value="5">Tingkatan 5</option>
                          </select>

                          <select
                            value={tunggakanKelasFilter}
                            onChange={(e) => setTunggakanKelasFilter(e.target.value)}
                            className="bg-white border border-slate-200 text-xs px-3 py-2 rounded-lg text-gray-700 font-bold"
                          >
                            <option value="Semua">Semua Kelas</option>
                            {ALL_CLASSES.map(cls => (
                              <option key={cls} value={cls}>{cls}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                              <th className="p-4">Nama Pelajar & Sesi</th>
                              <th className="p-4">Tahun Daftar</th>
                              <th className="p-4">Butiran Yuran Sesi Lepas</th>
                              <th className="p-4">Penjaga & No. Tel</th>
                              <th className="p-4 text-right">Tunggakan (RM)</th>
                              <th className="p-4 text-center">Tindakan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-150">
                            {(() => {
                              const filteredList = studentsWithArrears.filter(item => {
                                if (!item) return false;
                                const matchesSearch = item.student.nama.toLowerCase().includes(tunggakanSearch.toLowerCase()) || 
                                  item.student.namaPenjaga.toLowerCase().includes(tunggakanSearch.toLowerCase());
                                const matchesTingkatan = tunggakanTingkatanFilter === "Semua" || item.student.tingkatan === tunggakanTingkatanFilter;
                                const matchesKelas = tunggakanKelasFilter === "Semua" || item.student.kelas === tunggakanKelasFilter;
                                const matchesStatus = tunggakanStatusFilter === "Semua" || item.status === tunggakanStatusFilter;
                                return matchesSearch && matchesTingkatan && matchesKelas && matchesStatus;
                              });

                              if (filteredList.length === 0) {
                                return (
                                  <tr>
                                    <td colSpan={6} className="p-8 text-center text-gray-400 font-bold">
                                      Tiada rekod pelajar berdaftar tahun sebelum ditemui untuk kriteria carian anda.
                                    </td>
                                  </tr>
                                );
                              }

                              return filteredList.map(item => {
                                if (!item) return null;
                                const { student, unpaidPayments, totalOwed } = item;
                                return (
                                  <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="p-4">
                                      <div className="flex items-center gap-3">
                                        {student.foto ? (
                                          <img 
                                            src={student.foto} 
                                            alt={student.nama} 
                                            referrerPolicy="no-referrer"
                                            className="w-10 h-10 rounded-full object-cover border border-slate-200"
                                          />
                                        ) : (
                                          <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 font-extrabold text-[11px] font-mono">
                                            {student.nama ? student.nama.split(" ").filter(Boolean).slice(0, 2).map(n => n[0]).join("") : "PL"}
                                          </div>
                                        )}
                                        <div>
                                          <span className="font-extrabold text-slate-900 uppercase block">{student.nama}</span>
                                          <span className="text-[10px] text-indigo-600 font-bold block">
                                            Ting. {student.tingkatan} {student.kelas} | Semasa: Sesi {student.tahunBelajar || "2026"}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="p-4">
                                      <span className="font-extrabold text-gray-700 font-mono bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-[10px]">
                                        {student.tahunDaftar || "2025"}
                                      </span>
                                    </td>
                                    <td className="p-4 max-w-xs space-y-1">
                                      {unpaidPayments.length > 0 ? (
                                        unpaidPayments.map(p => {
                                          const effAmt = getEffectivePaymentAmount(p, students);
                                          return (
                                            <div key={p.id} className="flex items-center justify-between bg-amber-50 border border-amber-100 p-1.5 rounded text-[10px] font-semibold text-amber-800">
                                              <span>Sesi {p.tahunBelajar}: {p.feeNama} {effAmt === 0 && p.jumlah > 0 ? "(Kongsi Keluarga)" : ""}</span>
                                              <span className="font-bold text-rose-600">RM {effAmt.toFixed(2)}</span>
                                            </div>
                                          );
                                        })
                                      ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold">
                                          ✓ Selesai Sesi Lepas
                                        </span>
                                      )}
                                    </td>
                                    <td className="p-4">
                                      <span className="font-bold block text-gray-800 uppercase">{student.namaPenjaga}</span>
                                      <span className="font-mono text-gray-500 font-semibold">{student.noTelPenjaga}</span>
                                    </td>
                                    <td className={`p-4 text-right font-black font-mono text-xs ${totalOwed > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                                      RM {totalOwed.toFixed(2)}
                                    </td>
                                    <td className="p-4 text-center">
                                      <div className="flex items-center justify-center gap-2">
                                        {totalOwed > 0 ? (
                                          <>
                                            <a
                                              href={`https://wa.me/${formatWhatsAppPhone(student.noTelPenjaga)}?text=${encodeURIComponent(
                                                `Assalamualaikum dan salam sejahtera tuan/puan ${student.namaPenjaga}, ini adalah peringatan rasmi daripada Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong (No. Tel Sekolah: 011-58802490) mengenai yuran pembelajaran anak anda (${student.nama}) bagi sesi lepas yang mempunyai tunggakan sebanyak RM ${totalOwed.toFixed(2)}. Sila jelaskan yuran tersebut secepat mungkin. Terima kasih.`
                                              )}`}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-bold rounded-lg transition-colors flex items-center gap-1.5 text-[10px]"
                                              title="WhatsApp Peringatan (No Sekolah: 011-58802490)"
                                            >
                                              <Send className="w-3.5 h-3.5" />
                                              WhatsApp Remind
                                            </a>

                                            <button
                                              onClick={async () => {
                                                if (confirm(`Adakah anda mahu menghantar notifikasi amaran tunggakan sesi lepas secara automatik ke akaun portal penjaga ${student.namaPenjaga}?`)) {
                                                  try {
                                                    const res = await fetch("/api/notifications", {
                                                      method: "POST",
                                                      headers: { "Content-Type": "application/json" },
                                                      body: JSON.stringify({
                                                        jenis: "Sistem",
                                                        penerima: "Ibu Bapa Spesifik",
                                                        mesej: `PERINGATAN TUNGGAKAN: Sila jelaskan tunggakan yuran sesi lepas berjumlah RM ${totalOwed.toFixed(2)} bagi murid ${student.nama} dengan segera. Terima kasih.`
                                                      })
                                                    });
                                                    const data = await res.json();
                                                    if (data.success) {
                                                      alert("Notifikasi amaran tunggakan berjaya dihantar ke portal penjaga!");
                                                      loadDatabase();
                                                    }
                                                  } catch (err) {
                                                    alert("Gagal menghantar notifikasi.");
                                                  }
                                                }
                                              }}
                                              className="px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-bold rounded-lg transition-colors flex items-center gap-1.5 text-[10px]"
                                              title="Hantar Notifikasi Portal"
                                            >
                                              <AlertCircle className="w-3.5 h-3.5" />
                                              Hantar Portal Alert
                                            </button>
                                          </>
                                        ) : (
                                          <span className="text-emerald-600 font-extrabold flex items-center gap-1 text-[11px] bg-emerald-50 border border-emerald-100 px-2 py-1 rounded">
                                            <Check className="w-3.5 h-3.5" /> Lunas
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              });
                            })()}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

        </main>

      </div>

      {/* ==================== MODALS POPUP INTERFACES ==================== */}
      
      {/* 1. Student CRUD Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveStudent} className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>{currentStudent.id ? "Kemaskini Rekod Pelajar" : "Pendaftaran Pelajar Baru"}</span>
              <button type="button" onClick={() => setShowStudentModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 text-xs text-gray-800 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Left Column: Photo Upload */}
                <div className="flex flex-col items-center space-y-3 border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 md:pr-6">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center w-full">Foto Profil</span>
                  
                  <div className="relative group w-32 h-32 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-50 flex items-center justify-center shadow-xs">
                    {currentStudent.foto ? (
                      <img 
                        src={currentStudent.foto} 
                        alt="Preview" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-2 text-slate-400">
                        <Image className="w-10 h-10 mx-auto mb-1 text-slate-350" />
                        <span className="text-[9px] block font-bold text-gray-400">Tiada Foto</span>
                      </div>
                    )}
                    
                    <label className="absolute inset-0 bg-black/50 hover:bg-black/70 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <Upload className="w-5 h-5 mb-1" />
                      <span className="text-[9px] font-bold uppercase text-center px-1">Muat Naik</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleStudentPhotoChange} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                  
                  {currentStudent.foto && (
                    <button
                      type="button"
                      onClick={() => setCurrentStudent(prev => ({ ...prev, foto: "" }))}
                      className="px-2.5 py-1 text-[9px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-md transition-colors cursor-pointer"
                    >
                      Padam Foto
                    </button>
                  )}
                  
                  <div className="text-center text-[10px] text-gray-400 leading-relaxed pt-2">
                    Format: JPG, PNG.<br />Maksimum 2MB.
                  </div>
                </div>

                {/* Right Column: Fields */}
                <div className="md:col-span-2 space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Penuh Pelajar</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: MUHAMMAD HAZIM BIN ROSLAN"
                      value={currentStudent.nama || ""}
                      onChange={(e) => setCurrentStudent({ ...currentStudent, nama: e.target.value.toUpperCase() })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:bg-white text-gray-800 font-bold uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Kad Pengenalan</label>
                      <input
                        type="text"
                        required
                        placeholder="120804-06-1188"
                        value={currentStudent.noKP || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, noKP: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Pendaftaran Sekolah (Siri)</label>
                      <input
                        type="text"
                        placeholder="Contoh: SMUM-10294"
                        value={currentStudent.noPendaftaran || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, noPendaftaran: e.target.value.toUpperCase() })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold uppercase text-indigo-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tingkatan</label>
                      <select
                        required
                        value={currentStudent.tingkatan || ""}
                        onChange={(e) => {
                          const ting = e.target.value;
                          const nextStudent = { ...currentStudent, tingkatan: ting };
                          if (ting === "1") {
                            // Sync tahunBelajar and tahunDaftar for Tingkatan 1
                            if (nextStudent.tahunDaftar) {
                              nextStudent.tahunBelajar = nextStudent.tahunDaftar;
                            } else if (nextStudent.tahunBelajar) {
                              nextStudent.tahunDaftar = nextStudent.tahunBelajar;
                            } else {
                              nextStudent.tahunBelajar = "2026";
                              nextStudent.tahunDaftar = "2026";
                            }
                          }
                          setCurrentStudent(nextStudent);
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      >
                        <option value="">-- Pilih --</option>
                        <option value="1">Tingkatan 1</option>
                        <option value="2">Tingkatan 2</option>
                        <option value="3">Tingkatan 3</option>
                        <option value="4">Tingkatan 4</option>
                        <option value="5">Tingkatan 5</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Kelas</label>
                      <select
                        required
                        value={currentStudent.kelas || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, kelas: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      >
                        <option value="">-- Pilih Kelas --</option>
                        {ALL_CLASSES.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tahun Belajar / Sesi</label>
                      <select
                        required
                        value={currentStudent.tahunBelajar || "2026"}
                        onChange={(e) => {
                          const yr = e.target.value;
                          const nextStudent = { ...currentStudent, tahunBelajar: yr };
                          if (nextStudent.tingkatan === "1") {
                            nextStudent.tahunDaftar = yr;
                          }
                          setCurrentStudent(nextStudent);
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      >
                        {YEARS_LIST.map(yr => (
                          <option key={yr} value={yr}>Sesi {yr}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tahun Daftar Sekolah</label>
                      <select
                        required
                        value={currentStudent.tahunDaftar || "2025"}
                        onChange={(e) => {
                          const yr = e.target.value;
                          const nextStudent = { ...currentStudent, tahunDaftar: yr };
                          if (nextStudent.tingkatan === "1") {
                            nextStudent.tahunBelajar = yr;
                          }
                          setCurrentStudent(nextStudent);
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-indigo-200 rounded-lg text-gray-800 font-bold"
                      >
                        {YEARS_LIST.map(yr => (
                          <option key={yr} value={yr}>{yr}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tarikh Lahir</label>
                      <input
                        type="date"
                        value={currentStudent.tarikhLahir || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, tarikhLahir: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Jantina</label>
                      <select
                        value={currentStudent.jantina || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, jantina: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      >
                        <option value="">-- Pilih --</option>
                        <option value="Lelaki">Lelaki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status Pelajar</label>
                      <select
                        required
                        value={currentStudent.status || "Aktif"}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, status: e.target.value as any })}
                        className="w-full p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-950 font-bold"
                      >
                        <option value="Aktif">Aktif</option>
                        <option value="Berhenti">Berhenti</option>
                        <option value="Berpindah">Berpindah</option>
                        <option value="Lain-lain">Lain-lain</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Ibu Bapa / Penjaga</label>
                      <input
                        type="text"
                        required
                        placeholder="Contoh: ROSLAN BIN AHMAD"
                        value={currentStudent.namaPenjaga || ""}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          const sibling = students.find(s => s.namaPenjaga && s.namaPenjaga.trim().toUpperCase() === val.trim());
                          if (sibling) {
                            setCurrentStudent({
                              ...currentStudent,
                              namaPenjaga: val,
                              noTelPenjaga: currentStudent.noTelPenjaga || sibling.noTelPenjaga || "",
                              alamat: currentStudent.alamat || sibling.alamat || "",
                              emel: currentStudent.emel || sibling.emel || ""
                            });
                          } else {
                            setCurrentStudent({ ...currentStudent, namaPenjaga: val });
                          }
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Telefon Penjaga</label>
                      <input
                        type="text"
                        required
                        placeholder="013-9458211"
                        value={currentStudent.noTelPenjaga || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, noTelPenjaga: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">E-mel Pelajar (Opsional)</label>
                      <input
                        type="email"
                        placeholder="Contoh: hazim@pibg.my"
                        value={currentStudent.emel || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, emel: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Hobi</label>
                      <input
                        type="text"
                        placeholder="Contoh: Membaca"
                        value={currentStudent.hobi || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, hobi: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cita-cita</label>
                      <input
                        type="text"
                        placeholder="Contoh: Doktor"
                        value={currentStudent.citaCita || ""}
                        onChange={(e) => setCurrentStudent({ ...currentStudent, citaCita: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Alamat Kediaman</label>
                    <input
                      type="text"
                      required
                      placeholder="Alamat penuh Kampung Ganchong Pekan..."
                      value={currentStudent.alamat || ""}
                      onChange={(e) => setCurrentStudent({ ...currentStudent, alamat: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                    />
                  </div>
                </div>

              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowStudentModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* 2. Import Excel/JSON Mock Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-slate-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Import Excel / JSON Murid Secara Pukal</span>
              <button type="button" onClick={() => setShowImportModal(false)} className="text-gray-300 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <p className="text-gray-500 font-semibold leading-relaxed">
                Tampal data teks berformat CSV (dipisahkan koma) atau JSON Array daripada perisian hamparan excel anda di bawah:
              </p>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 font-mono text-[10px] text-gray-600">
                <p className="font-bold text-gray-800 mb-1">Format Susunan Lajur CSV (Lalai):</p>
                <code>Nama Pelajar, No KP, Tingkatan, Kelas, Nama Penjaga, Telefon Penjaga, Alamat</code>
                <p className="mt-1 font-bold text-gray-800">Contoh Baris:</p>
                <code>AHMAD SHAH BIN ALI, 120101-06-0351, 4, Ibnu Sina, ALI BIN ISMAIL, 019-9483321, Pekan Pahang</code>
              </div>

              <textarea
                rows={8}
                required
                placeholder="Tampal senarai murid di sini..."
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
              ></textarea>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowImportModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="button" onClick={handleImportCSV} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Sahkan & Import</button>
            </div>
          </div>
        </div>
      )}

      {/* 2b. Import PDF Modal (AI-Powered) */}
      {showImportPDFModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-rose-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" /> Import Pelajar Menggunakan PDF (AI)
              </span>
              <button type="button" onClick={() => {
                setShowImportPDFModal(false);
                setPdfPreviewStudents([]);
                setPdfFileName("");
              }} className="text-gray-300 hover:text-white font-bold cursor-pointer">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <p className="text-gray-500 font-semibold leading-relaxed">
                Muat naik dokumen PDF senarai murid (contohnya senarai nama kelas, daftar murid, dll). Kepintaran buatan (Gemini AI) akan membaca kandungan dokumen dan menukar maklumat murid tersebut kepada struktur data sistem secara automatik.
              </p>

              {/* Upload Drop Zone / Progress */}
              {isParsingPDF ? (
                <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 flex flex-col items-center justify-center space-y-4">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-600"></div>
                  <div className="text-center">
                    <p className="font-bold text-slate-800">Sedang Menganalisis Fail PDF...</p>
                    <p className="text-gray-400 mt-1">Kecerdasan Buatan (Gemini AI) sedang mengekstrak jadual dan nama pelajar dari fail {pdfFileName}. Sila tunggu seketika.</p>
                  </div>
                </div>
              ) : pdfPreviewStudents.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-rose-50 border border-rose-100 p-3 rounded-xl">
                    <div>
                      <span className="text-xs font-bold text-rose-950 block">Analisis Selesai!</span>
                      <span className="text-[11px] text-rose-800">Berjaya menemui <strong className="font-black">{pdfPreviewStudents.length}</strong> pelajar dalam dokumen <strong className="font-bold">{pdfFileName}</strong>.</span>
                    </div>
                    <button
                      onClick={() => {
                        setPdfPreviewStudents([]);
                        setPdfFileName("");
                      }}
                      className="text-xs text-rose-700 hover:text-rose-900 font-bold underline cursor-pointer"
                    >
                      Batal & Pilih Fail Lain
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                          <th className="p-3">#</th>
                          <th className="p-3">Nama Pelajar</th>
                          <th className="p-3">No KP</th>
                          <th className="p-3">Tingkatan / Kelas</th>
                          <th className="p-3">Nama Penjaga</th>
                          <th className="p-3">No Telefon</th>
                          <th className="p-3">Alamat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans text-[11px]">
                        {pdfPreviewStudents.map((st, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3 font-mono text-gray-400">{idx + 1}</td>
                            <td className="p-3 font-bold text-slate-800 uppercase">{st.nama || "-"}</td>
                            <td className="p-3 font-mono text-slate-600">{st.noKP || "-"}</td>
                            <td className="p-3">
                              {st.tingkatan ? `Tingkatan ${st.tingkatan}` : "-"} {st.kelas ? `(${st.kelas})` : ""}
                            </td>
                            <td className="p-3 uppercase text-slate-600">{st.namaPenjaga || "-"}</td>
                            <td className="p-3 font-mono text-slate-600">{st.noTelPenjaga || "-"}</td>
                            <td className="p-3 truncate max-w-xs text-slate-500" title={st.alamat}>{st.alamat || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div 
                  onClick={() => document.getElementById("pdf-file-upload-input")?.click()}
                  className="bg-slate-50 hover:bg-slate-100/80 border-2 border-dashed border-slate-300 hover:border-rose-500 rounded-xl p-10 flex flex-col items-center justify-center space-y-3 cursor-pointer transition-all"
                >
                  <div className="p-3 bg-rose-100 text-rose-700 rounded-full">
                    <FileText className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-slate-800 text-sm">Klik di sini untuk muat naik dokumen PDF</p>
                    <p className="text-gray-400 mt-1">Menyokong fail senarai nama kelas, borang pendaftaran, atau jadual PDF sekolah</p>
                  </div>
                  <input
                    id="pdf-file-upload-input"
                    type="file"
                    accept="application/pdf"
                    onChange={handlePDFChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => {
                  setShowImportPDFModal(false);
                  setPdfPreviewStudents([]);
                  setPdfFileName("");
                }} 
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold text-xs cursor-pointer hover:bg-slate-50"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={pdfPreviewStudents.length === 0 || isParsingPDF}
                onClick={handleConfirmPDFImport} 
                className={`px-5 py-2 rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1.5 ${
                  pdfPreviewStudents.length > 0 && !isParsingPDF
                    ? "bg-rose-600 hover:bg-rose-700 text-white"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                <Check className="w-4 h-4" /> Sahkan & Simpan Pelajar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2c. Import PDF Pembayaran Modal (AI-Powered) */}
      {showImportPaymentPDFModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-violet-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center font-sans">
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" /> Import Rekod Pembayaran Menggunakan PDF (AI)
              </span>
              <button type="button" onClick={() => {
                setShowImportPaymentPDFModal(false);
                setPdfPreviewPayments([]);
                setPaymentPdfFileName("");
              }} className="text-gray-300 hover:text-white font-bold cursor-pointer">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800 font-sans">
              <p className="text-gray-500 font-semibold leading-relaxed">
                Muat naik dokumen PDF senarai pembayaran yuran (contohnya slip transaksi, penyata bayaran kelas, senarai murid sudah bayar, dll). Kepintaran buatan (Gemini AI) akan mengekstrak senarai nama pelajar, amaun yuran, nama yuran, dan status pembayaran secara automatik.
              </p>

              {/* Upload Drop Zone / Progress */}
              {isParsingPaymentPDF ? (
                <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 flex flex-col items-center justify-center space-y-4">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-violet-600"></div>
                  <div className="text-center animate-pulse">
                    <p className="font-bold text-slate-800">Sedang Menganalisis Fail PDF Pembayaran...</p>
                    <p className="text-gray-400 mt-1">Kecerdasan Buatan (Gemini AI) sedang mengekstrak transaksi yuran daripada fail {paymentPdfFileName}. Sila tunggu seketika.</p>
                  </div>
                </div>
              ) : pdfPreviewPayments.length > 0 ? (
                <div className="space-y-4 font-sans">
                  <div className="flex justify-between items-center bg-violet-50 border border-violet-100 p-3 rounded-xl">
                    <div>
                      <span className="text-xs font-bold text-violet-950 block">Analisis Selesai!</span>
                      <span className="text-[11px] text-violet-800">Berjaya menemui <strong className="font-black">{pdfPreviewPayments.length}</strong> rekod pembayaran dalam dokumen <strong className="font-bold">{paymentPdfFileName}</strong>.</span>
                    </div>
                    <button
                      onClick={() => {
                        setPdfPreviewPayments([]);
                        setPaymentPdfFileName("");
                      }}
                      className="text-xs text-violet-700 hover:text-violet-900 font-bold underline cursor-pointer"
                    >
                      Batal & Pilih Fail Lain
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                          <th className="p-3">#</th>
                          <th className="p-3">Nama Pelajar</th>
                          <th className="p-3">No KP / MyKad</th>
                          <th className="p-3">Nama Yuran</th>
                          <th className="p-3 text-right">Amaun (RM)</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Tarikh</th>
                          <th className="p-3">Kaedah</th>
                          <th className="p-3">No Resit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans text-[11px]">
                        {pdfPreviewPayments.map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3 font-mono text-gray-400">{idx + 1}</td>
                            <td className="p-3 font-bold text-slate-800 uppercase">{p.namaPelajar || p.nama || "-"}</td>
                            <td className="p-3 font-mono text-slate-600">{p.noKP || "-"}</td>
                            <td className="p-3 text-slate-600 font-medium">{p.namaYuran || "-"}</td>
                            <td className="p-3 font-mono font-bold text-slate-800 text-right">RM {(p.jumlah || 0).toFixed(2)}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                p.status === "Sudah Bayar"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {p.status || "Belum Bayar"}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-600">{p.tarikh || "-"}</td>
                            <td className="p-3 text-slate-600">{p.kaedah || "-"}</td>
                            <td className="p-3 font-mono text-slate-500 truncate max-w-[100px]" title={p.resitNo}>{p.resitNo || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div 
                  onClick={() => document.getElementById("payment-pdf-file-upload-input")?.click()}
                  className="bg-slate-50 hover:bg-slate-100/80 border-2 border-dashed border-slate-300 hover:border-violet-500 rounded-xl p-10 flex flex-col items-center justify-center space-y-3 cursor-pointer transition-all"
                >
                  <div className="p-3 bg-violet-100 text-violet-700 rounded-full">
                    <FileText className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-slate-800 text-sm">Klik di sini untuk muat naik dokumen PDF Pembayaran</p>
                    <p className="text-gray-400 mt-1">Menyokong fail slip bayaran kelas, slip penyata transaksi bank pukal, atau laporan Excel tersimpan sebagai PDF</p>
                  </div>
                  <input
                    id="payment-pdf-file-upload-input"
                    type="file"
                    accept="application/pdf"
                    onChange={handlePaymentPDFChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => {
                  setShowImportPaymentPDFModal(false);
                  setPdfPreviewPayments([]);
                  setPaymentPdfFileName("");
                }} 
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold text-xs cursor-pointer hover:bg-slate-50 font-sans"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={pdfPreviewPayments.length === 0 || isParsingPaymentPDF}
                onClick={handleConfirmPaymentPDFImport} 
                className={`px-5 py-2 rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1.5 font-sans ${
                  pdfPreviewPayments.length > 0 && !isParsingPaymentPDF
                    ? "bg-violet-600 hover:bg-violet-700 text-white"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                <Check className="w-4 h-4" /> Sahkan & Rekod Pembayaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2c-local. Import PDF Pembayaran Modal (Local System/Bukan AI) */}
      {showImportPaymentPDFLocalModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-amber-850 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center font-sans">
              <span className="flex items-center gap-2">
                <FileText className="w-4 h-4" /> Import Rekod Pembayaran PDF (Sistem/Bukan AI)
              </span>
              <button type="button" onClick={() => {
                setShowImportPaymentPDFLocalModal(false);
                setLocalPdfPreviewPayments([]);
                setLocalPdfFileName("");
              }} className="text-gray-300 hover:text-white font-bold cursor-pointer font-sans text-xs">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800 font-sans">
              <p className="text-gray-500 font-semibold leading-relaxed">
                Muat naik dokumen PDF senarai pembayaran yuran. Sistem akan mengekstrak senarai nama pelajar, amaun yuran, nama yuran, dan status pembayaran secara **tempatan (client-side)** tanpa menggunakan AI, menjadikannya sangat laju dan selamat.
              </p>

              {/* Upload Drop Zone / Progress */}
              {isParsingPaymentPDFLocal ? (
                <div className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl p-10 flex flex-col items-center justify-center space-y-4">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-600"></div>
                  <div className="text-center animate-pulse">
                    <p className="font-bold text-slate-800">Sedang Menganalisis Fail PDF (Sistem)...</p>
                    <p className="text-gray-400 mt-1">Membaca teks dari fail {localPdfFileName} dan memproses senarai transaksi secara masa-nyata...</p>
                  </div>
                </div>
              ) : localPdfPreviewPayments.length > 0 ? (
                <div className="space-y-4 font-sans">
                  <div className="flex justify-between items-center bg-amber-50 border border-amber-100 p-3 rounded-xl">
                    <div>
                      <span className="text-xs font-bold text-amber-950 block">Ekstraksi Selesai!</span>
                      <span className="text-[11px] text-amber-800">Berjaya memproses <strong className="font-black">{localPdfPreviewPayments.length}</strong> rekod pembayaran dalam dokumen <strong className="font-bold">{localPdfFileName}</strong>.</span>
                    </div>
                    <button
                      onClick={() => {
                        setLocalPdfPreviewPayments([]);
                        setLocalPdfFileName("");
                      }}
                      className="text-xs text-amber-700 hover:text-amber-900 font-bold underline cursor-pointer"
                    >
                      Batal & Pilih Fail Lain
                    </button>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[40vh] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase">
                          <th className="p-3">#</th>
                          <th className="p-3">Nama Pelajar</th>
                          <th className="p-3">No KP / MyKad</th>
                          <th className="p-3">Nama Yuran</th>
                          <th className="p-3 text-right">Amaun (RM)</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Tarikh</th>
                          <th className="p-3">Kaedah</th>
                          <th className="p-3">No Resit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans text-[11px]">
                        {localPdfPreviewPayments.map((p, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3 font-mono text-gray-400">{idx + 1}</td>
                            <td className="p-3 font-bold text-slate-800 uppercase">{p.namaPelajar || "-"}</td>
                            <td className="p-3 font-mono text-slate-600">{p.noKP || "-"}</td>
                            <td className="p-3 text-slate-600 font-medium">{p.namaYuran || "-"}</td>
                            <td className="p-3 font-mono font-bold text-slate-800 text-right">RM {(p.jumlah || 0).toFixed(2)}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                p.status === "Sudah Bayar"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {p.status || "Belum Bayar"}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-600">{p.tarikh || "-"}</td>
                            <td className="p-3 text-slate-600">{p.kaedah || "-"}</td>
                            <td className="p-3 font-mono text-slate-500 truncate max-w-[100px]" title={p.resitNo}>{p.resitNo || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div 
                  onClick={() => document.getElementById("payment-pdf-local-file-upload-input")?.click()}
                  className="bg-slate-50 hover:bg-slate-100/80 border-2 border-dashed border-slate-300 hover:border-amber-500 rounded-xl p-10 flex flex-col items-center justify-center space-y-3 cursor-pointer transition-all"
                >
                  <div className="p-3 bg-amber-100 text-amber-700 rounded-full">
                    <FileText className="w-8 h-8 animate-bounce" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-slate-800 text-sm">Klik di sini untuk muat naik dokumen PDF Pembayaran (Sistem/Bukan AI)</p>
                    <p className="text-gray-400 mt-1">Mengekstrak data dari jadual senarai pembayaran terus dari fail PDF secara tempatan</p>
                  </div>
                  <input
                    id="payment-pdf-local-file-upload-input"
                    type="file"
                    accept="application/pdf"
                    onChange={handleLocalPaymentPDFChange}
                    className="hidden"
                  />
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button 
                type="button" 
                onClick={() => {
                  setShowImportPaymentPDFLocalModal(false);
                  setLocalPdfPreviewPayments([]);
                  setLocalPdfFileName("");
                }} 
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold text-xs cursor-pointer hover:bg-slate-50 font-sans"
              >
                Batal
              </button>
              <button 
                type="button" 
                disabled={localPdfPreviewPayments.length === 0 || isParsingPaymentPDFLocal}
                onClick={handleConfirmLocalPaymentPDFImport} 
                className={`px-5 py-2 rounded-lg font-bold text-xs cursor-pointer flex items-center gap-1.5 font-sans ${
                  localPdfPreviewPayments.length > 0 && !isParsingPaymentPDFLocal
                    ? "bg-amber-600 hover:bg-amber-700 text-white"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed"
                }`}
              >
                <Check className="w-4 h-4" /> Sahkan & Rekod Pembayaran (Sistem)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Tunggakan Sesi Lepas Modal */}
      {showImportTunggakanModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-rose-950 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Import Tunggakan Sesi Lepas & Sekron Pengurusan Pelajar</span>
              <button type="button" onClick={() => setShowImportTunggakanModal(false)} className="text-gray-300 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800 max-h-[75vh] overflow-y-auto">
              <p className="text-gray-500 font-semibold leading-relaxed">
                Tampal data teks berformat CSV (lajur dipisahkan koma) atau JSON Array bagi murid yang mempunyai tunggakan yuran sesi sebelum ini. Sistem akan mendaftarkan murid baru jika tidak wujud, mengemaskini profil murid sedia ada, dan menjana rekod tunggakan yuran yang belum dibayar secara automatik.
              </p>

              <div className="bg-rose-50 p-3 rounded-lg border border-rose-100 font-mono text-[10px] text-gray-600">
                <p className="font-bold text-rose-800 mb-1">Format Susunan Lajur CSV (Koma):</p>
                <code>Nama Pelajar, No KP, Tingkatan, Kelas, Nama Penjaga, Telefon Penjaga, Alamat, Tahun Tunggakan, Nama Yuran, Jumlah Tunggakan (RM)</code>
                <p className="mt-2 font-bold text-rose-800">Contoh Baris:</p>
                <code>MOHD AMIR BIN MAHMUD, 120505-06-1123, 2, Ibnu Sina, MAHMUD BIN RAZAK, 013-1234567, Pekan Pahang, 2025, Yuran PIBG 2025, 150</code>
              </div>

              <textarea
                rows={8}
                required
                placeholder="Tampal senarai tunggakan pelajar di sini..."
                value={importTunggakanText}
                onChange={(e) => setImportTunggakanText(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
              ></textarea>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowImportTunggakanModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="button" onClick={handleImportTunggakanCSV} className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold">Sahkan & Import Tunggakan</button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Teacher Edit/Create Modal */}
      {showTeacherModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveTeacher} className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>{currentTeacher.id ? "Kemaskini Profil Guru" : "Daftar Akaun Guru Baru"}</span>
              <button type="button" onClick={() => setShowTeacherModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Penuh Guru</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: CIKGU AHMAD FAIZ BIN KAMAL"
                  value={currentTeacher.nama || ""}
                  onChange={(e) => setCurrentTeacher({ ...currentTeacher, nama: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-gray-800 uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Kad Pengenalan</label>
                  <input
                    type="text"
                    required
                    placeholder="850320-06-5321"
                    value={currentTeacher.noKP || ""}
                    onChange={(e) => setCurrentTeacher({ ...currentTeacher, noKP: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Telefon</label>
                  <input
                    type="text"
                    required
                    placeholder="019-3456789"
                    value={currentTeacher.noTel || ""}
                    onChange={(e) => setCurrentTeacher({ ...currentTeacher, noTel: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Guru Kelas Ditugaskan</label>
                <select
                  required
                  value={currentTeacher.kelasMengajar || ""}
                  onChange={(e) => setCurrentTeacher({ ...currentTeacher, kelasMengajar: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-700 font-bold"
                >
                  <option value="">-- Pilih Kelas --</option>
                  {TEACHER_CLASSES.map(tCls => (
                    <option key={tCls} value={tCls}>{tCls.startsWith("1") || tCls.startsWith("2") || tCls.startsWith("3") || tCls.startsWith("4") || tCls.startsWith("5") ? `Tingkatan ${tCls}` : tCls}</option>
                  ))}
                </select>
              </div>

            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowTeacherModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* 4. Parent Edit/Create Modal */}
      {showParentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveParent} className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>{currentParent.id ? "Kemaskini Penjaga" : "Daftar Akaun Penjaga Baru"}</span>
              <button type="button" onClick={() => setShowParentModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Penuh Ibu/Bapa/Penjaga</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: ROZALI BIN HASSAN"
                  value={currentParent.nama || ""}
                  onChange={(e) => setCurrentParent({ ...currentParent, nama: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold text-gray-800 uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Kad Pengenalan Penjaga</label>
                  <input
                    type="text"
                    required
                    placeholder="750412-06-5123"
                    value={currentParent.noKP || ""}
                    onChange={(e) => setCurrentParent({ ...currentParent, noKP: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">No Telefon</label>
                  <input
                    type="text"
                    required
                    placeholder="013-9458211"
                    value={currentParent.noTel || ""}
                    onChange={(e) => setCurrentParent({ ...currentParent, noTel: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Alamat Kediaman Penjaga</label>
                <input
                  type="text"
                  required
                  placeholder="Kampung Ganchong Jaya, Pekan..."
                  value={currentParent.alamat || ""}
                  onChange={(e) => setCurrentParent({ ...currentParent, alamat: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                />
              </div>

            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowParentModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}

      {/* 5. Fee Create/Edit Modal */}
      {showFeeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveFee} className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>{currentFee.id ? "Ubah Kadar / Kategori Yuran" : "Penetapan Struktur Yuran Sekolah Baru"}</span>
              <button type="button" onClick={() => setShowFeeModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama / Keterangan Yuran</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Yuran PIBG Sesi Baru 2026"
                  value={currentFee.nama || ""}
                  onChange={(e) => setCurrentFee({ ...currentFee, nama: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-semibold text-gray-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Kategori Yuran</label>
                  <select
                    required
                    value={currentFee.kategori || ""}
                    onChange={(e) => setCurrentFee({ ...currentFee, kategori: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Yuran PIBG">Yuran PIBG</option>
                    <option value="Yuran Asrama">Yuran Asrama</option>
                    <option value="Sumbangan">Sumbangan</option>
                    <option value="Bayaran Aktiviti">Bayaran Aktiviti</option>
                    <option value="Bayaran Tambahan">Bayaran Tambahan</option>
                    <option value="Lain-lain / Custom">Kategori Khas (Custom)...</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Jumlah Kadar (RM)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={currentFee.jumlah || 0}
                    onChange={(e) => setCurrentFee({ ...currentFee, jumlah: Number(e.target.value) })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono font-bold text-slate-950"
                  />
                </div>
              </div>

              {currentFee.kategori === "Lain-lain / Custom" && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Sila Nyatakan Kategori Khas</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bayaran Buku Teks Tambahan"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Sasaran Murid Penerima</label>
                <select
                  required
                  value={currentFee.sasaran || ""}
                  onChange={(e) => setCurrentFee({ ...currentFee, sasaran: e.target.value as any })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold"
                >
                  <option value="Semua">Semua Pelajar</option>
                  <option value="Tingkatan Spesifik">Tingkatan Spesifik Sahaja</option>
                  <option value="Asrama sahaja">Pelajar Tinggal Di Asrama Sahaja</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tahun Belajar / Sesi</label>
                <select
                  required
                  value={currentFee.tahunBelajar || "2026"}
                  onChange={(e) => setCurrentFee({ ...currentFee, tahunBelajar: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold"
                >
                  {YEARS_LIST.map(yr => (
                    <option key={yr} value={yr}>Sesi {yr}</option>
                  ))}
                </select>
              </div>

              {currentFee.sasaran === "Tingkatan Spesifik" && (
                <div className="p-3 bg-indigo-50 border border-indigo-150 rounded-xl">
                  <span className="text-[10px] font-bold text-indigo-700 block mb-1">Pilih Tingkatan Berkenaan:</span>
                  <div className="flex gap-4">
                    {formsList.map(formNum => {
                      const selectedForms = currentFee.tingkatanSpesifik || [];
                      const isChecked = selectedForms.includes(formNum);
                      return (
                        <label key={formNum} className="flex items-center gap-1 font-bold">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              let updated = [...selectedForms];
                              if (e.target.checked) {
                                updated.push(formNum);
                              } else {
                                updated = updated.filter(u => u !== formNum);
                              }
                              setCurrentFee({ ...currentFee, tingkatanSpesifik: updated });
                            }}
                          />
                          <span>T{formNum}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowFeeModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Tetapkan Kadar Yuran</button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Payment Record Update / Confirmation Modal */}
      {showPaymentModal && currentPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSavePaymentEdit} className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Kelulusan / Edit Transaksi Pembayaran</span>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <p><span className="text-gray-400 font-bold block">NAMA PELAJAR:</span> <strong className="text-slate-800 uppercase">{currentPayment.studentNama}</strong></p>
                <p><span className="text-gray-400 font-bold block">YURAN / AMB:</span> <strong className="text-slate-800">{currentPayment.feeNama} (RM {currentPayment.jumlah})</strong></p>
                {currentPayment.buktiBayaran && (
                  <p className="pt-1.5">
                    <span className="text-amber-700 font-bold block">BUKTI PEMINDAHAN PENJAGA:</span>
                    <a href={currentPayment.buktiBayaran} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline font-bold mt-1 inline-block">
                      👁️ Klik Sini Untuk Papar Resit/Imej Bank Transfer
                    </a>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status Kelulusan</label>
                  <select
                    value={currentPayment.status || ""}
                    onChange={(e) => setCurrentPayment({ ...currentPayment, status: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  >
                    <option value="Belum Bayar">Belum Bayar</option>
                    <option value="Sudah Bayar">Lulus & Sudah Bayar</option>
                    <option value="Menunggu Pengesahan">Menunggu Pengesahan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Kaedah Bayaran</label>
                  <select
                    value={currentPayment.kaedah || "Tunai"}
                    onChange={(e) => setCurrentPayment({ ...currentPayment, kaedah: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="Tunai">Tunai / Fizikal</option>
                    <option value="FPX Online">FPX Perbankan Digital</option>
                    <option value="Kad Kredit/Debit">Kad Kredit/Debit</option>
                    <option value="Manual Upload">Bank Transfer Manual</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tarikh Terima</label>
                  <input
                    type="date"
                    required
                    value={currentPayment.tarikh || new Date().toISOString().split("T")[0]}
                    onChange={(e) => setCurrentPayment({ ...currentPayment, tarikh: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Penerima Dana (Admin/Sistem)</label>
                  <input
                    type="text"
                    required
                    value={currentPayment.dikemaskiniOleh || "Admin"}
                    onChange={(e) => setCurrentPayment({ ...currentPayment, dikemaskiniOleh: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 text-gray-500 rounded-lg font-semibold"
                  />
                </div>
              </div>

            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowPaymentModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Simpan Transaksi</button>
            </div>
          </form>
        </div>
      )}

      {/* 6b. Kenakan Caj Yuran Terhadap Pelajar Modal */}
      {showChargeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveCharge} className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Kenakan Caj Yuran Terhadap Pelajar</span>
              <button type="button" onClick={() => setShowChargeModal(false)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800 max-h-[75vh] overflow-y-auto">
              {/* Carian Pelajar */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cari Pelajar</label>
                <input
                  type="text"
                  placeholder="Masukkan nama atau kelas pelajar..."
                  value={chargeStudentSearch}
                  onChange={(e) => setChargeStudentSearch(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold mb-2 focus:outline-hidden"
                />
                
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Pilih Pelajar Penerima</label>
                <select
                  required
                  value={chargeStudentId}
                  onChange={(e) => setChargeStudentId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                >
                  <option value="">-- Pilih Pelajar --</option>
                  {students
                    .filter(s => {
                      if (!chargeStudentSearch) return true;
                      return s.nama.toLowerCase().includes(chargeStudentSearch.toLowerCase()) || 
                             s.kelas.toLowerCase().includes(chargeStudentSearch.toLowerCase()) ||
                             s.tingkatan.toLowerCase().includes(chargeStudentSearch.toLowerCase());
                    })
                    .slice(0, 100) // limit list for performance
                    .map(s => (
                      <option key={s.id} value={s.id}>{s.nama} ({s.tingkatan} {s.kelas})</option>
                    ))
                  }
                </select>
                <span className="text-[10px] text-gray-400 mt-1 block">Menunjukkan 100 pelajar teratas yang padan dengan carian.</span>
              </div>

              {/* Pilih Kadar Yuran */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Pilih Kadar Yuran Sedia Ada / Nyatakan Khas</label>
                <select
                  required
                  value={chargeFeeId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setChargeFeeId(val);
                    if (val !== "custom") {
                      const selectedFee = fees.find(x => x.id === val);
                      if (selectedFee) {
                        setChargeAmount(selectedFee.jumlah);
                        setChargeTahun(selectedFee.tahunBelajar || "2026");
                      }
                    } else {
                      setChargeAmount(0);
                      setChargeTahun("2026");
                    }
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold"
                >
                  <option value="">-- Pilih Jenis Yuran --</option>
                  {fees.map(f => (
                    <option key={f.id} value={f.id}>[{f.kategori}] {f.nama} - RM {f.jumlah} ({f.tahunBelajar || "2026"})</option>
                  ))}
                  <option value="custom">Yuran Khas / Lain-lain (Nyatakan Sendiri)</option>
                </select>
              </div>

              {/* Custom Fee Details */}
              {chargeFeeId === "custom" && (
                <div className="space-y-4 p-3 bg-indigo-50 border border-indigo-150 rounded-xl">
                  <div>
                    <label className="block text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">Nama Yuran Khas</label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Yuran Buku Teks Khas"
                      value={customChargeNama}
                      onChange={(e) => setCustomChargeNama(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">Kategori Yuran</label>
                    <select
                      value={customChargeKategori}
                      onChange={(e) => setCustomChargeKategori(e.target.value)}
                      className="w-full p-2.5 bg-white border border-slate-200 rounded-lg font-bold"
                    >
                      <option value="Yuran PIBG">Yuran PIBG</option>
                      <option value="Yuran Asrama">Yuran Asrama</option>
                      <option value="Sumbangan">Sumbangan</option>
                      <option value="Bayaran Aktiviti">Bayaran Aktiviti</option>
                      <option value="Bayaran Tambahan">Bayaran Tambahan</option>
                      <option value="Lain-lain">Lain-lain</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Amaun, Sesi dan Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Amaun (RM)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={chargeAmount}
                    onChange={(e) => setChargeAmount(parseFloat(e.target.value) || 0)}
                    disabled={chargeFeeId !== "custom"}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Sesi Persekolahan / Tahun</label>
                  <select
                    required
                    value={chargeTahun}
                    onChange={(e) => setChargeTahun(e.target.value)}
                    disabled={chargeFeeId !== "custom"}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  >
                    {YEARS_LIST.map(yr => (
                      <option key={yr} value={yr}>Sesi {yr}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status Awal</label>
                  <select
                    required
                    value={chargeStatus}
                    onChange={(e) => setChargeStatus(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  >
                    <option value="Belum Bayar">Belum Bayar (Tunggakan)</option>
                    <option value="Sudah Bayar">Sudah Bayar (Selesai)</option>
                  </select>
                </div>

                {chargeStatus === "Sudah Bayar" && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Kaedah Bayaran</label>
                    <select
                      required
                      value={chargeKaedah}
                      onChange={(e) => setChargeKaedah(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                    >
                      <option value="Tunai">Tunai / Fizikal</option>
                      <option value="FPX Online">FPX Perbankan Digital</option>
                      <option value="Kad Kredit/Debit">Kad Kredit/Debit</option>
                      <option value="Manual Upload">Bank Transfer Manual</option>
                    </select>
                  </div>
                )}
              </div>

            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setShowChargeModal(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Kenakan Caj Yuran</button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Printable Component */}
      {receiptPayment && (
        <ReceiptModal 
          payment={receiptPayment}
          settings={settings}
          onClose={() => setReceiptPayment(null)}
        />
      )}

      {/* Excel Master Importer Modal */}
      <ExcelImportModal
        isOpen={showMasterExcelModal}
        onClose={() => setShowMasterExcelModal(false)}
        defaultModule={excelImportDefaultModule}
        onSuccess={() => {
          loadDatabase();
        }}
      />

      {/* Printable Payments Modal */}
      <CetakRekodPembayaranModal
        isOpen={showCetakPembayaranModal}
        onClose={() => setShowCetakPembayaranModal(false)}
        payments={getFilteredPayments()}
        settings={settings}
        students={students}
      />

      {/* Printable Pelajar Modal */}
      <CetakPelajarModal
        isOpen={showCetakPelajarModal}
        onClose={() => setShowCetakPelajarModal(false)}
        students={students}
        settings={settings}
      />

      {/* Printable Guru Modal */}
      <CetakGuruModal
        isOpen={showCetakGuruModal}
        onClose={() => setShowCetakGuruModal(false)}
        teachers={teachers}
        settings={settings}
      />

      {/* Printable Ibu Bapa Modal */}
      <CetakIbuBapaModal
        isOpen={showCetakIbuBapaModal}
        onClose={() => setShowCetakIbuBapaModal(false)}
        parents={parents}
        settings={settings}
      />

      {/* Printable Yuran Modal */}
      <CetakYuranModal
        isOpen={showCetakYuranModal}
        onClose={() => setShowCetakYuranModal(false)}
        fees={fees}
        settings={settings}
      />

    </div>
  );
}
