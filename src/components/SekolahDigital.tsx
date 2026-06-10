import React, { useState, useEffect } from "react";
import LucideIcon from "./LucideIcon.js";
import { Sekolah, User } from "../types.js";

interface SingleSchoolData {
  school: Sekolah;
  roster: Array<{
    no_ic: string;
    nama: string;
    jenis_personel: string;
    tarikh_lantikan: string;
    no_telefon: string;
    pkg: string;
    foto_path: string;
    status_kemaskini: string;
  }>;
  dimensions: {
    delima: number;
    dcs: number;
    nilam: number;
    tvpss: number;
    aitools: number;
  };
  diagnostics: {
    kekuatan: string[];
    jurang: string[];
    cadangan: string[];
  };
}

interface SekolahDigitalProps {
  currentUser: User | null;
  schools: Sekolah[];
  initialSchoolKod?: string;
  onNavigateToRoster: () => void;
}

export default function SekolahDigital({ currentUser, schools, initialSchoolKod, onNavigateToRoster }: SekolahDigitalProps) {
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");
  const [schoolData, setSchoolData] = useState<SingleSchoolData | null>(null);
  const [loading, setLoading] = useState(false);
  const [submittingKpi, setSubmittingKpi] = useState(false);

  // monthly updates form parameters
  const [formKpiId, setFormKpiId] = useState("k1"); // default delima
  const [formTahun, setFormTahun] = useState(2026);
  const [formBulan, setFormBulan] = useState(6); // default June
  const [formNilai, setFormNilai] = useState("");
  const [formCatatan, setFormCatatan] = useState("");
  const [formMessage, setFormMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Pre-select school based on logged in Penyelaras ICT or initialCode passed
  useEffect(() => {
    if (currentUser?.sekolah_id) {
      setSelectedSchoolId(currentUser.sekolah_id);
    } else if (schools.length > 0) {
      if (initialSchoolKod) {
        const found = schools.find(s => s.kod.toLowerCase() === initialSchoolKod.toLowerCase());
        if (found) setSelectedSchoolId(found.id);
        else setSelectedSchoolId(schools[0].id);
      } else {
        setSelectedSchoolId(schools[0].id);
      }
    }
  }, [currentUser, schools, initialSchoolKod]);

  // Load school detailed diagnostics when selectedSchoolId changes
  useEffect(() => {
    if (!selectedSchoolId) return;

    const loadSchoolDiagnostics = async () => {
      setLoading(true);
      setFormMessage(null);
      try {
        const res = await fetch(`/api/sekolah/${selectedSchoolId}`);
        if (res.ok) {
          const json = await res.json();
          setSchoolData(json);
        }
      } catch (e) {
        console.error("Failed to load school diagnostic dashboard", e);
      } finally {
        setLoading(false);
      }
    };

    loadSchoolDiagnostics();
  }, [selectedSchoolId]);

  const handleKpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNilai || isNaN(Number(formNilai))) {
      setFormMessage({ type: "error", text: "Sila masukkan nilai pencapaian angka yang sah." });
      return;
    }

    setSubmittingKpi(true);
    setFormMessage(null);

    try {
      const res = await fetch(`/api/sekolah/${selectedSchoolId}/pencapaian`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kpi_id: formKpiId,
          tahun: formTahun,
          bulan: formBulan,
          nilai_ar: Number(formNilai),
          catatan: formCatatan,
          user_name: currentUser?.name || "Penyelaras ICT"
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setFormMessage({ type: "success", text: json.message });
        setFormNilai("");
        setFormCatatan("");
        
        // Refresh school data to reflect newly inputted monthly benchmarks
        const freshRes = await fetch(`/api/sekolah/${selectedSchoolId}`);
        if (freshRes.ok) {
          const freshJson = await freshRes.json();
          setSchoolData(freshJson);
        }
      } else {
        setFormMessage({ type: "error", text: json.error || "Ralat ketika menyimpan data." });
      }
    } catch (err) {
      setFormMessage({ type: "error", text: "Koneksi ke pelayan gagal." });
    } finally {
      setSubmittingKpi(false);
    }
  };

  // Get active KPI label unit matching selection
  const kpiUnits: Record<string, string> = {
    k1: "%",
    k2: "Bintang",
    k3: "Buku",
    k4: "Tahap bintang",
    k5: "Orang Guru",
  };

  return (
    <div className="space-y-8 animate-fade-in text-white">
      {/* Search Header Selector */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
            <LucideIcon name="Building" />
            Maklumat Profil Digital Sekolah
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-medium">
            Peti diagnosis bersepadu prestasi KPI, roster penasihat, jurang, dan pelan intervensi setempat.
          </p>
        </div>

        {/* Hide school switcher if logged in as Penyelaras ICT (strict school-centric containment) */}
        {currentUser?.role === "penyelaras_ict" ? (
          <div className="bg-emerald-500/10 text-emerald-400 text-xs font-bold px-3.5 py-2.5 rounded border border-emerald-500/20 flex items-center gap-2 uppercase tracking-wide">
            <LucideIcon name="Shield" size={14} />
            Dikunci kepada: {schoolData?.school.nama} ({schoolData?.school.kod})
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <label className="text-xs font-black uppercase tracking-wider text-gray-400 whitespace-nowrap">Pilih Sekolah:</label>
            <select
              value={selectedSchoolId}
              onChange={(e) => setSelectedSchoolId(e.target.value)}
              className="bg-[#1C3A6E] border border-white/10 font-bold rounded text-xs px-3 py-2 text-white outline-none focus:ring-1 focus:ring-[#F5C000]"
            >
              {schools.map((sch) => (
                <option key={sch.id} value={sch.id}>
                  {sch.kod} - {sch.nama}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-[#1C3A6E] border-t-[#F5C000] rounded-full animate-spin mb-4"></div>
          <p className="text-sm font-black uppercase tracking-wider text-gray-400">Mendiagnosis rekod sekolah...</p>
        </div>
      ) : schoolData ? (
        <div className="space-y-8">
          {/* Main Layout Divided into Sidebar-Grid Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Box: School Profile Details Card */}
            <div className="space-y-6">
              <div className="bg-[#0B1A3A] rounded-2xl overflow-hidden border border-[#F5C000]/10 shadow-lg">
                <div className="h-28 bg-gradient-to-r from-[#1C3A6E] to-[#060F26] relative">
                  <div className="absolute -bottom-6 left-6 bg-[#0B1A3A] p-1.5 rounded border border-[#F5C000]/15">
                    <img 
                      src={schoolData.school.logo_path} 
                      alt="Logo Sekolah" 
                      className="w-12 h-12 object-contain"
                    />
                  </div>
                </div>
                
                <div className="p-6 pt-10 space-y-4">
                  <div>
                    <h3 className="font-extrabold text-lg text-white leading-tight">{schoolData.school.nama}</h3>
                    <div className="text-xs text-gray-400 font-semibold mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="bg-[#F5C000] text-[#0B1A3A] text-[9px] font-black uppercase px-2 py-0.5 rounded">
                        {schoolData.school.jenis}
                      </span>
                      <span>Kod Sekolah: <strong className="text-white font-mono">{schoolData.school.kod}</strong></span>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-gray-300 border-t border-white/10 pt-4 font-semibold">
                    <div className="flex items-start gap-2">
                      <LucideIcon name="MapPin" size={14} className="text-[#F5C000] mt-0.5 shrink-0" />
                      <span>{schoolData.school.alamat}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <LucideIcon name="LogIn" size={14} className="text-[#F5C000] shrink-0" />
                      <span className="font-mono text-gray-300">{schoolData.school.email_delima}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <LucideIcon name="Users" size={14} className="text-[#F5C000] shrink-0" />
                      <span>Kakitangan Akademik: <strong>{schoolData.school.jumlah_guru}</strong> Guru</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Roster Personel Assigned to School */}
              <div className="bg-[#0B1A3A] p-5 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-4">
                <h4 className="font-black text-xs uppercase tracking-widest text-[#F5C000] flex items-center justify-between border-b border-white/10 pb-2.5">
                  <span>Roster Personel eUSTP</span>
                  <button 
                    onClick={onNavigateToRoster}
                    className="text-[10px] font-black uppercase tracking-wider text-[#F5C000] hover:scale-105 active:scale-95 transition flex items-center gap-0.5"
                  >
                    Urus
                    <LucideIcon name="ExternalLink" size={10} />
                  </button>
                </h4>

                <div className="space-y-3">
                  {schoolData.roster.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-4 font-bold uppercase tracking-wider">Tiada roster didaftarkan.</p>
                  ) : (
                    schoolData.roster.map((rp, i) => (
                      <div key={i} className="flex items-center gap-3 p-2 rounded border border-white/5 bg-white/5 hover:bg-white/10 transition">
                        <img 
                          src={rp.foto_path} 
                          alt={rp.nama} 
                          className="w-8 h-8 rounded bg-white/10 border border-white/10 object-cover"
                        />
                        <div className="text-xs flex-1 min-w-0">
                          <p className="font-extrabold text-white truncate">{rp.nama}</p>
                          <p className="text-[9px] text-[#F5C000] uppercase font-black tracking-widest mt-0.5">
                            {rp.jenis_personel === "guru_ict" ? "💻 Guru Penyelaras ICT" :
                             rp.jenis_personel === "ju" ? "🥇 Jurulatih Utama (JU)" : "📚 GPM Perpustakaan"}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Middle & Right Box: Radar metrics, gaps, and monthly submission form */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Radar metric representation as robust CSS graphics */}
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg text-white">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5C000] mb-4 flex items-center gap-2">
                  <LucideIcon name="Award" className="text-[#F5C000]" />
                  Markah & Aras Dimensi Bersepadu
                </h3>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { label: "Log Masuk DELIMa", val: `${schoolData.dimensions.delima}%`, desc: "Sasaran 85%", color: "border-white/10 bg-white/5 text-white", icon: "LogIn" },
                    { label: "Digital DCS", val: `${schoolData.dimensions.dcs} ★`, desc: "Sasaran 4.0", color: "border-[#F5C000]/25 bg-[#F5C000]/5 text-white", icon: "Award" },
                    { label: "Purata NILAM", val: `${schoolData.dimensions.nilam} Buku`, desc: "Sasaran 30 buku", color: "border-white/10 bg-white/5 text-white", icon: "BookOpen" },
                    { label: "Penarafan TVPSS", val: `${schoolData.dimensions.tvpss} ★`, desc: "Sasaran 4.0", color: "border-[#F5C000]/25 bg-[#F5C000]/5 text-white", icon: "Video" },
                    { label: "Guru Aktif AI", val: `${schoolData.dimensions.aitools} Orang`, desc: "Sasaran 15 guru", color: "border-white/10 bg-white/5 text-white", icon: "Sparkles" },
                  ].map((dim, idx) => (
                    <div key={idx} className={`p-4 rounded border text-center space-y-1.5 ${dim.color} shadow-lg hover:scale-[1.03] transition duration-150`}>
                      <div className="mx-auto w-8 h-8 rounded bg-[#1C3A6E] flex items-center justify-center border border-[#F5C000]/10 text-[#F5C000]">
                        <LucideIcon name={dim.icon} size={15} />
                      </div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-gray-400">{dim.label}</p>
                      <h4 className="text-base font-black italic text-[#F5C000]">{dim.val}</h4>
                      <p className="text-[9px] font-bold text-gray-400">{dim.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strength, Gaps, Intervention recommendations */}
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-6 text-white">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2 border-b border-white/15 pb-3">
                  <LucideIcon name="Activity" className="text-[#F5C000]" />
                  Analisis Gaps & Pelan Tindakan Pintar (AI Dijana)
                </h3>

                <div className="space-y-4">
                  {/* Strengths */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black uppercase text-emerald-400 tracking-wider flex items-center gap-1">
                      <LucideIcon name="CheckCircle" size={14} className="text-emerald-400" />
                      Kekuatan Utama Sekolah
                    </h4>
                    <ul className="space-y-1.5 pl-5 list-disc text-xs text-gray-300 font-semibold">
                      {schoolData.diagnostics.kekuatan.map((str, idx) => (
                        <li key={idx}>{str}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Gaps */}
                  <div className="space-y-2 pt-3 border-t border-white/10">
                    <h4 className="text-xs font-black uppercase text-rose-400 tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-rose-500 animate-pulse"></span>
                      Jurang Kecemerlangan (Gaps)
                    </h4>
                    <ul className="space-y-1.5 pl-5 list-disc text-xs text-gray-300 font-semibold">
                      {schoolData.diagnostics.jurang.map((g, idx) => (
                        <li key={idx} className="text-gray-300">{g}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommendations */}
                  <div className="space-y-2 pt-3 border-t border-white/10 bg-white/5 p-4 rounded border border-white/10">
                    <h4 className="text-xs font-black uppercase text-[#F5C000] tracking-wider flex items-center gap-1.5">
                      <LucideIcon name="Sparkles" size={13} className="text-[#F5C000] animate-bounce" />
                      Cadangan Intervensi Bimbingan PPD Pasir Gudang
                    </h4>
                    <ul className="space-y-1.5 pl-5 list-disc text-xs text-gray-300 font-bold">
                      {schoolData.diagnostics.cadangan.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Historical Updates Submission Form */}
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg text-white space-y-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
                    <LucideIcon name="Upload" className="text-[#F5C000]" />
                    Kemasukan Data Pencapaian Berkala (YOY) Sekolah
                  </h3>
                  <p className="text-xs text-gray-300 mt-1 font-medium">
                    Hanya login penyelaras ICT atau Admin sahaja dibenarkan memuat naik pencapaian bulanan bagi mengekalkan sejarah YoY.
                  </p>
                </div>

                {currentUser ? (
                  <form onSubmit={handleKpiSubmit} className="space-y-4 border-t border-white/10 pt-4">
                    {formMessage && (
                      <div className={`p-3 text-xs font-bold rounded-xl border ${
                        formMessage.type === "success" 
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" 
                          : "bg-red-500/10 text-red-400 border-red-500/30"
                      }`}>
                        {formMessage.text}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">KPI Indikator:</label>
                        <select
                          value={formKpiId}
                          onChange={(e) => setFormKpiId(e.target.value)}
                          className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
                        >
                          <option value="k1">DELIMa Login (%)</option>
                          <option value="k2">DCS Bintang (1-5)</option>
                          <option value="k3">Purata NILAM (buku)</option>
                          <option value="k4">Penarafan TVPSS (1-5)</option>
                          <option value="k5">Aktif AI Tools (orang)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Tahun:</label>
                        <select
                          value={formTahun}
                          onChange={(e) => setFormTahun(Number(e.target.value))}
                          className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
                        >
                          <option value="2026">2026 (Semasa)</option>
                          <option value="2025">2025 (Sejarah)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Bulan:</label>
                        <select
                          value={formBulan}
                          onChange={(e) => setFormBulan(Number(e.target.value))}
                          className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
                        >
                          <option value="1">Januari</option>
                          <option value="2">Februari</option>
                          <option value="3">Mac</option>
                          <option value="4">April</option>
                          <option value="5">Mei</option>
                          <option value="6">Jun (Semasa)</option>
                          <option value="7">Julai</option>
                          <option value="8">Ogos</option>
                          <option value="9">September</option>
                          <option value="10">Oktober</option>
                          <option value="11">November</option>
                          <option value="12">Disember</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">
                          Nilai Pencapaian ({kpiUnits[formKpiId]}):
                        </label>
                        <input
                          type="text"
                          required
                          value={formNilai}
                          onChange={(e) => setFormNilai(e.target.value)}
                          placeholder={`Cth: ${formKpiId === "k1" ? "88.2" : "4"}`}
                          className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Ulasan / Catatan Penyelaras:</label>
                      <input
                        type="text"
                        value={formCatatan}
                        onChange={(e) => setFormCatatan(e.target.value)}
                        placeholder="Masukan penerangan ringkas mengenai faktor pencapaian..."
                        className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={submittingKpi}
                        className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black px-5 py-2 rounded text-xs transition duration-150 flex items-center gap-1.5 shadow-lg uppercase tracking-wider cursor-pointer"
                      >
                        {submittingKpi ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-[#0B1A3A] border-t-transparent rounded-full animate-spin"></div>
                            Menyimpan...
                          </>
                        ) : (
                          <>
                            <LucideIcon name="CheckCircle" size={14} />
                            Hantar & Sahkan Data YoY
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="p-4 bg-white/5 rounded border border-white/10 text-center text-xs text-gray-400 font-semibold pt-4">
                    <p>Sila log masuk menggunakan kredo Penyelaras ICT Sekolah atau Admin PPD untuk mengisi rekod data bulanan.</p>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      ) : (
        <div className="text-center py-20 text-gray-400 font-bold uppercase text-xs tracking-wider">
          <p>Ralat: Maklumat sekolah tidak dijumpai.</p>
        </div>
      )}
    </div>
  );
}
