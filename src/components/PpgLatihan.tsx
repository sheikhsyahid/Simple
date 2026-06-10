import React, { useState, useEffect } from "react";
import LucideIcon from "./LucideIcon.js";
import { User, Sekolah, TrainingCandidate, TrainingWorkshop } from "../types.js";

interface PpgLatihanProps {
  currentUser: User | null;
  schools: any[];
}

export default function PpgLatihan({ currentUser, schools }: PpgLatihanProps) {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [klusters, setKlusters] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [workshops, setWorkshops] = useState<any[]>([]);
  const [nominations, setNominations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Nomination form states
  const [nomWorkshopId, setNomWorkshopId] = useState("");
  const [nomGuruId, setNomGuruId] = useState("");
  const [nomJenis, setNomJenis] = useState("utama");
  const [nomMsg, setNomMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [nominating, setNominating] = useState(false);

  // Score Evaluation States
  const [selectedNomination, setSelectedNomination] = useState<any | null>(null);
  const [evalSkor, setEvalSkor] = useState("");
  const [evalKehadiran, setEvalKehadiran] = useState("hadir");
  const [evalMsg, setEvalMsg] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  // Active Certificate Pop-up
  const [viewingCertificate, setViewingCertificate] = useState<any | null>(null);

  const fetchPpgData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ppg/data");
      if (res.ok) {
        const json = await res.json();
        setTeachers(json.teachers);
        setKlusters(json.kluster);
        setPrograms(json.programs);
        setWorkshops(json.workshops);
        setNominations(json.nominations);
        
        // Predetermine defaults for nomination form
        if (json.workshops.length > 0 && !nomWorkshopId) {
          setNomWorkshopId(json.workshops[0].id);
        }
        if (json.teachers.length > 0 && !nomGuruId) {
          setNomGuruId(json.teachers[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to load PPG professional data framework", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPpgData();
  }, []);

  const handleNominate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomWorkshopId || !nomGuruId) {
      setNomMsg({ type: "error", text: "Sila pilih bengkel latihan dan guru penyelaras." });
      return;
    }

    setNominating(true);
    setNomMsg(null);
    try {
      const res = await fetch("/api/ppg/calonkan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workshop_id: nomWorkshopId,
          guru_id: nomGuruId,
          jenis_pencalonan: nomJenis,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setNomMsg({ type: "success", text: json.message });
        fetchPpgData();
      } else {
        setNomMsg({ type: "error", text: json.error });
      }
    } catch (err) {
      setNomMsg({ type: "error", text: "Gagal berhubung ke modul pendaftaran." });
    } finally {
      setNominating(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNomination) return;

    setEvaluating(true);
    setEvalMsg(null);
    try {
      const res = await fetch("/api/ppg/nilaikan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nominate_id: selectedNomination.id,
          skor: Number(evalSkor),
          status_kehadiran: evalKehadiran,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setEvalMsg("Rekod pencapaian dan sijil telah berjaya diisytiharkan!");
        fetchPpgData();
        setTimeout(() => {
          setSelectedNomination(null);
          setEvalMsg(null);
          setEvalSkor("");
        }, 1500);
      } else {
        setEvalMsg(json.error);
      }
    } catch (err) {
      setEvalMsg("Gagal menyimpan markah penilaian.");
    } finally {
      setEvaluating(false);
    }
  };

  // Filter teachers by school to meet strict School-Centric bounds
  const visibleTeachers = currentUser?.role === "penyelaras_ict"
    ? teachers.filter(t => t.sekolah_id === currentUser.sekolah_id)
    : teachers;

  return (
    <div className="space-y-8 animate-fade-in text-white animate-fade-in">
      {/* Header Info */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
            <LucideIcon name="Briefcase" className="text-[#F5C000]" />
            Modul Pembangunan Profesional Guru (PPG)
          </h2>
          <p className="text-xs text-gray-300 mt-1 font-medium">
            Urusan pencantuman calon utama & alternatif, saringan kluster teknologi subjek, analisis kelayakan, serta pengeluaran sijil tamat latihan rasmi.
          </p>
        </div>

        <div className="bg-[#F5C000] text-[#0C152E] text-xs font-black px-3 py-2 rounded flex items-center gap-1.5 self-start sm:self-auto uppercase tracking-wider">
          <LucideIcon name="Award" size={14} className="text-[#0C152E]" />
          Sijil Diiktiraf KPM
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-[#1C3A6E] border-t-[#F5C000] rounded-full animate-spin"></div>
          <p className="text-xs text-gray-400 mt-2 uppercase tracking-widest font-bold">Membuka pangkalan PPG...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Box 1 & 2: Nominations Directory and Evaluation */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* List nominations */}
            <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg">
              <h3 className="font-black text-xs uppercase tracking-widest text-[#F5C000] flex items-center gap-2 mb-4">
                <LucideIcon name="Users" className="text-[#F5C000]" />
                Senarai Pencalonan Kompetensi Guru Daerah
              </h3>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {nominations.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8 uppercase tracking-wider font-bold">Tiada senarai pencalonan aktif ketika ini.</p>
                ) : (
                  nominations.map((nom) => {
                    const ws = workshops.find(w => w.id === nom.workshop_id);
                    return (
                      <div key={nom.id} className="p-4 rounded border border-white/5 bg-[#1C3A6E]/30 hover:bg-[#1C3A6E]/40 transition flex flex-col md:flex-row justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                              nom.jenis_pencalonan === "utama" 
                                ? "bg-[#F5C000] text-[#0C152E] border-[#F5C000]/20" 
                                : "bg-[#1C3A6E] text-white border-white/10"
                            }`}>
                              Calon {nom.jenis_pencalonan}
                            </span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase">{nom.sekolah_nama}</span>
                          </div>

                          <h4 className="font-black text-white text-sm uppercase tracking-wide">{nom.guru_nama}</h4>
                          <p className="text-[11px] text-gray-300 font-medium">Latihan: {ws ? ws.tajuk : "Bengkel PPG"}</p>
                        </div>

                        {/* Nomination status or certificates */}
                        <div className="self-end md:self-center flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded font-black text-[10px] border uppercase tracking-wider ${
                            nom.status_kehadiran === "hadir" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                            nom.status_kehadiran === "tidak_hadir" ? "bg-red-500/10 text-red-400 border-red-500/20" :
                            "bg-white/10 text-gray-300 border-white/10"
                          }`}>
                            {nom.status_kehadiran === "dicalon" ? "Dicalonkan" : nom.status_kehadiran === "hadir" ? "Selesai Latihan" : "Tidak Hadir"}
                          </span>

                          {nom.penilaian_skor !== undefined && (
                            <span className="bg-[#0C152E] px-2 py-1 rounded border border-white/5 font-black text-[#F5C000]">
                              {nom.penilaian_skor} Mks
                            </span>
                          )}

                          {nom.sijil_url && (
                            <button
                              onClick={() => {
                                const matchedWs = workshops.find(w => w.id === nom.workshop_id);
                                setViewingCertificate({ ...nom, workshop_nama: matchedWs ? matchedWs.tajuk : "Bengkel" });
                              }}
                              className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black px-2.5 py-1 rounded text-[10px] flex items-center gap-0.5 shadow transition uppercase tracking-wider cursor-pointer"
                            >
                              <LucideIcon name="Award" size={11} />
                              Sijil
                            </button>
                          )}

                          {/* Evaluate option for admins */}
                          {currentUser && ["superadmin", "admin"].includes(currentUser.role) && nom.status_kehadiran === "dicalon" && (
                            <button
                              onClick={() => {
                                setSelectedNomination(nom);
                                setEvalKehadiran("hadir");
                                setEvalSkor("");
                              }}
                              className="bg-white/10 hover:bg-white/15 text-white font-black px-2.5 py-1 rounded text-[10px] uppercase tracking-wider cursor-pointer"
                            >
                              Nilaikan
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Nomination registration form for school Coordinators */}
            {currentUser ? (
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-4">
                <div className="border-b border-white/10 pb-3">
                  <h3 className="font-black text-xs uppercase tracking-widest text-[#F5C000] flex items-center gap-1.5">
                    <LucideIcon name="Plus" className="text-[#F5C000]" />
                    Pencalonan Profesionalisme Guru Baharu
                  </h3>
                  <p className="text-xs text-gray-300 mt-0.5 font-medium">Sahkan calon terpilih mengikut kriteria program.</p>
                </div>

                {visibleTeachers.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4 bg-[#1C3A6E]/20 rounded border border-white/5 uppercase tracking-wider font-bold">
                    Tiada profail guru ditemui di bawah sekolah anda untuk dicalonkan. Hubungi Urusetia.
                  </p>
                ) : (
                  <form onSubmit={handleNominate} className="space-y-4">
                    {nomMsg && (
                      <p className={`p-3 text-xs font-bold rounded border ${
                        nomMsg.type === "success" 
                          ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" 
                          : "bg-red-500/10 text-red-300 border-red-500/20"
                      }`}>
                        {nomMsg.text}
                      </p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Bengkel Dijadualkan:</label>
                        <select
                          value={nomWorkshopId}
                          onChange={(e) => setNomWorkshopId(e.target.value)}
                          className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs text-white outline-none"
                        >
                          {workshops.filter(w => w.status === "dirancang").map((w) => (
                            <option key={w.id} value={w.id} className="text-[#0C152E]">
                              {w.tajuk}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Pilih Guru Calon:</label>
                        <select
                          value={nomGuruId}
                          onChange={(e) => setNomGuruId(e.target.value)}
                          className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs text-white outline-none"
                        >
                          {visibleTeachers.map((t) => (
                            <option key={t.id} value={t.id} className="text-[#0C152E]">
                              {t.nama} ({t.jawatan})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Kategori Pencalonan:</label>
                        <select
                          value={nomJenis}
                          onChange={(e) => setNomJenis(e.target.value)}
                          className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-1.5 text-xs text-white outline-none font-black uppercase"
                        >
                          <option value="utama" className="text-[#0C152E]">Utama (Diutamakan)</option>
                          <option value="alternatif" className="text-[#0C152E]">Alternatif (Gantian)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="submit"
                        disabled={nominating}
                        className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-5 py-2 rounded transition shadow uppercase tracking-wider cursor-pointer"
                      >
                        {nominating ? "Menghantar..." : "Sahkan Pencalonan Guru"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : (
              <div className="p-4 bg-[#0B1A3A] border border-white/5 rounded-2xl text-center text-xs text-gray-300 uppercase tracking-wider font-semibold">
                Penyelaras ICT Sekolah boleh log masuk untuk mencalonkan guru utama sekolah ke program profesional PPG.
              </div>
            )}
          </div>

          {/* Right column: Subject Clusters and Admin Evaluate Box */}
          <div className="space-y-6">
            
            {/* Admin evaluation popup box */}
            {selectedNomination && (
              <div className="bg-[#0B1A3A] text-white p-5 rounded-2xl border border-[#F5C000]/25 shadow-xl space-y-4 animate-scale-up">
                <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                  <h4 className="font-black text-xs uppercase tracking-widest text-[#F5C000]">
                    Kotak Penilaian Calon PPD
                  </h4>
                  <button 
                    onClick={() => setSelectedNomination(null)}
                    className="text-white/40 hover:text-white cursor-pointer"
                  >
                    <LucideIcon name="X" size={14} />
                  </button>
                </div>

                <div className="text-xs space-y-0.5 text-gray-200">
                  <p className="font-black text-white uppercase tracking-wide text-sm">{selectedNomination.guru_nama}</p>
                  <p className="font-medium text-[11px] text-gray-400">{selectedNomination.sekolah_nama}</p>
                </div>

                <form onSubmit={handleEvaluate} className="space-y-3.5 pt-2">
                  {evalMsg && (
                    <p className="p-2.5 bg-white/10 text-white text-xs font-bold rounded border border-white/10">
                      {evalMsg}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Kedatangan:</label>
                      <select
                        value={evalKehadiran}
                        onChange={(e) => setEvalKehadiran(e.target.value)}
                        className="w-full bg-[#1C3A6E] text-white border border-white/15 rounded px-2 py-1 text-xs outline-none"
                      >
                        <option value="hadir" className="text-[#0C152E]">Hadir (Lulus)</option>
                        <option value="tidak_hadir" className="text-[#0C152E]">Tidak Hadir</option>
                      </select>
                    </div>

                    {evalKehadiran === "hadir" && (
                      <div>
                        <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Skor Penilaian (0-100):</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          required
                          value={evalSkor}
                          onChange={(e) => setEvalSkor(e.target.value)}
                          placeholder="85"
                          className="w-full bg-[#1C3A6E] text-white border border-white/15 rounded px-2 py-1 text-xs outline-none font-bold"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={evaluating}
                    className="w-full bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs p-2.5 rounded transition uppercase tracking-wider cursor-pointer"
                  >
                    {evaluating ? "Memproses..." : "Sahkan Markah & Terbitkan Sijil"}
                  </button>
                </form>
              </div>
            )}

            {/* Kluster Listing */}
            <div className="bg-[#0B1A3A] p-5 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-3">
              <h3 className="font-black text-xs uppercase tracking-widest text-[#F5C000] border-b border-white/10 pb-2 flex items-center gap-1.5">
                <LucideIcon name="Award" size={16} className="text-[#F5C000]" />
                Kluster Subjek Kompetensi DPD
              </h3>

              <div className="space-y-3">
                {klusters.map((kl) => (
                  <div key={kl.id} className="p-3 bg-[#1C3A6E]/30 rounded border border-white/5 text-xs">
                    <div className="flex items-center justify-between font-bold text-white uppercase tracking-wide">
                      <span>{kl.nama}</span>
                      <span className="text-[10px] text-[#F5C000] uppercase bg-[#0C152E] border border-white/10 px-1.5 py-0.5 rounded font-black">
                        {kl.kod}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}

      {/* 5. Printable Sijil Completion Card Modal View */}
      {viewingCertificate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in text-slate-800">
          <div className="bg-[#0C152E] rounded-2xl w-full max-w-2xl shadow-2xl p-8 border-[12px] border-[#1C3A6E] relative transform transition-all text-white animate-scale-up">
            
            {/* Elegant Golden Calligraphic Border Frame */}
            <div className="border-[3px] border-[#F5C000]/70 p-6 space-y-6 text-center bg-[#0B1A3A] rounded-lg relative overflow-hidden">
              
              {/* Background Crest Seal Watermark */}
              <div className="absolute right-4 bottom-4 w-28 h-28 opacity-5 uppercase font-black text-white pointer-events-none select-none text-9xl">
                ★
              </div>

              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black tracking-widest text-[#F5C000] select-none uppercase">No Sijil: {viewingCertificate.sijil_url}</span>
                <button 
                  onClick={() => setViewingCertificate(null)}
                  className="p-1 text-gray-405 hover:text-white relative z-25 cursor-pointer"
                >
                  <LucideIcon name="X" size={18} />
                </button>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-2xl tracking-widest text-[#F5C000] uppercase">SIJIL PENYELESAIAN PROFESIONAL</h3>
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-350">UNIT SUMBER DAN TEKNOLOGI PENDIDIKAN (USTP) PPD PASIR GUDANG</p>
              </div>

              <div className="py-6 space-y-4">
                <p className="text-xs text-gray-400 italic">Dengan ini diperakui bahawa</p>
                <h4 className="text-xl font-black text-[#F5C000] uppercase tracking-widest pb-1 max-w-md mx-auto border-b border-dashed border-white/20">
                  {viewingCertificate.guru_nama}
                </h4>
                <p className="text-xs text-gray-300 leading-normal max-w-lg mx-auto">
                  dari <strong className="text-white font-bold uppercase">{viewingCertificate.sekolah_nama}</strong> telah berjaya menyempurnakan latihan modul profesionalisme sains teknologi:
                </p>
                <h5 className="font-black text-xs text-[#0B1A3A] bg-[#F5C000] p-2.5 rounded max-w-lg mx-auto uppercase tracking-wider leading-snug">
                  {viewingCertificate.workshop_nama}
                </h5>
              </div>

              <div className="flex flex-col md:flex-row items-center justify-between border-t border-white/10 pt-5 text-xs text-gray-300 gap-4">
                <div className="text-left space-y-1">
                  <p className="font-black text-white uppercase tracking-wider">Tuan Haji Norman</p>
                  <p className="text-[10px] leading-none text-gray-400 uppercase tracking-widest font-semibold">Ketua Unit eUSTP Daerah</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="font-bold text-[#F5C000]">Skor Diperolehi: <span className="font-black text-white">{viewingCertificate.penilaian_skor}%</span></p>
                  <p className="text-[9px] text-gray-400 font-medium uppercase tracking-wider">Tarikh Terbit: 2026-06-06</p>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-3 mt-6">
              <button
                onClick={() => window.print()}
                className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-5 py-2.5 rounded transition duration-150 flex items-center gap-1.5 uppercase tracking-wider cursor-pointer shadow-lg"
              >
                <LucideIcon name="Printer" size={14} />
                Cetak Sijil Rasmi
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
