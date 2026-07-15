import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DatabaseSchema, Student, Teacher, Parent, Fee, Payment, NotificationLog, SystemSettings, Transaction, Invoice, CashVoucher } from "./src/types";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

app.use(express.json({ limit: "10mb" }));

// Helper to ensure database file exists and is seeded
function initializeDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Realistic seed data in Malay
  const defaultSettings: SystemSettings = {
    logoSekolah: "/src/assets/images/school_logo.jpg",
    logoSampingan: "",
    backgroundImage: "",
    namaSekolah: "Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong",
    namaPIBG: "Persatuan Ibu Bapa dan Guru (PIBG) SMUM Darul Makmur Ganchong",
    alamat: "Kampung Ganchong, 26600 Pekan, Pahang Darul Makmur",
    noTelefon: "011-58802490",
    footerText: "© 2026 PIBG SMUM Darul Makmur Ganchong. Hak Cipta Terpelihara.",
    adminPassword: "admin123"
  };

  const defaultStudents: Student[] = [
    {
      id: "std_1",
      nama: "AHMAD SYAMIL BIN ROZALI",
      noKP: "110512-06-0521",
      tingkatan: "5",
      kelas: "Al-Khawarizmi",
      namaPenjaga: "ROZALI BIN HASSAN",
      noTelPenjaga: "013-9458211",
      alamat: "No 24, Jalan Ganchong Jaya, Pekan, Pahang",
      tahunDaftar: "2025"
    },
    {
      id: "std_2",
      nama: "NURUL IZZAH BINTI HAMDAN",
      noKP: "120804-06-1188",
      tingkatan: "4",
      kelas: "Ibnu Sina",
      namaPenjaga: "HAMDAN BIN ISMAIL",
      noTelPenjaga: "019-9876543",
      alamat: "Lot 152, Kampung Kuala Ganchong, Pekan, Pahang",
      tahunDaftar: "2025"
    },
    {
      id: "std_3",
      nama: "MUHAMMAD FARHAN BIN ZULKIFLI",
      noKP: "130214-06-0399",
      tingkatan: "3",
      kelas: "Al-Biruni",
      namaPenjaga: "ZULKIFLI BIN SIDEK",
      noTelPenjaga: "012-9012345",
      alamat: "No 18, Taman Darul Makmur, Ganchong, Pahang",
      tahunDaftar: "2025"
    },
    {
      id: "std_4",
      nama: "SARAH BINTI MUSTAFFA",
      noKP: "110915-06-0244",
      tingkatan: "5",
      kelas: "Al-Khawarizmi",
      namaPenjaga: "MUSTAFFA BIN IBRAHIM",
      noTelPenjaga: "017-9123456",
      alamat: "No 5, Kampung Tebing Tinggi, Pekan, Pahang",
      tahunDaftar: "2025"
    },
    {
      id: "std_5",
      nama: "MUHAMMAD DANIEL BIN ROSLAN",
      noKP: "140411-06-0177",
      tingkatan: "2",
      kelas: "Ibnu Khaldun",
      namaPenjaga: "ROSLAN BIN AHMAD",
      noTelPenjaga: "011-2345678",
      alamat: "No 42, Taman Ganchong Damai, Pekan, Pahang",
      tahunDaftar: "2025"
    }
  ];

  const defaultTeachers: Teacher[] = [
    {
      id: "tch_1",
      nama: "CIKGU AHMAD FAIZ BIN KAMAL",
      noKP: "850320-06-5321",
      noTel: "019-3456789",
      kelasMengajar: "5 Al-Khawarizmi"
    },
    {
      id: "tch_2",
      nama: "CIKGU NORHAFIZAH BINTI YUSOF",
      noKP: "880715-06-6142",
      noTel: "013-1234567",
      kelasMengajar: "4 Ibnu Sina"
    },
    {
      id: "tch_3",
      nama: "CIKGU MOHD ZAIN BIN RAMLI",
      noKP: "820104-06-5913",
      noTel: "012-7654321",
      kelasMengajar: "3 Al-Biruni"
    }
  ];

  const defaultParents: Parent[] = [
    {
      id: "prt_1",
      nama: "ROZALI BIN HASSAN",
      noKP: "750412-06-5123",
      noTel: "013-9458211",
      alamat: "No 24, Jalan Ganchong Jaya, Pekan, Pahang"
    },
    {
      id: "prt_2",
      nama: "HAMDAN BIN ISMAIL",
      noKP: "780803-06-5241",
      noTel: "019-9876543",
      alamat: "Lot 152, Kampung Kuala Ganchong, Pekan, Pahang"
    },
    {
      id: "prt_3",
      nama: "ZULKIFLI BIN SIDEK",
      noKP: "720514-06-5089",
      noTel: "012-9012345",
      alamat: "No 18, Taman Darul Makmur, Ganchong, Pahang"
    },
    {
      id: "prt_4",
      nama: "MUSTAFFA BIN IBRAHIM",
      noKP: "701124-06-5583",
      noTel: "017-9123456",
      alamat: "No 5, Kampung Tebing Tinggi, Pekan, Pahang"
    },
    {
      id: "prt_5",
      nama: "ROSLAN BIN AHMAD",
      noKP: "740212-06-5381",
      noTel: "011-2345678",
      alamat: "No 42, Taman Ganchong Damai, Pekan, Pahang"
    }
  ];

  const defaultFees: Fee[] = [
    {
      id: "fee_2025_pibg",
      nama: "Yuran PIBG Sesi 2025",
      kategori: "Yuran PIBG",
      jumlah: 50,
      sasaran: "Semua",
      tahunBelajar: "2025"
    },
    {
      id: "fee_1",
      nama: "Yuran PIBG Sesi 2026",
      kategori: "Yuran PIBG",
      jumlah: 50,
      sasaran: "Semua",
      tahunBelajar: "2026"
    },
    {
      id: "fee_2",
      nama: "Yuran Asrama Semester 1",
      kategori: "Yuran Asrama",
      jumlah: 120,
      sasaran: "Asrama sahaja",
      tahunBelajar: "2026"
    },
    {
      id: "fee_3",
      nama: "Sumbangan Ihsan Surau Sekolah",
      kategori: "Sumbangan",
      jumlah: 30,
      sasaran: "Semua",
      tahunBelajar: "2026"
    },
    {
      id: "fee_4",
      nama: "Bayaran Aktiviti Sukan & Kokurikulum",
      kategori: "Bayaran Aktiviti",
      jumlah: 25,
      sasaran: "Semua",
      tahunBelajar: "2026"
    },
    {
      id: "fee_5",
      nama: "Bayaran Tambahan Majalah Sekolah",
      kategori: "Bayaran Tambahan",
      jumlah: 20,
      sasaran: "Semua",
      tahunBelajar: "2026"
    }
  ];

  // We map outstanding payments for all students.
  // We'll pre-fill some payments as paid and some as unpaid.
  const defaultPayments: Payment[] = [
    // std_1 (Ahmad Syamil)
    {
      id: "pay_1",
      studentId: "std_1",
      studentNama: "AHMAD SYAMIL BIN ROZALI",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_1",
      feeNama: "Yuran PIBG Sesi 2026",
      feeKategori: "Yuran PIBG",
      jumlah: 50,
      tarikh: "2026-05-12",
      kaedah: "FPX Online",
      status: "Sudah Bayar",
      resitNo: "R-20260512-001",
      dikemaskiniOleh: "Sistem"
    },
    {
      id: "pay_2",
      studentId: "std_1",
      studentNama: "AHMAD SYAMIL BIN ROZALI",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_3",
      feeNama: "Sumbangan Ihsan Surau Sekolah",
      feeKategori: "Sumbangan",
      jumlah: 30,
      tarikh: "2026-05-12",
      kaedah: "FPX Online",
      status: "Sudah Bayar",
      resitNo: "R-20260512-002",
      dikemaskiniOleh: "Sistem"
    },
    {
      id: "pay_3",
      studentId: "std_1",
      studentNama: "AHMAD SYAMIL BIN ROZALI",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_4",
      feeNama: "Bayaran Aktiviti Sukan & Kokurikulum",
      feeKategori: "Bayaran Aktiviti",
      jumlah: 25,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },
    {
      id: "pay_4",
      studentId: "std_1",
      studentNama: "AHMAD SYAMIL BIN ROZALI",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_5",
      feeNama: "Bayaran Tambahan Majalah Sekolah",
      feeKategori: "Bayaran Tambahan",
      jumlah: 20,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },
    
    // std_2 (Nurul Izzah)
    {
      id: "pay_5",
      studentId: "std_2",
      studentNama: "NURUL IZZAH BINTI HAMDAN",
      studentKelas: "Ibnu Sina",
      studentTingkatan: "4",
      feeId: "fee_1",
      feeNama: "Yuran PIBG Sesi 2026",
      feeKategori: "Yuran PIBG",
      jumlah: 50,
      tarikh: "2026-07-05", // Paid today
      kaedah: "Tunai",
      status: "Sudah Bayar",
      resitNo: "R-20260705-001",
      dikemaskiniOleh: "Cikgu Norhafizah binti Yusof"
    },
    {
      id: "pay_6",
      studentId: "std_2",
      studentNama: "NURUL IZZAH BINTI HAMDAN",
      studentKelas: "Ibnu Sina",
      studentTingkatan: "4",
      feeId: "fee_3",
      feeNama: "Sumbangan Ihsan Surau Sekolah",
      feeKategori: "Sumbangan",
      jumlah: 30,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },
    {
      id: "pay_7",
      studentId: "std_2",
      studentNama: "NURUL IZZAH BINTI HAMDAN",
      studentKelas: "Ibnu Sina",
      studentTingkatan: "4",
      feeId: "fee_4",
      feeNama: "Bayaran Aktiviti Sukan & Kokurikulum",
      feeKategori: "Bayaran Aktiviti",
      jumlah: 25,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },

    // std_3 (Muhammad Farhan)
    {
      id: "pay_8",
      studentId: "std_3",
      studentNama: "MUHAMMAD FARHAN BIN ZULKIFLI",
      studentKelas: "Al-Biruni",
      studentTingkatan: "3",
      feeId: "fee_1",
      feeNama: "Yuran PIBG Sesi 2026",
      feeKategori: "Yuran PIBG",
      jumlah: 50,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },
    {
      id: "pay_9",
      studentId: "std_3",
      studentNama: "MUHAMMAD FARHAN BIN ZULKIFLI",
      studentKelas: "Al-Biruni",
      studentTingkatan: "3",
      feeId: "fee_3",
      feeNama: "Sumbangan Ihsan Surau Sekolah",
      feeKategori: "Sumbangan",
      jumlah: 30,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },

    // std_4 (Sarah binti Mustaffa)
    {
      id: "pay_10",
      studentId: "std_4",
      studentNama: "SARAH BINTI MUSTAFFA",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_1",
      feeNama: "Yuran PIBG Sesi 2026",
      feeKategori: "Yuran PIBG",
      jumlah: 50,
      tarikh: "2026-06-15",
      kaedah: "Kad Kredit/Debit",
      status: "Sudah Bayar",
      resitNo: "R-20260615-001",
      dikemaskiniOleh: "Admin"
    },
    {
      id: "pay_11",
      studentId: "std_4",
      studentNama: "SARAH BINTI MUSTAFFA",
      studentKelas: "Al-Khawarizmi",
      studentTingkatan: "5",
      feeId: "fee_3",
      feeNama: "Sumbangan Ihsan Surau Sekolah",
      feeKategori: "Sumbangan",
      jumlah: 30,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    },

    // std_5 (Muhammad Daniel - Hostel Student)
    {
      id: "pay_12",
      studentId: "std_5",
      studentNama: "MUHAMMAD DANIEL BIN ROSLAN",
      studentKelas: "Ibnu Khaldun",
      studentTingkatan: "2",
      feeId: "fee_1",
      feeNama: "Yuran PIBG Sesi 2026",
      feeKategori: "Yuran PIBG",
      jumlah: 50,
      tarikh: "2026-07-05", // Paid today
      kaedah: "Manual Upload",
      status: "Menunggu Pengesahan", // Host payment pending admin confirm
      resitNo: "",
      dikemaskiniOleh: "Sistem",
      buktiBayaran: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&q=80&w=300"
    },
    {
      id: "pay_13",
      studentId: "std_5",
      studentNama: "MUHAMMAD DANIEL BIN ROSLAN",
      studentKelas: "Ibnu Khaldun",
      studentTingkatan: "2",
      feeId: "fee_2",
      feeNama: "Yuran Asrama Semester 1",
      feeKategori: "Yuran Asrama",
      jumlah: 120,
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      dikemaskiniOleh: ""
    }
  ];

  const defaultNotifications: NotificationLog[] = [
    {
      id: "not_1",
      tarikh: "2026-06-20 10:00 AM",
      jenis: "WhatsApp",
      penerima: "Semua Ibu Bapa",
      mesej: "Assalamualaikum & Selamat Sejahtera. Makluman pembayaran Yuran PIBG Sesi 2026 bagi SMUM Darul Makmur Ganchong sebanyak RM50.00 kini boleh dijelaskan melalui portal pibg. Sila layari portal untuk pembayaran dalam talian. Terima kasih.",
      status: "Dihantar"
    },
    {
      id: "not_2",
      tarikh: "2026-07-02 02:30 PM",
      jenis: "SMS",
      penerima: "Ibu Bapa Belum Bayar",
      mesej: "Peringatan PIBG SMUMDMG: Mohon bapa/ibu jelaskan baki yuran persekolahan anak anda secepat mungkin. Abaikan SMS ini jika telah membuat bayaran. Terima kasih.",
      status: "Dihantar"
    }
  ];

  const defaultTransactions: Transaction[] = [
    {
      id: "tx_1",
      tarikh: "2026-06-01",
      jenis: "Masuk",
      jumlah: 5000,
      kategori: "Sumbangan Orang Awam",
      penerangan: "Sumbangan ikhlas daripada Ahli Parlimen Pekan",
      rujukan: "CHQ-881290",
      oleh: "Admin"
    },
    {
      id: "tx_2",
      tarikh: "2026-06-15",
      jenis: "Keluar",
      jumlah: 350,
      kategori: "Penyelenggaraan",
      penerangan: "Servis pendingin hawa surau sekolah",
      rujukan: "PV-2026-001",
      oleh: "Admin"
    },
    {
      id: "tx_3",
      tarikh: "2026-06-25",
      jenis: "Keluar",
      jumlah: 1200,
      kategori: "Sukan/Kokurikulum",
      penerangan: "Peruntukan kejohanan sukan tahunan SMUM Ganchong",
      rujukan: "PV-2026-002",
      oleh: "Admin"
    },
    {
      id: "tx_4",
      tarikh: "2026-07-01",
      jenis: "Masuk",
      jumlah: 2500,
      kategori: "Yuran PIBG",
      penerangan: "Kutipan Yuran PIBG Sesi 1/2026",
      rujukan: "Manual Bank-In",
      oleh: "Sistem"
    }
  ];

  const defaultInvoices: Invoice[] = [
    {
      id: "inv_1",
      invoisNo: "INV-2026-001",
      tarikh: "2026-06-10",
      kepada: "Kantin Sekolah (Sewa)",
      perkara: "Sewa Tapak Kantin Sekolah - Penggal 1 2026",
      jumlah: 600,
      status: "Sudah Bayar",
      tarikhBayaran: "2026-06-12"
    },
    {
      id: "inv_2",
      invoisNo: "INV-2026-002",
      tarikh: "2026-07-02",
      kepada: "Syarikat Buku Maju Sdn Bhd",
      perkara: "Tajaan Buku Program Hari Anugerah Cemerlang",
      jumlah: 300,
      status: "Belum Bayar"
    }
  ];

  const defaultVouchers: CashVoucher[] = [
    {
      id: "vch_1",
      baucerNo: "PV-2026-001",
      tarikh: "2026-06-15",
      kepada: "Kedai Elektrik Pekan",
      tujuan: "Bayaran penyelenggaraan pendingin hawa surau",
      jumlah: 350,
      diluluskanOleh: "Pengerusi PIBG",
      diterimaOleh: "Ah San",
      status: "Diluluskan"
    },
    {
      id: "vch_2",
      baucerNo: "PV-2026-002",
      tarikh: "2026-06-25",
      kepada: "Guru Sukan (Cikgu Kamal)",
      tujuan: "Wang saku & hadiah murid kejohanan sukan",
      jumlah: 1200,
      diluluskanOleh: "Bendahari PIBG",
      diterimaOleh: "Kamal Bin Razak",
      status: "Diluluskan"
    },
    {
      id: "vch_3",
      baucerNo: "PV-2026-003",
      tarikh: "2026-07-04",
      kepada: "Kedai Alat Tulis Harmoni",
      tujuan: "Kertas A4 & Toner Pencetak Pejabat PIBG",
      jumlah: 180,
      diluluskanOleh: "Bendahari PIBG",
      diterimaOleh: "Fatimah Abu",
      status: "Deraf"
    }
  ];

  const initialDB: DatabaseSchema = {
    students: defaultStudents,
    teachers: defaultTeachers,
    parents: defaultParents,
    fees: defaultFees,
    payments: defaultPayments,
    notifications: defaultNotifications,
    settings: defaultSettings,
    transactions: defaultTransactions,
    invoices: defaultInvoices,
    vouchers: defaultVouchers
  };

  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
  }

  return getDB();
}

function getDB(): DatabaseSchema {
  try {
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(data);
    parsed.transactions = parsed.transactions || [];
    parsed.invoices = parsed.invoices || [];
    parsed.vouchers = parsed.vouchers || [];

    // Ensure we have Sesi 2025 PIBG fee
    if (parsed.fees) {
      const has2025Fee = parsed.fees.some((f: any) => f.tahunBelajar === "2025" && (f.kategori === "Yuran PIBG" || f.nama.toUpperCase().includes("PIBG")));
      if (!has2025Fee) {
        parsed.fees.push({
          id: "fee_2025_pibg",
          nama: "Yuran PIBG Sesi 2025",
          kategori: "Yuran PIBG",
          jumlah: 50,
          sasaran: "Semua",
          tahunBelajar: "2025"
        });
      }
      
      // Ensure existing fees have their tahunBelajar = "2026" if missing
      parsed.fees.forEach((f: any) => {
        if (!f.tahunBelajar) {
          f.tahunBelajar = "2026";
        }
      });
    }

    if (parsed.settings) {
      parsed.settings.noTelefon = "011-58802490";
    }

    // Auto-repair NaN/invalid number values from previous imports
    if (Array.isArray(parsed.payments)) {
      parsed.payments.forEach((p: any) => {
        const num = parseFloat(p.jumlah);
        p.jumlah = isNaN(num) ? 50 : num;
      });
    }
    if (Array.isArray(parsed.fees)) {
      parsed.fees.forEach((f: any) => {
        const num = parseFloat(f.jumlah);
        f.jumlah = isNaN(num) ? 50 : num;
      });
    }
    if (Array.isArray(parsed.transactions)) {
      parsed.transactions.forEach((t: any) => {
        const num = parseFloat(t.jumlah);
        t.jumlah = isNaN(num) ? 0 : num;
      });
    }
    if (Array.isArray(parsed.invoices)) {
      parsed.invoices.forEach((i: any) => {
        const num = parseFloat(i.jumlah);
        i.jumlah = isNaN(num) ? 0 : num;
      });
    }
    if (Array.isArray(parsed.vouchers)) {
      parsed.vouchers.forEach((v: any) => {
        const num = parseFloat(v.jumlah);
        v.jumlah = isNaN(num) ? 0 : num;
      });
    }

    // Automatically sync payments for siblings/family members
    const changed = syncAllSiblingPayments(parsed);
    const changedTx = syncPaymentsWithTransactions(parsed);
    const changedSyncYears = syncStudentPaymentsAcrossYears(parsed);
    const changedParents = syncAllParentsFromStudents(parsed);
    if (changed || changedTx || changedSyncYears || changedParents) {
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf-8");
    }

    return parsed;
  } catch (error) {
    console.error("Error reading database, resetting...", error);
    const emptyDB: DatabaseSchema = {
      students: [],
      teachers: [],
      parents: [],
      fees: [],
      payments: [],
      notifications: [],
      settings: {
        logoSekolah: "/src/assets/images/school_logo.jpg",
        logoSampingan: "",
        backgroundImage: "",
        namaSekolah: "Sekolah Menengah Ugama (MUIP) Darul Makmur Ganchong",
        namaPIBG: "Persatuan Ibu Bapa dan Guru (PIBG) SMUM Darul Makmur Ganchong",
        alamat: "Kampung Ganchong, 26600 Pekan, Pahang Darul Makmur",
        noTelefon: "011-58802490",
        footerText: "© 2026 PIBG SMUM Darul Makmur Ganchong. Hak Cipta Terpelihara.",
        adminPassword: "admin123"
      },
      transactions: [],
      invoices: [],
      vouchers: []
    };
    return emptyDB;
  }
}

function syncStudentPaymentsAcrossYears(data: DatabaseSchema): boolean {
  let changed = false;
  if (!data.students || !data.fees) return false;
  if (!data.payments) data.payments = [];

  data.students.forEach(student => {
    const regYearStr = student.tahunDaftar || "2025";
    const currentYearStr = student.tahunBelajar || "2026";
    const regYear = parseInt(regYearStr);
    const currentYear = parseInt(currentYearStr);

    if (isNaN(regYear) || isNaN(currentYear)) return;

    // Loop through all years from regYear up to currentYear
    for (let yr = regYear; yr <= currentYear; yr++) {
      const yrStr = String(yr);

      // Determine student's estimated tingkatan in year `yr`
      const currentTingkatan = parseInt(student.tingkatan);
      let estTingkatan = currentTingkatan;
      if (!isNaN(currentTingkatan)) {
        estTingkatan = currentTingkatan - (currentYear - yr);
        if (estTingkatan < 1) estTingkatan = 1; // Bound to 1-5
        if (estTingkatan > 5) estTingkatan = 5;
      }
      const estTingkatanStr = String(estTingkatan);

      // For this year `yr`, find all fees that match
      data.fees.forEach(fee => {
        const feeYearStr = fee.tahunBelajar || "2026";
        if (feeYearStr !== yrStr) return;

        // Check qualification
        let qualifies = false;
        if (fee.sasaran === "Semua") {
          qualifies = true;
        } else if (fee.sasaran === "Tingkatan Spesifik") {
          if (fee.tingkatanSpesifik && fee.tingkatanSpesifik.includes(estTingkatanStr)) {
            qualifies = true;
          }
        } else if (fee.sasaran === "Asrama sahaja") {
          if ((student.kelas || "").toLowerCase().includes("asrama")) {
            qualifies = true;
          }
        }

        // Under 18 years old student filter:
        // Check if student is Tingkatan 1, 2, or 3 in that specific year (estTingkatan)
        // If so, they only qualify for PIBG fees
        if (qualifies && [1, 2, 3].includes(estTingkatan)) {
          const isPIBG = (fee.kategori || "").toUpperCase().includes("PIBG") || 
                         (fee.nama || "").toUpperCase().includes("PIBG");
          if (!isPIBG) {
            qualifies = false;
          }
        }

        if (qualifies) {
          // Check if payment record already exists for this student and this fee
          const existingPayment = data.payments.find(p => 
            p.studentId === student.id && 
            (p.feeId === fee.id || (p.feeNama === fee.nama && p.tahunBelajar === yrStr))
          );

          if (!existingPayment) {
            // Create a new pending payment record!
            // We default to "Belum Bayar" to ensure they show up in arrears
            data.payments.push({
              id: "pay_" + Math.random().toString(36).substr(2, 9),
              studentId: student.id,
              studentNama: student.nama,
              studentKelas: student.kelas,
              studentTingkatan: student.tingkatan, // currently in school
              feeId: fee.id,
              feeNama: fee.nama,
              feeKategori: fee.kategori,
              jumlah: fee.jumlah,
              tarikh: "",
              kaedah: "Tunai",
              status: "Belum Bayar",
              resitNo: "",
              dikemaskiniOleh: "",
              tahunBelajar: yrStr
            });
            changed = true;
          } else {
            // Sync student names/classes on existing payments just in case
            if (existingPayment.studentNama !== student.nama || 
                existingPayment.studentKelas !== student.kelas || 
                existingPayment.studentTingkatan !== student.tingkatan) {
              existingPayment.studentNama = student.nama;
              existingPayment.studentKelas = student.kelas;
              existingPayment.studentTingkatan = student.tingkatan;
              changed = true;
            }
          }
        }
      });
    }
  });

  return changed;
}

function syncAllParentsFromStudents(data: DatabaseSchema): boolean {
  let changed = false;
  if (!data.students) return false;
  data.parents = data.parents || [];

  data.students.forEach(student => {
    if (!student.namaPenjaga || !student.noTelPenjaga) return;

    const parentName = student.namaPenjaga.trim().toUpperCase();
    const parentPhone = student.noTelPenjaga.trim();
    const cleanPhone = parentPhone.replace(/[^0-9]/g, "");

    if (!parentName || !cleanPhone) return;

    // Try to find if a parent with this phone number or name already exists
    let existingParent = data.parents.find(p => {
      const cleanPPhone = p.noTel ? p.noTel.replace(/[^0-9]/g, "") : "";
      if (cleanPhone && cleanPPhone && cleanPhone === cleanPPhone) return true;
      
      const cleanPName = (p.nama || "").trim().toUpperCase();
      if (parentName && cleanPName && parentName === cleanPName) return true;

      return false;
    });

    if (existingParent) {
      // Check if any fields changed
      let pChanged = false;
      if (existingParent.nama !== parentName) {
        existingParent.nama = parentName;
        pChanged = true;
      }
      if (existingParent.noTel !== parentPhone) {
        existingParent.noTel = parentPhone;
        pChanged = true;
      }
      if (student.alamat && existingParent.alamat !== student.alamat) {
        existingParent.alamat = student.alamat;
        pChanged = true;
      }
      if (pChanged) changed = true;
    } else {
      // Create new parent
      const newParent: Parent = {
        id: "prt_" + Math.random().toString(36).substr(2, 9),
        nama: parentName,
        noKP: parentPhone, // Default to phone number so they can log in via KP or Tel field
        noTel: parentPhone,
        alamat: student.alamat || "",
        password: "parent123"
      };
      data.parents.push(newParent);
      changed = true;
    }
  });

  return changed;
}

function syncAllSiblingPayments(data: DatabaseSchema): boolean {
  let changed = false;
  if (!data.payments || !data.students) return false;
  
  const paidPayments = data.payments.filter(p => p.status === "Sudah Bayar");

  paidPayments.forEach(paidPayment => {
    const student = data.students.find(s => s.id === paidPayment.studentId);
    if (!student) return;

    const phoneNormal = (student.noTelPenjaga || "").replace(/[^0-9]/g, "");
    const nameNormal = (student.namaPenjaga || "").trim().toUpperCase();

    // Ensure we have a valid identifier to match siblings
    const hasValidPhone = phoneNormal && phoneNormal.length >= 7;
    const hasValidName = nameNormal && nameNormal.length >= 4 && !nameNormal.includes("TIADA") && !nameNormal.includes("N/A");

    if (!hasValidPhone && !hasValidName) return;

    // Find sibling students
    const siblings = data.students.filter(s => {
      if (s.id === student.id) return false;

      const sPhoneNormal = (s.noTelPenjaga || "").replace(/[^0-9]/g, "");
      const sNameNormal = (s.namaPenjaga || "").trim().toUpperCase();

      const matchesPhone = hasValidPhone && sPhoneNormal && phoneNormal === sPhoneNormal;
      const matchesName = hasValidName && sNameNormal && nameNormal === sNameNormal;

      return matchesPhone || matchesName;
    });

    if (siblings.length === 0) return;

    const siblingIds = siblings.map(s => s.id);

    data.payments.forEach(p => {
      // Sibling payment for the same feeId or same feeNama that is not paid
      const isSiblingPayment = siblingIds.includes(p.studentId);
      const isSameFee = p.feeId === paidPayment.feeId || (p.feeNama === paidPayment.feeNama && p.tahunBelajar === paidPayment.tahunBelajar);
      
      // Only apply this family-sharing discount/sync to PIBG fees
      const isPIBGFee = 
        (p.feeKategori || "").toUpperCase().includes("PIBG") || 
        (p.feeNama || "").toUpperCase().includes("PIBG") ||
        (paidPayment.feeKategori || "").toUpperCase().includes("PIBG") ||
        (paidPayment.feeNama || "").toUpperCase().includes("PIBG");

      if (isSiblingPayment && isSameFee && isPIBGFee && p.status !== "Sudah Bayar") {
        const todayFormatted = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const rNum = Math.floor(100 + Math.random() * 900);
        
        p.status = "Sudah Bayar";
        p.tarikh = paidPayment.tarikh || new Date().toISOString().split("T")[0];
        p.kaedah = paidPayment.kaedah || "Tunai";
        p.resitNo = paidPayment.resitNo || `R-${todayFormatted}-${rNum}`;
        p.dikemaskiniOleh = `Auto (Adik-Beradik: ${student.nama})`;
        changed = true;
      }
    });
  });

  return changed;
}

function syncPaymentsWithTransactions(data: DatabaseSchema): boolean {
  let changed = false;
  if (!data.payments) data.payments = [];
  if (!data.transactions) data.transactions = [];
  if (!data.invoices) data.invoices = [];
  if (!data.vouchers) data.vouchers = [];

  // 1. Sync all paid payments to transactions (excluding sibling family-sharing auto payments)
  data.payments.forEach(p => {
    if (p.status === "Sudah Bayar") {
      // Sibling family sharing auto-sync payments do not represent real cash inflow
      const isSiblingPayment = p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik");
      if (isSiblingPayment) return;

      const txId = `tx_pay_${p.id}`;
      const existingTxIndex = data.transactions.findIndex(t => t.id === txId);
      
      const expectedTarikh = p.tarikh || new Date().toISOString().split("T")[0];
      const expectedKategori = p.feeKategori || "Yuran PIBG";
      const expectedPenerangan = `Bayaran Yuran: ${p.feeNama} - Pelajar: ${p.studentNama} (${p.studentKelas})`;
      const expectedRujukan = p.resitNo || "";
      const expectedOleh = p.dikemaskiniOleh || "Admin";

      if (existingTxIndex === -1) {
        // Create new transaction
        const newTx: Transaction = {
          id: txId,
          tarikh: expectedTarikh,
          jenis: "Masuk",
          jumlah: Number(p.jumlah) || 0,
          kategori: expectedKategori,
          penerangan: expectedPenerangan,
          rujukan: expectedRujukan,
          oleh: expectedOleh
        };
        data.transactions.push(newTx);
        changed = true;
      } else {
        // Update existing transaction if details mismatch
        const existingTx = data.transactions[existingTxIndex];
        if (
          existingTx.jumlah !== Number(p.jumlah) ||
          existingTx.tarikh !== expectedTarikh ||
          existingTx.kategori !== expectedKategori ||
          existingTx.penerangan !== expectedPenerangan ||
          existingTx.rujukan !== expectedRujukan ||
          existingTx.oleh !== expectedOleh
        ) {
          data.transactions[existingTxIndex] = {
            ...existingTx,
            jumlah: Number(p.jumlah) || 0,
            tarikh: expectedTarikh,
            kategori: expectedKategori,
            penerangan: expectedPenerangan,
            rujukan: expectedRujukan,
            oleh: expectedOleh
          };
          changed = true;
        }
      }
    }
  });

  // 2. Sync all paid invoices to transactions
  data.invoices.forEach(inv => {
    if (inv.status === "Sudah Bayar") {
      const txId = `tx_inv_${inv.id}`;
      const existingTxIndex = data.transactions.findIndex(t => t.id === txId);

      const expectedTarikh = inv.tarikhBayaran || inv.tarikh || new Date().toISOString().split("T")[0];
      const expectedKategori = "Sumbangan Orang Awam";
      const expectedPenerangan = `Bayaran Invois ${inv.invoisNo} - ${inv.kepada} (${inv.perkara})`;
      const expectedRujukan = inv.invoisNo || "";
      const expectedOleh = "Admin";

      if (existingTxIndex === -1) {
        const newTx: Transaction = {
          id: txId,
          tarikh: expectedTarikh,
          jenis: "Masuk",
          jumlah: Number(inv.jumlah) || 0,
          kategori: expectedKategori,
          penerangan: expectedPenerangan,
          rujukan: expectedRujukan,
          oleh: expectedOleh
        };
        data.transactions.push(newTx);
        changed = true;
      } else {
        const existingTx = data.transactions[existingTxIndex];
        if (
          existingTx.jumlah !== Number(inv.jumlah) ||
          existingTx.tarikh !== expectedTarikh ||
          existingTx.kategori !== expectedKategori ||
          existingTx.penerangan !== expectedPenerangan ||
          existingTx.rujukan !== expectedRujukan ||
          existingTx.oleh !== expectedOleh
        ) {
          data.transactions[existingTxIndex] = {
            ...existingTx,
            jumlah: Number(inv.jumlah) || 0,
            tarikh: expectedTarikh,
            kategori: expectedKategori,
            penerangan: expectedPenerangan,
            rujukan: expectedRujukan,
            oleh: expectedOleh
          };
          changed = true;
        }
      }
    }
  });

  // 3. Sync all approved cash vouchers to transactions (Keluar)
  data.vouchers.forEach(vch => {
    if (vch.status === "Diluluskan") {
      const txId = `tx_vch_${vch.id}`;
      const existingTxIndex = data.transactions.findIndex(t => t.id === txId);

      const expectedTarikh = vch.tarikh || new Date().toISOString().split("T")[0];
      const expectedKategori = "Penyelenggaraan";
      const expectedPenerangan = `Bayaran Tunai (Baucer ${vch.baucerNo}) - ${vch.kepada} (${vch.tujuan})`;
      const expectedRujukan = vch.baucerNo || "";
      const expectedOleh = vch.diluluskanOleh || "Bendahari PIBG";

      if (existingTxIndex === -1) {
        const newTx: Transaction = {
          id: txId,
          tarikh: expectedTarikh,
          jenis: "Keluar",
          jumlah: Number(vch.jumlah) || 0,
          kategori: expectedKategori,
          penerangan: expectedPenerangan,
          rujukan: expectedRujukan,
          oleh: expectedOleh
        };
        data.transactions.push(newTx);
        changed = true;
      } else {
        const existingTx = data.transactions[existingTxIndex];
        if (
          existingTx.jumlah !== Number(vch.jumlah) ||
          existingTx.tarikh !== expectedTarikh ||
          existingTx.kategori !== expectedKategori ||
          existingTx.penerangan !== expectedPenerangan ||
          existingTx.rujukan !== expectedRujukan ||
          existingTx.oleh !== expectedOleh
        ) {
          data.transactions[existingTxIndex] = {
            ...existingTx,
            jumlah: Number(vch.jumlah) || 0,
            tarikh: expectedTarikh,
            kategori: expectedKategori,
            penerangan: expectedPenerangan,
            rujukan: expectedRujukan,
            oleh: expectedOleh
          };
          changed = true;
        }
      }
    }
  });

  // 4. Remove stale transactions that are from deleted or changed payments, invoices, or vouchers
  const initialLength = data.transactions.length;
  data.transactions = data.transactions.filter(t => {
    if (t.id && t.id.startsWith("tx_pay_")) {
      const payId = t.id.replace("tx_pay_", "");
      const p = data.payments.find(pm => pm.id === payId);
      if (!p || p.status !== "Sudah Bayar" || (p.dikemaskiniOleh && p.dikemaskiniOleh.startsWith("Auto (Adik-Beradik"))) {
        return false; // exclude sibling or non-paid payments
      }
    }
    if (t.id && t.id.startsWith("tx_inv_")) {
      const invId = t.id.replace("tx_inv_", "");
      const inv = data.invoices.find(i => i.id === invId);
      if (!inv || inv.status !== "Sudah Bayar") {
        return false; // exclude
      }
    }
    if (t.id && t.id.startsWith("tx_vch_")) {
      const vchId = t.id.replace("tx_vch_", "");
      const vch = data.vouchers.find(v => v.id === vchId);
      if (!vch || vch.status !== "Diluluskan") {
        return false; // exclude
      }
    }
    return true; // keep
  });

  if (data.transactions.length !== initialLength) {
    changed = true;
  }

  return changed;
}

function saveDB(data: DatabaseSchema) {
  syncPaymentsWithTransactions(data);
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// Initialize the database on startup
let db = initializeDatabase();

// Auth Endpoints
app.post("/api/auth/login", (req, res) => {
  const { role, username, password, noKP, noTel } = req.body;

  db = getDB();

  if (role === "admin") {
    const adminPass = db.settings.adminPassword || "admin123";
    if (username === "admin" && password === adminPass) {
      return res.json({
        success: true,
        user: {
          id: "admin",
          nama: "Administrator PIBG",
          role: "admin",
          username: "admin"
        }
      });
    }
    return res.status(401).json({ success: false, message: "Kataluan Log Masuk Salah!" });
  }

  if (role === "guru") {
    // Can login using noKP or noTel with default password 'guru123'
    const teacher = db.teachers.find(
      t => (t.noKP === noKP || t.noTel === noTel)
    );
    if (teacher) {
      if (password === "guru123" || teacher.password === password) {
        return res.json({
          success: true,
          user: {
            id: teacher.id,
            nama: teacher.nama,
            role: "guru",
            noKP: teacher.noKP,
            noTel: teacher.noTel,
            kelasMengajar: teacher.kelasMengajar
          }
        });
      } else {
        return res.status(401).json({ success: false, message: "Kata Laluan Salah! Default: 'guru123'" });
      }
    }
    return res.status(404).json({ success: false, message: "Akaun Guru tidak dijumpai dengan No KP / No Telefon ini." });
  }

  if (role === "parent") {
    // Parents login using No KP / No Telefon
    const parent = db.parents.find(
      p => (p.noKP === noKP || p.noTel === noTel || p.noKP.replace(/-/g, "") === noKP)
    );
    if (parent) {
      // Any password works for prototype, or we check if there's password.
      // Let's enforce default: "parent123" or matching password
      if (password === "parent123" || parent.password === password || !password) {
        return res.json({
          success: true,
          user: {
            id: parent.id,
            nama: parent.nama,
            role: "parent",
            noKP: parent.noKP,
            noTel: parent.noTel,
            alamat: parent.alamat
          }
        });
      } else {
        return res.status(401).json({ success: false, message: "Kata laluan salah! Sila masukkan 'parent123' atau biarkan kosong." });
      }
    }
    return res.status(404).json({ success: false, message: "Akaun Ibu Bapa tidak dijumpai. Hubungi admin untuk mendaftar." });
  }

  return res.status(400).json({ success: false, message: "Peranan pengguna tidak sah." });
});

// Change Password Endpoint
app.post("/api/auth/change-password", (req, res) => {
  const { role, userId, currentPassword, newPassword } = req.body;
  db = getDB();

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: "Sila lengkapkan kata laluan semasa dan kata laluan baru." });
  }

  if (role === "admin") {
    const adminPass = db.settings.adminPassword || "admin123";
    if (currentPassword !== adminPass) {
      return res.status(400).json({ success: false, message: "Kata laluan semasa salah!" });
    }
    db.settings.adminPassword = newPassword;
    saveDB(db);
    return res.json({ success: true, message: "Kata laluan Admin berjaya ditukar!" });
  }

  if (role === "guru") {
    const index = db.teachers.findIndex(t => t.id === userId);
    if (index === -1) {
      return res.status(404).json({ success: false, message: "Akaun Guru tidak dijumpai." });
    }
    const currentTeacherPass = db.teachers[index].password || "guru123";
    if (currentPassword !== currentTeacherPass) {
      return res.status(400).json({ success: false, message: "Kata laluan semasa salah!" });
    }
    db.teachers[index].password = newPassword;
    saveDB(db);
    return res.json({ success: true, message: "Kata laluan Guru berjaya ditukar!" });
  }

  if (role === "parent") {
    const index = db.parents.findIndex(p => p.id === userId);
    if (index === -1) {
      return res.status(404).json({ success: false, message: "Akaun Ibu Bapa tidak dijumpai." });
    }
    const currentParentPass = db.parents[index].password || "parent123";
    if (currentPassword !== currentParentPass) {
      return res.status(400).json({ success: false, message: "Kata laluan semasa salah!" });
    }
    db.parents[index].password = newPassword;
    saveDB(db);
    return res.json({ success: true, message: "Kata laluan Ibu Bapa berjaya ditukar!" });
  }

  return res.status(400).json({ success: false, message: "Peranan tidak sah." });
});

// Settings Endpoints
app.get("/api/settings", (req, res) => {
  db = getDB();
  res.json(db.settings);
});

app.put("/api/settings", (req, res) => {
  db = getDB();
  db.settings = { ...db.settings, ...req.body };
  saveDB(db);
  res.json({ success: true, settings: db.settings });
});

// Students Endpoints (CRUD)
app.get("/api/students", (req, res) => {
  db = getDB();
  res.json(db.students);
});

// Helper to automatically keep student profiles with the same guardian name synchronized with the same info (noTelPenjaga, alamat, emel)
function syncGuardianDetails(db: any) {
  const guardianMap = new Map<string, { noTelPenjaga: string; alamat: string; emel?: string }>();

  db.students.forEach((s: any) => {
    if (s.namaPenjaga) {
      const key = s.namaPenjaga.trim().toUpperCase();
      if (key) {
        const existing = guardianMap.get(key);
        const noTel = s.noTelPenjaga || (existing ? existing.noTelPenjaga : "");
        const alamat = s.alamat || (existing ? existing.alamat : "");
        const emel = s.emel || (existing ? existing.emel : "");
        guardianMap.set(key, { noTelPenjaga: noTel, alamat, emel });
      }
    }
  });

  db.students.forEach((s: any) => {
    if (s.namaPenjaga) {
      const key = s.namaPenjaga.trim().toUpperCase();
      if (key && guardianMap.has(key)) {
        const info = guardianMap.get(key)!;
        if (info.noTelPenjaga) s.noTelPenjaga = info.noTelPenjaga;
        if (info.alamat) s.alamat = info.alamat;
        if (info.emel) s.emel = info.emel;
      }
    }
  });
}

app.post("/api/students", (req, res) => {
  db = getDB();
  const newStudent: Student = {
    id: "std_" + Date.now(),
    ...req.body
  };
  
  if (String(newStudent.tingkatan) === "1") {
    if (newStudent.tahunDaftar) {
      newStudent.tahunBelajar = newStudent.tahunDaftar;
    } else if (newStudent.tahunBelajar) {
      newStudent.tahunDaftar = newStudent.tahunBelajar;
    }
  }
  
  // Also check if we should create outstanding payment records for this student for all existing fees
  db.students.push(newStudent);
  syncGuardianDetails(db);
  
  db.fees.forEach(fee => {
    let qualifies = false;
    if (fee.sasaran === "Semua") {
      qualifies = true;
    } else if (fee.sasaran === "Tingkatan Spesifik" && fee.tingkatanSpesifik?.includes(newStudent.tingkatan)) {
      qualifies = true;
    } else if (fee.sasaran === "Asrama sahaja" && newStudent.kelas.toLowerCase().includes("asrama")) {
      // simple match
      qualifies = true;
    }

    if (qualifies) {
      const studentYear = newStudent.tahunBelajar || "2026";
      const feeYear = fee.tahunBelajar || "2026";
      if (studentYear !== feeYear) {
        qualifies = false;
      }

      // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
      if (String(newStudent.tingkatan) === "5") {
        if (parseInt(feeYear) > parseInt(studentYear)) {
          qualifies = false;
        }
      }

      // Jika status bukan Aktif, tidak perlu membayar apa-apa yuran pada tahun berikutnya
      if (newStudent.status && newStudent.status !== "Aktif") {
        if (parseInt(feeYear) > parseInt(studentYear)) {
          qualifies = false;
        }
      }
    }

    if (qualifies) {
      db.payments.push({
        id: "pay_" + Math.random().toString(36).substr(2, 9),
        studentId: newStudent.id,
        studentNama: newStudent.nama,
        studentKelas: newStudent.kelas,
        studentTingkatan: newStudent.tingkatan,
        feeId: fee.id,
        feeNama: fee.nama,
        feeKategori: fee.kategori,
        jumlah: fee.jumlah,
        tarikh: "",
        kaedah: "Tunai",
        status: "Belum Bayar",
        resitNo: "",
        dikemaskiniOleh: "",
        tahunBelajar: fee.tahunBelajar || "2026"
      });
    }
  });

  saveDB(db);
  res.json({ success: true, student: newStudent });
});

app.put("/api/students/:id", (req, res) => {
  db = getDB();
  const index = db.students.findIndex(s => s.id === req.params.id);
  if (index !== -1) {
    db.students[index] = { ...db.students[index], ...req.body };
    if (String(db.students[index].tingkatan) === "1") {
      if (db.students[index].tahunDaftar) {
        db.students[index].tahunBelajar = db.students[index].tahunDaftar;
      } else if (db.students[index].tahunBelajar) {
        db.students[index].tahunDaftar = db.students[index].tahunBelajar;
      }
    }
    syncGuardianDetails(db);
    
    // update payments cache metadata if name/class changed
    db.payments = db.payments.map(p => {
      if (p.studentId === req.params.id) {
        return {
          ...p,
          studentNama: db.students[index].nama,
          studentKelas: db.students[index].kelas,
          studentTingkatan: db.students[index].tingkatan
        };
      }
      return p;
    });

    saveDB(db);
    return res.json({ success: true, student: db.students[index] });
  }
  res.status(404).json({ success: false, message: "Pelajar tidak dijumpai" });
});

app.delete("/api/students/:id", (req, res) => {
  db = getDB();
  db.students = db.students.filter(s => s.id !== req.params.id);
  // clean up payments
  db.payments = db.payments.filter(p => p.studentId !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// Import PDF using Gemini AI for Students
app.post("/api/students/import-pdf", async (req, res) => {
  const { pdfBase64 } = req.body;
  if (!pdfBase64) {
    return res.status(400).json({ success: false, message: "Fail PDF tidak disertakan." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: "Sistem tidak dapat memproses fail PDF kerana GEMINI_API_KEY tidak ditetapkan dalam Settings > Secrets."
    });
  }

  try {
    const base64Data = pdfBase64.includes(",") ? pdfBase64.split(",")[1] : pdfBase64;

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data
          }
        },
        "Extract all students listed in this PDF file into a JSON array of student profiles. Ensure that the names are cleaned and formatted properly (uppercase). Return only valid student profiles. If a field like No KP, Tingkatan, Kelas, Penjaga, No Tel Penjaga, or Alamat is missing, make a best guess or leave it as a blank string or reasonable default."
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              nama: { type: Type.STRING, description: "Nama penuh pelajar dalam huruf besar. Contoh: MUHAMMAD ALI BIN ABU" },
              noKP: { type: Type.STRING, description: "No Kad Pengenalan tanpa sempang, contoh: 110512060521" },
              tingkatan: { type: Type.STRING, description: "Tingkatan pelajar (1, 2, 3, 4, atau 5)" },
              kelas: { type: Type.STRING, description: "Nama kelas, contoh: Ibnu Sina, Al-Khawarizmi, Al-Biruni" },
              namaPenjaga: { type: Type.STRING, description: "Nama penuh penjaga dalam huruf besar" },
              noTelPenjaga: { type: Type.STRING, description: "No telefon penjaga, contoh: 013-9458211" },
              alamat: { type: Type.STRING, description: "Alamat tempat tinggal pelajar" }
            },
            required: ["nama"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Respons daripada AI kosong.");
    }

    const students = JSON.parse(text.trim());
    res.json({ success: true, students });
  } catch (error: any) {
    console.error("PDF AI Import Error:", error);
    res.status(500).json({
      success: false,
      message: "Gagal memproses fail PDF menggunakan AI: " + (error.message || "Ralat tidak diketahui.")
    });
  }
});

// Import Excel / JSON for Students
app.post("/api/students/import", (req, res) => {
  const { studentsList } = req.body; // Array of Student objects
  if (!Array.isArray(studentsList)) {
    return res.status(400).json({ success: false, message: "Format senarai pelajar tidak sah" });
  }
  
  db = getDB();
  studentsList.forEach((st: any) => {
    const incomingNama = (st.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
    const incomingNoKP = (st.noKP || "").replace(/[^a-zA-Z0-9]/g, "");
    const incomingNoPendaftaran = (st.noPendaftaran || "").trim().toUpperCase();

    // Try to find if student already exists in db
    let existingStudent = db.students.find((s: Student) => {
      // 1. Check by cleaned No KP (if both are provided and not empty)
      const cleanExistingNoKP = (s.noKP || "").replace(/[^a-zA-Z0-9]/g, "");
      if (incomingNoKP && cleanExistingNoKP && incomingNoKP === cleanExistingNoKP) {
        return true;
      }
      // 2. Check by registration number (if both are provided and not empty)
      const cleanExistingNoPendaftaran = (s.noPendaftaran || "").trim().toUpperCase();
      if (incomingNoPendaftaran && cleanExistingNoPendaftaran && incomingNoPendaftaran === cleanExistingNoPendaftaran) {
        return true;
      }
      // 3. Fallback to exact trimmed case-insensitive name
      const cleanExistingNama = (s.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
      if (incomingNama && cleanExistingNama && incomingNama === cleanExistingNama) {
        return true;
      }
      return false;
    });

    let targetStudent: Student;

    let normalizedStatus: "Aktif" | "Berhenti" | "Berpindah" | "Lain-lain" | undefined = undefined;
    if (st.status) {
      const s = String(st.status).trim().toLowerCase();
      if (s === "aktif" || s === "active") normalizedStatus = "Aktif";
      else if (s === "berhenti" || s === "quit") normalizedStatus = "Berhenti";
      else if (s === "berpindah" || s === "transfer") normalizedStatus = "Berpindah";
      else if (s === "lain-lain" || s === "lain" || s === "others") normalizedStatus = "Lain-lain";
      else {
        const capitalized = s.charAt(0).toUpperCase() + s.slice(1);
        if (["Aktif", "Berhenti", "Berpindah", "Lain-lain"].includes(capitalized)) {
          normalizedStatus = capitalized as any;
        } else {
          normalizedStatus = "Aktif";
        }
      }
    }

    if (existingStudent) {
      // Update existing student profile
      existingStudent.nama = (st.nama || existingStudent.nama || "").toUpperCase();
      if (st.noKP !== undefined) existingStudent.noKP = st.noKP;
      if (st.tingkatan !== undefined) existingStudent.tingkatan = String(st.tingkatan);
      if (st.kelas !== undefined) existingStudent.kelas = st.kelas;
      if (st.namaPenjaga !== undefined) existingStudent.namaPenjaga = (st.namaPenjaga || "").toUpperCase();
      if (st.noTelPenjaga !== undefined) existingStudent.noTelPenjaga = st.noTelPenjaga;
      if (st.alamat !== undefined) existingStudent.alamat = st.alamat;
      if (st.tahunBelajar || st.sesi || st.tahun) {
        existingStudent.tahunBelajar = String(st.tahunBelajar || st.sesi || st.tahun).trim();
      }
      if (st.tahunDaftar !== undefined) existingStudent.tahunDaftar = String(st.tahunDaftar);
      if (st.noPendaftaran !== undefined) existingStudent.noPendaftaran = st.noPendaftaran;
      if (st.tarikhLahir !== undefined) existingStudent.tarikhLahir = st.tarikhLahir;
      if (st.jantina !== undefined) existingStudent.jantina = st.jantina;
      if (st.hobi !== undefined) existingStudent.hobi = st.hobi;
      if (normalizedStatus !== undefined) existingStudent.status = normalizedStatus;
      
      if (String(existingStudent.tingkatan) === "1") {
        if (existingStudent.tahunDaftar) {
          existingStudent.tahunBelajar = existingStudent.tahunDaftar;
        } else if (existingStudent.tahunBelajar) {
          existingStudent.tahunDaftar = existingStudent.tahunBelajar;
        }
      }
      
      targetStudent = existingStudent;

      // Update name, class, and tingkatan on existing payments to ensure data consistency
      db.payments.forEach(p => {
        if (p.studentId === targetStudent.id) {
          p.studentNama = targetStudent.nama;
          p.studentKelas = targetStudent.kelas;
          p.studentTingkatan = targetStudent.tingkatan;
        }
      });
    } else {
      // Create a brand new student record
      const newStudent: Student = {
        id: "std_" + Math.random().toString(36).substr(2, 9),
        nama: (st.nama || "").toUpperCase(),
        noKP: st.noKP || "",
        tingkatan: String(st.tingkatan || "1"),
        kelas: st.kelas || "Ibnu Sina",
        namaPenjaga: (st.namaPenjaga || "").toUpperCase(),
        noTelPenjaga: st.noTelPenjaga || "",
        alamat: st.alamat || "",
        tahunBelajar: String(st.tahunBelajar || st.sesi || st.tahun || "2026").trim(),
        status: normalizedStatus || "Aktif"
      };
      if (st.tahunDaftar !== undefined) newStudent.tahunDaftar = String(st.tahunDaftar);
      if (st.noPendaftaran !== undefined) newStudent.noPendaftaran = st.noPendaftaran;
      if (st.tarikhLahir !== undefined) newStudent.tarikhLahir = st.tarikhLahir;
      if (st.jantina !== undefined) newStudent.jantina = st.jantina;
      if (st.hobi !== undefined) newStudent.hobi = st.hobi;

      if (String(newStudent.tingkatan) === "1") {
        if (newStudent.tahunDaftar) {
          newStudent.tahunBelajar = newStudent.tahunDaftar;
        } else if (newStudent.tahunBelajar) {
          newStudent.tahunDaftar = newStudent.tahunBelajar;
        }
      }

      db.students.push(newStudent);
      targetStudent = newStudent;
    }

    // auto-populate payments for current fees (adds any missing fees)
    db.fees.forEach(fee => {
      let qualifies = false;
      if (fee.sasaran === "Semua") {
        qualifies = true;
      } else if (fee.sasaran === "Tingkatan Spesifik" && fee.tingkatanSpesifik?.includes(targetStudent.tingkatan)) {
        qualifies = true;
      }
      
      if (qualifies) {
        const studentYear = targetStudent.tahunBelajar || "2026";
        const feeYear = fee.tahunBelajar || "2026";
        if (studentYear !== feeYear) {
          qualifies = false;
        }

        // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
        if (String(targetStudent.tingkatan) === "5") {
          if (parseInt(feeYear) > parseInt(studentYear)) {
            qualifies = false;
          }
        }

        // Jika status bukan Aktif, tidak perlu membayar apa-apa yuran pada tahun berikutnya
        if (targetStudent.status && targetStudent.status !== "Aktif") {
          if (parseInt(feeYear) > parseInt(studentYear)) {
            qualifies = false;
          }
        }
      }

      // Check if student is Tingkatan 1, 2, or 3: they only qualify for PIBG fees
      if (qualifies && ["1", "2", "3"].includes(String(targetStudent.tingkatan))) {
        const isPIBG = (fee.kategori || "").toUpperCase().includes("PIBG") || 
                       (fee.nama || "").toUpperCase().includes("PIBG");
        if (!isPIBG) {
          qualifies = false;
        }
      }

      if (qualifies) {
        const paymentExists = db.payments.some(p => p.studentId === targetStudent.id && p.feeId === fee.id);
        if (!paymentExists) {
          db.payments.push({
            id: "pay_" + Math.random().toString(36).substr(2, 9),
            studentId: targetStudent.id,
            studentNama: targetStudent.nama,
            studentKelas: targetStudent.kelas,
            studentTingkatan: targetStudent.tingkatan,
            feeId: fee.id,
            feeNama: fee.nama,
            feeKategori: fee.kategori,
            jumlah: fee.jumlah,
            tarikh: "",
            kaedah: "Tunai",
            status: "Belum Bayar",
            resitNo: "",
            dikemaskiniOleh: "",
            tahunBelajar: fee.tahunBelajar || "2026"
          });
        }
      }
    });
  });

  syncGuardianDetails(db);
  saveDB(db);
  res.json({ success: true, count: studentsList.length });
});

// Teachers Endpoints (CRUD)
app.get("/api/teachers", (req, res) => {
  db = getDB();
  res.json(db.teachers);
});

app.post("/api/teachers", (req, res) => {
  db = getDB();
  const newTeacher: Teacher = {
    id: "tch_" + Date.now(),
    password: "guru123", // default
    ...req.body
  };
  db.teachers.push(newTeacher);
  saveDB(db);
  res.json({ success: true, teacher: newTeacher });
});

app.put("/api/teachers/:id", (req, res) => {
  db = getDB();
  const index = db.teachers.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    db.teachers[index] = { ...db.teachers[index], ...req.body };
    saveDB(db);
    return res.json({ success: true, teacher: db.teachers[index] });
  }
  res.status(404).json({ success: false, message: "Guru tidak dijumpai" });
});

app.delete("/api/teachers/:id", (req, res) => {
  db = getDB();
  db.teachers = db.teachers.filter(t => t.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

app.post("/api/teachers/:id/reset-password", (req, res) => {
  db = getDB();
  const index = db.teachers.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    db.teachers[index].password = "guru123";
    saveDB(db);
    return res.json({ success: true, message: "Kata laluan guru telah di-reset ke 'guru123'" });
  }
  res.status(404).json({ success: false, message: "Guru tidak dijumpai" });
});

// Parents Endpoints (CRUD)
app.get("/api/parents", (req, res) => {
  db = getDB();
  res.json(db.parents);
});

app.post("/api/parents", (req, res) => {
  db = getDB();
  const newParent: Parent = {
    id: "prt_" + Date.now(),
    password: "parent123", // default
    ...req.body
  };
  db.parents.push(newParent);
  saveDB(db);
  res.json({ success: true, parent: newParent });
});

app.put("/api/parents/:id", (req, res) => {
  db = getDB();
  const index = db.parents.findIndex(p => p.id === req.params.id);
  if (index !== -1) {
    db.parents[index] = { ...db.parents[index], ...req.body };
    saveDB(db);
    return res.json({ success: true, parent: db.parents[index] });
  }
  res.status(404).json({ success: false, message: "Ibu bapa tidak dijumpai" });
});

app.delete("/api/parents/:id", (req, res) => {
  db = getDB();
  db.parents = db.parents.filter(p => p.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

app.post("/api/parents/:id/reset-password", (req, res) => {
  db = getDB();
  const index = db.parents.findIndex(p => p.id === req.params.id);
  if (index !== -1) {
    db.parents[index].password = "parent123";
    saveDB(db);
    return res.json({ success: true, message: "Kata laluan ibu bapa telah di-reset ke 'parent123'" });
  }
  res.status(404).json({ success: false, message: "Ibu bapa tidak dijumpai" });
});

// Fees Endpoints (CRUD)
app.get("/api/fees", (req, res) => {
  db = getDB();
  res.json(db.fees);
});

app.post("/api/fees", (req, res) => {
  db = getDB();
  const newFee: Fee = {
    id: "fee_" + Date.now(),
    ...req.body
  };
  db.fees.push(newFee);

  // Auto-generate unpaid payments for this new fee for all students who qualify!
  db.students.forEach(student => {
    let qualifies = false;
    if (newFee.sasaran === "Semua") {
      qualifies = true;
    } else if (newFee.sasaran === "Tingkatan Spesifik" && newFee.tingkatanSpesifik?.includes(student.tingkatan)) {
      qualifies = true;
    } else if (newFee.sasaran === "Asrama sahaja" && student.kelas.toLowerCase().includes("asrama")) {
      qualifies = true;
    }

    if (qualifies) {
      const studentYear = student.tahunBelajar || "2026";
      const feeYear = newFee.tahunBelajar || "2026";
      if (studentYear !== feeYear) {
        qualifies = false;
      }

      // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
      if (String(student.tingkatan) === "5") {
        if (parseInt(feeYear) > parseInt(studentYear)) {
          qualifies = false;
        }
      }

      // Jika status bukan Aktif, tidak perlu membayar apa-apa yuran pada tahun berikutnya
      if (student.status && student.status !== "Aktif") {
        if (parseInt(feeYear) > parseInt(studentYear)) {
          qualifies = false;
        }
      }
    }

    // Check if student is Tingkatan 1, 2, or 3: they only qualify for PIBG fees
    if (qualifies && ["1", "2", "3"].includes(String(student.tingkatan))) {
      const isPIBG = (newFee.kategori || "").toUpperCase().includes("PIBG") || 
                     (newFee.nama || "").toUpperCase().includes("PIBG");
      if (!isPIBG) {
        qualifies = false;
      }
    }

    if (qualifies) {
      db.payments.push({
        id: "pay_" + Math.random().toString(36).substr(2, 9),
        studentId: student.id,
        studentNama: student.nama,
        studentKelas: student.kelas,
        studentTingkatan: student.tingkatan,
        feeId: newFee.id,
        feeNama: newFee.nama,
        feeKategori: newFee.kategori,
        jumlah: newFee.jumlah,
        tarikh: "",
        kaedah: "Tunai",
        status: "Belum Bayar",
        resitNo: "",
        dikemaskiniOleh: "",
        tahunBelajar: newFee.tahunBelajar || "2026"
      });
    }
  });

  saveDB(db);
  res.json({ success: true, fee: newFee });
});

app.put("/api/fees/:id", (req, res) => {
  db = getDB();
  const index = db.fees.findIndex(f => f.id === req.params.id);
  if (index !== -1) {
    db.fees[index] = { ...db.fees[index], ...req.body };
    
    // update payments with the new fee name / category if it changed
    db.payments = db.payments.map(p => {
      if (p.feeId === req.params.id) {
        return {
          ...p,
          feeNama: db.fees[index].nama,
          feeKategori: db.fees[index].kategori,
          jumlah: p.status === "Sudah Bayar" ? p.jumlah : db.fees[index].jumlah // only update outstanding amounts
        };
      }
      return p;
    });

    saveDB(db);
    return res.json({ success: true, fee: db.fees[index] });
  }
  res.status(404).json({ success: false, message: "Kategori Yuran tidak dijumpai" });
});

app.delete("/api/fees/:id", (req, res) => {
  db = getDB();
  db.fees = db.fees.filter(f => f.id !== req.params.id);
  // remove un-paid payments associated with this fee (keep paid records)
  db.payments = db.payments.filter(p => !(p.feeId === req.params.id && p.status === "Belum Bayar"));
  saveDB(db);
  res.json({ success: true });
});

// Payments Endpoints
app.get("/api/payments", (req, res) => {
  db = getDB();
  const filtered = db.payments.filter(p => {
    const student = db.students.find(s => s.id === p.studentId);
    if (!student) return true;

    const isPIBG = (p.feeKategori || "").toUpperCase().includes("PIBG") || 
                   (p.feeNama || "").toUpperCase().includes("PIBG");

    // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
    const studentYear = parseInt(student.tahunBelajar || "2026");
    const paymentYear = parseInt(p.tahunBelajar || "2026");
    if (String(student.tingkatan) === "5" && paymentYear > studentYear) {
      return false;
    }

    // Jika status bukan Aktif (Berhenti, Berpindah, dsb), tidak perlu membayar pada tahun berikutnya
    if (student.status && student.status !== "Aktif" && paymentYear > studentYear) {
      return false;
    }

    if (["1", "2", "3"].includes(String(student.tingkatan))) {
      return isPIBG;
    }
    return true;
  });
  res.json(filtered);
});

// Record or confirm payment (Admin/Guru updating payment)
app.put("/api/payments/:id", (req, res) => {
  db = getDB();
  const index = db.payments.findIndex(p => p.id === req.params.id);
  if (index !== -1) {
    const oldStatus = db.payments[index].status;
    const newStatus = req.body.status || "Sudah Bayar";
    
    let resitNo = db.payments[index].resitNo;
    if (newStatus === "Sudah Bayar" && !resitNo) {
      const todayFormatted = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const rNum = Math.floor(100 + Math.random() * 900);
      resitNo = `R-${todayFormatted}-${rNum}`;
    }

    db.payments[index] = {
      ...db.payments[index],
      ...req.body,
      resitNo,
      status: newStatus,
      tarikh: req.body.tarikh || new Date().toISOString().split("T")[0]
    };
    
    saveDB(db);
    return res.json({ success: true, payment: db.payments[index] });
  }
  res.status(404).json({ success: false, message: "Rekod pembayaran tidak dijumpai" });
});

// Generate 2025 PIBG payments for students registered in 2025
app.post("/api/payments/generate-pibg-2025", (req, res) => {
  db = getDB();
  db.fees = db.fees || [];
  db.payments = db.payments || [];
  db.students = db.students || [];

  // 1. Look for or create the fee "Yuran PIBG 2025" for 2025
  let fee = db.fees.find(f => (f.nama || "").toUpperCase().includes("YURAN PIBG 2025") && f.tahunBelajar === "2025");
  if (!fee) {
    // If not found, look for any PIBG fee in 2025
    fee = db.fees.find(f => (f.kategori === "Yuran PIBG" || (f.nama || "").toUpperCase().includes("PIBG")) && f.tahunBelajar === "2025");
  }

  if (!fee) {
    fee = {
      id: "fee_pibg_2025_" + Date.now(),
      nama: "Yuran PIBG 2025",
      kategori: "Yuran PIBG",
      jumlah: 150,
      sasaran: "Semua",
      tahunBelajar: "2025"
    };
    db.fees.push(fee);
  }

  // 2. Identify students registered in 2025
  const eligibleStudents = db.students.filter(s => s.tahunDaftar === "2025" || s.tahunBelajar === "2025");

  let createdCount = 0;
  let existCount = 0;

  eligibleStudents.forEach(student => {
    // Check if this student already has a payment record for this specific fee
    const hasPayment = db.payments.some(p => p.studentId === student.id && p.feeId === fee!.id);
    if (!hasPayment) {
      db.payments.push({
        id: "pay_" + Math.random().toString(36).substr(2, 9),
        studentId: student.id,
        studentNama: student.nama,
        studentKelas: student.kelas,
        studentTingkatan: student.tingkatan,
        feeId: fee!.id,
        feeNama: fee!.nama,
        feeKategori: fee!.kategori,
        jumlah: fee!.jumlah,
        tarikh: "",
        kaedah: "Tunai",
        status: "Belum Bayar",
        resitNo: "",
        dikemaskiniOleh: "Sistem",
        tahunBelajar: "2025"
      });
      createdCount++;
    } else {
      existCount++;
    }
  });

  saveDB(db);
  res.json({ success: true, createdCount, existCount, feeNama: fee.nama, feeJumlah: fee.jumlah });
});

// Admin manually charging a student a fee / creating a custom payment record
app.post("/api/payments", (req, res) => {
  db = getDB();
  const { studentId, feeId, feeNama, feeKategori, jumlah, status, kaedah, tahunBelajar, tarikh } = req.body;
  const student = db.students.find(s => s.id === studentId);
  
  if (!student) {
    return res.status(404).json({ success: false, message: "Pelajar tidak dijumpai" });
  }

  const newPayment = {
    id: "pay_" + Math.random().toString(36).substr(2, 9),
    studentId: student.id,
    studentNama: student.nama,
    studentKelas: student.kelas,
    studentTingkatan: student.tingkatan,
    feeId: feeId || "custom",
    feeNama: feeNama || "Yuran Khas",
    feeKategori: feeKategori || "Lain-lain",
    jumlah: Number(jumlah) || 0,
    tarikh: status === "Sudah Bayar" ? (tarikh || new Date().toISOString().split("T")[0]) : "",
    kaedah: kaedah || "Tunai",
    status: status || "Belum Bayar",
    resitNo: "",
    dikemaskiniOleh: status === "Sudah Bayar" ? "Admin" : "",
    tahunBelajar: tahunBelajar || "2026"
  };

  if (newPayment.status === "Sudah Bayar") {
    const todayFormatted = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rNum = Math.floor(100 + Math.random() * 900);
    newPayment.resitNo = `R-${todayFormatted}-${rNum}`;
    newPayment.dikemaskiniOleh = "Admin";
  }

  db.payments.push(newPayment);
  saveDB(db);
  res.json({ success: true, payment: newPayment });
});

// Parents making payment on the portal (Manual Upload / Simulated Bank Transfer)
app.post("/api/payments/pay", (req, res) => {
  const { paymentId, kaedah, buktiBayaran } = req.body;
  db = getDB();
  
  const index = db.payments.findIndex(p => p.id === paymentId);
  if (index !== -1) {
    const isOnline = kaedah === "FPX Online" || kaedah === "Kad Kredit/Debit";
    
    const todayFormatted = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rNum = Math.floor(100 + Math.random() * 900);
    const resitNo = isOnline ? `R-${todayFormatted}-${rNum}` : "";

    db.payments[index] = {
      ...db.payments[index],
      kaedah,
      tarikh: new Date().toISOString().split("T")[0],
      status: isOnline ? "Sudah Bayar" : "Menunggu Pengesahan",
      resitNo,
      buktiBayaran: buktiBayaran || "",
      dikemaskiniOleh: isOnline ? "Simulasi Gateway" : "Ibu Bapa (Bukti)"
    };

    saveDB(db);
    return res.json({ success: true, payment: db.payments[index] });
  }
  res.status(404).json({ success: false, message: "Rekod yuran tidak dijumpai" });
});

// Reset payment back to unpaid (Admin deleting payment)
app.post("/api/payments/:id/reset", (req, res) => {
  db = getDB();
  const index = db.payments.findIndex(p => p.id === req.params.id);
  if (index !== -1) {
    db.payments[index] = {
      ...db.payments[index],
      tarikh: "",
      kaedah: "Tunai",
      status: "Belum Bayar",
      resitNo: "",
      buktiBayaran: undefined,
      dikemaskiniOleh: ""
    };
    saveDB(db);
    return res.json({ success: true, payment: db.payments[index] });
  }
  res.status(404).json({ success: false, message: "Rekod tidak dijumpai" });
});

// Notifications Endpoint (Simulated WhatsApp/SMS/Email)
app.post("/api/notifications/send", (req, res) => {
  const { jenis, penerima, mesej } = req.body;
  db = getDB();

  const newLog: NotificationLog = {
    id: "not_" + Date.now(),
    tarikh: new Date().toLocaleString("ms-MY"),
    jenis,
    penerima,
    mesej,
    status: "Dihantar"
  };

  db.notifications.unshift(newLog); // Put at top
  saveDB(db);

  res.json({ success: true, log: newLog, message: `Notifikasi ${jenis} berjaya dihantar kepada ${penerima}!` });
});

// Get Notification Logs
app.get("/api/notifications", (req, res) => {
  db = getDB();
  res.json(db.notifications || []);
});

// Transactions (Akaun Keluar Masuk) Endpoints
app.get("/api/transactions", (req, res) => {
  db = getDB();
  res.json(db.transactions || []);
});

app.post("/api/transactions", (req, res) => {
  db = getDB();
  const newTx: Transaction = {
    id: "tx_" + Date.now(),
    tarikh: req.body.tarikh || new Date().toISOString().split("T")[0],
    jenis: req.body.jenis,
    jumlah: Number(req.body.jumlah),
    kategori: req.body.kategori,
    penerangan: req.body.penerangan,
    rujukan: req.body.rujukan || "",
    oleh: req.body.oleh || "Admin",
    lajur: req.body.lajur || "Am / Lain-lain"
  };
  db.transactions = db.transactions || [];
  db.transactions.unshift(newTx);
  saveDB(db);
  res.json({ success: true, transaction: newTx });
});

app.delete("/api/transactions/:id", (req, res) => {
  db = getDB();
  const txId = req.params.id;
  if (txId.startsWith("tx_pay_")) {
    const payId = txId.replace("tx_pay_", "");
    const pIndex = db.payments.findIndex(p => p.id === payId);
    if (pIndex !== -1) {
      db.payments[pIndex] = {
        ...db.payments[pIndex],
        tarikh: "",
        kaedah: "Tunai",
        status: "Belum Bayar",
        resitNo: "",
        buktiBayaran: undefined,
        dikemaskiniOleh: ""
      };
    }
  }
  db.transactions = (db.transactions || []).filter(tx => tx.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// Invoices Endpoints
app.get("/api/invoices", (req, res) => {
  db = getDB();
  res.json(db.invoices || []);
});

app.post("/api/invoices", (req, res) => {
  db = getDB();
  const nextNo = (db.invoices || []).length + 1;
  const invoisNo = `INV-2026-${String(nextNo).padStart(3, "0")}`;
  const newInvoice: Invoice = {
    id: "inv_" + Date.now(),
    invoisNo: req.body.invoisNo || invoisNo,
    tarikh: req.body.tarikh || new Date().toISOString().split("T")[0],
    kepada: req.body.kepada,
    perkara: req.body.perkara,
    jumlah: Number(req.body.jumlah),
    status: req.body.status || "Belum Bayar",
    tarikhBayaran: req.body.tarikhBayaran || "",
    lajur: req.body.lajur || "Am / Lain-lain"
  };
  db.invoices = db.invoices || [];
  db.invoices.unshift(newInvoice);
  saveDB(db);
  res.json({ success: true, invoice: newInvoice });
});

app.put("/api/invoices/:id", (req, res) => {
  db = getDB();
  const index = (db.invoices || []).findIndex(inv => inv.id === req.params.id);
  if (index !== -1) {
    db.invoices![index] = { ...db.invoices![index], ...req.body };
    saveDB(db);
    return res.json({ success: true, invoice: db.invoices![index] });
  }
  res.status(404).json({ success: false, message: "Invois tidak dijumpai" });
});

app.delete("/api/invoices/:id", (req, res) => {
  db = getDB();
  db.invoices = (db.invoices || []).filter(inv => inv.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// Cash Vouchers Endpoints
app.get("/api/vouchers", (req, res) => {
  db = getDB();
  res.json(db.vouchers || []);
});

app.post("/api/vouchers", (req, res) => {
  db = getDB();
  const nextNo = (db.vouchers || []).length + 1;
  const baucerNo = `PV-2026-${String(nextNo).padStart(3, "0")}`;
  const newVoucher: CashVoucher = {
    id: "vch_" + Date.now(),
    baucerNo: req.body.baucerNo || baucerNo,
    tarikh: req.body.tarikh || new Date().toISOString().split("T")[0],
    kepada: req.body.kepada,
    tujuan: req.body.tujuan,
    jumlah: Number(req.body.jumlah),
    diluluskanOleh: req.body.diluluskanOleh || "",
    diterimaOleh: req.body.diterimaOleh || "",
    status: req.body.status || "Deraf",
    lajur: req.body.lajur || "Am / Lain-lain"
  };
  db.vouchers = db.vouchers || [];
  db.vouchers.unshift(newVoucher);
  saveDB(db);
  res.json({ success: true, voucher: newVoucher });
});

app.put("/api/vouchers/:id", (req, res) => {
  db = getDB();
  const index = (db.vouchers || []).findIndex(v => v.id === req.params.id);
  if (index !== -1) {
    db.vouchers![index] = { ...db.vouchers![index], ...req.body };
    saveDB(db);
    return res.json({ success: true, voucher: db.vouchers![index] });
  }
  res.status(404).json({ success: false, message: "Baucer tidak dijumpai" });
});

app.delete("/api/vouchers/:id", (req, res) => {
  db = getDB();
  db.vouchers = (db.vouchers || []).filter(v => v.id !== req.params.id);
  saveDB(db);
  res.json({ success: true });
});

// Bulk import endpoints for other modules
app.post("/api/teachers/import", (req, res) => {
  const { teachersList } = req.body;
  if (!Array.isArray(teachersList)) {
    return res.status(400).json({ success: false, message: "Format senarai guru tidak sah" });
  }
  db = getDB();
  db.teachers = db.teachers || [];
  teachersList.forEach((t: any) => {
    const newTeacher: Teacher = {
      id: "tch_" + Math.random().toString(36).substr(2, 9),
      nama: (t.nama || "").toUpperCase().trim(),
      noKP: (t.noKP || "").trim(),
      noTel: (t.noTel || "").trim(),
      kelasMengajar: (t.kelasMengajar || "").trim(),
      password: t.password || "guru123"
    };
    db.teachers.push(newTeacher);
  });
  saveDB(db);
  res.json({ success: true, count: teachersList.length });
});

app.post("/api/parents/import", (req, res) => {
  const { parentsList } = req.body;
  if (!Array.isArray(parentsList)) {
    return res.status(400).json({ success: false, message: "Format senarai ibu bapa tidak sah" });
  }
  db = getDB();
  db.parents = db.parents || [];
  parentsList.forEach((p: any) => {
    const newParent: Parent = {
      id: "prt_" + Math.random().toString(36).substr(2, 9),
      nama: (p.nama || "").toUpperCase().trim(),
      noKP: (p.noKP || "").trim(),
      noTel: (p.noTel || "").trim(),
      alamat: (p.alamat || "").trim(),
      password: p.password || "parent123"
    };
    db.parents.push(newParent);
  });
  saveDB(db);
  res.json({ success: true, count: parentsList.length });
});

app.post("/api/fees/import", (req, res) => {
  const { feesList } = req.body;
  if (!Array.isArray(feesList)) {
    return res.status(400).json({ success: false, message: "Format senarai yuran tidak sah" });
  }
  db = getDB();
  db.fees = db.fees || [];
  feesList.forEach((f: any) => {
    const newFee: Fee = {
      id: "fee_" + Math.random().toString(36).substr(2, 9),
      nama: (f.nama || "").trim(),
      kategori: (f.kategori || "Yuran PIBG").trim(),
      jumlah: parseNumberSafe(f.jumlah || 0),
      sasaran: f.sasaran || "Semua",
      tingkatanSpesifik: Array.isArray(f.tingkatanSpesifik) ? f.tingkatanSpesifik : (f.tingkatanSpesifik ? String(f.tingkatanSpesifik).split(",").map((s: string) => s.trim()) : []),
      tahunBelajar: String(f.tahunBelajar || f.sesi || f.tahun || "2026").trim()
    };
    db.fees.push(newFee);

    // Auto-generate unpaid payments for this new fee for all students who qualify!
    db.students.forEach(student => {
      let qualifies = false;
      if (newFee.sasaran === "Semua") {
        qualifies = true;
      } else if (newFee.sasaran === "Tingkatan Spesifik" && newFee.tingkatanSpesifik?.includes(student.tingkatan)) {
        qualifies = true;
      } else if (newFee.sasaran === "Asrama sahaja" && student.kelas.toLowerCase().includes("asrama")) {
        qualifies = true;
      }

      if (qualifies) {
        const studentYear = student.tahunBelajar || "2026";
        const feeYear = newFee.tahunBelajar || "2026";
        if (studentYear !== feeYear) {
          qualifies = false;
        }

        // Pelajar tingkatan 5 tidak perlu membayar apa-apa yuran pada tahun berikutnya selepas tahun terakhir belajar mereka
        if (String(student.tingkatan) === "5") {
          if (parseInt(feeYear) > parseInt(studentYear)) {
            qualifies = false;
          }
        }

        // Jika status bukan Aktif, tidak perlu membayar apa-apa yuran pada tahun berikutnya
        if (student.status && student.status !== "Aktif") {
          if (parseInt(feeYear) > parseInt(studentYear)) {
            qualifies = false;
          }
        }
      }

      if (qualifies) {
        db.payments.push({
          id: "pay_" + Math.random().toString(36).substr(2, 9),
          studentId: student.id,
          studentNama: student.nama,
          studentKelas: student.kelas,
          studentTingkatan: student.tingkatan,
          feeId: newFee.id,
          feeNama: newFee.nama,
          feeKategori: newFee.kategori,
          jumlah: newFee.jumlah,
          tarikh: "",
          kaedah: "Tunai",
          status: "Belum Bayar",
          resitNo: "",
          dikemaskiniOleh: "",
          tahunBelajar: newFee.tahunBelajar || "2026"
        });
      }
    });
  });
  saveDB(db);
  res.json({ success: true, count: feesList.length });
});

app.post("/api/transactions/import", (req, res) => {
  const { transactionsList } = req.body;
  if (!Array.isArray(transactionsList)) {
    return res.status(400).json({ success: false, message: "Format senarai transaksi tidak sah" });
  }
  db = getDB();
  db.transactions = db.transactions || [];
  transactionsList.forEach((t: any) => {
    const newTransaction: Transaction = {
      id: "tx_" + Math.random().toString(36).substr(2, 9),
      tarikh: t.tarikh || new Date().toISOString().split("T")[0],
      jenis: t.jenis === "Keluar" ? "Keluar" : "Masuk",
      jumlah: parseNumberSafe(t.jumlah || 0),
      kategori: t.kategori || "Lain-lain",
      penerangan: t.penerangan || "",
      rujukan: t.rujukan || "",
      oleh: t.oleh || "Bendahari PIBG",
      lajur: t.lajur || "Am / Lain-lain"
    };
    db.transactions.push(newTransaction);
  });
  saveDB(db);
  res.json({ success: true, count: transactionsList.length });
});

app.post("/api/tunggakan/import", (req, res) => {
  const { tunggakanList } = req.body;
  if (!Array.isArray(tunggakanList)) {
    return res.status(400).json({ success: false, message: "Format senarai tunggakan tidak sah" });
  }

  db = getDB();
  db.students = db.students || [];
  db.payments = db.payments || [];
  db.fees = db.fees || [];

  tunggakanList.forEach((item: any) => {
    const incomingNama = (item.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
    const incomingNoKP = (item.noKP || "").replace(/[^a-zA-Z0-9]/g, "");

    // Try to find if student already exists
    let existingStudent = db.students.find((s: Student) => {
      const cleanExistingNoKP = (s.noKP || "").replace(/[^a-zA-Z0-9]/g, "");
      if (incomingNoKP && cleanExistingNoKP && incomingNoKP === cleanExistingNoKP) {
        return true;
      }
      const cleanExistingNama = (s.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
      if (incomingNama && cleanExistingNama && incomingNama === cleanExistingNama) {
        return true;
      }
      return false;
    });

    let targetStudent: Student;

    if (existingStudent) {
      // Update details
      existingStudent.nama = incomingNama || existingStudent.nama;
      if (item.noKP !== undefined) existingStudent.noKP = item.noKP;
      if (item.tingkatan !== undefined) existingStudent.tingkatan = String(item.tingkatan);
      if (item.kelas !== undefined) existingStudent.kelas = item.kelas;
      if (item.namaPenjaga !== undefined) existingStudent.namaPenjaga = (item.namaPenjaga || "").toUpperCase();
      if (item.noTelPenjaga !== undefined) existingStudent.noTelPenjaga = item.noTelPenjaga;
      if (item.alamat !== undefined) existingStudent.alamat = item.alamat;
      
      const currentYear = String(item.tahunBelajar || existingStudent.tahunBelajar || "2026").trim();
      const arrearYear = String(item.tahunTunggakan || "2025").trim();
      
      existingStudent.tahunBelajar = currentYear;
      if (parseInt(arrearYear) < parseInt(currentYear)) {
        existingStudent.tahunDaftar = arrearYear;
      } else {
        existingStudent.tahunDaftar = String(parseInt(currentYear) - 1);
      }

      if (String(existingStudent.tingkatan) === "1") {
        if (existingStudent.tahunDaftar) {
          existingStudent.tahunBelajar = existingStudent.tahunDaftar;
        } else if (existingStudent.tahunBelajar) {
          existingStudent.tahunDaftar = existingStudent.tahunBelajar;
        }
      }

      targetStudent = existingStudent;

      db.payments.forEach(p => {
        if (p.studentId === targetStudent.id) {
          p.studentNama = targetStudent.nama;
          p.studentKelas = targetStudent.kelas;
          p.studentTingkatan = targetStudent.tingkatan;
        }
      });
    } else {
      const currentYear = String(item.tahunBelajar || "2026").trim();
      const arrearYear = String(item.tahunTunggakan || "2025").trim();
      let regYear = arrearYear;
      if (parseInt(arrearYear) >= parseInt(currentYear)) {
        regYear = String(parseInt(currentYear) - 1);
      }

      const newStudent: Student = {
        id: "std_" + Math.random().toString(36).substr(2, 9),
        nama: incomingNama,
        noKP: item.noKP || "",
        tingkatan: String(item.tingkatan || "1"),
        kelas: item.kelas || "Ibnu Sina",
        namaPenjaga: (item.namaPenjaga || "PENJAGA " + incomingNama.split(" ")[0]).toUpperCase(),
        noTelPenjaga: item.noTelPenjaga || "011-0000000",
        alamat: item.alamat || "Alamat Ganchong",
        tahunBelajar: currentYear,
        tahunDaftar: regYear,
        status: "Aktif"
      };

      if (String(newStudent.tingkatan) === "1") {
        if (newStudent.tahunDaftar) {
          newStudent.tahunBelajar = newStudent.tahunDaftar;
        } else if (newStudent.tahunBelajar) {
          newStudent.tahunDaftar = newStudent.tahunBelajar;
        }
      }

      db.students.push(newStudent);
      targetStudent = newStudent;
    }

    const namaYuran = item.namaYuran || "Tunggakan Yuran Sesi Lepas";
    const kategoriYuran = item.kategoriYuran || "Yuran PIBG";
    const amount = parseNumberSafe(item.jumlahTunggakan) || 0;
    const arrearYear = String(item.tahunTunggakan || "2025").trim();

    let existingFee = db.fees.find(f => f.nama.toUpperCase() === namaYuran.toUpperCase() && f.tahunBelajar === arrearYear);
    if (!existingFee) {
      existingFee = {
        id: "fee_" + Math.random().toString(36).substr(2, 9),
        nama: namaYuran,
        kategori: kategoriYuran,
        jumlah: amount,
        sasaran: "Tingkatan Spesifik",
        tingkatanSpesifik: [targetStudent.tingkatan],
        tahunBelajar: arrearYear
      };
      db.fees.push(existingFee);
    }

    let existingPayment = db.payments.find(p => 
      p.studentId === targetStudent.id && 
      p.feeNama.toUpperCase() === namaYuran.toUpperCase() && 
      p.tahunBelajar === arrearYear
    );

    if (existingPayment) {
      if (existingPayment.status !== "Sudah Bayar") {
        existingPayment.jumlah = amount;
      }
    } else {
      const newPayment: Payment = {
        id: "pay_" + Math.random().toString(36).substr(2, 9),
        studentId: targetStudent.id,
        studentNama: targetStudent.nama,
        studentKelas: targetStudent.kelas,
        studentTingkatan: targetStudent.tingkatan,
        feeId: existingFee.id,
        feeNama: existingFee.nama,
        feeKategori: existingFee.kategori,
        jumlah: amount,
        tarikh: "",
        kaedah: "Tunai",
        status: "Belum Bayar",
        resitNo: "",
        dikemaskiniOleh: "",
        tahunBelajar: arrearYear
      };
      db.payments.push(newPayment);
    }
  });

  syncGuardianDetails(db);
  saveDB(db);
  res.json({ success: true, count: tunggakanList.length });
});

app.post("/api/invoices/import", (req, res) => {
  const { invoicesList } = req.body;
  if (!Array.isArray(invoicesList)) {
    return res.status(400).json({ success: false, message: "Format senarai invois tidak sah" });
  }
  db = getDB();
  db.invoices = db.invoices || [];
  invoicesList.forEach((i: any) => {
    const newInvoice: Invoice = {
      id: "inv_" + Math.random().toString(36).substr(2, 9),
      invoisNo: i.invoisNo || ("INV-2026-" + Math.random().toString(36).substr(2, 5).toUpperCase()),
      tarikh: i.tarikh || new Date().toISOString().split("T")[0],
      kepada: i.kepada || "",
      perkara: i.perkara || "",
      jumlah: parseNumberSafe(i.jumlah || 0),
      status: i.status || "Belum Bayar",
      tarikhBayaran: i.tarikhBayaran || "",
      lajur: i.lajur || "Am / Lain-lain"
    };
    db.invoices.push(newInvoice);
  });
  saveDB(db);
  res.json({ success: true, count: invoicesList.length });
});

app.post("/api/vouchers/import", (req, res) => {
  const { vouchersList } = req.body;
  if (!Array.isArray(vouchersList)) {
    return res.status(400).json({ success: false, message: "Format senarai baucer tidak sah" });
  }
  db = getDB();
  db.vouchers = db.vouchers || [];
  vouchersList.forEach((v: any) => {
    const newVoucher: CashVoucher = {
      id: "vch_" + Math.random().toString(36).substr(2, 9),
      baucerNo: v.baucerNo || ("PV-2026-" + Math.random().toString(36).substr(2, 5).toUpperCase()),
      tarikh: v.tarikh || new Date().toISOString().split("T")[0],
      kepada: v.kepada || "",
      tujuan: v.tujuan || "",
      jumlah: parseNumberSafe(v.jumlah || 0),
      diluluskanOleh: v.diluluskanOleh || "Bendahari PIBG",
      diterimaOleh: v.diterimaOleh || "",
      status: v.status || "Deraf",
      lajur: v.lajur || "Am / Lain-lain"
    };
    db.vouchers.push(newVoucher);
  });
  saveDB(db);
  res.json({ success: true, count: vouchersList.length });
});

// Helper function to safely parse numbers from Excel files (cleans RM, commas, and spaces)
function parseNumberSafe(val: any): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === "number") {
    return isNaN(val) ? 0 : val;
  }
  const cleaned = String(val)
    .replace(/[rR][mM]/g, "") // remove RM prefix
    .replace(/[^0-9.-]/g, "") // keep only digits, minus sign, and dot
    .trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

// Helper function for intelligent, fuzzy matching of Malay name variations and IC numbers
function fuzzyMatchStudent(incomingNama: string, incomingNoKP: string, students: Student[]): Student | undefined {
  const cleanIncomingNoKP = incomingNoKP.replace(/[^0-9]/g, "");

  // 1. Match by IC/MyKad if both are present
  if (cleanIncomingNoKP) {
    const foundByKP = students.find(s => {
      const cleanExistingNoKP = (s.noKP || "").replace(/[^0-9]/g, "");
      return cleanExistingNoKP && cleanIncomingNoKP === cleanExistingNoKP;
    });
    if (foundByKP) return foundByKP;
  }

  // 2. Match by exact normalized name
  const normIncoming = incomingNama.trim().toUpperCase().replace(/\s+/g, " ");
  if (!normIncoming) return undefined;

  const foundByExactName = students.find(s => {
    const normExisting = (s.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
    return normIncoming === normExisting;
  });
  if (foundByExactName) return foundByExactName;

  // 3. Smart Malay Name Stop-words / Prefix filtering and word overlap matching
  const stopWords = new Set([
    "BIN", "BINTI", "AL", "AP", "A/L", "A/P", "MOHD", "MOHAMAD", "MUHAMAD", "MUHAMMAD", "MHD", "MD",
    "NUR", "NURUL", "NOOR", "NIK", "WAN", "AHMAD", "CHE", "ABDUL", "ABD", "B", "BT"
  ]);

  const getSigWords = (name: string) => {
    return name
      .replace(/[^A-Z\s]/g, "") // keep only letters and spaces
      .split(/\s+/)
      .filter(word => word.length > 1 && !stopWords.has(word));
  };

  const incomingSig = getSigWords(normIncoming);
  if (incomingSig.length === 0) return undefined;

  let bestMatch: Student | undefined = undefined;
  let maxScore = 0;

  for (const student of students) {
    const normExisting = (student.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
    const existingSig = getSigWords(normExisting);
    if (existingSig.length === 0) continue;

    let overlapCount = 0;
    incomingSig.forEach(word => {
      if (existingSig.includes(word)) {
        overlapCount++;
      }
    });

    if (overlapCount > 0) {
      const score = overlapCount / Math.max(incomingSig.length, existingSig.length);
      const isSubset = overlapCount === Math.min(incomingSig.length, existingSig.length);
      
      // Subset matches or high overlap scores
      if (score > maxScore || (isSubset && score >= 0.33)) {
        maxScore = score;
        bestMatch = student;
      }
    }
  }

  // Jaccard similarity confidence threshold
  if (maxScore >= 0.4 || (bestMatch && maxScore >= 0.33)) {
    return bestMatch;
  }

  return undefined;
}

// Import Excel payments / Import recorded payments list
app.post("/api/payments/import", (req, res) => {
  const { paymentsList } = req.body;
  if (!Array.isArray(paymentsList)) {
    return res.status(400).json({ success: false, message: "Format senarai pembayaran tidak sah" });
  }

  db = getDB();
  db.students = db.students || [];
  db.fees = db.fees || [];
  db.payments = db.payments || [];

  let count = 0;

  paymentsList.forEach((item: any) => {
    const incomingNama = (item.namaPelajar || item.nama || "").trim().toUpperCase().replace(/\s+/g, " ");
    const incomingNoKP = (item.noKP || "").replace(/[^a-zA-Z0-9]/g, "");
    const incomingYuran = (item.namaYuran || item.yuran || "Yuran PIBG 2026").trim();
    const incomingJumlah = parseNumberSafe(item.jumlah || item.amount || 0);
    const rawStatus = String(item.status || "Belum Bayar").trim().toLowerCase();
    
    let normalizedStatus: "Sudah Bayar" | "Belum Bayar" | "Menunggu Pengesahan" = "Belum Bayar";
    if (rawStatus.includes("sudah") || rawStatus.includes("lunas") || rawStatus.includes("paid") || rawStatus.includes("yes") || rawStatus === "ya" || rawStatus === "telah bayar" || rawStatus === "true" || rawStatus === "1") {
      normalizedStatus = "Sudah Bayar";
    } else if (rawStatus.includes("menunggu") || rawStatus.includes("pengesahan") || rawStatus.includes("pending") || rawStatus.includes("tunggu")) {
      normalizedStatus = "Menunggu Pengesahan";
    }

    if (!incomingNama) return;

    // 1. Find or create student using fuzzy and KP matching
    let targetStudent = fuzzyMatchStudent(incomingNama, incomingNoKP, db.students);

    if (!targetStudent) {
      targetStudent = {
        id: "std_" + Math.random().toString(36).substr(2, 9),
        nama: incomingNama,
        noKP: item.noKP || "",
        tingkatan: "1",
        kelas: "Ibnu Sina",
        namaPenjaga: "PENJAGA " + incomingNama.split(" ")[0],
        noTelPenjaga: "011-0000000",
        alamat: "Alamat Ganchong",
        tahunBelajar: "2026",
        tahunDaftar: "2025",
        status: "Aktif"
      };
      db.students.push(targetStudent);
    }

    // 2. Find or create fee definition
    let targetFee = db.fees.find(f => f.nama.toUpperCase() === incomingYuran.toUpperCase());
    if (!targetFee) {
      targetFee = {
        id: "fee_" + Math.random().toString(36).substr(2, 9),
        nama: incomingYuran,
        kategori: incomingYuran.toLowerCase().includes("asrama") ? "Yuran Asrama" : "Yuran PIBG",
        jumlah: incomingJumlah || 50,
        sasaran: "Semua",
        tahunBelajar: "2026"
      };
      db.fees.push(targetFee);
    }

    // 3. Find existing payment for this student and fee or create a new one
    let existingPayment = db.payments.find(p => p.studentId === targetStudent.id && p.feeId === targetFee.id);
    const todayStr = new Date().toISOString().split("T")[0];

    const finalTarikh = normalizedStatus === "Sudah Bayar" ? (item.tarikh || todayStr) : "";
    const finalKaedah = item.kaedah || "Tunai";
    let finalResitNo = item.resitNo || "";

    if (normalizedStatus === "Sudah Bayar" && !finalResitNo) {
      const todayFormatted = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const rNum = Math.floor(100 + Math.random() * 900);
      finalResitNo = `R-${todayFormatted}-${rNum}`;
    }

    if (existingPayment) {
      existingPayment.status = normalizedStatus;
      existingPayment.jumlah = incomingJumlah || targetFee.jumlah;
      existingPayment.tarikh = finalTarikh;
      existingPayment.kaedah = finalKaedah;
      if (normalizedStatus === "Sudah Bayar") {
        existingPayment.resitNo = finalResitNo;
        existingPayment.dikemaskiniOleh = "Sistem (Import)";
      }
    } else {
      const newPayment: Payment = {
        id: "pay_" + Math.random().toString(36).substr(2, 9),
        studentId: targetStudent.id,
        studentNama: targetStudent.nama,
        studentKelas: targetStudent.kelas,
        studentTingkatan: targetStudent.tingkatan,
        feeId: targetFee.id,
        feeNama: targetFee.nama,
        feeKategori: targetFee.kategori,
        jumlah: incomingJumlah || targetFee.jumlah,
        tarikh: finalTarikh,
        kaedah: finalKaedah,
        status: normalizedStatus,
        resitNo: normalizedStatus === "Sudah Bayar" ? finalResitNo : "",
        dikemaskiniOleh: normalizedStatus === "Sudah Bayar" ? "Sistem (Import)" : "",
        tahunBelajar: targetStudent.tahunBelajar || "2026"
      };
      db.payments.push(newPayment);
    }
    count++;
  });

  saveDB(db);
  res.json({ success: true, count });
});

// Import PDF using Gemini AI for Payments
app.post("/api/payments/import-pdf", async (req, res) => {
  const { pdfBase64 } = req.body;
  if (!pdfBase64) {
    return res.status(400).json({ success: false, message: "Fail PDF tidak disertakan." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: "Sistem tidak dapat memproses fail PDF kerana GEMINI_API_KEY tidak ditetapkan dalam Settings > Secrets."
    });
  }

  try {
    const base64Data = pdfBase64.includes(",") ? pdfBase64.split(",")[1] : pdfBase64;

    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data
          }
        },
        "Extract all student payment records listed in this PDF file into a JSON array of payment profiles. Each profile should contain the student's name, their identity card/MyKad number (No KP), the name of the fee being paid (Nama Yuran / Perkara), the amount (Jumlah in RM), the payment status (either 'Sudah Bayar' or 'Belum Bayar'), and optionally the payment date (Tarikh Bayaran in YYYY-MM-DD), payment method (Kaedah), and receipt number (No Resit)."
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              namaPelajar: { type: Type.STRING, description: "Nama penuh pelajar dalam huruf besar. Contoh: MUHAMMAD ALI BIN ABU" },
              noKP: { type: Type.STRING, description: "No Kad Pengenalan pelajar tanpa sempang (contoh: 110512060521), jika ada" },
              namaYuran: { type: Type.STRING, description: "Nama ketetapan yuran / perkara, contoh: Yuran PIBG 2026, Yuran Asrama, Sumbangan Kebajikan" },
              jumlah: { type: Type.NUMBER, description: "Amaun yuran / bayaran yang dicatatkan (contoh: 50.00)" },
              status: { type: Type.STRING, description: "Status pembayaran: mesti sama ada 'Sudah Bayar' atau 'Belum Bayar'" },
              tarikh: { type: Type.STRING, description: "Tarikh pembayaran jika sudah dibayar (format YYYY-MM-DD), jika ada" },
              kaedah: { type: Type.STRING, description: "Kaedah pembayaran, contoh: Tunai, FPX Online, Kad Kredit/Debit, Manual Upload" },
              resitNo: { type: Type.STRING, description: "No resit pembayaran jika dinyatakan" }
            },
            required: ["namaPelajar", "namaYuran", "jumlah", "status"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("Respons daripada AI kosong.");
    }

    const payments = JSON.parse(text.trim());
    res.json({ success: true, payments });
  } catch (error: any) {
    console.error("PDF Payment AI Import Error:", error);
    res.status(500).json({
      success: false,
      message: "Gagal memproses fail PDF pembayaran menggunakan AI: " + (error.message || "Ralat tidak diketahui.")
    });
  }
});

// Reset system DB (helpful helper)
app.post("/api/db/reset", (req, res) => {
  if (fs.existsSync(DB_FILE)) {
    fs.unlinkSync(DB_FILE);
  }
  db = initializeDatabase();
  res.json({ success: true, db });
});

// Vite & Static file handler
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use("/src/assets", express.static(path.join(process.cwd(), "src/assets")));
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
