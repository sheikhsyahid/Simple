export interface Sekolah {
  id: string;
  kod: string;
  nama: string;
  jenis: "menengah" | "rendah";
  alamat: string;
  email_delima: string;
  dcs_skor: number;
  delima_peratus: number;
  jumlah_guru: number;
  logo_path: string;
  banner_path: string;
  is_active: boolean;
}

export interface User {
  id: string;
  no_ic: string;
  name: string;
  email: string;
  phone: string;
  avatar_url: string;
  is_active: boolean;
  role: "superadmin" | "admin" | "penyelaras_ict" | "sekolah";
  sekolah_id?: string;
  last_login_at?: string;
}

export interface RosterPersonel {
  id: string;
  no_ic: string;
  nama: string;
  sekolah_id: string;
  sekolah_nama?: string;
  sekolah_kod?: string;
  jenis_personel: "guru_ict" | "ju" | "gpm";
  tarikh_lantikan: string;
  bidang_kepakaran: string;
  pkg: string;
  no_telefon: string;
  telegram: string;
  whatsapp: string;
  foto_path: string;
  status_kemaskini: string;
  is_active: boolean;
}

export interface KpiIndikator {
  id: string;
  kod_kpi: string;
  nama_kpi: string;
  jenis_nilai: string;
  unit: string;
  url_modul: string;
  ikon: string;
  warna: string;
  urutan: number;
  skor_penuh: number;
  is_active: boolean;
  tov?: number;
  etr?: number;
  ar?: number;
  catatan?: string;
}

export interface Pengumuman {
  id: string;
  tajuk: string;
  kandungan: string;
  jenis: "info" | "penting" | "bengkel";
  tab: "umum" | "sekolah" | "penyelaras";
  emoji: string;
  pautan?: string;
  tarikh_siar: string;
  status: string;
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
  status_kehadiran: "daftar" | "hadir";
  qr_code_token: string;
  tarikh_hadir?: string;
}

export interface ImportLog {
  id: string;
  modul: string;
  nama_fail: string;
  jumlah_rekod: number;
  berjaya: number;
  gagal: number;
  uploaded_by: string;
  timestamp: string;
}

export interface TrainingCandidate {
  id: string;
  workshop_id: string;
  guru_id: string;
  jenis_pencalonan: "utama" | "alternatif";
  status_kehadiran: "dicalon" | "hadir" | "tidak_hadir";
  penilaian_skor?: number;
  sijil_url?: string;
  guru_nama?: string;
  guru_ic?: string;
  guru_telefon?: string;
  guru_emel?: string;
  guru_ops?: string;
  sekolah_nama?: string;
}

export interface TrainingWorkshop {
  id: string;
  program_id: string;
  tajuk: string;
  tarikh: string;
  penceramah: string;
  status: "dirancang" | "selesai";
  program_nama?: string;
  program_penerangan?: string;
  kluster_nama?: string;
}
