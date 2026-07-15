export interface Student {
  id: string;
  nama: string;
  noKP: string; // MyKad / IC Number
  tingkatan: string; // "1", "2", "3", "4", "5"
  kelas: string; // e.g., "Al-Khawarizmi", "Ibnu Sina", "Al-Biruni"
  namaPenjaga: string;
  noTelPenjaga: string;
  alamat: string;
  tahunBelajar?: string; // e.g. "2025", "2026", ... up to "3000"
  tahunDaftar?: string; // School registration year, e.g. "2025"
  foto?: string; // base64 profile picture
  tarikhLahir?: string; // YYYY-MM-DD
  jantina?: string; // e.g. "Lelaki" or "Perempuan"
  noPendaftaran?: string; // e.g. SMUM-10294
  hobi?: string;
  citaCita?: string;
  emel?: string;
  status?: "Aktif" | "Berhenti" | "Berpindah" | "Lain-lain";
}

export interface Teacher {
  id: string;
  nama: string;
  noKP: string;
  noTel: string;
  kelasMengajar: string; // e.g., "4 Ibnu Sina"
  password?: string;
}

export interface Parent {
  id: string;
  nama: string;
  noKP: string;
  noTel: string;
  alamat: string;
  password?: string;
}

export interface Fee {
  id: string;
  nama: string;
  kategori: string; // "Yuran PIBG", "Yuran Asrama", "Sumbangan", "Bayaran Aktiviti", "Bayaran Tambahan", etc.
  jumlah: number; // in RM
  sasaran: "Semua" | "Tingkatan Spesifik" | "Asrama sahaja";
  tingkatanSpesifik?: string[]; // e.g. ["1", "2"]
  tahunBelajar?: string; // e.g. "2025", "2026", ... up to "3000"
}

export interface Payment {
  id: string;
  studentId: string;
  studentNama: string;
  studentKelas: string;
  studentTingkatan: string;
  feeId: string;
  feeNama: string;
  feeKategori: string;
  jumlah: number;
  tarikh: string; // YYYY-MM-DD
  kaedah: "Tunai" | "FPX Online" | "Kad Kredit/Debit" | "Manual Upload";
  status: "Sudah Bayar" | "Belum Bayar" | "Menunggu Pengesahan";
  resitNo: string;
  dikemaskiniOleh: string; // "Admin", "Guru Nama", or "Sistem"
  buktiBayaran?: string; // Base64 or mock URL if parent uploads proof
  tahunBelajar?: string; // e.g. "2025", "2026", ... up to "3000"
}

export interface NotificationLog {
  id: string;
  tarikh: string;
  jenis: "WhatsApp" | "SMS" | "Email";
  penerima: string; // "Semua Ibu Bapa", "Tingkatan 5", "Pelajar Belum Bayar", dsb.
  mesej: string;
  status: "Dihantar" | "Gagal";
}

export interface Transaction {
  id: string;
  tarikh: string; // YYYY-MM-DD
  jenis: "Masuk" | "Keluar";
  jumlah: number;
  kategori: string;
  penerangan: string;
  rujukan?: string;
  oleh: string;
  lajur?: "Kebajikan" | "Keceriaan" | "Kecemerlangan" | "Lain-lain";
}

export interface Invoice {
  id: string;
  invoisNo: string;
  tarikh: string; // YYYY-MM-DD
  kepada: string;
  perkara: string;
  jumlah: number;
  status: "Belum Bayar" | "Sudah Bayar" | "Batal";
  tarikhBayaran?: string;
  lajur?: "Kebajikan" | "Keceriaan" | "Kecemerlangan" | "Lain-lain";
}

export interface CashVoucher {
  id: string;
  baucerNo: string;
  tarikh: string; // YYYY-MM-DD
  kepada: string;
  tujuan: string;
  jumlah: number;
  diluluskanOleh: string;
  diterimaOleh: string;
  status: "Deraf" | "Diluluskan" | "Batal";
  lajur?: "Kebajikan" | "Keceriaan" | "Kecemerlangan" | "Lain-lain";
}

export interface SystemSettings {
  logoSekolah: string; // base64 or placeholder for primary logo
  logoSampingan?: string; // base64 or placeholder for secondary logo (e.g. MUIP)
  backgroundImage?: string; // base64 or placeholder for login screen background
  namaSekolah: string;
  namaPIBG: string;
  alamat: string;
  noTelefon: string;
  footerText: string;
  lockDeletion?: boolean; // Lock deletion of records for audit safety
  adminPassword?: string; // Persistent custom admin password
}

export interface DatabaseSchema {
  students: Student[];
  teachers: Teacher[];
  parents: Parent[];
  fees: Fee[];
  payments: Payment[];
  notifications: NotificationLog[];
  settings: SystemSettings;
  transactions?: Transaction[];
  invoices?: Invoice[];
  vouchers?: CashVoucher[];
}
