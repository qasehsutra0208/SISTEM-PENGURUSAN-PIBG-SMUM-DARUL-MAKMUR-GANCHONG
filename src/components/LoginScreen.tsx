import React, { useState } from "react";
import { 
  User, 
  Shield, 
  GraduationCap, 
  Users, 
  Lock, 
  Phone, 
  Sparkles, 
  Coins, 
  FileText, 
  ArrowRight, 
  ShieldCheck, 
  Landmark,
  ChevronRight,
  Info,
  BarChart3,
  CreditCard,
  ArrowLeft,
  ShieldAlert
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SystemSettings } from "../types";

interface LoginScreenProps {
  settings: SystemSettings;
  onLoginSuccess: (user: any) => void;
}

// ========================================================
// HIGH-FIDELITY CUSTOM LOGO & DECORATION VECTOR COMPONENTS
// ========================================================

// 1. MUIP Education SDN BHD circular logo SVG
const MuipLogo = () => (
  <div className="relative z-10">
    <svg viewBox="0 0 120 120" className="w-28 h-28 sm:w-36 sm:h-36 relative z-10" id="muip-logo">
      {/* Double black rings with gold stroke */}
      <circle cx="60" cy="60" r="56" fill="white" stroke="#cfa12f" strokeWidth="2" />
      <circle cx="60" cy="60" r="51" fill="none" stroke="#1e293b" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="46" fill="none" stroke="#1e293b" strokeWidth="1" />
      
      {/* Inner circular text paths */}
      <path id="textPathTop" d="M 18,60 A 42,42 0 0,1 102,60" fill="none" />
      <path id="textPathBottom" d="M 102,60 A 42,42 0 0,1 18,60" fill="none" />
      
      <text className="font-black fill-slate-900 text-[6.5px] tracking-[0.08em]">
        <textPath href="#textPathTop" startOffset="50%" textAnchor="middle">
          MUIP EDUCATION
        </textPath>
      </text>
      
      <text className="font-black fill-slate-900 text-[6.5px] tracking-[0.1em]">
        <textPath href="#textPathBottom" startOffset="50%" textAnchor="middle">
          SDN BHD
        </textPath>
      </text>
      
      {/* Divider dots on left and right */}
      <circle cx="15.5" cy="60" r="1.5" fill="#cfa12f" />
      <circle cx="104.5" cy="60" r="1.5" fill="#cfa12f" />
      
      {/* Center golden tree with green leaves */}
      <g transform="translate(60, 62)">
        {/* Roots */}
        <path d="M -15,14 C -10,14 -12,24 -18,26 M -8,14 C -6,18 -8,24 -10,27 M 0,14 C 0,20 2,24 -2,28 M 8,14 C 6,18 8,24 10,27 M 15,14 C 10,14 12,24 18,26" stroke="#cfa12f" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        {/* Trunk */}
        <path d="M -4,14 C -3,7 -7,3 -9,-1 C -5,1 -3,1 -2,4 C -1,-1 -3,-5 -5,-9 C -2,-5 -1,-2 1,-0 C 2,-5 0,-9 -2,-13 C 1,-9 3,-6 4,-3 C 5,-7 4,-11 3,-14 C 6,-11 6,-6 6,-0 C 8,4 5,8 4,14 Z" fill="#cfa12f" />
        
        {/* Book under roots */}
        <path d="M -16,29 Q 0,24 16,29 M -16,29 L -16,31 Q 0,26 16,31 L 16,29" fill="none" stroke="#cfa12f" strokeWidth="1.2" strokeLinecap="round" />
        
        {/* Tree Canopy Leaves (Group of green leaves) */}
        <circle cx="-14" cy="1" r="3" fill="#15803d" />
        <circle cx="-10" cy="-4" r="3.5" fill="#166534" />
        <circle cx="-16" cy="-6" r="3.2" fill="#15803d" />
        <circle cx="-7" cy="-9" r="3.8" fill="#166534" />
        <circle cx="-12" cy="-12" r="3.5" fill="#22c55e" />
        <circle cx="-2" cy="-14" r="3.5" fill="#15803d" />
        <circle cx="-7" cy="-16" r="3.3" fill="#22c55e" />
        <circle cx="4" cy="-16" r="3.6" fill="#166534" />
        <circle cx="-2" cy="-19" r="3.4" fill="#22c55e" />
        <circle cx="9" cy="-12" r="3.5" fill="#15803d" />
        <circle cx="3" cy="-9" r="3.8" fill="#166534" />
        <circle cx="12" cy="-8" r="3.2" fill="#22c55e" />
        <circle cx="7" cy="-4" r="3.5" fill="#15803d" />
        <circle cx="13" cy="1" r="3" fill="#166534" />
        <circle cx="-5" cy="-3" r="4.2" fill="#15803d" />
        <circle cx="5" cy="-3" r="4.2" fill="#166534" />
        <circle cx="0" cy="-8" r="4.5" fill="#22c55e" />
        <circle cx="0" cy="1" r="4" fill="#166534" />
      </g>
    </svg>
  </div>
);

// 2. SMUMDMG Shield Logo SVG
const SmumdmgLogo = () => (
  <div className="relative z-10">
    <svg viewBox="0 0 120 140" className="w-28 h-28 sm:w-36 sm:h-36 relative z-10" id="smumdmg-logo">
      {/* Shield outer boundary */}
      <path 
        d="M 10,12 C 40,12 50,10 60,4 C 70,10 80,12 110,12 C 110,70 100,110 60,132 C 20,110 10,70 10,12 Z" 
        fill="#034427" 
        stroke="#cfa12f" 
        strokeWidth="2.5" 
        strokeLinejoin="round" 
      />
      
      {/* Inner shield for dual background */}
      <path 
        d="M 14,16 C 42,16 51,14 60,8 C 69,14 78,16 106,16 C 106,68 96,106 60,127 C 24,106 14,68 14,16 Z" 
        fill="white" 
      />
      
      {/* Lower black half overlay */}
      <path 
        d="M 14,64 L 106,64 C 106,85 96,106 60,127 C 24,106 14,85 14,64 Z" 
        fill="#111827" 
      />
      
      {/* Gold horizontal line separator */}
      <line x1="14" y1="64" x2="106" y2="64" stroke="#cfa12f" strokeWidth="2.5" />
      
      {/* Upper shield Arabic Calligraphy Text */}
      <text x="60" y="27" className="font-extrabold fill-[#cfa12f] text-[5px] text-center" textAnchor="middle" style={{ fontFamily: "serif" }}>
        المدرسة دار المعمور الثانوية الدينية كنجوغ
      </text>
      
      {/* Star and Crescent (centered in the middle-upper part) */}
      <g transform="translate(60, 50)">
        {/* Crescent Moon */}
        <path d="M -15,-1 A 15,15 0 1,0 10,-10 A 12,12 0 1,1 -5,1" fill="#cfa12f" />
        {/* Large 5-Point Star */}
        <polygon points="0,-11 2.5,-3 10,-3 4,1 6.5,9 0,4.5 -6.5,9 -4,1 -10,-3 -2.5,-3" fill="#cfa12f" />
      </g>
      
      {/* Year "19" "79" */}
      <text x="32" y="54" className="font-black fill-slate-900 text-[10px]" textAnchor="middle">19</text>
      <text x="88" y="54" className="font-black fill-slate-900 text-[10px]" textAnchor="middle">79</text>
      
      {/* Fountain Pen Nib in the exact center */}
      <path d="M 57,36 L 63,36 L 63,44 L 60,52 L 57,44 Z" fill="white" stroke="#111827" strokeWidth="1" />
      <circle cx="60" cy="42" r="1" fill="#111827" />
      <line x1="60" y1="42" x2="60" y2="52" stroke="#111827" strokeWidth="1" />

      {/* Open Quran Book at the bottom-center */}
      <g transform="translate(60, 78)">
        {/* Book base cover */}
        <path d="M -24,8 Q 0,0 24,8 L 22,12 Q 0,4 -22,12 Z" fill="#b45309" stroke="#cfa12f" strokeWidth="1" />
        {/* Book Pages left and right */}
        <path d="M -22,7 Q -11,0 0,7 L 0,2 Q -11,-5 -22,2 Z" fill="white" stroke="#cfa12f" strokeWidth="1" />
        <path d="M 22,7 Q 11,0 0,7 L 0,2 Q 11,-5 22,2 Z" fill="white" stroke="#cfa12f" strokeWidth="1" />
        
        {/* Arabic text on pages: "العلم", "نور", "الحياة" */}
        <text x="-11" y="4" className="fill-slate-900 text-[3.8px] font-bold" textAnchor="middle" style={{ fontFamily: "serif" }}>العلم</text>
        <text x="0" y="4" className="fill-slate-900 text-[3.2px] font-bold" textAnchor="middle" style={{ fontFamily: "serif" }}>نور</text>
        <text x="11" y="4" className="fill-slate-900 text-[3.8px] font-bold" textAnchor="middle" style={{ fontFamily: "serif" }}>الحياة</text>
      </g>

      {/* Banner text at the very bottom: "SMUMDMG" */}
      <g transform="translate(60, 102)">
        {/* Banner background */}
        <path d="M -28,0 L 28,0 L 24,10 L -24,10 Z" fill="#cfa12f" stroke="#111827" strokeWidth="0.75" />
        {/* Banner ends */}
        <path d="M -28,0 L -33,5 L -28,10 L -24,10 L -28,0 Z" fill="#9a3412" />
        <path d="M 28,0 L 33,5 L 28,10 L 24,10 L 28,0 Z" fill="#9a3412" />
        {/* Text */}
        <text x="0" y="7" className="font-black fill-[#034427] text-[6.5px] uppercase tracking-wider" textAnchor="middle">
          SMUMDMG
        </text>
      </g>
    </svg>
  </div>
);

// 3. Absolute Building Illustrations to replicate the real picture's surrounding layout
const LeftBuildingDecoration = () => (
  <div className="absolute left-0 bottom-0 top-0 w-96 pointer-events-none hidden xl:block z-0 opacity-80 select-none">
    <svg viewBox="0 0 320 800" className="w-full h-full text-emerald-800">
      {/* Green School Building (Left Dome structure) */}
      <path d="M -50,800 L -50,150 L 140,210 L 140,240 L 240,270 L 240,800 Z" fill="#a3e635" />
      <path d="M -50,800 L -50,150 L 140,210 L 140,240 L 240,270 L 240,800 Z" fill="#15803d" opacity="0.3" />
      {/* Roofing on the left structure */}
      <path d="M -60,155 L 150,215 L 145,195 L -60,140 Z" fill="#0f172a" />
      <path d="M 130,240 L 250,275 L 245,260 L 130,225 Z" fill="#1e293b" />
      
      {/* Grey structure pillars */}
      <rect x="-10" y="220" width="30" height="580" fill="#64748b" opacity="0.8" />
      <rect x="160" y="300" width="25" height="500" fill="#64748b" opacity="0.8" />

      {/* Arched windows (Islamic Arches) */}
      <g transform="translate(15, 260)" fill="#0f172a" opacity="0.9">
        <path d="M 10,60 L 10,20 C 10,10 15,5 25,5 C 35,5 40,10 40,20 L 40,60 Z" />
        <path d="M 55,65 L 55,25 C 55,15 60,10 70,10 C 80,10 85,15 85,25 L 85,65 Z" />
        <path d="M 10,140 L 10,100 C 10,90 15,85 25,85 C 35,85 40,90 40,100 L 40,140 Z" />
        <path d="M 55,145 L 55,105 C 55,95 60,90 70,90 C 80,90 85,95 85,105 L 85,145 Z" />
      </g>

      {/* Arabic Calligraphy "Muhammad" on left wall in beautiful blue */}
      <g transform="translate(45, 520) scale(1.6)" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.85">
        <path d="M 5,20 C 15,10 25,40 35,25 C 45,10 30,5 25,25 C 20,45 10,40 5,20" />
        <path d="M 12,30 C 18,35 24,35 30,30" strokeWidth="3.5" />
        <path d="M 15,10 Q 20,5 25,10" />
        <path d="M 22,42 Q 25,45 28,42" />
      </g>
    </svg>
  </div>
);

const RightBuildingDecoration = () => (
  <div className="absolute right-0 bottom-0 top-0 w-96 pointer-events-none hidden xl:block z-0 opacity-80 select-none">
    <svg viewBox="0 0 320 800" className="w-full h-full text-emerald-800">
      {/* Modern classroom wing with watchtower */}
      <path d="M 80,800 L 80,380 L 350,330 L 350,800 Z" fill="#a3e635" />
      <path d="M 80,800 L 80,380 L 350,330 L 350,800 Z" fill="#15803d" opacity="0.3" />
      {/* Pillars */}
      <rect x="90" y="395" width="20" height="405" fill="#64748b" opacity="0.8" />
      {/* Roofing */}
      <path d="M 70,385 L 360,330 L 360,315 L 70,370 Z" fill="#0f172a" />
      
      {/* Arched walkway grid */}
      <g fill="#0f172a" opacity="0.85" transform="translate(120, 410)">
        <rect x="10" y="30" width="30" height="90" rx="4" />
        <rect x="55" y="30" width="30" height="90" rx="4" />
        <rect x="100" y="30" width="30" height="90" rx="4" />
        <rect x="10" y="160" width="30" height="90" rx="4" />
        <rect x="55" y="160" width="30" height="90" rx="4" />
        <rect x="100" y="160" rx="4" />
      </g>
    </svg>
  </div>
);

// ==========================================
// AVATAR ILLUSTRATION COMPONENTS
// ==========================================

// 1. Admin Avatar Image (3D Render)
const AdminAvatar = () => (
  <img 
    src="/src/assets/images/avatar_admin_1784090759966.jpg" 
    alt="Admin Avatar" 
    referrerPolicy="no-referrer"
    className="w-24 h-24 rounded-full border-4 border-emerald-500/20 object-cover shadow-md transition-all duration-300 group-hover:scale-105 group-hover:border-emerald-500/50 bg-white"
  />
);

// 2. Parent Avatar Image (3D Render)
const ParentAvatar = () => (
  <img 
    src="/src/assets/images/avatar_parent_1784090800368.jpg" 
    alt="Parent Avatar" 
    referrerPolicy="no-referrer"
    className="w-24 h-24 rounded-full border-4 border-blue-500/20 object-cover shadow-md transition-all duration-300 group-hover:scale-105 group-hover:border-blue-500/50 bg-white"
  />
);

// 3. Teacher Avatar Image (3D Render)
const TeacherAvatar = () => (
  <img 
    src="/src/assets/images/avatar_teacher_1784090779419.jpg" 
    alt="Teacher Avatar" 
    referrerPolicy="no-referrer"
    className="w-24 h-24 rounded-full border-4 border-purple-500/20 object-cover shadow-md transition-all duration-300 group-hover:scale-105 group-hover:border-purple-500/50 bg-white"
  />
);

export default function LoginScreen({ settings, onLoginSuccess }: LoginScreenProps) {
  const [role, setRole] = useState<"admin" | "guru" | "parent">("parent");
  const [isFormVisible, setIsFormVisible] = useState(false);
  
  // Form fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [noKP, setNoKP] = useState("");
  const [noTel, setNoTel] = useState("");
  
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload: any = { role };
      if (role === "admin") {
        payload.username = username;
        payload.password = password;
      } else if (role === "guru") {
        payload.noKP = noKP;
        payload.noTel = noTel;
        payload.password = password || "guru123";
      } else {
        payload.noKP = noKP;
        payload.noTel = noTel;
        payload.password = password || "parent123";
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        onLoginSuccess(data.user);
      } else {
        setError(data.message || "Log masuk gagal. Sila semak semula maklumat anda.");
      }
    } catch (err) {
      setError("Ralat sambungan pelayan. Sila pastikan pelayan sedang aktif.");
    } finally {
      setLoading(false);
    }
  };

  // Helper to quickly fill the credentials for sandbox testing
  const handleAutofill = () => {
    setError("");
    if (role === "admin") {
      setUsername("admin");
      setPassword("admin123");
    } else if (role === "guru") {
      setNoKP("019-3456789");
      setNoTel("019-3456789");
      setPassword("guru123");
    } else {
      setNoKP("013-9458211");
      setNoTel("013-9458211");
      setPassword("parent123");
    }
  };

  const handleSelectRoleAndShowForm = (selectedRole: "admin" | "guru" | "parent") => {
    setError("");
    setRole(selectedRole);
    // Reset credentials fields on swap
    setUsername("");
    setPassword("");
    setNoKP("");
    setNoTel("");
    setIsFormVisible(true);
  };

  const bgImage = settings.backgroundImage || "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1800&q=80";

  return (
    <div 
      className="min-h-screen bg-slate-100 flex flex-col justify-between relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]" 
      id="login-screen-root"
      style={{
        backgroundImage: `url('${bgImage}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Absolute Neutral Dark Gradient for Depth and High Contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/40 via-slate-900/30 to-slate-950/75 pointer-events-none z-0"></div>

      {/* Core Top Bar decoration */}
      <div className="h-1.5 bg-[#cfa12f] w-full relative z-20"></div>

      {/* Main Glassmorphic Portal Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8 md:p-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="max-w-5xl w-full bg-white/92 backdrop-blur-md rounded-[32px] sm:rounded-[40px] shadow-2xl border border-white/50 overflow-hidden flex flex-col justify-between"
        >
          {/* Header Panel (Logos & Typography) */}
          <div className="pt-8 sm:pt-10 px-6 sm:px-10 flex flex-col items-center">
            {/* Top Logos side-by-side */}
            <div className="flex items-center justify-center gap-1 sm:gap-1.5 mb-4 sm:mb-6">
              {settings.logoSekolah && settings.logoSekolah !== "/src/assets/images/school_logo.jpg" ? (
                <div className="relative z-10">
                  <img 
                    src={settings.logoSekolah} 
                    alt="Logo Sekolah" 
                    className="w-28 h-28 sm:w-36 sm:h-36 object-contain relative z-10"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=80&h=80";
                    }}
                  />
                </div>
              ) : (
                <SmumdmgLogo />
              )}

              {settings.logoSampingan ? (
                <div className="relative z-10">
                  <img 
                    src={settings.logoSampingan} 
                    alt="Logo Sampingan" 
                    className="w-28 h-28 sm:w-36 sm:h-36 object-contain relative z-10"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=80&h=80";
                    }}
                  />
                </div>
              ) : (
                <MuipLogo />
              )}
            </div>

            {/* Title / Greetings with elegant font sizing */}
            <div className="flex flex-col items-center text-center max-w-2xl">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[#cfa12f] font-semibold text-xs sm:text-sm">✦ ───</span>
                <span 
                  className="text-[#0c391d] text-4xl sm:text-5xl italic font-normal px-2"
                  style={{ fontFamily: "'Great Vibes', cursive" }}
                >
                  Selamat Datang
                </span>
                <span className="text-[#cfa12f] font-semibold text-xs sm:text-sm">─── ✦</span>
              </div>
              <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-[#2c5339] mb-3">
                ke Sistem Pengurusan
              </span>
              
              <h1 className="text-[#034427] font-black text-xl sm:text-2xl tracking-tight leading-snug uppercase">
                PERSATUAN IBU BAPA DAN GURU (PIBG)
              </h1>
              <h1 className="text-[#034427] font-black text-base sm:text-xl tracking-tight leading-snug uppercase mt-1">
                SEKOLAH MENENGAH UGAMA (MUIP) DARUL MAKMUR GANCHONG
              </h1>
              
              <div className="w-12 h-[1px] bg-[#cfa12f] my-4"></div>
            </div>
          </div>

          {/* Dynamic Selection/Form Canvas */}
          <div className="px-4 sm:px-10 pb-8 flex flex-col items-center">
            <AnimatePresence mode="wait">
              {!isFormVisible ? (
                // ==========================================
                // SCREEN A: ROLE SELECTION CARDS (AS PICTURE)
                // ==========================================
                <motion.div 
                  key="role-selection"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  transition={{ duration: 0.3 }}
                  className="w-full flex flex-col items-center"
                >
                  <p className="text-slate-600 font-bold tracking-wider text-[11px] sm:text-xs text-center uppercase mb-8">
                    Sila pilih jenis akaun untuk log masuk
                  </p>

                  {/* 3 Columns Cards Layout */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 w-full max-w-4xl px-2">
                    
                    {/* CARD 1: ADMIN */}
                    <div 
                      className="group bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col items-center justify-between text-center cursor-pointer border-b-[8px] border-b-[#034427]"
                      onClick={() => handleSelectRoleAndShowForm("admin")}
                    >
                      <div className="flex flex-col items-center">
                        <AdminAvatar />
                        <h3 className="text-[#034427] font-black text-base uppercase tracking-widest mt-5">
                          ADMIN
                        </h3>
                        <p className="text-slate-500 text-xs font-semibold px-2 leading-relaxed mt-2.5 min-h-[44px] flex items-center justify-center">
                          Akses penuh sistem dan pengurusan data PIBG
                        </p>
                      </div>
                      
                      <button 
                        type="button"
                        className="w-full mt-6 py-3 px-4 bg-[#034427] hover:bg-[#02311c] text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md group-hover:scale-[1.02]"
                      >
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>LOG MASUK ADMIN</span>
                      </button>
                    </div>

                    {/* CARD 2: PARENT */}
                    <div 
                      className="group bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col items-center justify-between text-center cursor-pointer border-b-[8px] border-b-[#0256b9]"
                      onClick={() => handleSelectRoleAndShowForm("parent")}
                    >
                      <div className="flex flex-col items-center">
                        <ParentAvatar />
                        <h3 className="text-[#0256b9] font-black text-base uppercase tracking-widest mt-5">
                          PARENT
                        </h3>
                        <p className="text-slate-500 text-xs font-semibold px-2 leading-relaxed mt-2.5 min-h-[44px] flex items-center justify-center">
                          Semak maklumat anak dan pembayaran yuran
                        </p>
                      </div>

                      <button 
                        type="button"
                        className="w-full mt-6 py-3 px-4 bg-[#0256b9] hover:bg-[#014292] text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md group-hover:scale-[1.02]"
                      >
                        <Users className="w-4 h-4 shrink-0" />
                        <span>LOG MASUK PARENT</span>
                      </button>
                    </div>

                    {/* CARD 3: TEACHER */}
                    <div 
                      className="group bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col items-center justify-between text-center cursor-pointer border-b-[8px] border-b-[#5c2d91]"
                      onClick={() => handleSelectRoleAndShowForm("guru")}
                    >
                      <div className="flex flex-col items-center">
                        <TeacherAvatar />
                        <h3 className="text-[#5c2d91] font-black text-base uppercase tracking-widest mt-5">
                          TEACHER
                        </h3>
                        <p className="text-slate-500 text-xs font-semibold px-2 leading-relaxed mt-2.5 min-h-[44px] flex items-center justify-center">
                          Akses pengurusan kelas dan rekod pelajar
                        </p>
                      </div>

                      <button 
                        type="button"
                        className="w-full mt-6 py-3 px-4 bg-[#5c2d91] hover:bg-[#471f73] text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md group-hover:scale-[1.02]"
                      >
                        <GraduationCap className="w-4 h-4 shrink-0" />
                        <span>LOG MASUK TEACHER</span>
                      </button>
                    </div>

                  </div>

                  {/* Horizontal badges pill at the bottom */}
                  <div className="w-full max-w-4xl bg-slate-50/95 border border-slate-200/60 p-4 rounded-3xl sm:rounded-full flex flex-col sm:flex-row items-center justify-around gap-4 sm:gap-2 mt-12 shadow-sm">
                    <div className="flex items-center gap-2.5 text-slate-700 font-extrabold text-[11px] sm:text-xs">
                      <Users className="w-4 h-4 text-emerald-800" />
                      <span>Pengurusan Ahli PIBG</span>
                    </div>
                    <span className="hidden sm:inline text-slate-300">|</span>
                    <div className="flex items-center gap-2.5 text-slate-700 font-extrabold text-[11px] sm:text-xs">
                      <FileText className="w-4 h-4 text-emerald-800" />
                      <span>Maklumat & Notis</span>
                    </div>
                    <span className="hidden sm:inline text-slate-300">|</span>
                    <div className="flex items-center gap-2.5 text-slate-700 font-extrabold text-[11px] sm:text-xs">
                      <CreditCard className="w-4 h-4 text-emerald-800" />
                      <span>Pembayaran Yuran</span>
                    </div>
                    <span className="hidden sm:inline text-slate-300">|</span>
                    <div className="flex items-center gap-2.5 text-slate-700 font-extrabold text-[11px] sm:text-xs">
                      <BarChart3 className="w-4 h-4 text-emerald-800" />
                      <span>Laporan & Rekod</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                // ==========================================
                // SCREEN B: ACTUAL ROLE-SPECIFIC CREDENTIAL FORM
                // ==========================================
                <motion.div 
                  key="credential-form"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.3 }}
                  className="w-full max-w-md bg-white border border-slate-200/60 rounded-3xl p-6 sm:p-8 shadow-xl relative"
                >
                  {/* Back button */}
                  <button 
                    type="button"
                    onClick={() => setIsFormVisible(false)}
                    className="flex items-center gap-1.5 text-xs font-black text-[#034427] hover:text-[#0b633b] transition-colors uppercase tracking-wider mb-6 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Kembali ke Pemilihan Akaun</span>
                  </button>

                  <div className="mb-6">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                      {role === "admin" && <span className="text-[#034427]">Log Masuk Admin Portal</span>}
                      {role === "parent" && <span className="text-[#0256b9]">Log Masuk Ibu Bapa / Penjaga</span>}
                      {role === "guru" && <span className="text-[#5c2d91]">Log Masuk Guru / Tenaga Pengajar</span>}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Sila masukkan maklumat kredensial anda di bawah untuk mengakses sistem.
                    </p>
                  </div>

                  {/* Dynamic Error Alert */}
                  {error && (
                    <div className="mb-4 p-3.5 bg-red-50 text-red-700 rounded-xl text-xs font-semibold border border-red-100 flex items-start gap-2.5 animate-pulse">
                      <span className="p-1 rounded-full bg-red-100 text-red-600 shrink-0">⚠️</span>
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleLogin} className="space-y-4">
                    
                    {/* ADMIN FORM */}
                    {role === "admin" && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            ID Pengguna Admin
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#034427] transition-colors">
                              <User className="w-4 h-4" />
                            </span>
                            <input
                              type="text"
                              required
                              placeholder="Masukkan ID pengguna (e.g. admin)"
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#034427] focus:border-transparent focus:bg-white transition-all text-slate-800 font-semibold"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            Kata Laluan
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#034427] transition-colors">
                              <Lock className="w-4 h-4" />
                            </span>
                            <input
                              type="password"
                              required
                              placeholder="••••••••"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#034427] focus:border-transparent focus:bg-white transition-all text-slate-800 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* GURU / TEACHER FORM */}
                    {role === "guru" && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            No. Kad Pengenalan / No. Telefon Guru
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#5c2d91] transition-colors">
                              <Phone className="w-4 h-4" />
                            </span>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 850320-06-5321 atau 019-3456789"
                              value={noKP}
                              onChange={(e) => {
                                setNoKP(e.target.value);
                                setNoTel(e.target.value);
                              }}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5c2d91] focus:border-transparent focus:bg-white transition-all text-slate-800 font-semibold"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            Kata Laluan Guru
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#5c2d91] transition-colors">
                              <Lock className="w-4 h-4" />
                            </span>
                            <input
                              type="password"
                              required
                              placeholder="••••••••"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5c2d91] focus:border-transparent focus:bg-white transition-all text-slate-800 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* PARENT / IBU BAPA FORM */}
                    {role === "parent" && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            No. Kad Pengenalan Penjaga / No. Telefon
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#0256b9] transition-colors">
                              <User className="w-4 h-4" />
                            </span>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 750412-06-5123 atau 013-9458211"
                              value={noKP}
                              onChange={(e) => {
                                setNoKP(e.target.value);
                                setNoTel(e.target.value);
                              }}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0256b9] focus:border-transparent focus:bg-white transition-all text-slate-800 font-semibold"
                            />
                          </div>
                          <p className="text-[9px] sm:text-[10px] text-slate-400 mt-1.5 flex items-start gap-1 leading-tight">
                            <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                            <span>Sistem memadankan kad pengenalan penjaga dan rekod pembayaran pelajar secara automatik.</span>
                          </p>
                        </div>

                        <div>
                          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                            Kata Laluan (Pilihan)
                          </label>
                          <div className="relative group">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 group-focus-within:text-[#0256b9] transition-colors">
                              <Lock className="w-4 h-4" />
                            </span>
                            <input
                              type="password"
                              placeholder="Sila masukkan 'parent123' atau biarkan kosong"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              className="w-full text-xs sm:text-sm pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0256b9] focus:border-transparent focus:bg-white transition-all text-slate-800 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className={`w-full py-3.5 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg hover:shadow-xl transition-all flex justify-center items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wider ${
                        role === "admin" ? "bg-[#034427] hover:bg-[#02311c]" :
                        role === "guru" ? "bg-[#5c2d91] hover:bg-[#471f73]" :
                        "bg-[#0256b9] hover:bg-[#014292]"
                      }`}
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span>LOG MASUK SISTEM</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                  </form>

                  {/* Sandbox Credential autofill support - Beautiful Card */}
                  <div className="mt-6 p-4 rounded-xl border border-slate-100 bg-slate-50/80 space-y-2 relative">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                        <span>Maklumat Pengujian Sandbox</span>
                      </h4>
                      <button 
                        type="button"
                        onClick={handleAutofill}
                        className="text-[9px] font-black text-indigo-700 hover:text-indigo-950 uppercase tracking-wider flex items-center gap-0.5 cursor-pointer bg-indigo-50 px-2 py-0.5 rounded"
                      >
                        ⚡ Isi Cepat
                      </button>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200/50">
                      {role === "admin" && (
                        <p>ID: <strong className="font-mono text-emerald-700">admin</strong> &bull; Laluan: <strong className="font-mono text-emerald-700">admin123</strong></p>
                      )}
                      {role === "guru" && (
                        <p>No. Tel: <strong className="font-mono text-purple-700">019-3456789</strong> &bull; Laluan: <strong className="font-mono text-purple-700">guru123</strong></p>
                      )}
                      {role === "parent" && (
                        <p>No. Tel: <strong className="font-mono text-blue-700">013-9458211</strong> &bull; Laluan: <strong className="font-mono text-blue-700">parent123</strong></p>
                      )}
                    </div>
                  </div>

                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Unified Solid Green Bottom Footer Strap (As Picture) */}
          <div className="w-full bg-[#034427] text-white rounded-b-3xl sm:rounded-b-[38px] p-4 text-center space-y-1.5 mt-2 z-10">
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-black uppercase tracking-widest text-[#cfa12f]">
              <ShieldCheck className="w-4 h-4 text-[#cfa12f] shrink-0" />
              <span>BERSAMA MEMBINA GENERASI BERILMU BERAKHLAK</span>
            </div>
            <div className="text-[10px] sm:text-xs text-emerald-200/80 font-bold flex flex-wrap justify-center items-center gap-1.5">
              <span>ILMU &bull; IMAN &bull; AMAL</span>
              <span className="opacity-40">|</span>
              <span>© 2026 PIBG SMUM Darul Makmur Ganchong. Hak Cipta Terpelihara.</span>
            </div>
          </div>

        </motion.div>
      </main>

      {/* Hidden/Subtle Global status footer line under screen */}
      <footer className="text-center py-2 text-[9px] text-white/40 z-10 bg-black/10 backdrop-blur-xs">
        <p className="font-bold tracking-widest uppercase">Portal e-PIBG Pintar - Melindungi Data Anda Secara Selamat</p>
      </footer>
    </div>
  );
}
