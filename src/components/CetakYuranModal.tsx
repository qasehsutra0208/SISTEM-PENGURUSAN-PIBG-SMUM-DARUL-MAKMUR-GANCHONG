import React from "react";
import { X, Download, Landmark, ShieldAlert, FileSpreadsheet, Image, FileText } from "lucide-react";
import { Fee, SystemSettings } from "../types";
import { downloadPDF, downloadWord, downloadImage, downloadExcelFormatted } from "../utils/exportUtils";

interface CetakYuranModalProps {
  isOpen: boolean;
  onClose: () => void;
  fees: Fee[];
  settings: SystemSettings;
}

export default function CetakYuranModal({
  isOpen,
  onClose,
  fees,
  settings,
}: CetakYuranModalProps) {
  if (!isOpen) return null;

  const today = new Date().toLocaleDateString("ms-MY", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const totalFees = fees.length;
  const totalAmount = fees.reduce((sum, f) => sum + f.jumlah, 0);
  const fileName = `Ketetapan_Yuran_PIBG_${new Date().toISOString().slice(0, 10)}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      
      {/* Modal Container */}
      <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Eksport & Muat Turun Struktur Yuran</h3>
              <p className="text-[10px] text-gray-500">Pilih format fail di bawah untuk memuat turun dokumen rasmi mengikut data semasa.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="self-end sm:self-center p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="p-4 bg-indigo-50/50 border-b border-slate-100 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            onClick={() => downloadPDF("yuran-printable-area", fileName)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Dokumen PDF</span>
          </button>
          
          <button
            onClick={() => downloadWord("yuran-printable-area", fileName)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Microsoft Word</span>
          </button>

          <button
            onClick={() => downloadExcelFormatted("yuran-printable-area", fileName)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Berformat</span>
          </button>

          <button
            onClick={() => downloadImage("yuran-printable-area", fileName, "png")}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Image className="w-4 h-4" />
            <span>Imej PNG</span>
          </button>

          <button
            onClick={() => downloadImage("yuran-printable-area", fileName, "jpeg")}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Image className="w-4 h-4" />
            <span>Imej JPEG</span>
          </button>
        </div>

        {/* Scrollable Printable Preview Area */}
        <div className="p-4 sm:p-8 overflow-auto flex-1 bg-slate-100 flex justify-start md:justify-center">
          <div className="min-w-[850px] mx-auto my-2">
            <div 
              id="yuran-printable-area" 
              className="bg-white p-12 w-[850px] shadow-md rounded-xl text-slate-800 border border-slate-200"
            >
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
                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right text-[8px] sm:text-[9px] font-mono text-slate-400">
                    <p>SULIT & PERIBADI</p>
                    <p className="font-bold text-slate-800">KETETAPAN YURAN</p>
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
              </div>

              {/* Title of Report */}
              <div className="text-center mb-6">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider border-b-2 border-slate-800 inline-block px-4 pb-1">
                  STRUKTUR SUMBANGAN & YURAN PIBG SESI 2026
                </h3>
                <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-1.5">
                  Tarikh Dokumen: <span className="text-slate-800">{today}</span> &bull; Bilangan Yuran: <span className="text-indigo-600">{totalFees} Struktur</span>
                </p>
              </div>

              {/* TABLE OF RECORDS */}
              <div className="border border-slate-300 rounded-lg overflow-hidden mb-8">
                <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300 w-10 text-center">Bil</th>
                      <th className="p-2 border-r border-slate-300">Nama Yuran / Perkara Sumbangan</th>
                      <th className="p-2 border-r border-slate-300 w-32">Kategori</th>
                      <th className="p-2 border-r border-slate-300 w-44">Sasaran Kelayakan</th>
                      <th className="p-2 text-right w-28">Jumlah (RM)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                    {fees.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-slate-400">Tiada rekod struktur yuran ditemui.</td>
                      </tr>
                    ) : (
                      fees.map((f, index) => (
                        <tr key={f.id} className="hover:bg-slate-50/10">
                          <td className="p-2 border-r border-slate-200 text-center font-mono">{index + 1}</td>
                          <td className="p-2 border-r border-slate-200 font-bold uppercase">{f.nama}</td>
                          <td className="p-2 border-r border-slate-200 text-indigo-700 uppercase font-semibold">{f.kategori}</td>
                          <td className="p-2 border-r border-slate-200">
                            {f.sasaran === "Semua" && <span className="bg-emerald-50 text-emerald-800 border border-emerald-100 px-1.5 py-0.5 rounded text-[8px] font-bold">SEMUA MURID</span>}
                            {f.sasaran === "Asrama sahaja" && <span className="bg-indigo-50 text-indigo-800 border border-indigo-100 px-1.5 py-0.5 rounded text-[8px] font-bold">MURID ASRAMA SAHAJA</span>}
                            {f.sasaran === "Tingkatan Spesifik" && (
                              <div className="flex flex-wrap gap-1">
                                <span className="bg-amber-50 text-amber-800 border border-amber-100 px-1.5 py-0.5 rounded text-[8px] font-bold">TINGKATAN:</span>
                                {f.tingkatanSpesifik?.map(t => (
                                  <span key={t} className="bg-slate-100 px-1 rounded text-[8px] font-mono">{t}</span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-2 text-right font-bold font-mono">RM {f.jumlah.toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                    <tr className="bg-slate-50 font-black border-t border-slate-300">
                      <td colSpan={4} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider text-[8px] sm:text-[9px]">Jumlah Kasar Keseluruhan</td>
                      <td className="p-2 text-right font-mono text-slate-900">RM {totalAmount.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Legal Compliance and Verification Note */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 mb-8 leading-snug">
                <h4 className="font-bold text-[9px] text-slate-700 uppercase tracking-wide flex items-center gap-1.5 mb-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Sumbangan Berdaftar PIBG SMUMMDG</span>
                </h4>
                <p className="text-[8px] text-slate-500 leading-normal">
                  Ketetapan dan kadar sumbangan ini telah diluluskan sebulat suara dalam <strong>Mesyuarat Agung Tahunan PIBG</strong> kali ke-34. Semua bayaran yuran adalah tertakluk kepada pengecualian bersasar di bawah kelulusan khas pengerusi/YDP PIBG sekolah bagi keluarga yang kurang berkemampuan.
                </p>
              </div>

              {/* Document Footer */}
              <div className="text-center text-[8px] text-gray-400 mt-12 border-t border-slate-200 pt-3">
                <p>{settings.footerText || "PIBG SMUM Darul Makmur Ganchong"}</p>
                <p className="mt-0.5 font-mono text-[7px]">Sistem dihoskan di bawah AI Studio Build Container &bull; Mukasurat 1 daripada 1</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
