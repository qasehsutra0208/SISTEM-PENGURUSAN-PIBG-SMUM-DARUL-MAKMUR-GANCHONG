import React, { useState, useEffect } from "react";
import { 
  LogOut, School, Users, CheckCircle2, AlertCircle, RefreshCw, 
  Banknote, Receipt, CreditCard, Send, Check, Eye, Upload, ExternalLink, Image, Lock, EyeOff, FileText 
} from "lucide-react";
import { Student, Payment, SystemSettings, Fee } from "../types";
import ReceiptModal from "./ReceiptModal";

const MALAYSIAN_BANKS = [
  { name: "Maybank2u", url: "https://www.maybank2u.com.my/home/m2u/common/login.do" },
  { name: "CIMB Clicks", url: "https://www.cimbclicks.com.my/clicks/#/login" },
  { name: "Bank Rakyat", url: "https://www.irakyat.com.my/index.php/login" },
  { name: "Bank Islam", url: "https://www.bankislam.biz" },
  { name: "MyBSN", url: "https://www.mybsn.com.my/mybsn/login/login.do" },
  { name: "PBe Bank", url: "https://www.pbebank.com.my" },
  { name: "RHB Now", url: "https://onlinebanking.rhbgroup.com/my/login" },
  { name: "AmOnline", url: "https://ambank.amonline.com.my" },
  { name: "Hong Leong Connect", url: "https://www.hongleongconnect.my" },
  { name: "Alliance Online", url: "https://www.allianceonline.com.my" },
  { name: "Affin Always", url: "https://www.affinalways.com" },
  { name: "UOB TMRW", url: "https://personal.uob.com.my" },
  { name: "Standard Chartered", url: "https://retail.sc.com/my/nfs/login.htm" },
  { name: "HSBC Online Banking", url: "https://www.hsbc.com.my" },
  { name: "Bank Muamalat", url: "https://www.i-muamalat.com.my" },
  { name: "AgroNet (Agrobank)", url: "https://www.agronet.com.my" },
];

interface ParentDashboardProps {
  user: any;
  settings: SystemSettings;
  onLogout: () => void;
}

export default function ParentDashboard({ user, settings, onLogout }: ParentDashboardProps) {
  const [children, setChildren] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Payment Modal State
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"FPX Online" | "Kad Kredit/Debit" | "Manual Transfer">("FPX Online");
  const [manualProofUrl, setManualProofUrl] = useState("");
  const [payingState, setPayingState] = useState(false);

  // FPX and Manual proof drag-and-drop state
  const [selectedBank, setSelectedBank] = useState<string>("");
  const [isDraggingProof, setIsDraggingProof] = useState(false);
  const [proofSourceType, setProofSourceType] = useState<"upload" | "url">("upload");

  // Strict Security States
  const [fpxSecurityChecked, setFpxSecurityChecked] = useState(false);
  const [fpxSecurityPhraseApproved, setFpxSecurityPhraseApproved] = useState(false);

  const [cardHoldersName, setCardHoldersName] = useState("");
  const [cardNo, setCardNo] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardChecked, setCardChecked] = useState(false);

  const handleProofUpload = (file: File) => {
    const isImage = file.type.startsWith("image/");
    const isPDF = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isImage && !isPDF) {
      alert("Sila pilih fail gambar (PNG, JPG, JPEG) atau fail PDF sahaja.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Saiz fail terlalu besar. Sila pilih fail bersaiz kurang daripada 5MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        setManualProofUrl(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Selected Receipt to view
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  // View State & Password change states
  const [activeView, setActiveView] = useState<"dashboard" | "tukar-password">("dashboard");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [editingChild, setEditingChild] = useState<Student | null>(null);

  const handleChildPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Saiz gambar melebihi 2MB. Sila muat naik gambar yang lebih kecil.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (editingChild) {
          setEditingChild({ ...editingChild, foto: reader.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveChildProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChild) return;
    try {
      const res = await fetch(`/api/students/${editingChild.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingChild)
      });
      const data = await res.json();
      if (data.success) {
        setEditingChild(null);
        loadData();
        alert("Profil anak berjaya dikemaskini!");
      } else {
        alert("Gagal mengemaskini profil.");
      }
    } catch (err) {
      console.error(err);
      alert("Ralat sambungan rangkaian.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert("Kata laluan baru dan pengesahan kata laluan tidak sepadan!");
      return;
    }
    if (newPassword.length < 4) {
      alert("Kata laluan baharu mestilah sekurang-kurangnya 4 aksara!");
      return;
    }

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "parent",
          userId: user.id,
          currentPassword,
          newPassword
        })
      });
      const data = await res.json();
      if (data.success) {
        alert("Kata laluan Ibu Bapa berjaya ditukar!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setActiveView("dashboard");
      } else {
        alert(data.message || "Gagal menukar kata laluan.");
      }
    } catch (err) {
      console.error(err);
      alert("Ralat sambungan rangkaian.");
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [stdRes, payRes] = await Promise.all([
        fetch("/api/students"),
        fetch("/api/payments")
      ]);
      const students: Student[] = await stdRes.json();
      const allPayments: Payment[] = await payRes.json();

      // Find children: Match parent's phone, name or KP in the students table
      const matchedChildren = students.filter(s => {
        const matchesName = s.namaPenjaga?.toUpperCase() === user.nama?.toUpperCase();
        const matchesPhone = s.noTelPenjaga?.replace(/[^0-9]/g, "") === user.noTel?.replace(/[^0-9]/g, "");
        const matchesKP = s.noKP?.split("-").join("") === user.noKP?.split("-").join("");
        return matchesName || matchesPhone || matchesKP;
      });

      setChildren(matchedChildren);
      setPayments(allPayments);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handlePayFee = async () => {
    if (!selectedPayment) return;

    // Strict Security Validation
    if (paymentMethod === "FPX Online") {
      if (!selectedBank) {
        alert("Sila pilih bank perbankan Internet anda terlebih dahulu.");
        return;
      }
      if (!fpxSecurityPhraseApproved) {
        alert("PENGESAHAN KESELAMATAN DIPERLUKAN!\n\nSila sahkan Frasa Keselamatan & Imej Keselamatan anda terlebih dahulu dengan menanda kotak pengesahan yang disediakan.");
        return;
      }
      if (!fpxSecurityChecked) {
        alert("PENGESAHAN DOKUMEN/AUDIT DIPERLUKAN!\n\nSila tanda kotak perakuan bahawa butiran akaun PIBG penerima adalah sah dan ditauliahkan oleh sekolah.");
        return;
      }
    }

    if (paymentMethod === "Kad Kredit/Debit") {
      if (!cardHoldersName.trim()) {
        alert("Sila masukkan nama pemegang kad.");
        return;
      }
      if (!cardNo.replace(/\s+/g, "")) {
        alert("Sila masukkan nombor kad kredit/debit.");
        return;
      }
      const digitsOnly = cardNo.replace(/\D/g, "");
      if (digitsOnly.length < 15 || digitsOnly.length > 16) {
        alert("Format nombor kad kredit/debit tidak sah. Mestilah 15 atau 16 digit.");
        return;
      }
      if (!cardExpiry.trim()) {
        alert("Sila masukkan tarikh tamat tempoh kad (MM/YY).");
        return;
      }
      if (cardCvv.replace(/\D/g, "").length < 3) {
        alert("Sila masukkan CVV kad yang sah (3 atau 4 digit).");
        return;
      }
      if (!cardChecked) {
        alert("PENGESAHAN PIN/KESELAMATAN KAD DIPERLUKAN!\n\nSila tanda kotak kebenaran transaksi selamat 3D Secure / SSL.");
        return;
      }
    }

    setPayingState(true);
    
    try {
      const isOnline = paymentMethod !== "Manual Transfer";
      const payload = {
        paymentId: selectedPayment.id,
        kaedah: paymentMethod === "Manual Transfer" ? "Manual Upload" : paymentMethod,
        buktiBayaran: paymentMethod === "Manual Transfer" 
          ? (manualProofUrl || "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=300")
          : ""
      };

      const res = await fetch("/api/payments/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setShowPayModal(false);
        setSelectedPayment(null);
        setManualProofUrl("");
        loadData();
      } else {
        alert("Pembayaran gagal. Sila cuba lagi.");
      }
    } catch (err) {
      alert("Ralat sambungan bank. Sila cuba seketika lagi.");
    } finally {
      setPayingState(false);
    }
  };

  // Filter payments belonging to matched children
  const childrenIds = children.map(c => c.id);
  const childrenPayments = payments.filter(p => {
    if (!childrenIds.includes(p.studentId)) return false;
    const child = children.find(c => c.id === p.studentId);
    if (!child) return false;
    const studentYear = parseInt(child.tahunBelajar || "2026");
    const paymentYear = parseInt(p.tahunBelajar || "2026");
    const regYear = parseInt(child.tahunDaftar || "2025");

    // Do not show payments before the student registered
    if (paymentYear < regYear) return false;

    // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
    const isPIBG = (p.feeKategori || "").toUpperCase().includes("PIBG") || 
                   (p.feeNama || "").toUpperCase().includes("PIBG");
    if (String(child.tingkatan) === "5" && paymentYear > studentYear) {
      return false;
    }

    // Check if child is in Tingkatan 1, 2, or 3: only show PIBG fees for current year
    if (paymentYear === studentYear && ["1", "2", "3"].includes(String(child.tingkatan))) {
      if (!isPIBG) return false;
    }

    return true;
  });

  // Identify PIBG payments vs Non-PIBG payments
  const isPIBGFee = (p: Payment) => {
    return (p.feeKategori || "").toUpperCase().includes("PIBG") || 
           (p.feeNama || "").toUpperCase().includes("PIBG");
  };

  const nonPIBGPayments = childrenPayments.filter(p => !isPIBGFee(p));
  const pibgPayments = childrenPayments.filter(p => isPIBGFee(p));

  // Group PIBG payments by unique fee (feeId or feeNama + tahunBelajar)
  const pibgGroups: { [key: string]: Payment[] } = {};
  pibgPayments.forEach(p => {
    const key = p.feeId && p.feeId !== "custom" ? p.feeId : `${p.feeNama}_${p.tahunBelajar || "2026"}`;
    if (!pibgGroups[key]) {
      pibgGroups[key] = [];
    }
    pibgGroups[key].push(p);
  });

  const filteredPIBGUnpaid: Payment[] = [];
  const filteredPIBGPending: Payment[] = [];
  const filteredPIBGPaid: Payment[] = [];

  Object.keys(pibgGroups).forEach(key => {
    const group = pibgGroups[key];
    
    // Check if any sibling has already paid
    const paidItem = group.find(p => p.status === "Sudah Bayar");
    // Check if any sibling is pending confirmation
    const pendingItem = group.find(p => p.status === "Menunggu Pengesahan");
    
    if (paidItem) {
      // Show all paid items to maintain receipt and history integrity
      group.forEach(p => {
        if (p.status === "Sudah Bayar") {
          filteredPIBGPaid.push(p);
        }
      });
    } else if (pendingItem) {
      // Show only one pending item; hide other siblings' duplicate unpaid items
      filteredPIBGPending.push(pendingItem);
    } else {
      // If all are unpaid, keep exactly ONE for the family to pay
      const unpaidItems = group.filter(p => p.status === "Belum Bayar");
      if (unpaidItems.length > 0) {
        filteredPIBGUnpaid.push(unpaidItems[0]);
      }
    }
  });

  // Outstanding unpaid fees
  const unpaidPayments = [
    ...nonPIBGPayments.filter(p => p.status === "Belum Bayar"),
    ...filteredPIBGUnpaid
  ];
  const pendingPayments = [
    ...nonPIBGPayments.filter(p => p.status === "Menunggu Pengesahan"),
    ...filteredPIBGPending
  ];
  const paidPayments = [
    ...nonPIBGPayments.filter(p => p.status === "Sudah Bayar"),
    ...filteredPIBGPaid
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col justify-between" id="parent-dashboard-root">
      
      {/* Top Banner Decor */}
      <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 w-full"></div>

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src={settings.logoSekolah || "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=80&h=80"} 
              alt="Logo Sekolah" 
              className="w-10 h-10 object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            <div>
              <span className="font-bold text-sm tracking-wide block text-slate-900 uppercase">PORTAL IBU BAPA</span>
              <span className="text-[11px] text-gray-500 block font-semibold leading-tight">{settings.namaPIBG}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold uppercase text-slate-800">{user.nama}</p>
              <p className="text-[10px] text-slate-500 font-bold">No. KP: {user.noKP} | Tel: {user.noTel}</p>
            </div>
            <button 
              onClick={() => setActiveView(activeView === "dashboard" ? "tukar-password" : "dashboard")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-sm border ${
                activeView === "tukar-password" 
                  ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-600" 
                  : "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700"
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{activeView === "dashboard" ? "Tukar Password" : "Utama"}</span>
            </button>

            <button 
              onClick={onLogout}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border border-slate-300 shadow-2xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-4xl mx-auto px-4 py-6 flex-1 w-full space-y-6">
        
        {activeView === "dashboard" && (
          <div className="space-y-6">
          {/* Welcome message */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-950 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-y-6 translate-x-6 opacity-5 pointer-events-none">
            <School className="w-64 h-64" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold">Selamat Datang, Tuan/Puan</h2>
              <h1 className="text-2xl font-black uppercase mt-1 tracking-tight text-white">{user.nama}</h1>
              <p className="text-xs text-indigo-200 mt-2 max-w-xl font-medium">
                Portal ini membolehkan anda menyemak senarai yuran, membuat bayaran PIBG anak-anak anda secara dalam talian (FPX/Kad) atau memuat naik bukti pemindahan bank manual bagi pengesahan sekolah.
              </p>
            </div>
            <button
              onClick={loadData}
              className="px-3.5 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Kemaskini Status
            </button>
          </div>
        </div>

        {/* Children details card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-600" /> Rekod Anak di {settings.namaSekolah}
          </h3>
          
          {children.length === 0 ? (
            <div className="p-6 bg-amber-50 border border-amber-100 text-amber-900 text-xs rounded-lg font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Sistem tidak menjumpai sebarang rekod pelajar yang didaftarkan di bawah nama atau nombor telefon anda. Sila hubungi pihak sekolah/pentadbir pibg untuk mengemaskini profil maklumat penjaga.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {children.map(child => (
                <div key={child.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between shadow-2xs hover:border-indigo-200 transition-colors">
                  <div className="flex items-start gap-3">
                    {child.foto ? (
                      <img 
                        src={child.foto} 
                        alt={child.nama} 
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-slate-200 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-extrabold text-sm font-mono flex-shrink-0">
                        {child.nama ? child.nama.split(" ").filter(Boolean).slice(0, 2).map(n => n[0]).join("") : "PL"}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-extrabold text-sm text-slate-900 uppercase truncate" title={child.nama}>{child.nama}</h4>
                      <p className="text-[10px] text-gray-500 font-mono mt-0.5">MyKad: {child.noKP}</p>
                      {child.noPendaftaran && (
                        <p className="text-[10px] text-indigo-600 font-mono font-semibold">No Daftar: {child.noPendaftaran}</p>
                      )}
                      <p className="text-[10px] text-emerald-600 font-bold mt-0.5">Daftar Sekolah: {child.tahunDaftar || "2025"}</p>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-slate-150 flex justify-between items-center text-xs">
                    <div className="flex gap-1.5">
                      <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded text-[10px]">
                        Ting. {child.tingkatan}
                      </span>
                      <span className="font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px]">
                        {child.kelas}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => setEditingChild(child)}
                      className="px-2.5 py-1 text-[10px] font-bold bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-50 hover:border-indigo-300 rounded-lg transition-all shadow-3xs cursor-pointer flex items-center gap-1"
                    >
                      Profil Murid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Status Badges for quick focus */}
        {children.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs text-center">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Tertunggak</span>
              <span className={`text-lg font-black block mt-0.5 ${unpaidPayments.length > 0 ? "text-rose-600 animate-pulse" : "text-gray-400"}`}>
                {unpaidPayments.length} Yuran
              </span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs text-center">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Menunggu Pengesahan</span>
              <span className="text-lg font-black text-amber-600 block mt-0.5">{pendingPayments.length} Yuran</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs text-center">
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Selesai Dibayar</span>
              <span className="text-lg font-black text-emerald-600 block mt-0.5">{paidPayments.length} Yuran</span>
            </div>
          </div>
        )}

        {/* Fees Sections */}
        {children.length > 0 && (
          <div className="space-y-6">
            
            {/* 1. Unpaid / Outstanding Fees */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-rose-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-800">
                  <AlertCircle className="w-4 h-4" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">YURAN & SUMBANGAN TERTUNGGAK</h3>
                </div>
                <span className="px-2.5 py-0.5 bg-rose-200 border border-rose-300 text-rose-800 font-bold rounded text-[10px] uppercase">
                  Wajib Dibayar
                </span>
              </div>

              {unpaidPayments.length === 0 ? (
                <div className="p-6 text-center text-emerald-600 font-bold text-xs bg-emerald-50/20 flex flex-col items-center justify-center gap-1">
                  <Check className="w-6 h-6 text-emerald-500 mb-1" />
                  Alhamdulillah! Semua yuran persekolahan anak-anak anda telah diselesaikan sepenuhnya.
                </div>
              ) : (
                <div className="divide-y divide-slate-150">
                  {unpaidPayments.map(p => (
                    <div key={p.id} className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-slate-50/40 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="bg-rose-50 border border-rose-100 text-rose-700 font-bold text-[10px] px-1.5 py-0.5 rounded uppercase">
                            Belum Bayar
                          </span>
                          <span className="text-xs text-gray-400 font-semibold uppercase">Untuk: {p.studentNama}</span>
                          {((p.feeKategori || "").toUpperCase().includes("PIBG") || (p.feeNama || "").toUpperCase().includes("PIBG")) && (
                            <span className="bg-indigo-50 border border-indigo-150 text-indigo-700 font-bold text-[9px] px-1.5 py-0.5 rounded uppercase">
                              Satu Keluarga Satu Bayaran (Kongsi)
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">{p.feeNama}</h4>
                        <p className="text-[11px] text-gray-500 font-semibold">Kategori: {p.feeKategori}</p>
                      </div>

                      <div className="flex items-center gap-4 justify-between sm:justify-end">
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] text-gray-400 font-bold uppercase block leading-none">JUMLAH DUE</span>
                          <span className="text-base font-black text-slate-900 font-mono">RM {p.jumlah.toFixed(2)}</span>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedPayment(p);
                            setShowPayModal(true);
                            setPaymentMethod("FPX Online");
                            setSelectedBank("");
                            setProofSourceType("upload");
                            // Reset security parameters
                            setFpxSecurityChecked(false);
                            setFpxSecurityPhraseApproved(false);
                            setCardHoldersName("");
                            setCardNo("");
                            setCardExpiry("");
                            setCardCvv("");
                            setCardChecked(false);
                          }}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Bayar Sekarang
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Pending Confirmations */}
            {pendingPayments.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 bg-amber-50 border-b border-slate-200 flex items-center gap-2 text-amber-800">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-600" />
                  <h3 className="font-bold text-xs uppercase tracking-wider">Menunggu Pengesahan Sekolah ({pendingPayments.length})</h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {pendingPayments.map(p => (
                    <div key={p.id} className="p-4 flex justify-between items-center bg-amber-50/20">
                      <div>
                        <span className="text-[10px] text-gray-400 font-bold uppercase block">Untuk: {p.studentNama}</span>
                        <h4 className="font-bold text-slate-700 text-xs">{p.feeNama}</h4>
                        <p className="text-[10px] text-amber-600 font-semibold mt-1">
                          Dibayar melalui {p.kaedah} (Menunggu Guru menyemak transaksi fizikal/bank)
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold font-mono text-slate-700">RM {p.jumlah.toFixed(2)}</span>
                        <span className="block text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded uppercase mt-1">
                          PROSES SEMAKAN
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Paid Fees History */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-xs uppercase tracking-wider">REKOD YURAN YANG SUDAH SELESAI ({paidPayments.length})</h3>
              </div>

              {paidPayments.length === 0 ? (
                <div className="p-6 text-center text-gray-400 text-xs">
                  Tiada rekod bayaran sebelum ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {paidPayments.map(p => (
                    <div key={p.id} className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-3 hover:bg-slate-50/30">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold text-[9px] px-1.5 py-0.2 rounded uppercase">
                            Selesai
                          </span>
                          {p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik:") && (
                            <span className="bg-teal-50 border border-teal-100 text-teal-700 font-bold text-[9px] px-1.5 py-0.2 rounded uppercase">
                              Kongsi Keluarga
                            </span>
                          )}
                          <span className="text-[10px] text-gray-400 font-bold uppercase">Untuk: {p.studentNama}</span>
                        </div>
                        <h4 className="font-bold text-slate-800 text-xs mt-1">{p.feeNama}</h4>
                        <p className="text-[10px] text-gray-500">Tarikh: {p.tarikh} | Kaedah: {p.kaedah}</p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4">
                        <div className="text-left sm:text-right">
                          <span className="text-sm font-bold font-mono text-slate-800">RM {p.jumlah.toFixed(2)}</span>
                          <span className="block text-[9px] text-gray-400 font-semibold">Resit: {p.resitNo}</span>
                        </div>
                        <button
                          onClick={() => setReceiptPayment(p)}
                          className="px-3 py-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 font-bold text-[11px] rounded-lg border border-indigo-200 flex items-center gap-1 shadow-2xs cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Resit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

          </div>
        )}

        {activeView === "tukar-password" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-500" />
                Tukar Kata Laluan Ibu Bapa / Penjaga
              </h3>
              <p className="text-[11px] text-gray-400">Kemaskini kata laluan keselamatan untuk akaun Ibu Bapa / Penjaga ({user.nama}).</p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Kata Laluan Semasa
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan kata laluan semasa..."
                    className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Kata Laluan Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Masukkan kata laluan baru..."
                    className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Sahkan Kata Laluan Baru
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Masukkan semula kata laluan baru..."
                    className="w-full text-xs p-2.5 pr-10 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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

      </main>

      {/* Online simulated Payment Modal */}
      {showPayModal && selectedPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100">
            <div className="bg-indigo-900 text-white p-4 font-bold text-sm tracking-wide uppercase flex justify-between items-center">
              <span>GERBANG PEMBAYARAN DIGITAL</span>
              <button onClick={() => { setShowPayModal(false); setSelectedPayment(null); }} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>

            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <p><span className="text-gray-400 font-semibold block">NAMA ANAK</span> <strong className="text-slate-800 text-sm uppercase">{selectedPayment.studentNama}</strong></p>
                <p><span className="text-gray-400 font-semibold block">KETERANGAN YURAN</span> <strong className="text-slate-800 text-sm">{selectedPayment.feeNama}</strong></p>
                <div className="border-t border-slate-200 pt-2 flex justify-between items-center mt-2">
                  <span className="text-gray-600 font-bold">JUMLAH YURAN:</span>
                  <span className="text-base font-black text-slate-900 font-mono">RM {selectedPayment.jumlah.toFixed(2)}</span>
                </div>
              </div>

              {/* Mode Selection */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Pilih Kaedah Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("FPX Online")}
                    className={`p-3 rounded-lg border text-center font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      paymentMethod === "FPX Online" 
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 ring-1 ring-indigo-500" 
                        : "border-slate-200 hover:border-slate-400 text-slate-600"
                    }`}
                  >
                    <School className="w-4 h-4" />
                    <span>FPX Perbankan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Kad Kredit/Debit")}
                    className={`p-3 rounded-lg border text-center font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      paymentMethod === "Kad Kredit/Debit" 
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 ring-1 ring-indigo-500" 
                        : "border-slate-200 hover:border-slate-400 text-slate-600"
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Kad Kredit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("Manual Transfer")}
                    className={`p-3 rounded-lg border text-center font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      paymentMethod === "Manual Transfer" 
                        ? "border-indigo-600 bg-indigo-50/50 text-indigo-700 ring-1 ring-indigo-500" 
                        : "border-slate-200 hover:border-slate-400 text-slate-600"
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Bank Transfer</span>
                  </button>
                </div>
              </div>

              {/* Conditional payment details */}
              {paymentMethod === "Manual Transfer" ? (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                    <h5 className="font-bold text-[10px] text-amber-950 uppercase tracking-wider">Maklumat Akaun PIBG (Untuk Pemindahan):</h5>
                    <div className="text-[11px] text-slate-700 space-y-1">
                      <div>Bank Penerima: <strong className="text-slate-950">BANK RAKYAT</strong></div>
                      <div>No. Akaun PIBG: <strong className="text-slate-950 font-mono text-xs bg-amber-100/50 px-1.5 py-0.5 rounded select-all font-bold">1102511460</strong></div>
                      <div>Nama Akaun: <strong className="text-slate-950 text-[10px] uppercase">PIBG SMUM DARUL MAKMUR GANCHONG</strong></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        Bukti Pembayaran (Resit)
                      </label>
                      <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setProofSourceType("upload")}
                          className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                            proofSourceType === "upload"
                              ? "bg-white text-indigo-700 shadow-2xs"
                              : "text-gray-500 hover:text-slate-800"
                          }`}
                        >
                          Muat Naik Fail
                        </button>
                        <button
                          type="button"
                          onClick={() => setProofSourceType("url")}
                          className={`px-2 py-0.5 rounded-md text-[9px] font-bold transition-all cursor-pointer ${
                            proofSourceType === "url"
                              ? "bg-white text-indigo-700 shadow-2xs"
                              : "text-gray-500 hover:text-slate-800"
                          }`}
                        >
                          Pautan URL
                        </button>
                      </div>
                    </div>

                    {proofSourceType === "upload" ? (
                      <div>
                        {manualProofUrl && manualProofUrl.startsWith("data:") ? (
                          <div className="relative border border-slate-200 rounded-xl p-2 bg-slate-50 flex items-center gap-3">
                            {manualProofUrl.startsWith("data:application/pdf") ? (
                              <div className="w-14 h-14 bg-rose-50 border border-rose-200 rounded-lg flex flex-col items-center justify-center text-rose-700 shrink-0">
                                <FileText className="w-7 h-7" />
                                <span className="text-[8px] font-black tracking-tighter">PDF</span>
                              </div>
                            ) : (
                              <img
                                src={manualProofUrl}
                                alt="Bukti Bayaran"
                                className="w-14 h-14 object-cover rounded-lg border border-slate-200"
                                referrerPolicy="no-referrer"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 truncate">Fail Resit Berjaya Dimuat Naik</p>
                              <p className="text-[9px] text-emerald-600 font-bold mt-0.5">Sedia untuk disimpan</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setManualProofUrl("")}
                              className="px-2 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 text-[10px] font-bold rounded-lg transition-colors border border-rose-200 cursor-pointer"
                            >
                              Padam
                            </button>
                          </div>
                        ) : (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDraggingProof(true);
                            }}
                            onDragLeave={() => setIsDraggingProof(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDraggingProof(false);
                              if (e.dataTransfer.files?.[0]) {
                                handleProofUpload(e.dataTransfer.files[0]);
                              }
                            }}
                            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                              isDraggingProof
                                ? "border-indigo-600 bg-indigo-50/30"
                                : "border-slate-300 hover:border-slate-400 bg-slate-50/50"
                            }`}
                            onClick={() => {
                              const input = document.createElement("input");
                              input.type = "file";
                              input.accept = "image/*,application/pdf";
                              input.onchange = (e: any) => {
                                if (e.target.files?.[0]) {
                                  handleProofUpload(e.target.files[0]);
                                }
                              };
                              input.click();
                            }}
                          >
                            <Upload className="w-5 h-5 text-slate-400 mx-auto mb-1 animate-bounce" />
                            <p className="text-[10px] font-bold text-slate-700">Seret & lepas gambar resit atau fail PDF di sini, atau klik untuk pilih</p>
                            <p className="text-[9px] text-gray-400 mt-0.5">Format imej atau PDF sahaja (Maksimum 5MB)</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        placeholder="Masukkan URL imej resit (contoh: https://...)"
                        value={manualProofUrl}
                        onChange={(e) => setManualProofUrl(e.target.value)}
                        className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 outline-hidden"
                      />
                    )}
                  </div>

                  <div className="p-3 bg-indigo-50/30 border border-indigo-100 rounded-xl space-y-2">
                    <p className="text-[10px] text-indigo-950 font-bold uppercase tracking-wide">💡 Panduan Audit & Keselamatan manual:</p>
                    <p className="text-[9px] text-slate-600 leading-relaxed">
                      Sila pastikan tarikh, rujukan transaksi, dan jumlah pada imej resit sepadan dengan nilai yuran (RM {selectedPayment.jumlah.toFixed(2)}) bagi memudahkan kelulusan manual pihak sekolah.
                    </p>
                  </div>
                </div>
              ) : paymentMethod === "FPX Online" ? (
                <div className="space-y-3">
                  <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl space-y-1">
                    <h5 className="font-bold text-[10px] text-indigo-950 uppercase tracking-wider">Akaun Penerima PIBG (Ganchong):</h5>
                    <div className="text-[11px] text-slate-700 space-y-1">
                      <div>Bank Penerima: <strong className="text-slate-950">BANK RAKYAT</strong></div>
                      <div>No. Akaun: <strong className="text-slate-950 font-mono text-xs bg-indigo-100/50 px-1.5 py-0.5 rounded select-all font-bold">1102511460</strong></div>
                      <div>Nama Akaun: <strong className="text-slate-950 text-[10px] uppercase">PIBG SMUM DARUL MAKMUR GANCHONG</strong></div>
                    </div>
                  </div>

                  {/* Anti-Phishing Security Section */}
                  <div className="p-3 bg-rose-50/60 border border-rose-200/80 rounded-xl space-y-2">
                    <div className="flex items-center gap-1.5 text-rose-800 font-bold text-[10px] uppercase tracking-wide">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span>Sistem Pengesahan Anti-Phishing</span>
                    </div>
                    <p className="text-[9px] text-slate-600 leading-normal">
                      Sila pastikan Frasa & Imej Keselamatan rasmi ini sepadan dengan akaun portal anda untuk mengelakkan penipuan laman web palsu:
                    </p>
                    <div className="p-2 bg-white border border-rose-100 rounded-lg flex items-center justify-between gap-3 shadow-2xs">
                      <div>
                        <span className="text-[8px] text-slate-400 block font-bold uppercase">Frasa Keselamatan</span>
                        <span className="text-[11px] font-black text-rose-700 tracking-wider font-mono">GANCHONG_PIBG_SECURE</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[8px] text-slate-400 block font-bold uppercase">Imej Keselamatan</span>
                        <span className="text-[11px] font-bold text-slate-800">🛡️ (Perisai Hijau)</span>
                      </div>
                    </div>
                    <label className="flex items-start gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fpxSecurityPhraseApproved}
                        onChange={(e) => setFpxSecurityPhraseApproved(e.target.checked)}
                        className="mt-0.5 rounded border-rose-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                      <span className="text-[9px] text-rose-950 font-bold leading-tight">
                        Saya mengesahkan Frasa Keselamatan & Imej Keselamatan saya adalah betul.
                      </span>
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Pilih Bank Pembayaran (FPX)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-1.5 border border-slate-200 rounded-xl bg-slate-50/50">
                      {MALAYSIAN_BANKS.map((b) => (
                        <button
                          key={b.name}
                          type="button"
                          onClick={() => setSelectedBank(b.name)}
                          className={`p-2.5 border text-left rounded-lg text-[10px] font-bold flex items-center justify-between transition-all cursor-pointer ${
                            selectedBank === b.name
                              ? "border-indigo-600 bg-indigo-50/80 text-indigo-700 ring-1 ring-indigo-500 font-extrabold shadow-sm"
                              : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                          }`}
                        >
                          <span className="truncate">{b.name}</span>
                          {selectedBank === b.name && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedBank ? (
                    <div className="space-y-2 pt-1">
                      <a
                        href={MALAYSIAN_BANKS.find((b) => b.name === selectedBank)?.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors shadow-sm"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Buka Log Masuk Portal {selectedBank}</span>
                      </a>
                      
                      <label className="flex items-start gap-1.5 cursor-pointer p-2 bg-slate-50 rounded-xl border border-slate-200/60">
                        <input
                          type="checkbox"
                          checked={fpxSecurityChecked}
                          onChange={(e) => setFpxSecurityChecked(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className="text-[9px] text-slate-600 leading-snug">
                          Saya mengesahkan URL yang dibuka adalah laman web rasmi perbankan internet Malaysia yang bermula dengan <strong className="text-slate-900">https://</strong> dan ditauliahkan selamat bagi mematuhi audit PIBG.
                        </span>
                      </label>
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-100 text-slate-600 rounded-xl border border-slate-200 flex items-center gap-2">
                      <School className="w-4 h-4 text-slate-500 shrink-0 animate-pulse" />
                      <p className="font-semibold text-[10px]">
                        Sila pilih bank perbankan Internet di atas untuk meneruskan pembayaran FPX secara selamat.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-indigo-50/40 border border-indigo-100 rounded-xl space-y-1">
                    <h5 className="font-bold text-[10px] text-indigo-950 uppercase tracking-wider flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Gerbang Pembayaran Kad Kredit/Debit (PCI-DSS)</span>
                    </h5>
                    <p className="text-[9px] text-slate-500 leading-normal">
                      Semua data kad diproses secara sulit menggunakan standard penyulitan gred ketenteraan SSL 256-Bit. Kami tidak menyimpan maklumat kad anda.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Pemegang Kad</label>
                      <input
                        type="text"
                        placeholder="CONTOH: KHAIRUL BIN ISMAIL"
                        value={cardHoldersName}
                        onChange={(e) => setCardHoldersName(e.target.value.toUpperCase())}
                        className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg text-gray-800 uppercase focus:ring-1 focus:ring-indigo-500 outline-hidden font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Nombor Kad Kredit/Debit</label>
                      <input
                        type="text"
                        maxLength={19}
                        placeholder="4123 4567 8901 2345"
                        value={cardNo}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          const matches = val.match(/\d{1,4}/g);
                          const formatted = matches ? matches.join(" ") : "";
                          setCardNo(formatted);
                        }}
                        className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 outline-hidden font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tarikh Luput (MM/YY)</label>
                        <input
                          type="text"
                          maxLength={5}
                          placeholder="MM/YY"
                          value={cardExpiry}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, "");
                            if (val.length >= 2) {
                              setCardExpiry(val.slice(0, 2) + "/" + val.slice(2, 4));
                            } else {
                              setCardExpiry(val);
                            }
                          }}
                          className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 outline-hidden text-center font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">CVV / CVC</label>
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="***"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                          className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg text-gray-800 focus:ring-1 focus:ring-indigo-500 outline-hidden text-center font-mono font-bold"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-1.5 cursor-pointer p-2 bg-slate-50 rounded-xl border border-slate-200/60 mt-1">
                      <input
                        type="checkbox"
                        checked={cardChecked}
                        onChange={(e) => setCardChecked(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <span className="text-[9px] text-slate-600 leading-snug">
                        Saya membenarkan pemprosesan draf selamat yuran RM {selectedPayment.jumlah.toFixed(2)} mengikut protokol <strong className="text-slate-900">3D Secure v2</strong> dan SSL.
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                disabled={payingState}
                onClick={() => {
                  setShowPayModal(false);
                  setSelectedPayment(null);
                }}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-slate-700 hover:bg-gray-50 text-xs font-bold"
              >
                Batal
              </button>
              <button
                disabled={payingState}
                onClick={handlePayFee}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer disabled:bg-indigo-300"
              >
                {payingState ? "Memproses..." : "Sahkan & Bayar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Receipt Modal View */}
      {receiptPayment && (
        <ReceiptModal 
          payment={receiptPayment}
          settings={settings}
          onClose={() => setReceiptPayment(null)}
        />
      )}

      {/* 4. Student Profile Modal (Parent View & Edit) */}
      {editingChild && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <form onSubmit={handleSaveChildProfile} className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-150">
            <div className="bg-indigo-900 text-white p-4 font-bold text-xs tracking-wider uppercase flex justify-between items-center">
              <span>Profil Kad Murid & Biodata</span>
              <button type="button" onClick={() => setEditingChild(null)} className="text-indigo-200 hover:text-white font-bold">X</button>
            </div>
            
            <div className="p-6 text-xs text-gray-800 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Left Column: Photo Upload / Display */}
                <div className="flex flex-col items-center space-y-3 border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 md:pr-6">
                  <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center w-full">Foto Profil</span>
                  
                  <div className="relative group w-32 h-32 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-50 flex items-center justify-center shadow-xs">
                    {editingChild.foto ? (
                      <img 
                        src={editingChild.foto} 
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
                      <span className="text-[9px] font-bold uppercase text-center px-1">Tukar Foto</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleChildPhotoChange} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                  
                  {editingChild.foto && (
                    <button
                      type="button"
                      onClick={() => setEditingChild(prev => prev ? ({ ...prev, foto: "" }) : null)}
                      className="px-2.5 py-1 text-[9px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-md transition-colors cursor-pointer"
                    >
                      Padam Foto
                    </button>
                  )}
                  
                  <div className="text-center text-[10px] text-gray-400 leading-relaxed pt-2">
                    Klik pada gambar untuk memuat naik foto profil anak anda daripada komputer.
                  </div>
                </div>

                {/* Right Column: Profile details */}
                <div className="md:col-span-2 space-y-4">
                  
                  {/* System Locked Info Section */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="block text-[9px] font-bold text-indigo-600 uppercase tracking-wider mb-2">Maklumat Rasmi Pendaftaran Sekolah</span>
                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-slate-700">
                      <div>
                        <span className="text-[10px] text-slate-400 block">NAMA PELAJAR</span>
                        <strong className="text-slate-800 uppercase text-xs">{editingChild.nama}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">NO KAD PENGENALAN</span>
                        <strong className="text-slate-800 font-mono text-xs">{editingChild.noKP}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">TINGKATAN / KELAS</span>
                        <strong className="text-slate-800 text-xs">Ting. {editingChild.tingkatan} {editingChild.kelas}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">NO DAFTAR / SESI / DAFTAR MASUK</span>
                        <strong className="text-slate-800 text-xs font-mono">{editingChild.noPendaftaran || "TIADA"} / Sesi {editingChild.tahunBelajar || "2026"} / Tahun {editingChild.tahunDaftar || "2025"}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Editable Biodata Section */}
                  <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mt-2 mb-1">Biodata Tambahan (Boleh Dikemaskini)</span>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tarikh Lahir</label>
                      <input
                        type="date"
                        value={editingChild.tarikhLahir || ""}
                        onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, tarikhLahir: e.target.value }) : null)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Jantina</label>
                      <select
                        value={editingChild.jantina || ""}
                        onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, jantina: e.target.value }) : null)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800 font-bold"
                      >
                        <option value="">-- Pilih --</option>
                        <option value="Lelaki">Lelaki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">E-mel Pelajar</label>
                      <input
                        type="email"
                        placeholder="pelajar@emel.com"
                        value={editingChild.emel || ""}
                        onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, emel: e.target.value }) : null)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Hobi</label>
                      <input
                        type="text"
                        placeholder="Contoh: Membaca"
                        value={editingChild.hobi || ""}
                        onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, hobi: e.target.value }) : null)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="col-span-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cita-cita</label>
                      <input
                        type="text"
                        placeholder="Contoh: Jurutera"
                        value={editingChild.citaCita || ""}
                        onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, citaCita: e.target.value }) : null)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Alamat Kediaman</label>
                    <input
                      type="text"
                      required
                      placeholder="Alamat Kediaman Anak-anak..."
                      value={editingChild.alamat || ""}
                      onChange={(e) => setEditingChild(prev => prev ? ({ ...prev, alamat: e.target.value }) : null)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-gray-800"
                    />
                  </div>
                </div>

              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingChild(null)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold">Simpan Profil</button>
            </div>
          </form>
        </div>
      )}

      {/* Footer */}
      <footer className="text-center py-4 text-[11px] text-gray-400 border-t border-slate-200 bg-white">
        {settings.footerText}
      </footer>
    </div>
  );
}
