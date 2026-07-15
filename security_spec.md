# Firestore Security Specification (Zero-Trust Model)

## 1. Data Invariants
- Only authenticated users can access resources.
- A payment record cannot have its `status` changed back to `Belum Bayar` once marked as `Sudah Bayar` (terminal state locking).
- Users cannot modify administrative billing details or inject arbitrary transaction records.
- All IDs must match secure string constraints and never exceed size limits.
- Timestamps and record auditing identifiers must correspond exactly to real execution metadata.

## 2. The "Dirty Dozen" Malicious Payloads
Here are the 12 malicious payloads designed to bypass identity, integrity, or system consistency, each of which must return `PERMISSION_DENIED`:

### Payload 1: Unauthorized Student Creation
An unauthenticated or non-admin client tries to register a new student.
```json
{
  "id": "std_malicious",
  "nama": "HACKER STUDENT",
  "noKP": "121212-06-1212",
  "tingkatan": "5",
  "kelas": "Al-Khawarizmi",
  "namaPenjaga": "Hacker",
  "noTelPenjaga": "0123456789",
  "alamat": "Unknown"
}
```

### Payload 2: Student Field Overwrite (Shadow Field injection)
An attacker injects an extra property `isSuperAdmin: true` to a student record.
```json
{
  "id": "std_1",
  "nama": "AHMAD SYAMIL BIN ROZALI",
  "noKP": "110512-06-0521",
  "tingkatan": "5",
  "kelas": "Al-Khawarizmi",
  "namaPenjaga": "ROZALI BIN HASSAN",
  "noTelPenjaga": "013-9458211",
  "alamat": "No 24, Jalan Ganchong Jaya, Pekan, Pahang",
  "isSuperAdmin": true
}
```

### Payload 3: Invalid ID Poisoning
An attacker attempts to write a document with a 2MB large junk ID to cause a database-bloat or cost attack.
```json
{
  "id": "std_very_long_junk_id_poisoning_payload_extending_beyond_allowed_limits_extending_beyond_allowed_limits_extending_beyond_allowed_limits"
}
```

### Payload 4: Arbitrary Fee Modification
An unauthorized parent attempts to change the amount of a school fee from RM 70 to RM 0.
```json
{
  "id": "fee_1",
  "nama": "YURAN PIBG SESI 2026",
  "kategori": "Yuran PIBG",
  "jumlah": 0,
  "sasaran": "Semua"
}
```

### Payload 5: Sibling Auto-Payment Bypass (Privilege Escalation)
A user tries to self-approve a pending payment without proper administrative signatures or through a fake system signature.
```json
{
  "id": "pay_5",
  "studentId": "std_2",
  "studentNama": "NURUL IZZAH BINTI HAMDAN",
  "feeId": "fee_1",
  "feeNama": "Yuran PIBG Sesi 2026",
  "jumlah": 70.0,
  "status": "Sudah Bayar",
  "dikemaskiniOleh": "Admin"
}
```

### Payload 6: Mutating Immutable Payment Identifiers
An attacker tries to change the `studentId` of an existing payment to redirect the credit to another student.
```json
{
  "id": "pay_1",
  "studentId": "std_malicious_target",
  "studentNama": "Malicious Student"
}
```

### Payload 7: Terminal State Downgrade
Downgrading a paid payment record back to unpaid.
```json
{
  "id": "pay_1",
  "status": "Belum Bayar"
}
```

### Payload 8: Transaction Record Poisoning
Injecting a transaction with an invalid negative amount or an unapproved category.
```json
{
  "id": "tx_malicious",
  "tarikh": "2026-07-13",
  "jenis": "Masuk",
  "jumlah": -5000,
  "kategori": "Illegal",
  "penerangan": "Hack attempt",
  "oleh": "Hacker"
}
```

### Payload 9: Settings Invariant Violation
Setting a weak password or injecting insecure parameters in system configurations.
```json
{
  "namaSekolah": "SMU Ganchong",
  "namaPIBG": "PIBG SMU",
  "adminPassword": "1"
}
```

### Payload 10: Parent Deleting Fee Records
A parent attempts to delete a Fee document from the database to avoid billing.
```json
{}
```

### Payload 11: Teacher Profile Injection
Attempting to register a teacher with an invalid MyKad/IC format.
```json
{
  "id": "tch_malicious",
  "nama": "Malicious Teacher",
  "noKP": "ABC-12345",
  "noTel": "012345678",
  "kelasMengajar": "5 Ibnu Sina"
}
```

### Payload 12: Blank Transaction Insertion
Attempting to create a transaction without the required `oleh` or `kategori` metadata.
```json
{
  "id": "tx_empty",
  "tarikh": "2026-07-13",
  "jenis": "Masuk",
  "jumlah": 100
}
```

## 3. Test Runner Specification
The `firestore.rules.test.ts` file acts as the primary TDD automated gate to guarantee all the above attacks fail securely.
