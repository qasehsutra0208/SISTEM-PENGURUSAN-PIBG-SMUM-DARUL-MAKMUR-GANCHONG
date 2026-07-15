import React from "react";
import { X, Download, Landmark, FileSpreadsheet, Image, FileText } from "lucide-react";
import { Payment, SystemSettings } from "../types";
import { downloadPDF, downloadWord, downloadImage, downloadExcelFormatted } from "../utils/exportUtils";

interface ReceiptModalProps {
  payment: Payment | null;
  settings: SystemSettings;
  onClose: () => void;
}

export default function ReceiptModal({ payment, settings, onClose }: ReceiptModalProps) {
  if (!payment) return null;

  const fileName = `Resit_Bayaran_${payment.resitNo || payment.id || "Bayaran"}`;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      
      {/* Modal Container */}
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 text-sm uppercase tracking-tight">Eksport & Muat Turun Resit Rasmi</h3>
              <p className="text-[10px] text-gray-500">Pilih format fail di bawah untuk memuat turun resit pembayaran berdaftar ini.</p>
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
            onClick={() => downloadPDF("pibg-receipt-print-area", fileName)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Dokumen PDF</span>
          </button>
          
          <button
            onClick={() => downloadWord("pibg-receipt-print-area", fileName)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Microsoft Word</span>
          </button>

          <button
            onClick={() => downloadExcelFormatted("pibg-receipt-print-area", fileName)}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Berformat</span>
          </button>

          <button
            onClick={() => downloadImage("pibg-receipt-print-area", fileName, "png")}
            className="px-3.5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Image className="w-4 h-4" />
            <span>Imej PNG</span>
          </button>

          <button
            onClick={() => downloadImage("pibg-receipt-print-area", fileName, "jpeg")}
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
              id="pibg-receipt-print-area" 
              className="bg-white p-12 w-[850px] shadow-md rounded-xl text-slate-800 border border-slate-200 font-sans"
            >
            <div className="border-4 border-double border-slate-300 p-6 rounded-lg bg-amber-50/10">
                
              {/* School Header */}
              <div className="flex flex-col sm:flex-row items-center gap-4 border-b-2 border-slate-300 pb-4 mb-6">
                {settings.logoSekolah ? (
                  <img 
                    src={settings.logoSekolah} 
                    alt="Logo Sekolah" 
                    className="w-16 h-16 object-contain rounded-lg"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-indigo-50 border-2 border-indigo-200 flex flex-col items-center justify-center text-indigo-600 shrink-0 select-none">
                    <Landmark className="w-7 h-7" />
                  </div>
                )}
                <div className="text-center sm:text-left flex-1">
                  <h2 className="font-black text-sm sm:text-base text-slate-900 tracking-tight leading-snug uppercase">
                    {settings.namaSekolah}
                  </h2>
                  <p className="text-xs font-semibold text-slate-700">
                    {settings.namaPIBG}
                  </p>
                  <p className="text-[10px] text-gray-500 font-mono mt-0.5">
                    {settings.alamat} | Tel: {settings.noTelefon}
                  </p>
                </div>
                {settings.logoSampingan ? (
                  <img
                    src={settings.logoSampingan}
                    alt="Logo Sampingan"
                    className="w-16 h-16 object-contain shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 shrink-0 select-none">
                    <span className="text-[6px] font-bold text-center leading-none uppercase">LOGO<br/>SAMPINGAN</span>
                  </div>
                )}
              </div>

              {/* Receipt Title & Meta */}
              <div className="text-center mb-6">
                <h3 className="text-sm sm:text-base font-black text-slate-800 uppercase tracking-wider border-b border-dashed border-slate-400 inline-block px-4 pb-1">
                  RESIT RASMI PEMBAYARAN
                </h3>
                <div className="grid grid-cols-2 text-left mt-4 text-[10px] sm:text-xs font-mono bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div>
                    <p><span className="text-gray-500">No. Resit:</span> <strong className="text-slate-800">{payment.resitNo || "N/A (Belum Dijelaskan)"}</strong></p>
                    <p><span className="text-gray-500">Tarikh:</span> <strong className="text-slate-800">{payment.tarikh || "N/A"}</strong></p>
                  </div>
                  <div className="text-right">
                    <p><span className="text-gray-500">Kaedah:</span> <span className="bg-slate-200 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-700">{payment.kaedah}</span></p>
                    <p><span className="text-gray-500">Status:</span> <span className="text-emerald-600 font-bold uppercase">{payment.status}</span></p>
                  </div>
                </div>
              </div>

              {/* Student details */}
              <div className="space-y-2 text-[11px] sm:text-xs mb-6 pb-4 border-b border-slate-200">
                <div className="grid grid-cols-3">
                  <span className="text-gray-500 font-semibold">Nama Pelajar</span>
                  <span className="col-span-2 font-bold text-slate-900 uppercase">: {payment.studentNama}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-gray-500 font-semibold">Tingkatan / Kelas</span>
                  <span className="col-span-2 font-semibold text-slate-800">: Tingkatan {payment.studentTingkatan} {payment.studentKelas}</span>
                </div>
                <div className="grid grid-cols-3">
                  <span className="text-gray-500 font-semibold">Diterima Daripada</span>
                  <span className="col-span-2 font-semibold text-slate-800 uppercase">: IBU BAPA / PENJAGA</span>
                </div>
              </div>

              {/* Payment Table */}
              <table className="w-full text-[11px] sm:text-xs text-left mb-6 border border-collapse border-slate-300">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-mono">
                    <th className="p-2 border-r border-slate-300 w-12 text-center">BIL</th>
                    <th className="p-2 border-r border-slate-300">KETERANGAN BAYARAN / YURAN</th>
                    <th className="p-2 text-right w-28">JUMLAH (RM)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-2 border-r border-slate-200 text-center font-mono">1</td>
                    <td className="p-2 border-r border-slate-200">
                      <p className="font-bold text-slate-800">{payment.feeNama}</p>
                      <p className="text-[10px] text-gray-500 font-bold">Kategori: {payment.feeKategori}</p>
                    </td>
                    <td className="p-2 text-right font-mono font-bold text-slate-900">{payment.jumlah.toFixed(2)}</td>
                  </tr>
                  <tr className="border-b border-slate-200 h-10">
                    <td className="border-r border-slate-200"></td>
                    <td className="border-r border-slate-200"></td>
                    <td></td>
                  </tr>
                  {/* Total row */}
                  <tr className="bg-slate-50 font-bold border-t border-slate-300">
                    <td colSpan={2} className="p-2 text-right uppercase font-mono text-slate-700 border-r border-slate-300 text-[10px] sm:text-xs">JUMLAH KESELURUHAN (RM)</td>
                    <td className="p-2 text-right font-mono text-slate-900 font-bold">{payment.jumlah.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Cashier and Stamp */}
              <div className="grid grid-cols-2 gap-4 mt-8 pt-4">
                <div className="text-center border border-dashed border-gray-300 p-4 rounded-lg flex flex-col justify-center items-center">
                  <span className="text-[9px] text-gray-400 uppercase font-mono tracking-widest">METADATA SISTEM</span>
                  <span className="text-[9px] text-gray-500 font-mono mt-1 text-center">
                    Resit komputer dijana secara automatik.<br/>
                    {payment.dikemaskiniOleh ? `Oleh: ${payment.dikemaskiniOleh}` : "Dikemaskini oleh Sistem"}
                  </span>
                  <span className="text-[8px] text-emerald-600 font-bold mt-2 border border-emerald-300 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                    TRANSAKSI SAH & SELESAI
                  </span>
                </div>
                <div className="text-right flex flex-col justify-end items-end pr-4">
                  <div className="w-20 h-20 border-2 border-slate-400 rounded-full flex flex-col justify-center items-center opacity-70 mb-2 border-double text-center p-1 text-[7px] font-bold text-slate-700 leading-tight">
                    <span>METERAI PIBG</span>
                    <span className="my-0.5 text-slate-900">{settings.namaPIBG ? settings.namaPIBG.split(" ")[0] : "PIBG"}</span>
                    <span>SMUM GANCHONG</span>
                  </div>
                  <div className="border-t border-slate-400 w-44 text-center text-[9px] sm:text-[10px] font-mono mt-1 pt-1 text-gray-700">
                    Bendahari PIBG<br/>
                    {settings.namaSekolah || "SMUM Darul Makmur Ganchong"}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
        </div>
        
        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Tutup Paparan
          </button>
        </div>
      </div>
    </div>
  );
}
