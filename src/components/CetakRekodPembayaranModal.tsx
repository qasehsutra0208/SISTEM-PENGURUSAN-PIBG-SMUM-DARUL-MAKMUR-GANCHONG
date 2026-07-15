import React from "react";
import { X, Download, Landmark, ShieldAlert, FileSpreadsheet, Image, FileText } from "lucide-react";
import { Payment, SystemSettings, Student } from "../types";
import { downloadPDF, downloadWord, downloadImage, downloadExcelFormatted } from "../utils/exportUtils";
import { getEffectivePaymentAmount } from "./AdminDashboard";

interface CetakRekodPembayaranModalProps {
  isOpen: boolean;
  onClose: () => void;
  payments: Payment[];
  settings: SystemSettings;
  students: Student[];
}

export default function CetakRekodPembayaranModal({
  isOpen,
  onClose,
  payments,
  settings,
  students,
}: CetakRekodPembayaranModalProps) {
  if (!isOpen) return null;

  const today = new Date().toLocaleDateString("ms-MY", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Calculate stats for current records being printed
  const totalRecords = payments.length;
  const totalAmount = payments.reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
  const totalPaid = payments
    .filter((p) => p.status === "Sudah Bayar")
    .reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
  const totalUnpaid = payments
    .filter((p) => p.status === "Belum Bayar")
    .reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);
  const totalPending = payments
    .filter((p) => p.status === "Menunggu Pengesahan")
    .reduce((sum, p) => sum + getEffectivePaymentAmount(p, students), 0);

  const collectionRate = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;
  const fileName = `Laporan_Transaksi_Pembayaran_${new Date().toISOString().slice(0, 10)}`;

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
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Eksport & Muat Turun Rekod Transaksi</h3>
              <p className="text-[10px] text-gray-500">Pilih format fail di bawah untuk memuat turun dokumen audit rasmi mengikut data penapis semasa.</p>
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
            onClick={() => downloadPDF("pembayaran-printable-area", fileName)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Dokumen PDF</span>
          </button>
          
          <button
            onClick={() => downloadWord("pembayaran-printable-area", fileName)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Microsoft Word</span>
          </button>

          <button
            onClick={() => downloadExcelFormatted("pembayaran-printable-area", fileName)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Berformat</span>
          </button>

          <button
            onClick={() => downloadImage("pembayaran-printable-area", fileName, "png")}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Image className="w-4 h-4" />
            <span>Imej PNG</span>
          </button>

          <button
            onClick={() => downloadImage("pembayaran-printable-area", fileName, "jpeg")}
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
              id="pembayaran-printable-area" 
              className="bg-white p-12 w-[850px] shadow-md rounded-xl text-slate-800 border border-slate-200 font-sans"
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
                  <p className="font-bold text-slate-800">DOKUMEN KEWANGAN</p>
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
                LAPORAN KESELURUH REKOD TRANSAKSI PEMBAYARAN YURAN PIBG
              </h3>
              <p className="text-[9px] sm:text-[10px] text-slate-500 font-bold mt-1.5">
                Tarikh Laporan: <span className="text-slate-800">{today}</span> &bull; Status: <span className="text-indigo-700 font-bold uppercase">DIJANA AUTOMATIK</span>
              </p>
            </div>

            {/* Stats Summary Panel inside Printable Report */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="text-center border-r border-slate-200">
                <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Jumlah Dituntut</span>
                <span className="text-xs sm:text-sm font-black text-slate-700 font-mono">RM {totalAmount.toFixed(2)}</span>
                <span className="text-[8px] sm:text-[9px] text-gray-400 block mt-0.5">({totalRecords} Transaksi)</span>
              </div>
              <div className="text-center border-r border-slate-200">
                <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Telah Dikutip (Lulus)</span>
                <span className="text-xs sm:text-sm font-black text-emerald-600 font-mono">RM {totalPaid.toFixed(2)}</span>
                <span className="text-[8px] sm:text-[9px] text-emerald-600/70 block mt-0.5 font-bold">({collectionRate.toFixed(1)}% Kadar)</span>
              </div>
              <div className="text-center border-r border-slate-200">
                <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Tunggakan (Belum Bayar)</span>
                <span className="text-xs sm:text-sm font-black text-rose-600 font-mono">RM {totalUnpaid.toFixed(2)}</span>
              </div>
              <div className="text-center">
                <span className="text-[8px] sm:text-[9px] font-bold text-slate-400 block uppercase">Menunggu Pengesahan</span>
                <span className="text-xs sm:text-sm font-black text-amber-600 font-mono">RM {totalPending.toFixed(2)}</span>
              </div>
            </div>

            {/* TABLE OF RECORDS */}
            <div className="border border-slate-300 rounded-lg overflow-hidden mb-8">
              <table className="w-full text-left text-[9px] sm:text-[10px] border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300">
                  <tr>
                    <th className="p-2 border-r border-slate-300 w-8 text-center">Bil</th>
                    <th className="p-2 border-r border-slate-300 w-36">Pelajar</th>
                    <th className="p-2 border-r border-slate-300 w-16 text-center">Kelas</th>
                    <th className="p-2 border-r border-slate-300">Keterangan Yuran</th>
                    <th className="p-2 border-r border-slate-300 w-14 text-center">Sesi</th>
                    <th className="p-2 border-r border-slate-300 w-16 text-center">Tarikh</th>
                    <th className="p-2 border-r border-slate-300 w-14 text-center">Kaedah</th>
                    <th className="p-2 border-r border-slate-300 w-16 text-center">Status</th>
                    <th className="p-2 text-right w-16">Jumlah (RM)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-4 text-center text-slate-400">Tiada rekod transaksi pembayaran ditemui.</td>
                    </tr>
                  ) : (
                    payments.map((p, idx) => (
                      <tr key={p.id} className="hover:bg-slate-50/10">
                        <td className="p-2 border-r border-slate-200 text-center font-mono text-gray-400">{idx + 1}</td>
                        <td className="p-2 border-r border-slate-200 uppercase font-bold text-slate-900">{p.studentNama}</td>
                        <td className="p-2 border-r border-slate-200 text-center uppercase">T{p.studentTingkatan} {p.studentKelas}</td>
                        <td className="p-2 border-r border-slate-200">
                          <span className="font-bold text-slate-800 block">{p.feeNama}</span>
                          <span className="text-[8px] text-gray-400 block font-bold">{p.feeKategori || "Lain-lain"}</span>
                        </td>
                        <td className="p-2 border-r border-slate-200 text-center font-mono text-slate-600">{p.tahunBelajar || "2026"}</td>
                        <td className="p-2 border-r border-slate-200 text-center font-mono text-slate-500">{p.tarikh || "-"}</td>
                        <td className="p-2 border-r border-slate-200 text-center uppercase font-mono text-slate-500">{p.status === "Sudah Bayar" ? p.kaedah : "-"}</td>
                        <td className="p-2 border-r border-slate-200 text-center font-bold">
                          <span className={
                            p.status === "Sudah Bayar" ? "text-emerald-700" :
                            p.status === "Menunggu Pengesahan" ? "text-amber-700" : "text-rose-700"
                          }>
                            {p.status}
                          </span>
                        </td>
                        <td className="p-2 text-right font-bold font-mono">
                          {(() => {
                            const effAmt = getEffectivePaymentAmount(p, students);
                            if (effAmt === 0 && p.jumlah > 0) {
                              return (
                                <div className="text-right">
                                  <span className="text-[7px] text-teal-600 font-black block leading-none uppercase">Kongsi Keluarga</span>
                                  <span className="text-slate-400 line-through mr-1 text-[8px]">RM {p.jumlah.toFixed(2)}</span>
                                  <span>RM 0.00</span>
                                </div>
                              );
                            }
                            return `RM ${effAmt.toFixed(2)}`;
                          })()}
                        </td>
                      </tr>
                    ))
                  )}
                  <tr className="bg-slate-50 font-black border-t border-slate-300 text-[9px] sm:text-[10px]">
                    <td colSpan={8} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Kutipan Berjaya (Sudah Bayar)</td>
                    <td className="p-2 text-right font-mono text-emerald-600 font-bold">RM {totalPaid.toFixed(2)}</td>
                  </tr>
                  <tr className="bg-slate-50 font-black text-[9px] sm:text-[10px]">
                    <td colSpan={8} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Tunggakan Aktif (Belum Bayar)</td>
                    <td className="p-2 text-right font-mono text-rose-600 font-bold">RM {totalUnpaid.toFixed(2)}</td>
                  </tr>
                  <tr className="bg-slate-100 font-black border-t border-slate-400 text-[9px] sm:text-[10px]">
                    <td colSpan={8} className="p-2 border-r border-slate-300 text-right uppercase tracking-wider">Jumlah Keseluruhan Dituntut</td>
                    <td className="p-2 text-right font-mono text-indigo-700 font-bold">RM {totalAmount.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Legal Compliance and Verification Note */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 mb-8 leading-snug">
              <h4 className="font-bold text-[9px] text-slate-700 uppercase tracking-wide flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                <span>Nota Sijil Pengesahan Sistem & Pematuhan Audit</span>
              </h4>
              <p className="text-[8px] text-slate-500 leading-normal">
                Laporan transaksi pembayaran ini dijana secara automatik oleh <strong>Sistem Pengurusan Yuran & Aliran Kewangan PIBG (e-PIBG)</strong> berdasarkan rekod masa nyata. Semua kemasukan data yuran dan status pelunasan disokong oleh log sistem yang sah.
              </p>
            </div>

            {/* Signatures Panel */}
            <div className="grid grid-cols-3 gap-8 text-[9px] font-semibold text-slate-700 mt-12">
              <div className="space-y-12">
                <p>Disediakan Oleh,</p>
                <div className="border-t border-slate-500 pt-1.5">
                  <p className="font-bold text-slate-900 uppercase">.....................................................</p>
                  <p className="font-bold text-slate-850">BENDAHARI PIBG</p>
                  <p className="text-slate-500 mt-0.5 font-mono">Tarikh: .......................................</p>
                </div>
              </div>

              <div className="space-y-12">
                <p>Disemak Oleh,</p>
                <div className="border-t border-slate-500 pt-1.5">
                  <p className="font-bold text-slate-900 uppercase">.....................................................</p>
                  <p className="font-bold text-slate-850">PEMERIKSA KIRA-KIRA PIBG</p>
                  <p className="text-slate-500 mt-0.5 font-mono">Tarikh: .......................................</p>
                </div>
              </div>

              <div className="space-y-12">
                <p>Disahkan Oleh,</p>
                <div className="border-t border-slate-500 pt-1.5">
                  <p className="font-bold text-slate-900 uppercase">.....................................................</p>
                  <p className="font-bold text-slate-850">YANG DIPERTUA PIBG</p>
                  <p className="text-slate-500 mt-0.5 font-mono">Tarikh: .......................................</p>
                </div>
              </div>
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
