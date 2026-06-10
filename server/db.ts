import fs from "fs";
import path from "path";

// File-based Database paths
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Define Core types
export interface Sekolah {
  id: string;
  kod: string; // UNIQUE e.g. JEA1041
  nama: string;
  jenis: "menengah" | "rendah";
  alamat: string;
  email_delima: string;
  password_delima: string; // BCrypt mock (school code)
  dcs_skor: number;
  delima_peratus: number;
  jumlah_guru: number;
  logo_path: string;
  banner_path: string;
  is_active: boolean;
}

export interface User {
  id: string;
  no_ic: string; // UNIQUE
  name: string;
  email: string;
  phone: string;
  password?: string;
  sekolah_id?: string; // FK
  avatar_url: string;
  is_active: boolean;
  role: "superadmin" | "admin" | "penyelaras_ict" | "sekolah";
  last_login_at?: string;
}

export interface Guru {
  id: string;
  no_ic: string; // UNIQUE
  nama: string;
  jantina: "L" | "P";
  emel: string;
  telefon: string;
  jawatan: string;
  ikhtisas: string;
  opsyen_1: string;
  opsyen_dominan: string;
  subjek_ajar_1: string;
  sekolah_id: string; // FK
  status: "aktif" | "tidak_aktif" | "keluar_daerah";
  sumber: "menengah" | "rendah";
}

export interface RosterPersonel {
  id: string;
  no_ic: string;
  nama: string;
  sekolah_id: string; // FK
  user_id?: string; // FK
  jenis_personel: "guru_ict" | "ju" | "gpm";
  tarikh_lantikan: string;
  bidang_kepakaran: string;
  pkg: "PKG Pasir Gudang" | "PKG Masai" | "PKG Johor Bahru";
  no_telefon: string;
  telegram: string;
  whatsapp: string;
  foto_path: string;
  status_kemaskini: string;
  is_active: boolean;
}

export interface KpiIndikator {
  id: string;
  kod_kpi: "delima" | "dcs" | "bacaan" | "stem" | "tvpss" | "aitools";
  nama_kpi: string;
  jenis_nilai: "peratus" | "purata" | "skor" | "bilangan";
  unit: string;
  url_modul: string;
  ikon: string;
  warna: string;
  urutan: number;
  skor_penuh: number;
  is_active: boolean;
}

export interface KpiSasaran {
  id: string;
  kpi_id: string; // FK
  tahun: number;
  tov: number;
  etr: number;
  ar: number; // District average cache
  catatan: string;
}

export interface KpiPencapaian {
  id: string;
  kpi_id: string; // FK
  sekolah_id: string; // FK
  tahun: number;
  bulan: number | null; // null for annual
  nilai_ar: number;
  catatan: string;
  created_by?: string;
  updated_by?: string;
}

export interface ImportLog {
  id: string;
  modul: string;
  nama_fail: string;
  jumlah_rekod: number;
  berjaya: number;
  gagal: number;
  ralat_json: string; // JSON String of array errors
  uploaded_by: string;
  timestamp: string;
}

export interface Tetapan {
  kunci: string; // PRIMARY KEY
  nilai: string;
}

export interface Pengumuman {
  id: string;
  tajuk: string;
  kandungan: string;
  jenis: "info" | "penting" | "bengkel";
  tab: "umum" | "sekolah" | "penyelaras";
  emoji: string;
  pautan?: string;
  gambar_url?: string;
  tarikh_siar: string;
  status: "aktif" | "arkib";
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  filename: string;
  size: number;
  uploaded_by: string;
  uploaded_at: string;
}

export interface KnowledgeChunk {
  id: string;
  document_id: string;
  text: string;
  chunk_index: number;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  sender: "user" | "ai";
  message: string;
  created_at: string;
}

export interface AiLog {
  id: string;
  session_id?: string;
  prompt: string;
  response: string;
  model_used: string;
  tokens_used?: number;
  latency_ms: number;
  timestamp: string;
}

export interface Bengkel {
  id: string;
  tajuk: string;
  tarikh: string;
  masa: string;
  tempat: string;
  penceramah: string;
  limit_pendaftaran: number;
  is_active: boolean;
  status: "akan_datang" | "berlangsung" | "selesai";
}

export interface PendaftaranBengkel {
  id: string;
  bengkel_id: string;
  nama_peserta: string;
  emel_peserta: string;
  telefon_peserta: string;
  sekolah: string;
  tarikh_daftar: string;
  status_kehadiran: "daftar" | "hadir";
  tarikh_hadir?: string;
  qr_code_token: string;
}

export interface AiToolsGuru {
  id: string;
  no_ic: string;
  nama: string;
  sekolah_id: string;
  jumlah_penggunaan: number;
  bulan: number;
  tahun: number;
}

// PPG training interfaces
export interface TrainingKlusterSubjek {
  id: string;
  nama: string;
  kod: string;
}

export interface TrainingProgram {
  id: string;
  nama: string;
  kategori_id: string;
  kluster_id: string;
  penerangan: string;
}

export interface TrainingWorkshop {
  id: string;
  program_id: string;
  tajuk: string;
  tarikh: string;
  penceramah: string;
  status: "dirancang" | "selesai";
}

export interface TrainingWorkshopCalon {
  id: string;
  workshop_id: string;
  guru_id: string;
  jenis_pencalonan: "utama" | "alternatif";
  status_kehadiran: "dicalon" | "hadir" | "tidak_hadir";
  penilaian_skor?: number; // 0-100 after workshop
  sijil_url?: string;
}

// Main DB Store object
export interface AppDatabase {
  sekolah: Sekolah[];
  users: User[];
  guru: Guru[];
  roster_personel: RosterPersonel[];
  kpi_indikator: KpiIndikator[];
  kpi_sasaran: KpiSasaran[];
  kpi_pencapaian: KpiPencapaian[];
  import_logs: ImportLog[];
  tetapan: Tetapan[];
  pengumuman: Pengumuman[];
  knowledge_documents: KnowledgeDocument[];
  knowledge_chunks: KnowledgeChunk[];
  chat_sessions: ChatSession[];
  chat_messages: ChatMessage[];
  ai_logs: AiLog[];
  bengkel: Bengkel[];
  pendaftaran_bengkel: PendaftaranBengkel[];
  ai_tools_guru: AiToolsGuru[];
  training_kluster_subjek: TrainingKlusterSubjek[];
  training_programs: TrainingProgram[];
  training_workshops: TrainingWorkshop[];
  training_workshop_calon: TrainingWorkshopCalon[];
}

// Initial default seed database
const DEFAULT_DATABASE: AppDatabase = {
  sekolah: [
    {
      id: "s1",
      kod: "JEA1041",
      nama: "SMK Pasir Gudang",
      jenis: "menengah",
      alamat: "Persiaran Dahlia, Mawar, 81700 Pasir Gudang, Johor",
      email_delima: "jea1041@moe-dl.edu.my",
      password_delima: "JEA1041",
      dcs_skor: 4.25,
      delima_peratus: 92.5,
      jumlah_guru: 82,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
    {
      id: "s2",
      kod: "JEA1042",
      nama: "SMK Taman Johor Jaya 1",
      jenis: "menengah",
      alamat: "Jalan Bakawali 12, Taman Johor Jaya, 81100 Johor Bahru, Johor",
      email_delima: "jea1042@moe-dl.edu.my",
      password_delima: "JEA1042",
      dcs_skor: 3.9,
      delima_peratus: 81.3,
      jumlah_guru: 91,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
    {
      id: "s3",
      kod: "JEA1043",
      nama: "SMK Taman Molek",
      jenis: "menengah",
      alamat: "Jalan Molek 1/13, Taman Molek, 81100 Johor Bahru, Johor",
      email_delima: "jea1043@moe-dl.edu.my",
      password_delima: "JEA1043",
      dcs_skor: 4.1,
      delima_peratus: 88.0,
      jumlah_guru: 76,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
    {
      id: "s4",
      kod: "JBA1051",
      nama: "SK Pasir Gudang 1",
      jenis: "rendah",
      alamat: "Jalan Dahlia, Taman Dahlia, 81700 Pasir Gudang, Johor",
      email_delima: "jba1051@moe-dl.edu.my",
      password_delima: "JBA1051",
      dcs_skor: 3.8,
      delima_peratus: 85.2,
      jumlah_guru: 48,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
    {
      id: "s5",
      kod: "JBA1052",
      nama: "SK Taman Johor Jaya 1",
      jenis: "rendah",
      alamat: "Jalan Bakawali 20, Taman Johor Jaya, 81100 Johor Bahru, Johor",
      email_delima: "jba1052@moe-dl.edu.my",
      password_delima: "JBA1052",
      dcs_skor: 3.5,
      delima_peratus: 74.8,
      jumlah_guru: 54,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
    {
      id: "s6",
      kod: "JBA1053",
      nama: "SK Taman Molek",
      jenis: "rendah",
      alamat: "Jalan Molek 2/10, Taman Molek, 81100 Johor Bahru, Johor",
      email_delima: "jba1053@moe-dl.edu.my",
      password_delima: "JBA1053",
      dcs_skor: 4.0,
      delima_peratus: 89.1,
      jumlah_guru: 44,
      logo_path: "https://img.icons8.com/color/96/school.png",
      banner_path: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&q=80&w=600",
      is_active: true,
    },
  ],
  users: [
    {
      id: "u1",
      no_ic: "900101011111",
      name: "Encik Sheikh Syahid (Admin PPD)",
      email: "sheikhsyahids@gmail.com",
      phone: "0123456789",
      password: "pass",
      avatar_url: "https://api.dicebear.com/7.x/adventurer/svg?seed=Sheikh",
      is_active: true,
      role: "superadmin"
    },
    {
      id: "u2",
      no_ic: "850202022222",
      name: "Tuan Haji Norman (Ketua Unit)",
      email: "norman@moe.gov.my",
      phone: "0198765432",
      password: "pass",
      avatar_url: "https://api.dicebear.com/7.x/adventurer/svg?seed=Norman",
      is_active: true,
      role: "admin"
    },
  ],
  guru: [
    {
      id: "g1",
      no_ic: "880505018888",
      nama: "Ahmad Kamal bin Ramli",
      jantina: "L",
      emel: "kamal.ict@moe-dl.edu.my",
      telefon: "0137788445",
      jawatan: "Guru Penyelaras ICT",
      ikhtisas: "Sarjana Muda Teknologi Maklumat",
      opsyen_1: "Teknologi Maklumat",
      opsyen_dominan: "Teknologi Maklumat",
      subjek_ajar_1: "Asas Sains Komputer",
      sekolah_id: "s1", // SMK Pasir Gudang
      status: "aktif",
      sumber: "menengah"
    },
    {
      id: "g2",
      no_ic: "910212015555",
      nama: "Sarah binti Mohd Sidek",
      jantina: "P",
      emel: "sarah.gpm@moe-dl.edu.my",
      telefon: "0178822334",
      jawatan: "Guru Perpustakaan & Media (GPM)",
      ikhtisas: "Sarjana Muda Sains Perpustakaan",
      opsyen_1: "Kesusasteraan Melayu",
      opsyen_dominan: "Bahasa Melayu",
      subjek_ajar_1: "Bahasa Melayu",
      sekolah_id: "s1", // SMK Pasir Gudang
      status: "aktif",
      sumber: "menengah"
    },
    {
      id: "g3",
      no_ic: "840707019999",
      nama: "Rizal bin Othman",
      jantina: "L",
      emel: "rizal.ju@moe-dl.edu.my",
      telefon: "0123344556",
      jawatan: "Guru Akademik Biasa",
      ikhtisas: "Sarjana Muda Sains serta Pendidikan",
      opsyen_1: "Sains",
      opsyen_dominan: "Fizik",
      subjek_ajar_1: "Fizik",
      sekolah_id: "s2", // SMK Taman Johor Jaya 1
      status: "aktif",
      sumber: "menengah"
    },
    {
      id: "g4",
      no_ic: "890808013333",
      nama: "Norhaslinda binti Rosli",
      jantina: "P",
      emel: "norhaslinda.ict@moe-dl.edu.my",
      telefon: "0194455667",
      jawatan: "Penyelaras ICT Sekolah",
      ikhtisas: "Sarjana Muda Pendidikan Kebangsaan",
      opsyen_1: "Matematik",
      opsyen_dominan: "Matematik",
      subjek_ajar_1: "Matematik",
      sekolah_id: "s4", // SK Pasir Gudang 1
      status: "aktif",
      sumber: "rendah"
    }
  ],
  roster_personel: [
    {
      id: "rp1",
      no_ic: "880505018888",
      nama: "Ahmad Kamal bin Ramli",
      sekolah_id: "s1",
      jenis_personel: "guru_ict",
      tarikh_lantikan: "2020-03-01",
      bidang_kepakaran: "Sistem Rangkaian, Pengurusan DELIMa, Cloud Computing",
      pkg: "PKG Pasir Gudang",
      no_telefon: "0137788445",
      telegram: "@kamal_ppdpg",
      whatsapp: "0137788445",
      foto_path: "https://api.dicebear.com/7.x/identicon/svg?seed=Ahmad%20Kamal",
      status_kemaskini: "Telah Disahkan",
      is_active: true
    },
    {
      id: "rp2",
      no_ic: "910212015555",
      nama: "Sarah binti Mohd Sidek",
      sekolah_id: "s1",
      jenis_personel: "gpm",
      tarikh_lantikan: "2021-06-15",
      bidang_kepakaran: "Automasi PSS, Pengurusan Rekod, NILAM Digital",
      pkg: "PKG Pasir Gudang",
      no_telefon: "0178822334",
      telegram: "@sarah_sidek",
      whatsapp: "0178822334",
      foto_path: "https://api.dicebear.com/7.x/identicon/svg?seed=Sarah%20Sidek",
      status_kemaskini: "Telah Disahkan",
      is_active: true
    },
    {
      id: "rp3",
      no_ic: "840707019999",
      nama: "Rizal bin Othman",
      sekolah_id: "s2",
      jenis_personel: "ju",
      tarikh_lantikan: "2019-01-10",
      bidang_kepakaran: "Jurulatih Utama ICT (Google Workspace Certified level 2)",
      pkg: "PKG Masai",
      no_telefon: "0123344556",
      telegram: "@rizal_othman",
      whatsapp: "0123344556",
      foto_path: "https://api.dicebear.com/7.x/identicon/svg?seed=Rizal",
      status_kemaskini: "Telah Disahkan",
      is_active: true
    },
    {
      id: "rp4",
      no_ic: "890808013333",
      nama: "Norhaslinda binti Rosli",
      sekolah_id: "s4",
      jenis_personel: "guru_ict",
      tarikh_lantikan: "2021-01-01",
      bidang_kepakaran: "Canva for Education, Pembelajaran Abad ke-21 (PAK21)",
      pkg: "PKG Masai",
      no_telefon: "0194455667",
      telegram: "@linda_rosli",
      whatsapp: "0194455667",
      foto_path: "https://api.dicebear.com/7.x/identicon/svg?seed=Linda",
      status_kemaskini: "Belum Disahkan",
      is_active: true
    }
  ],
  kpi_indikator: [
    {
      id: "k1",
      kod_kpi: "delima",
      nama_kpi: "Peratus Log Masuk DELIMa",
      jenis_nilai: "peratus",
      unit: "%",
      url_modul: "/admin/kpi/delima",
      ikon: "LogIn",
      warna: "blue",
      urutan: 1,
      skor_penuh: 100,
      is_active: true
    },
    {
      id: "k2",
      kod_kpi: "dcs",
      nama_kpi: "Skor DCS (Digital Competency Score)",
      jenis_nilai: "skor",
      unit: "Bintang",
      url_modul: "/admin/kpi/dcs",
      ikon: "Award",
      warna: "amber",
      urutan: 2,
      skor_penuh: 5,
      is_active: true
    },
    {
      id: "k3",
      kod_kpi: "bacaan",
      nama_kpi: "Purata Bacaan Buku NILAM Sekolah",
      jenis_nilai: "purata",
      unit: "Buku",
      url_modul: "/admin/kpi/nilam",
      ikon: "BookOpen",
      warna: "emerald",
      urutan: 3,
      skor_penuh: 40,
      is_active: true
    },
    {
      id: "k4",
      kod_kpi: "tvpss",
      nama_kpi: "Penarafan TVPSS (TV Pusat Sumber Sekolah)",
      jenis_nilai: "skor",
      unit: "Tahap",
      url_modul: "/admin/kpi/tvpss",
      ikon: "Video",
      warna: "indigo",
      urutan: 4,
      skor_penuh: 5,
      is_active: true
    },
    {
      id: "k5",
      kod_kpi: "aitools",
      nama_kpi: "Guru Aktif AI Tools (Google Sheets)",
      jenis_nilai: "bilangan",
      unit: "Guru",
      url_modul: "/admin/kpi/aitools",
      ikon: "Sparkles",
      warna: "purple",
      urutan: 5,
      skor_penuh: 50,
      is_active: true
    }
  ],
  kpi_sasaran: [
    {
      id: "ks1",
      kpi_id: "k1", // delima
      tahun: 2026,
      tov: 75.0,
      etr: 95.0,
      ar: 83.1,
      catatan: "Sasaran log masuk DELIMa Pasir Gudang melebihi aras negeri Johor"
    },
    {
      id: "ks2",
      kpi_id: "k2", // dcs
      tahun: 2026,
      tov: 3.5,
      etr: 4.5,
      ar: 3.9,
      catatan: "Sasaran digital kompetensi bagi semua sekolah zon bandar"
    },
    {
      id: "ks3",
      kpi_id: "k3", // bacaan
      tahun: 2026,
      tov: 20.0,
      etr: 35.0,
      ar: 26.5,
      catatan: "Membudayakan pembacaan digital NILAM sepanjang penggal"
    }
  ],
  kpi_pencapaian: [
    // Sekolah S1 JEA1041 2025/2026 - Monthly trend for DELIMa
    { id: "kp1", kpi_id: "k1", sekolah_id: "s1", tahun: 2026, bulan: 1, nilai_ar: 85.0, catatan: "Permulaan penggal", created_by: "penyelaras_ict" },
    { id: "kp2", kpi_id: "k1", sekolah_id: "s1", tahun: 2026, bulan: 2, nilai_ar: 88.5, catatan: "Siri program celik digital", created_by: "penyelaras_ict" },
    { id: "kp3", kpi_id: "k1", sekolah_id: "s1", tahun: 2026, bulan: 3, nilai_ar: 90.0, catatan: "Pertandingan kuiz ICT", created_by: "penyelaras_ict" },
    { id: "kp4", kpi_id: "k1", sekolah_id: "s1", tahun: 2026, bulan: 4, nilai_ar: 91.2, catatan: "Kempen hebat DELIMa", created_by: "penyelaras_ict" },
    { id: "kp5", kpi_id: "k1", sekolah_id: "s1", tahun: 2026, bulan: 5, nilai_ar: 92.5, catatan: "Laporan bulan Mei", created_by: "penyelaras_ict" },
    
    // Sekolah S2 JEA1042 DELIMa 2026
    { id: "kp6", kpi_id: "k1", sekolah_id: "s2", tahun: 2026, bulan: 1, nilai_ar: 74.0, catatan: "Pemantauan", created_by: "sekolah" },
    { id: "kp7", kpi_id: "k1", sekolah_id: "s2", tahun: 2026, bulan: 2, nilai_ar: 78.0, catatan: "Pemantauan", created_by: "sekolah" },
    { id: "kp8", kpi_id: "k1", sekolah_id: "s2", tahun: 2026, bulan: 3, nilai_ar: 81.3, catatan: "Selesai kemaskini", created_by: "sekolah" },

    // DCS JEA1041 2026 Monthly (DCS is typically assessed monthly/quarterly)
    { id: "kp9", kpi_id: "k2", sekolah_id: "s1", tahun: 2026, bulan: 5, nilai_ar: 4.25, catatan: "Pencapaian Mei dcs", created_by: "penyelaras_ict" },
    { id: "kp10", kpi_id: "k2", sekolah_id: "s2", tahun: 2026, bulan: 5, nilai_ar: 3.90, catatan: "Pencapaian Mei dcs", created_by: "sekolah" },
    { id: "kp11", kpi_id: "k2", sekolah_id: "s3", tahun: 2026, bulan: 5, nilai_ar: 4.10, catatan: "Aras dcs molek", created_by: "sekolah" },

    // Purata Buku NILAM 2026 S1
    { id: "kp12", kpi_id: "k3", sekolah_id: "s1", tahun: 2026, bulan: 5, nilai_ar: 28.0, catatan: "Purata program Nilam", created_by: "penyelaras_ict" },
    { id: "kp13", kpi_id: "k3", sekolah_id: "s2", tahun: 2026, bulan: 5, nilai_ar: 19.5, catatan: "Masih di bawah target", created_by: "sekolah" },
    
    // TVPSS 2026 S1
    { id: "kp14", kpi_id: "k4", sekolah_id: "s1", tahun: 2026, bulan: 5, nilai_ar: 4.0, catatan: "Penyertaan TVPSS Tahap 4", created_by: "penyelaras_ict" },
    { id: "kp15", kpi_id: "k4", sekolah_id: "s4", tahun: 2026, bulan: 5, nilai_ar: 3.0, catatan: "TVPSS Rendah", created_by: "sekolah" },

    // AI Tools 2026 S1
    { id: "kp16", kpi_id: "k5", sekolah_id: "s1", tahun: 2026, bulan: 5, nilai_ar: 32.0, catatan: "Guru aktif AI", created_by: "penyelaras_ict" },
    { id: "kp17", kpi_id: "k5", sekolah_id: "s2", tahun: 2026, bulan: 5, nilai_ar: 12.0, catatan: "Masih rendah", created_by: "sekolah" }
  ],
  import_logs: [],
  tetapan: [
    { kunci: "hero_tajuk", nilai: "Portal Bersepadu eUSTP Pasir Gudang" },
    { kunci: "hero_tagline", nilai: "Pusat Transformasi Digital & Sumber Pendidikan Lestari" },
    { kunci: "hero_banner_url", nilai: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200" },
    { kunci: "portal_logo_url", nilai: "https://img.icons8.com/color/96/active-state.png" },
    { kunci: "ppd_nama", nilai: "Pejabat Pendidikan Daerah Pasir Gudang" },
    { kunci: "unit_nama", nilai: "Unit Sumber dan Teknologi Pendidikan (USTP)" },
    { kunci: "sheet_url_roster", nilai: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT5A7_roster_fiktif/pub?output=csv" },
    { kunci: "sheet_url_kpi", nilai: "https://docs.google.com/spreadsheets/d/e/2PACX-1vT5A7_kpi_sepadu/pub?output=csv" },
    {
      kunci: "nav_struktur",
      nilai: JSON.stringify([
        { title: "Dashboard KPI Awam", icon: "Home", path: "public-dashboard" },
        { title: "Profil Sekolah Digital", icon: "Building", path: "sekolah-digital" },
        { title: "Roster Personel", icon: "Users", path: "roster" },
        { title: "Bengkel & QR Sijil", icon: "QrCode", path: "bengkel" },
        { title: "PPG Modul Latihan", icon: "Briefcase", path: "ppg" },
        { title: "Pembantu AI (RAG)", icon: "Sparkles", path: "rag-ai" },
        { title: "Tetapan Sistem", icon: "Settings", path: "tetapan", roles: ["superadmin", "admin"] },
      ])
    }
  ],
  pengumuman: [
    {
      id: "p1",
      tajuk: "Peringatan Mesra: Pengisian DCS Sekolah Fasa 1/2026",
      kandungan: "Semua Penyelaras ICT diminta memastikan murid-murid tingkatan 3 dan 5 serta Murid Tahun 6 selesai melaksanakan Digital Competency Score (DCS) sebelum 30 Jun 2026 bagi mencapai status sasaran KPIs.",
      jenis: "penting",
      tab: "penyelaras",
      emoji: "🚨",
      tarikh_siar: "2026-06-05",
      status: "aktif"
    },
    {
      id: "p2",
      tajuk: "Bengkel Profesionalisme Penggunaan AI Assistant Guru Daerah",
      kandungan: "Kami gembira mengumumkan bengkel latihan integrasi Google Sheets & Gemini AI pada 22 Jun 2026 di PKG Pasir Gudang. Semua guru utama digalakkan mendaftar melalui tab Bengkel.",
      jenis: "bengkel",
      tab: "umum",
      emoji: "🏫",
      pautan: "/bengkel",
      tarikh_siar: "2026-06-04",
      status: "aktif"
    },
    {
      id: "p3",
      tajuk: "Portal eUSTP Dipertingkat Dengan Enjin RAG AI",
      kandungan: "Portal eUSTP kini dilengkapi Pembantu RAG (Retrieval-Augmented Generation) pintar yang boleh merujuk dasar teknologi pendidikan Malaysia terus daripada fail dokumen pekeliling rasmi.",
      jenis: "info",
      tab: "umum",
      emoji: "✨",
      tarikh_siar: "2026-06-01",
      status: "aktif"
    }
  ],
  knowledge_documents: [
    {
      id: "doc1",
      title: "Dasar Pendidikan Digital Kebangsaan 2023",
      filename: "DPD_Kebangsaan_2023.pdf",
      size: 1542000,
      uploaded_by: "Superadmin",
      uploaded_at: "2026-06-01T10:00:00Z"
    },
    {
      id: "doc2",
      title: "Manual Pengurusan Inisiatif DELIMa KPM",
      filename: "manual_delima_kpm.pdf",
      size: 2450000,
      uploaded_by: "Admin PPD",
      uploaded_at: "2026-06-02T14:30:00Z"
    }
  ],
  knowledge_chunks: [
    {
      id: "c1",
      document_id: "doc1",
      chunk_index: 1,
      text: "Dasar Pendidikan Digital (DPD) bertujuan untuk melahirkan generasi fasih digital yang berdaya saing global. Fokus KPI utama melibatkan sekurang-kurangnya 85% penglibatan aktif guru dalam platform DELIMa serta skor minimum DCS pada tahap 3 Bintang ke atas bagi setiap sekolah."
    },
    {
      id: "c2",
      document_id: "doc1",
      chunk_index: 2,
      text: "Transformasi Pusat Sumber Sekolah (PSS) ke arah TV Pusat Sumber (TVPSS) merupakan salah satu inisiatif pemerkasaan pemikiran kritis murid. eUSTP bertindak sebagai platform merekod kpi tahunan dan bulan."
    },
    {
      id: "c3",
      document_id: "doc2",
      chunk_index: 1,
      text: "DELIMa (Digital Educational Learning Initiative Malaysia) menyediakan khidmat pengajaran dan akses meluas peranti Google, Microsoft dan Apple. Setiap Penyelaras ICT sekolah bertanggungjawab membimbing guru-guru dalam penggunaan tools berunsurkan AI seperti Gemini, Magic School, dan Canva."
    },
    {
      id: "c4",
      document_id: "doc2",
      chunk_index: 2,
      text: "Bagi akaun log masuk delima sekolah (e.g. jea1041@moe-dl.edu.my), kata laluan pentadbiran lalai mestilah dikemaskini secara sistematik atau dikoordinasikan oleh PPD untuk keselamatan."
    }
  ],
  chat_sessions: [],
  chat_messages: [],
  ai_logs: [],
  bengkel: [
    {
      id: "b1",
      tajuk: "Bengkel Pemerkasaan AI & Integrasi Google Chatbot PPD Pasir Gudang",
      tarikh: "2026-06-22",
      masa: "08:30 AM - 04:30 PM",
      tempat: "SSTP PKG Pasir Gudang",
      penceramah: "Encik Sheikh Syahid, USTP PPD",
      limit_pendaftaran: 50,
      is_active: true,
      status: "akan_datang"
    },
    {
      id: "b2",
      tajuk: "Bengkel Peningkatan Skor DCS Tinggi Sekolah Rendah & Menengah",
      tarikh: "2026-06-15",
      masa: "09:00 AM - 01:00 PM",
      tempat: "Dewan Bestari PKG Masai",
      penceramah: "Pn Norhaslinda (JU ICT Daerah)",
      limit_pendaftaran: 40,
      is_active: true,
      status: "akan_datang"
    }
  ],
  pendaftaran_bengkel: [
    {
      id: "reg1",
      bengkel_id: "b1",
      nama_peserta: "Ahmad Kamal bin Ramli",
      emel_peserta: "jea1041@moe-dl.edu.my",
      telefon_peserta: "0137788445",
      sekolah: "SMK Pasir Gudang",
      tarikh_daftar: "2026-06-06T12:00:00Z",
      status_kehadiran: "daftar",
      qr_code_token: "TOKEN-REG1-B1"
    }
  ],
  ai_tools_guru: [
    { id: "ai1", no_ic: "880505018888", nama: "Ahmad Kamal bin Ramli", sekolah_id: "s1", jumlah_penggunaan: 42, bulan: 5, tahun: 2026 },
    { id: "ai2", no_ic: "910212015555", nama: "Sarah binti Mohd Sidek", sekolah_id: "s1", jumlah_penggunaan: 15, bulan: 5, tahun: 2026 },
    { id: "ai3", no_ic: "840707019999", nama: "Rizal bin Othman", sekolah_id: "s2", jumlah_penggunaan: 28, bulan: 5, tahun: 2026 }
  ],
  // PPG Training Tables Seed
  training_kluster_subjek: [
    { id: "tk1", nama: "Sains Komputer & Rangkaian (ASK/SK/SR)", kod: "ICT-01" },
    { id: "tk2", nama: "Automasi Pusat Sumber Digital (GPM/NILAM)", kod: "PSS-02" },
    { id: "tk3", nama: "Produktiviti & Google Workspace KPM", kod: "GW-03" }
  ],
  training_programs: [
    { id: "tp1", nama: "Pentauliahan Penyelaras ICT Siri 1", kategori_id: "kat1", kluster_id: "tk1", penerangan: "Kursus kemahiran teknikal rangkaian dan konfigurasi DELIMa bagi guru penyelaras baharu." },
    { id: "tp2", nama: "Sistem Pengurusan Nilam Digital & Autolookup", kategori_id: "kat2", kluster_id: "tk2", penerangan: "Latihan peningkatan sistem nilam baharu berasaskan rekod pangkalan data." },
    { id: "tp3", nama: "Google Certified Educator Tahap 1", kategori_id: "kat3", kluster_id: "tk3", penerangan: "Bengkel persediaan penuh menduduki peperiksaan bertaraf KPM Google." }
  ],
  training_workshops: [
    { id: "tw1", program_id: "tp1", tajuk: "Amali Sistem Sekolah Rangkaian Pasir Gudang", tarikh: "2026-06-18", penceramah: "Encik Sheikh Syahid", status: "dirancang" },
    { id: "tw2", program_id: "tp3", tajuk: "Persediaan Sijil Google Kelas A", tarikh: "2026-05-10", penceramah: "Tuan Haji Norman", status: "selesai" }
  ],
  training_workshop_calon: [
    { id: "twc1", workshop_id: "tw1", guru_id: "g1", jenis_pencalonan: "utama", status_kehadiran: "dicalon" },
    { id: "twc2", workshop_id: "tw1", guru_id: "g4", jenis_pencalonan: "alternatif", status_kehadiran: "dicalon" },
    { id: "twc3", workshop_id: "tw2", guru_id: "g1", jenis_pencalonan: "utama", status_kehadiran: "hadir", penilaian_skor: 92, sijil_url: "CERT-EUSTP-001" }
  ]
};

// Database state
let currentDb: AppDatabase = { ...DEFAULT_DATABASE };

// Helper to load DB from disk or write DB to disk
export function getDb(): AppDatabase {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      currentDb = JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse database file, resorting to default", e);
      currentDb = { ...DEFAULT_DATABASE };
    }
  } else {
    saveDb(currentDb);
  }

  return currentDb;
}

export function saveDb(db: AppDatabase): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  currentDb = db;
}

// Seed the DB explicitly if needed or reset
export function resetDbToDefault(): AppDatabase {
  currentDb = JSON.parse(JSON.stringify(DEFAULT_DATABASE));
  saveDb(currentDb);
  return currentDb;
}
