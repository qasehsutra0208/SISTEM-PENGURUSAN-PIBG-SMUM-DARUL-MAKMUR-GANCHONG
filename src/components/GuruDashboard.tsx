import React, { useState, useEffect } from "react";
import { 
  LogOut, School, Users, CheckCircle, AlertCircle, Search, 
  Banknote, Receipt, Filter, Plus, Check, RefreshCw, Lock, Eye, EyeOff, XCircle
} from "lucide-react";
import { Student, Payment, SystemSettings, Fee } from "../types";
import ReceiptModal from "./ReceiptModal";

interface GuruDashboardProps {
  user: any;
  settings: SystemSettings;
  onLogout: () => void;
}

export default function GuruDashboard({ user, settings, onLogout }: GuruDashboardProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFeeFilter, setSelectedFeeFilter] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("Semua");
  
  // Cash Collection Modal State
  const [showPayModal, setShowPayModal] = useState(false);
  const [targetStudent, setTargetStudent] = useState<Student | null>(null);
  const [targetPayment, setTargetPayment] = useState<Payment | null>(null);
  const [cashCollectedAmount, setCashCollectedAmount] = useState<number>(0);
  
  // Selected Payment to view receipt
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  // View State & Password change states
  const [activeView, setActiveView] = useState<"dashboard" | "tukar-password">("dashboard");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
          role: "guru",
          userId: user.id,
          currentPassword,
          newPassword
        })
      });
      const data = await res.json();
      if (data.success) {
        alert("Kata laluan Guru berjaya ditukar!");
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

  // Load teacher class data
  const loadData = async () => {
    setLoading(true);
    try {
      const [stdRes, payRes, feeRes] = await Promise.all([
        fetch("/api/students"),
        fetch("/api/payments"),
        fetch("/api/fees")
      ]);
      const stdData = await stdRes.json();
      const payData = await payRes.json();
      const feeData = await feeRes.json();

      setStudents(stdData);
      setPayments(payData);
      setFees(feeData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter students based on Guru's class
  // e.g., user.kelasMengajar is "5 Al-Khawarizmi"
  // Let's parse tingkatan ("5") and kelas ("Al-Khawarizmi")
  const teacherClassString = user.kelasMengajar || ""; // "5 Al-Khawarizmi"
  const parts = teacherClassString.split(" ");
  const tingkatanNum = parts[0] || ""; // "5"
  const kelasName = parts.slice(1).join(" ") || ""; // "Al-Khawarizmi"

  const classStudents = students.filter(s => {
    return s.tingkatan === tingkatanNum && s.kelas.toLowerCase().trim() === kelasName.toLowerCase().trim();
  });

  const handleRecordPayment = async () => {
    if (!targetPayment) return;
    
    try {
      const res = await fetch(`/api/payments/${targetPayment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Sudah Bayar",
          kaedah: "Tunai",
          dikemaskiniOleh: user.nama, // name of Guru
          tarikh: new Date().toISOString().split("T")[0]
        })
      });
      const data = await res.json();
      if (data.success) {
        // Success
        setShowPayModal(false);
        setTargetStudent(null);
        setTargetPayment(null);
        loadData();
      }
    } catch (err) {
      alert("Gagal merekod bayaran.");
    }
  };

  const handleResetPayment = async (id: string) => {
    if (!confirm("Batal resit dan set semula rekod bayaran ini kepada BELUM BAYAR?")) return;
    try {
      const res = await fetch(`/api/payments/${id}/reset`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        loadData();
        alert("Resit dan bayaran berjaya dibatalkan!");
      } else {
        alert("Gagal membatalkan bayaran.");
      }
    } catch (e) {
      alert("Gagal memproses.");
    }
  };

  // Get payments for class students
  const classStudentIds = classStudents.map(cs => cs.id);
  const classPayments = payments.filter(p => {
    if (!classStudentIds.includes(p.studentId)) return false;
    const student = classStudents.find(s => s.id === p.studentId);
    if (!student) return false;
    const studentYear = parseInt(student.tahunBelajar || "2026");
    const paymentYear = parseInt(p.tahunBelajar || "2026");
    const regYear = parseInt(student.tahunDaftar || "2025");

    // Do not show payments before student registered
    if (paymentYear < regYear) return false;

    // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
    const isPIBG = (p.feeKategori || "").toUpperCase().includes("PIBG") || 
                   (p.feeNama || "").toUpperCase().includes("PIBG");
    if (String(student.tingkatan) === "5" && paymentYear > studentYear) {
      return false;
    }

    // Check if student is in Tingkatan 1, 2, or 3: only show PIBG fees for current year
    if (paymentYear === studentYear && ["1", "2", "3"].includes(String(student.tingkatan))) {
      if (!isPIBG) return false;
    }

    return true;
  });

  const filteredPayments = classPayments.filter(p => {
    const matchesSearch = p.studentNama.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.feeNama.toLowerCase().includes(searchTerm.toLowerCase());
    
    const standardCategories = ["Yuran PIBG", "Yuran Asrama", "Sumbangan", "Bayaran Aktiviti", "Bayaran Tambahan"];
    const matchesFee = selectedFeeFilter === "Semua" || 
      (selectedFeeFilter === "Lain-lain" 
        ? (!p.feeKategori || !standardCategories.includes(p.feeKategori) || p.feeKategori.toLowerCase().includes("lain") || p.feeKategori.toLowerCase().includes("khas") || p.feeKategori.toLowerCase().includes("custom")) 
        : p.feeKategori === selectedFeeFilter);

    const matchesStatus = statusFilter === "Semua" || p.status === statusFilter;
    
    return matchesSearch && matchesFee && matchesStatus;
  });

  // Calculate statistics for this teacher's class
  const totalStudentsInClass = classStudents.length;
  const totalPaidCount = classPayments.filter(p => p.status === "Sudah Bayar").length;
  const totalUnpaidCount = classPayments.filter(p => p.status === "Belum Bayar").length;
  const totalCollectedAmount = classPayments
    .filter(p => p.status === "Sudah Bayar" && !(p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")))
    .reduce((sum, p) => sum + p.jumlah, 0);

  const totalCollectedBefore = classPayments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) < 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const totalCollectedCurrent = classPayments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) === 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const totalCollectedAfter = classPayments
    .filter(p => {
      if (p.status !== "Sudah Bayar") return false;
      if (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik")) return false;
      const yr = p.tahunBelajar || "2026";
      return parseInt(yr) > 2026;
    })
    .reduce((sum, p) => sum + p.jumlah, 0);

  const pendingConfirmation = classPayments.filter(p => p.status === "Menunggu Pengesahan");

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col justify-between" id="guru-dashboard-root">
      {/* Top Navigation */}
      <header className="bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src={settings.logoSekolah || "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=80&h=80"} 
              alt="Logo Sekolah" 
              className="w-10 h-10 object-contain rounded-md bg-white/10 p-0.5"
              referrerPolicy="no-referrer"
            />
            <div>
              <span className="font-bold text-sm tracking-wide block uppercase">GURU CLASSROOM PORTAL</span>
              <span className="text-[11px] text-indigo-200 block font-semibold leading-tight">{settings.namaSekolah}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold uppercase">{user.nama}</p>
              <p className="text-[10px] text-indigo-300 font-bold">Guru Kelas: Tingkatan {user.kelasMengajar}</p>
            </div>
            <button 
              onClick={() => setActiveView(activeView === "dashboard" ? "tukar-password" : "dashboard")}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                activeView === "tukar-password" 
                  ? "bg-amber-500 hover:bg-amber-600 text-white" 
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{activeView === "dashboard" ? "Tukar Password" : "Utama"}</span>
            </button>

            <button 
              onClick={onLogout}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Log Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-6 flex-1 w-full space-y-6">
        
        {activeView === "dashboard" && (
          <div className="space-y-6">
          {/* Banner */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Selamat Sejahtera, {user.nama}</h1>
            <p className="text-xs text-gray-500 mt-1">
              Sebagai Guru Kelas <strong>Tingkatan {user.kelasMengajar}</strong>, anda boleh melihat rekod, mengutip tunai di kelas, dan mengeluarkan resit rasmi secara bersemuka kepada ibu bapa.
            </p>
          </div>
          <button 
            onClick={loadData}
            className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-300"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Segarkan Data
          </button>
        </div>

        {/* Dashboard Class Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Pelajar Kelas</span>
              <span className="text-sm font-bold text-slate-800">{totalStudentsInClass} orang</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Sudah Bayar Yuran</span>
              <span className="text-sm font-bold text-emerald-600">{totalPaidCount} rekod</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-rose-50 text-rose-600 p-2.5 rounded-lg">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Belum Bayar</span>
              <span className="text-sm font-bold text-rose-600">{totalUnpaidCount} rekod</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-amber-50 text-amber-600 p-2.5 rounded-lg">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Jumlah Kutipan</span>
              <span className="text-sm font-bold text-slate-800">RM {totalCollectedAmount}</span>
            </div>
          </div>

          {/* New Year breakdown for class teacher */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-amber-50 text-amber-600 p-2.5 rounded-lg">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Sebelum</span>
              <span className="text-sm font-bold text-amber-600 font-mono">RM {totalCollectedBefore}</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-lg">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Semasa</span>
              <span className="text-sm font-bold text-emerald-600 font-mono">RM {totalCollectedCurrent}</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="bg-indigo-50 text-indigo-600 p-2.5 rounded-lg">
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 block uppercase">Kutipan Sesi Seterusnya</span>
              <span className="text-sm font-bold text-indigo-600 font-mono">RM {totalCollectedAfter}</span>
            </div>
          </div>
        </div>

        {/* Pending approvals if any */}
        {pendingConfirmation.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              <h3 className="font-bold text-sm text-amber-900 uppercase tracking-tight">
                Tindakan Diperlukan: ({pendingConfirmation.length}) Pengesahan Bukti Pembayaran Ibu Bapa
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pendingConfirmation.map(pay => (
                <div key={pay.id} className="bg-white p-3 rounded-lg border border-amber-100 flex justify-between items-center gap-4 shadow-2xs">
                  <div className="text-xs">
                    <p className="font-bold text-slate-800 uppercase">{pay.studentNama}</p>
                    <p className="text-gray-500 font-semibold">{pay.feeNama} (RM {pay.jumlah})</p>
                    {pay.buktiBayaran && (
                      <a href={pay.buktiBayaran} target="_blank" rel="noreferrer" className="text-indigo-600 font-bold hover:underline block mt-1 text-[11px]">
                        👁️ Lihat Resit Muat Naik Penjaga
                      </a>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      const yes = confirm(`Sahkan bayaran RM${pay.jumlah} untuk ${pay.studentNama}?`);
                      if (yes) {
                        await fetch(`/api/payments/${pay.id}`, {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "Sudah Bayar", dikemaskiniOleh: user.nama })
                        });
                        loadData();
                      }
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-sm cursor-pointer transition-all flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Sahkan
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Payments Records Table for this Class */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Controls Bar */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <h2 className="font-bold text-slate-700 text-sm uppercase tracking-tight">Senarai Bayaran Yuran Pelajar Kelas Anda</h2>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2">
              {/* Search Bar */}
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Carian pelajar atau yuran..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs w-full sm:w-56 text-gray-800 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Fee filter */}
              <select
                value={selectedFeeFilter}
                onChange={(e) => setSelectedFeeFilter(e.target.value)}
                className="bg-white border border-slate-200 text-xs px-3 py-1.5 rounded-lg focus:outline-hidden text-gray-700"
              >
                <option value="Semua">Semua Kategori Yuran</option>
                <option value="Yuran PIBG">Yuran PIBG</option>
                <option value="Yuran Asrama">Yuran Asrama</option>
                <option value="Sumbangan">Sumbangan</option>
                <option value="Bayaran Aktiviti">Bayaran Aktiviti</option>
                <option value="Bayaran Tambahan">Bayaran Tambahan</option>
                <option value="Lain-lain">Lain-lain</option>
              </select>

              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white border border-slate-200 text-xs px-3 py-1.5 rounded-lg focus:outline-hidden text-gray-700"
              >
                <option value="Semua">Semua Status</option>
                <option value="Sudah Bayar">Sudah Bayar</option>
                <option value="Belum Bayar">Belum Bayar</option>
                <option value="Menunggu Pengesahan">Menunggu Pengesahan</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto">
            {filteredPayments.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                Tiada rekod bayaran pelajar dijumpai berdasarkan penapis atau carian.
              </div>
            ) : (
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <th className="p-4">Nama Pelajar</th>
                    <th className="p-4">Keterangan Yuran</th>
                    <th className="p-4 text-center">Jumlah (RM)</th>
                    <th className="p-4">Tarikh Bayar</th>
                    <th className="p-4">Kaedah</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          {(() => {
                            const std = classStudents.find(s => s.id === p.studentId);
                            if (std && std.foto) {
                              return (
                                <img 
                                  src={std.foto} 
                                  alt={p.studentNama} 
                                  referrerPolicy="no-referrer"
                                  className="w-8 h-8 rounded-full object-cover border border-slate-200"
                                />
                              );
                            }
                            return (
                              <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-500 font-extrabold text-[10px] font-mono">
                                {p.studentNama ? p.studentNama.split(" ").filter(Boolean).slice(0, 2).map(n => n[0]).join("") : "PL"}
                              </div>
                            );
                          })()}
                          <div>
                            <div className="font-bold text-slate-900 uppercase">{p.studentNama}</div>
                            <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                              Kelas: Tingkatan {p.studentTingkatan} {p.studentKelas}
                              {(() => {
                                const std = classStudents.find(s => s.id === p.studentId);
                                return ` | Daftar: ${std?.tahunDaftar || "2025"}`;
                              })()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-slate-800">{p.feeNama}</div>
                        <div className="text-[10px] text-indigo-500 mt-0.5 font-bold uppercase">{p.feeKategori}</div>
                      </td>
                      <td className="p-4 text-center font-bold text-slate-800 font-mono">
                        {p.jumlah.toFixed(2)}
                      </td>
                      <td className="p-4 text-gray-600 font-semibold font-mono">
                        {p.tarikh || "-"}
                      </td>
                      <td className="p-4">
                        {p.status === "Sudah Bayar" ? (
                          <span className="bg-slate-100 border border-slate-200 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono">
                            {p.kaedah}
                          </span>
                        ) : "-"}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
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
                          {p.status === "Belum Bayar" ? (
                            <button
                              onClick={() => {
                                const matchedStudent = classStudents.find(s => s.id === p.studentId) || null;
                                setTargetStudent(matchedStudent);
                                setTargetPayment(p);
                                setShowPayModal(true);
                              }}
                              className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs flex items-center gap-1 transition-colors cursor-pointer text-[10px]"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Kutip Tunai
                            </button>
                          ) : p.status === "Sudah Bayar" ? (
                            <>
                              <button
                                onClick={() => setReceiptPayment(p)}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-indigo-200 flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                title="Cetak Resit"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                Resit
                              </button>
                              <button
                                onClick={() => handleResetPayment(p.id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                title="Batal Resit & Bayaran"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Batal
                              </button>
                            </>
                          ) : (
                            <>
                              <span className="text-gray-400 font-semibold italic text-[11px] mr-1">Sila sahkan bukti di atas</span>
                              <button
                                onClick={() => handleResetPayment(p.id)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors flex items-center gap-1 font-bold text-[10px] cursor-pointer"
                                title="Batal Pengesahan"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Batal
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          </div>
          </div>
        )}

        {activeView === "tukar-password" && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-800 uppercase tracking-tight flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-500" />
                Tukar Kata Laluan Guru
              </h3>
              <p className="text-[11px] text-gray-400">Kemaskini kata laluan keselamatan untuk akaun Guru Kelas ({user.nama}).</p>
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

      {/* Cash Collection Modal */}
      {showPayModal && targetPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-100">
            <div className="bg-indigo-900 text-white p-4 font-bold text-sm tracking-wide uppercase">
              REKOD KUTIPAN TUNAI KELAS
            </div>
            
            <div className="p-6 space-y-4 text-xs text-gray-800">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <p><span className="text-gray-500 font-semibold block">NAMA PELAJAR</span> <strong className="text-slate-900 text-sm uppercase">{targetPayment.studentNama}</strong></p>
                <p><span className="text-gray-500 font-semibold block">KETERANGAN YURAN</span> <strong className="text-slate-900 text-sm">{targetPayment.feeNama}</strong></p>
                <p><span className="text-gray-500 font-semibold block">KATEGORI YURAN</span> <strong className="text-indigo-600 text-xs font-bold uppercase">{targetPayment.feeKategori}</strong></p>
                <div className="border-t border-slate-200 pt-2 flex justify-between items-center mt-2">
                  <span className="text-gray-600 font-bold">KADAR BAYARAN:</span>
                  <span className="text-lg font-bold text-slate-900 font-mono">RM {targetPayment.jumlah.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Pengesah Kutipan (Nama Guru)
                </label>
                <input
                  type="text"
                  disabled
                  value={user.nama}
                  className="w-full text-xs p-2 bg-slate-100 border border-slate-200 rounded-lg font-bold text-gray-600"
                />
              </div>

              <div className="p-3 bg-amber-50 text-amber-900 rounded-lg border border-amber-200">
                ⚠️ Dengan menekan &quot;SAHKAN KUTIPAN&quot;, anda mengesahkan telah menerima bayaran tunai sebanyak <strong>RM {targetPayment.jumlah.toFixed(2)}</strong> daripada murid secara fizikal di dalam kelas. Resit digital akan dikeluarkan serta-merta.
              </div>
            </div>

            <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                onClick={() => {
                  setShowPayModal(false);
                  setTargetPayment(null);
                  setTargetStudent(null);
                }}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-slate-700 hover:bg-gray-50 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={handleRecordPayment}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
              >
                Sah & Simpan Bayaran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptPayment && (
        <ReceiptModal 
          payment={receiptPayment}
          settings={settings}
          onClose={() => setReceiptPayment(null)}
        />
      )}

      {/* Footer */}
      <footer className="text-center py-4 text-[11px] text-gray-400 border-t border-slate-200 bg-white">
        {settings.footerText}
      </footer>
    </div>
  );
}
