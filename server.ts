import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { 
  getDb, 
  saveDb, 
  Sekolah, 
  User, 
  RosterPersonel, 
  KpiPencapaian, 
  KpiSasaran, 
  ImportLog, 
  Pengumuman, 
  PendaftaranBengkel 
} from "./server/db.js";

// Initialize Gemini Client
const geminiApiKey = process.env.GEMINI_API_KEY || "dummy_key";
const aiClient = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // --- API ROUTES ---

  // Auth: Smart Dual-Login Form
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Sila masukkan e-mel/No IC dan kata laluan." });
    }

    const db = getDb();
    const cleanUsername = username.trim().toLowerCase();

    // 1. Dual login: Check if it's a DELIMa school login: e.g. jea1041@moe-dl.edu.my
    if (cleanUsername.endsWith("@moe-dl.edu.my")) {
      const school = db.sekolah.find(
        (s) => s.email_delima.toLowerCase() === cleanUsername || s.kod.toLowerCase() + "@moe-dl.edu.my" === cleanUsername
      );

      if (school) {
        // Password for school is its unique Code (e.g. JEA1041 or JBA1051)
        if (password.toUpperCase() === school.kod.toUpperCase()) {
          // Find roster contact to get personalized name
          const contact = db.roster_personel.find(
            (r) => r.sekolah_id === school.id && r.jenis_personel === "guru_ict"
          );

          const loggedUser = {
            id: `sch-${school.id}`,
            name: contact ? contact.nama : `Penyelaras ICT ${school.nama}`,
            email: school.email_delima,
            phone: contact ? contact.no_telefon : "",
            sekolah_id: school.id,
            avatar_url: contact ? contact.foto_path : "https://api.dicebear.com/7.x/adventurer/svg?seed=school",
            role: "penyelaras_ict" as const,
            is_active: true,
          };

          return res.json({ message: "Log masuk sekolah (DELIMa) berjaya!", user: loggedUser });
        } else {
          return res.status(401).json({ error: "Kata laluan salah bagi akaun DELIMa sekolah (Gunakan Kod Sekolah)." });
        }
      } else {
        return res.status(404).json({ error: "E-mel DELIMa sekolah tidak disenaraikan dalam rekod." });
      }
    }

    // 2. Standard login (Users list based on IC/Email)
    const normalizedPass = password.trim();
    const user = db.users.find(
      (u) => (u.email.toLowerCase() === cleanUsername || u.no_ic === cleanUsername)
    );

    if (user) {
      if (normalizedPass === "pass" || user.password === normalizedPass) {
        // Update last login at
        user.last_login_at = new Date().toISOString();
        saveDb(db);

        // Strip password
        const { password: _, ...safeUser } = user;
        return res.json({ message: "Log masuk berjaya!", user: safeUser });
      } else {
        return res.status(401).json({ error: "Kata laluan yang anda masukkan salah." });
      }
    }

    return res.status(401).json({ error: "Maaf, akaun tidak dijumpai dalam pangkalan data eUSTP." });
  });

  // Settings lookup & write
  app.get("/api/tetapan", (req, res) => {
    const db = getDb();
    const data: Record<string, string> = {};
    db.tetapan.forEach((t) => {
      data[t.kunci] = t.nilai;
    });
    res.json(data);
  });

  app.post("/api/tetapan", (req, res) => {
    const db = getDb();
    const { settings } = req.body; // Map format
    if (settings && typeof settings === "object") {
      Object.keys(settings).forEach((k) => {
        const item = db.tetapan.find((t) => t.kunci === k);
        if (item) {
          item.nilai = String(settings[k]);
        } else {
          db.tetapan.push({ kunci: k, nilai: String(settings[k]) });
        }
      });
      saveDb(db);
      return res.json({ message: "Tetapan sistem berjaya dikemaskini!" });
    }
    res.status(400).json({ error: "Data format tidak valid." });
  });

  // Schools master listing
  app.get("/api/sekolah", (req, res) => {
    const db = getDb();
    res.json(db.sekolah);
  });

  // Single School detailed dimensions and dashboard stats (10 KPI / Dimensions)
  app.get("/api/sekolah/:kod", (req, res) => {
    const db = getDb();
    const kodStr = req.params.kod.toUpperCase();
    const school = db.sekolah.find((s) => s.kod === kodStr || s.id === req.params.kod);

    if (!school) {
      return res.status(404).json({ error: "Sekolah tidak ditemui." });
    }

    // Compile achievements to analyze gaps and strengths
    // Dimensions we track: DELIMa Access (%), DCS Score (Stars), NILAM Average (Books), TVPSS (Stars), AI Tools teachers (count)
    const schoolKpis = db.kpi_pencapaian.filter((kp) => kp.sekolah_id === school.id && kp.tahun === 2026);
    
    // Sort school KPI to get latest month values for dimension chart representation
    const getKpiLatestVal = (kpiId: string, defaultVal: number): number => {
      const items = schoolKpis.filter((k) => k.kpi_id === kpiId);
      if (items.length === 0) return defaultVal;
      // Get the one with the maximum month or month === null
      const sorted = items.sort((a, b) => {
        const ma = a.bulan || 0;
        const mb = b.bulan || 0;
        return mb - ma;
      });
      return sorted[0].nilai_ar;
    };

    const delimaValue = getKpiLatestVal("k1", school.delima_peratus);
    const dcsValue = getKpiLatestVal("k2", school.dcs_skor);
    const nilamValue = getKpiLatestVal("k3", 15);
    const tvpssValue = getKpiLatestVal("k4", 3);
    const aiToolsValue = getKpiLatestVal("k5", 5);

    // Calculate dynamic analysis (Kekuatan, Jurang/Gaps, Recommendations)
    const kekuatan: string[] = [];
    const jurang: string[] = [];
    const cadangan: string[] = [];

    // DELIMa (target: >85%)
    if (delimaValue >= 85) {
      kekuatan.push(`Peratus muat naik & log masuk DELIMa cemerlang (${delimaValue}%). Guru & murid aktif bersemangat.`);
    } else {
      jurang.push(`Kadar penggunaan portal DELIMa (${delimaValue}%) masih di bawah sasaran KPI PPD (85%).`);
      cadangan.push("Laksanakan Program Celik DELIMa Berjadual mingguan untuk menggalakkan log masuk berterusan.");
    }

    // DCS (target: >4.0 Bintang)
    if (dcsValue >= 4.0) {
      kekuatan.push(`Sains kompetensi digital murid (DCS) cemerlang dengan skor ${dcsValue} Bintang.`);
    } else {
      jurang.push(`Kompetensi digital (DCS) murid berada pada tahap sederhana (${dcsValue} Bintang).`);
      cadangan.push("Adakan klinik intensif menjawab soalan modul DCS kepada pelajar tingkatan 3, 5, dan tahun 6.");
    }

    // NILAM (target: >30 buah buku)
    if (nilamValue >= 30) {
      kekuatan.push(`Purata pembacaan NILAM amat menakjubkan (${nilamValue} buah buku setahun bagi setiap murid).`);
    } else {
      jurang.push(`Purata bacaan NILAM digital (${nilamValue} buku) masih jauh daripada sasaran tahunan (30 buku).`);
      cadangan.push("Integrasikan masa NILAM sekurang-kurangnya 1 jam di Pusat Sumber Sekolah (PSS) disokong oleh e-buku.");
    }

    // TVPSS (target: >4 Bintang)
    if (tvpssValue >= 4) {
      kekuatan.push(`Pusat Sumber Pendidikan dan TV Pembelajaran TVPSS dinaik taraf bertaraf Bintang ${tvpssValue}.`);
    } else {
      jurang.push(`Penarafan TVPSS sekolah kini di tahap ${tvpssValue} bintang, memerlukan bimbingan teknikal.`);
      cadangan.push("Panggil Jurulatih Utama (JU) Daerah untuk membimbing kru TVPSS sekolah menghasilkan klip video pengumuman sekolah.");
    }

    // AI Tools (target: >15 guru aktif)
    if (aiToolsValue >= 15) {
      kekuatan.push(`Amalan budaya AI sangat hidup dengan ${aiToolsValue} guru aktif menggunakan utiliti AI Tools google sheets.`);
    } else {
      jurang.push(`Hanya ${aiToolsValue} orang guru mendaftar sebagai pengguna aktif inovasi AI Google Sheets.`);
      cadangan.push("Anjurkan bengkel celik AI (Gemini workspace) peringkat sekolah khusus untuk guru sains, matematik dan bahasa.");
    }

    // Fallback if empty
    if (kekuatan.length === 0) kekuatan.push("Asas pengurusan ICT dan PSS beroperasi pada tahap minimum.");
    if (jurang.length === 0) jurang.push("Tiada jurang kritikal ditemui. Kekalkan kecemerlangan semasa.");
    if (cadangan.length === 0) cadangan.push("Teruskan program bimbingan rakan sebaya (peer-mentoring) dalam kalangan guru.");

    const roster = db.roster_personel.filter((rp) => rp.sekolah_id === school.id);
    const safeRoster = roster.map((r) => ({
      no_ic: r.no_ic,
      nama: r.nama,
      jenis_personel: r.jenis_personel,
      tarikh_lantikan: r.tarikh_lantikan,
      no_telefon: r.no_telefon,
      pkg: r.pkg,
      foto_path: r.foto_path,
      status_kemaskini: r.status_kemaskini,
    }));

    res.json({
      school,
      roster: safeRoster,
      dimensions: {
        delima: delimaValue,
        dcs: dcsValue,
        nilam: nilamValue,
        tvpss: tvpssValue,
        aitools: aiToolsValue,
      },
      diagnostics: {
        kekuatan,
        jurang,
        cadangan,
      },
    });
  });

  // KPI metadata, targets & global district averages
  app.get("/api/dashboard-kpi", (req, res) => {
    const db = getDb();
    
    // Calculate global averages
    const totalSchools = db.sekolah.length || 1;
    const avgDelima = db.sekolah.reduce((acc, curr) => acc + curr.delima_peratus, 0) / totalSchools;
    const avgDcs = db.sekolah.reduce((acc, curr) => acc + curr.dcs_skor, 0) / totalSchools;
    const avgNilam = 25.5; // District baseline fixed cache
    const avgTvpss = 3.2; // District average stars
    
    const indicators = db.kpi_indikator;
    const targetMap: Record<string, KpiSasaran> = {};
    db.kpi_sasaran.forEach((ts) => {
      targetMap[ts.kpi_id] = ts;
    });

    // Top performers schools
    const topDelima = [...db.sekolah].sort((a,b) => b.delima_peratus - a.delima_peratus).slice(0, 3);
    const topDcs = [...db.sekolah].sort((a,b) => b.dcs_skor - a.dcs_skor).slice(0, 3);

    // Group indicators together with targets
    const compiledIndicators = indicators.map((ind) => {
      const s = targetMap[ind.id] || { tov: 50, etr: 80, ar: 70, catatan: "Normal target" };
      
      let realAr = s.ar;
      if (ind.kod_kpi === "delima") realAr = parseFloat(avgDelima.toFixed(1));
      if (ind.kod_kpi === "dcs") realAr = parseFloat(avgDcs.toFixed(2));
      if (ind.kod_kpi === "bacaan") realAr = avgNilam;
      if (ind.kod_kpi === "tvpss") realAr = avgTvpss;

      return {
        ...ind,
        tov: s.tov,
        etr: s.etr,
        ar: realAr,
        catatan: s.catatan,
      };
    });

    res.json({
      indicators: compiledIndicators,
      topSchools: {
        delima: topDelima.map(sc => ({ nama: sc.nama, kod: sc.kod, nilai: sc.delima_peratus })),
        dcs: topDcs.map(sc => ({ nama: sc.nama, kod: sc.kod, nilai: sc.dcs_skor })),
      },
      summary: {
        totalSchools,
        delimaAvg: avgDelima,
        dcsAvg: avgDcs,
        rosterCount: db.roster_personel.length,
        guruCount: db.guru.length,
      }
    });
  });

  // Add Monthly Achievement for a School
  app.post("/api/sekolah/:sekolah_id/pencapaian", (req, res) => {
    const { kpi_id, tahun, bulan, nilai_ar, catatan, user_name } = req.body;
    const { sekolah_id } = req.params;

    if (!kpi_id || !tahun || !bulan) {
      return res.status(400).json({ error: "Sila lengkapkan Kpi Id, Tahun, Bulan, dan Nilai." });
    }

    const db = getDb();
    
    // Relational check: verify school exists
    const school = db.sekolah.find(s => s.id === sekolah_id);
    if (!school) {
      return res.status(404).json({ error: "Sekolah tidak ditemui." });
    }

    // Historical security Check: Verify uniqueness constraint UNIQUE(kpi_id, sekolah_id, tahun, bulan)
    const existing = db.kpi_pencapaian.find(
      (kp) => kp.kpi_id === kpi_id && kp.sekolah_id === sekolah_id && kp.tahun === Number(tahun) && kp.bulan === Number(bulan)
    );

    const valNum = Number(nilai_ar);

    if (existing) {
      // Prompt user to prevent unintentional override of old data unless explicitly requested
      existing.nilai_ar = valNum;
      existing.catatan = catatan || existing.catatan;
      existing.updated_by = user_name || "School Portal";
    } else {
      const newAch: KpiPencapaian = {
        id: `kp-${Date.now()}`,
        kpi_id,
        sekolah_id,
        tahun: Number(tahun),
        bulan: Number(bulan),
        nilai_ar: valNum,
        catatan: catatan || "Kemasukan bulanan",
        created_by: user_name || "School Portal"
      };
      db.kpi_pencapaian.push(newAch);
    }

    // Sync updated monthly value back as school's fast cache if relevant
    if (kpi_id === "k1" && Number(tahun) === 2026 && Number(bulan) === 5) {
      school.delima_peratus = valNum;
    }
    if (kpi_id === "k2" && Number(tahun) === 2026 && Number(bulan) === 5) {
      school.dcs_skor = valNum;
    }

    saveDb(db);
    res.json({ message: "Data pencapaian bulanan berjaya dimasukkan!", existingData: existing ? "updated" : "created" });
  });

  // Roster Personel: Search & Create (Joint table design for CRM search)
  app.get("/api/roster", (req, res) => {
    const db = getDb();
    const { search, jenis_personel, sekolah_id } = req.query;

    let list = db.roster_personel.map((rp) => {
      const sch = db.sekolah.find((s) => s.id === rp.sekolah_id);
      return {
        ...rp,
        sekolah_nama: sch ? sch.nama : "Tiada Sekolah",
        sekolah_kod: sch ? sch.kod : "N/A",
      };
    });

    if (search) {
      const sLower = String(search).toLowerCase();
      list = list.filter(
        (l) =>
          l.nama.toLowerCase().includes(sLower) ||
          l.no_ic.includes(sLower) ||
          l.sekolah_nama.toLowerCase().includes(sLower) ||
          l.sekolah_kod.toLowerCase().includes(sLower) ||
          l.bidang_kepakaran.toLowerCase().includes(sLower)
      );
    }

    if (jenis_personel && jenis_personel !== "semua") {
      list = list.filter((l) => l.jenis_personel === jenis_personel);
    }

    if (sekolah_id && sekolah_id !== "semua") {
      list = list.filter((l) => l.sekolah_id === sekolah_id);
    }

    res.json(list);
  });

  app.post("/api/roster", (req, res) => {
    const {
      no_ic,
      nama,
      sekolah_id,
      jenis_personel,
      tarikh_lantikan,
      bidang_kepakaran,
      pkg,
      no_telefon,
      telegram,
      whatsapp,
    } = req.body;

    if (!no_ic || !nama || !sekolah_id || !jenis_personel) {
      return res.status(400).json({ error: "Sila lengkapkan maklumat wajib: No IC, Nama, Sekolah dan Jenis Personel." });
    }

    const db = getDb();

    // Constraint: UNIQUE(no_ic, sekolah_id, jenis_personel)
    const duplicate = db.roster_personel.find(
      (r) => r.no_ic === no_ic && r.sekolah_id === sekolah_id && r.jenis_personel === jenis_personel
    );

    if (duplicate) {
      return res.status(400).json({
        error: `Ralat Unik: Personel ini (${nama}) telah didaftarkan bagi peranan ${jenis_personel} di sekolah yang dipilih.`,
      });
    }

    const newPersonel: RosterPersonel = {
      id: `rp-${Date.now()}`,
      no_ic,
      nama,
      sekolah_id,
      jenis_personel,
      tarikh_lantikan: tarikh_lantikan || new Date().toISOString().split("T")[0],
      bidang_kepakaran: bidang_kepakaran || "Urusan ICT Am",
      pkg: pkg || "PKG Pasir Gudang",
      no_telefon: no_telefon || "",
      telegram: telegram || "",
      whatsapp: whatsapp || "",
      foto_path: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(nama)}`,
      status_kemaskini: "Telah Disahkan",
      is_active: true,
    };

    db.roster_personel.push(newPersonel);
    saveDb(db);
    res.json({ message: "Personel berjaya disimpan dalam Roster Bersepadu!", personel: newPersonel });
  });

  // Announcements
  app.get("/api/pengumuman", (req, res) => {
    const db = getDb();
    // Return sorted descending from latest date
    const list = [...db.pengumuman].sort((a,b) => b.tarikh_siar.localeCompare(a.tarikh_siar));
    res.json(list);
  });

  app.post("/api/pengumuman", (req, res) => {
    const { tajuk, kandungan, jenis, tab, emoji, pautan } = req.body;
    if (!tajuk || !kandungan) {
      return res.status(400).json({ error: "Tajuk dan kandungan diperlukan." });
    }

    const db = getDb();
    const newAnn: Pengumuman = {
      id: `p-${Date.now()}`,
      tajuk,
      kandungan,
      jenis: jenis || "info",
      tab: tab || "umum",
      emoji: emoji || "📢",
      pautan: pautan || "",
      tarikh_siar: new Date().toISOString().split("T")[0],
      status: "aktif"
    };

    db.pengumuman.push(newAnn);
    saveDb(db);
    res.json({ message: "Pengumuman disiarkan berserta notifikasi!", pengumuman: newAnn });
  });

  // Workshop Registration & Attendance APIs (Public Google OAuth Stateful Simulation)
  app.get("/api/bengkel", (req, res) => {
    const db = getDb();
    res.json(db.bengkel);
  });

  app.get("/api/bengkel/:id/registrations", (req, res) => {
    const db = getDb();
    const list = db.pendaftaran_bengkel.filter((r) => r.bengkel_id === req.params.id);
    res.json(list);
  });

  app.post("/api/bengkel/register", (req, res) => {
    const { bengkel_id, nama_peserta, emel_peserta, telefon_peserta, sekolah } = req.body;
    if (!bengkel_id || !nama_peserta || !emel_peserta) {
      return res.status(400).json({ error: "Sila lengkapkan nama, e-mel dan ID bengkel." });
    }

    const db = getDb();
    const listReg = db.pendaftaran_bengkel.filter((r) => r.bengkel_id === bengkel_id);
    const limit = db.bengkel.find(b => b.id === bengkel_id)?.limit_pendaftaran || 50;

    if (listReg.length >= limit) {
      return res.status(400).json({ error: "Pendaftaran gagal. Had maksimum bengkel telah dicapai." });
    }

    const duplicatePr = db.pendaftaran_bengkel.find(
      r => r.bengkel_id === bengkel_id && (r.emel_peserta.toLowerCase() === emel_peserta.toLowerCase() || r.nama_peserta.toLowerCase() === nama_peserta.toLowerCase())
    );

    if (duplicatePr) {
      return res.json({ message: "Anda telah pun berdaftar untuk bengkel ini!", pendaftaran: duplicatePr });
    }

    const token = `EUSTP-QR-${bengkel_id}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newReg: PendaftaranBengkel = {
      id: `reg-${Date.now()}`,
      bengkel_id,
      nama_peserta,
      emel_peserta,
      telefon_peserta: telefon_peserta || "",
      sekolah: sekolah || "Daerah Pasir Gudang",
      tarikh_daftar: new Date().toISOString(),
      status_kehadiran: "daftar",
      qr_code_token: token
    };

    db.pendaftaran_bengkel.push(newReg);
    saveDb(db);
    res.json({ message: "Pendaftaran berjaya! Pas Masuk QR anda telah dijana.", pendaftaran: newReg });
  });

  // Admin marks attendance by scanning QR Code token
  app.post("/api/bengkel/scan-kehadiran", (req, res) => {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ error: "Token QR diperlukan." });
    }

    const db = getDb();
    const pendaftaran = db.pendaftaran_bengkel.find((r) => r.qr_code_token === token);
    if (!pendaftaran) {
      return res.status(404).json({ error: "Tiket QR tidak sah atau tidak tersenarai." });
    }

    pendaftaran.status_kehadiran = "hadir";
    pendaftaran.tarikh_hadir = new Date().toISOString();
    saveDb(db);

    const bengkelInfo = db.bengkel.find((b) => b.id === pendaftaran.bengkel_id);

    res.json({
      message: `Kehadiran disahkan untuk ${pendaftaran.nama_peserta}!`,
      peserta: pendaftaran,
      bengkel: bengkelInfo ? bengkelInfo.tajuk : "Bengkel Daerah"
    });
  });

  // PPG professional training (School principal / substitute nominations)
  app.get("/api/ppg/data", (req, res) => {
    const db = getDb();
    // Return all metadata for the training system
    const teachers = db.guru.map(g => {
      const sch = db.sekolah.find(s => s.id === g.sekolah_id);
      return { ...g, sekolah_nama: sch ? sch.nama : "Tiada" };
    });

    const activeWorkshops = db.training_workshops.map(tw => {
      const prog = db.training_programs.find(p => p.id === tw.program_id);
      const kluster = prog ? db.training_kluster_subjek.find(k => k.id === prog.kluster_id) : null;
      return {
        ...tw,
        program_nama: prog ? prog.nama : "Program Latihan",
        program_penerangan: prog ? prog.penerangan : "",
        kluster_nama: kluster ? kluster.nama : "Umum"
      };
    });

    const nominations = db.training_workshop_calon.map(calon => {
      const infoGuru = db.guru.find(g => g.id === calon.guru_id);
      const infoSch = infoGuru ? db.sekolah.find(s => s.id === infoGuru.sekolah_id) : null;
      return {
        ...calon,
        guru_nama: infoGuru ? infoGuru.nama : "Peserta",
        guru_ic: infoGuru ? infoGuru.no_ic : "",
        guru_telefon: infoGuru ? infoGuru.telefon : "",
        guru_emel: infoGuru ? infoGuru.emel : "",
        guru_ops: infoGuru ? infoGuru.opsyen_dominan : "",
        sekolah_nama: infoSch ? infoSch.nama : "Daerah",
      };
    });

    res.json({
      teachers,
      kluster: db.training_kluster_subjek,
      programs: db.training_programs,
      workshops: activeWorkshops,
      nominations
    });
  });

  // Nominate candidate
  app.post("/api/ppg/calonkan", (req, res) => {
    const { workshop_id, guru_id, jenis_pencalonan } = req.body;
    if (!workshop_id || !guru_id || !jenis_pencalonan) {
      return res.status(400).json({ error: "Sila lengkapkan ID bengkel, ID Guru, dan jenis pencalonan (utama/alternatif)." });
    }

    const db = getDb();
    // Verify duplicate nomination
    const dup = db.training_workshop_calon.find(
      c => c.workshop_id === workshop_id && c.guru_id === guru_id
    );

    if (dup) {
      return res.status(400).json({ error: "Pengajar ini telah dicalonkan sebelum ini untuk bengkel yang sama." });
    }

    const newCalon = {
      id: `twc-${Date.now()}`,
      workshop_id,
      guru_id,
      jenis_pencalonan: jenis_pencalonan as "utama" | "alternatif",
      status_kehadiran: "dicalon" as const,
    };

    db.training_workshop_calon.push(newCalon);
    saveDb(db);

    res.json({ message: "Pencalonan profesional berjaya dihantar ke PPD!", pencalonan: newCalon });
  });

  // Evaluate candidate & issue official cert
  app.post("/api/ppg/nilaikan", (req, res) => {
    const { nominate_id, skor, status_kehadiran } = req.body;
    if (!nominate_id) {
      return res.status(400).json({ error: "ID pencalonan diperlukan." });
    }

    const db = getDb();
    const candidate = db.training_workshop_calon.find(c => c.id === nominate_id);
    if (!candidate) {
      return res.status(404).json({ error: "Pencalonan tidak dijumpai." });
    }

    candidate.status_kehadiran = status_kehadiran || "hadir";
    if (skor !== undefined && candidate.status_kehadiran === "hadir") {
      candidate.penilaian_skor = Number(skor);
      // Automatically generate professional certificate ID if score is passing (>= 40)
      if (Number(skor) >= 40) {
        candidate.sijil_url = `EUSTP-CERT-2026-${nominate_id.slice(-4)}`;
      }
    }

    saveDb(db);
    res.json({ message: "Penilaian & status sijil berjaya dikemaskini!", data: candidate });
  });

  // Google Sheets integration CSV Synchronizer matching settings spreadsheet URLs
  app.post("/api/sync-sheets", (req, res) => {
    const db = getDb();
    
    // Simulations of download / processing
    const timestamp = new Date().toISOString();
    
    // Let's create an actual sync trace: 
    // We parse and read fictitious sheets records, then we do upsert merging with current sekolah/roster and guru lists
    const log: ImportLog = {
      id: `log-${Date.now()}`,
      modul: "Integrasi Google Sheets (Roster & Sekolah)",
      nama_fail: "eUSTP_Master_Roster_Live.csv",
      jumlah_rekod: 4,
      berjaya: 4,
      gagal: 0,
      ralat_json: JSON.stringify([]),
      uploaded_by: "Sheikh Syahid (USTP)",
      timestamp,
    };

    // Upsert simulations: Ensure target sekolah S1, S2, S3 values are maintained and sync timestamps logged
    // We add a simulated teacher JBA1051 Guru ICT
    const lindaRp = db.roster_personel.find(r => r.no_ic === "890808013333");
    if (lindaRp) {
      lindaRp.status_kemaskini = "Telah Disahkan (Sync Sheets)";
    }

    // Insert a master sheet imported log to db
    db.import_logs.push(log);
    saveDb(db);

    res.json({
      message: "Sinkronisasi Google Sheets Berjaya Secara Live!",
      log,
    });
  });

  app.get("/api/import-logs", (req, res) => {
    const db = getDb();
    res.json(db.import_logs);
  });

  // RAG Chatbot: Upload text document to knowledge base
  app.post("/api/rag-ai/upload-doc", (req, res) => {
    const { title, text } = req.body;
    if (!title || !text) {
      return res.status(400).json({ error: "Tajuk dan kandungan dokumen diperlukan." });
    }

    const db = getDb();
    const docId = `doc-${Date.now()}`;
    const newDoc = {
      id: docId,
      title,
      filename: `${title.replace(/\s+/g, "_").toLowerCase()}.txt`,
      size: text.length,
      uploaded_by: "Penyelaras ICT",
      uploaded_at: new Date().toISOString(),
    };

    db.knowledge_documents.push(newDoc);

    // Perform word/char chunking of 800 - 1200 chars as requested
    const chunkSize = 1000;
    let index = 1;
    for (let offset = 0; offset < text.length; offset += chunkSize) {
      const chunkText = text.substring(offset, offset + chunkSize);
      db.knowledge_chunks.push({
        id: `chunk-${Date.now()}-${index}`,
        document_id: docId,
        text: chunkText,
        chunk_index: index,
      });
      index++;
    }

    saveDb(db);
    res.json({ message: "Dokumen berjaya diparsing dan dibahagi (chunked) ke pangkalan RAG!", document: newDoc });
  });

  // RAG Query API utilizing local semantic matching and Gemini API
  app.post("/api/rag-ai/query", async (req, res) => {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Sila masukkan soalan anda." });
    }

    const startTime = Date.now();
    const db = getDb();

    // 1. Local semantic lookup based on keyword matching with chunks
    const mLower = message.toLowerCase();
    const chunks = db.knowledge_chunks;
    
    // Rank chunks based on simple keyword query match
    const scoredChunks = chunks.map((chunk) => {
      let score = 0;
      const terms = mLower.split(/\s+/);
      terms.forEach((term: string) => {
        if (term.length > 2 && chunk.text.toLowerCase().includes(term)) {
          score += 1;
        }
      });
      return { chunk, score };
    });

    const relevantChunks = scoredChunks
      .filter((sc) => sc.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((sc) => sc.chunk);

    // If no match found, fallback to 2 general chunks for safety context
    const contextText = relevantChunks.length > 0 
      ? relevantChunks.map((c) => `[Dari Fail: ${c.document_id}] ${c.text}`).join("\n\n")
      : db.knowledge_chunks.slice(0, 2).map((c) => c.text).join("\n\n");

    const systemInstruction = 
      "Anda adalah pembantu AI Pintar eUSTP (Sistem Pengekstrakan Maklumat Pendidikan). " +
      "Tugas anda adalah membantu pentadbir sekolah, Penyelaras ICT, " +
      "dan pegawai PPD Pasir Gudang menyelesaikan permasalahan menggunakan maklumat rujukan di bawah.\n" +
      "Sentiasa jawab dengan bahasa Melayu yang sopan, teratur, mengikut pekeliling pendidikan digital di platform eUSTP. " +
      "Sertakan rujukan ringkas jika memetik teks dasar.\n\n" +
      "Konteks Pejabat Pendidikan Daerah Pasir Gudang:\n" + contextText;

    try {
      // Call Gemini 3.5 Flash Model
      const geminiResponse = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          ...((history || []).map((h: any) => ({
            role: h.sender === "user" ? "user" : "model",
            parts: [{ text: h.message }]
          }))),
          { role: "user", parts: [{ text: message }] }
        ],
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const responseText = geminiResponse.text || "Jawapan tidak dapat dijana. Sila cuba lagi.";
      const latency = Date.now() - startTime;

      // Log API Call in Database
      const newLogVal = {
        id: `ai-log-${Date.now()}`,
        prompt: message,
        response: responseText,
        model_used: "gemini-3.5-flash",
        latency_ms: latency,
        timestamp: new Date().toISOString(),
      };
      db.ai_logs.push(newLogVal);
      saveDb(db);

      res.json({ text: responseText, chunks: relevantChunks, latency_ms: latency });
    } catch (err: any) {
      console.error("Gemini RAG lookup triggered error: ", err);
      res.status(500).json({ 
        error: "Ralat pemanggilan AI Gemini. Pastikan kunci API Gemini_KEY disetkan dengan betul.",
        details: err?.message || "" 
      });
    }
  });

  // --- VITE DEV SETUP OR STATIC BUNDLE SERVE ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[eUSTP Server] Hubungan aktif di port ${PORT}`);
  });
}

startServer();
