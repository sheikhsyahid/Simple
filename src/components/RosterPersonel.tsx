import React, { useState, useEffect } from "react";
import LucideIcon from "./LucideIcon.js";
import { RosterPersonel as RosterType, Sekolah, User } from "../types.js";

interface RosterPersonelProps {
  currentUser: User | null;
  schools: Sekolah[];
}

export default function RosterPersonel({ currentUser, schools }: RosterPersonelProps) {
  const [personelList, setPersonelList] = useState<RosterType[]>([]);
  const [loading, setLoading] = useState(true);

  // Search parameters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("semua");
  const [selectedSchool, setSelectedSchool] = useState("semua");

  // Registration modal form parameters
  const [showAddForm, setShowAddForm] = useState(false);
  const [formIc, setFormIc] = useState("");
  const [formNama, setFormNama] = useState("");
  const [formSchoolId, setFormSchoolId] = useState("");
  const [formJenis, setFormJenis] = useState("guru_ict");
  const [formPkg, setFormPkg] = useState("PKG Pasir Gudang");
  const [formBidang, setFormBidang] = useState("");
  const [formTelefon, setFormTelefon] = useState("");
  const [formTelegram, setFormTelegram] = useState("");
  const [formWhatsapp, setFormWhatsapp] = useState("");
  
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchRoster = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        search: searchTerm,
        jenis_personel: selectedRole,
        sekolah_id: selectedSchool,
      });
      const res = await fetch(`/api/roster?${queryParams}`);
      if (res.ok) {
        const json = await res.json();
        setPersonelList(json);
      }
    } catch (e) {
      console.error("Failed to fetch roster personel", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [searchTerm, selectedRole, selectedSchool]);

  // Set default form school ID if empty
  useEffect(() => {
    if (schools.length > 0 && !formSchoolId) {
      setFormSchoolId(schools[0].id);
    }
  }, [schools, formSchoolId]);

  const handleRegisterRoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formIc || !formNama || !formSchoolId) {
      setFormError("Sila isi semua ruangan wajib (No IC, Nama, Sekolah).");
      return;
    }

    setSaving(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const res = await fetch("/api/roster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          no_ic: formIc.trim(),
          nama: formNama.trim(),
          sekolah_id: formSchoolId,
          jenis_personel: formJenis,
          pkg: formPkg,
          bidang_kepakaran: formBidang,
          no_telefon: formTelefon,
          telegram: formTelegram,
          whatsapp: formWhatsapp,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setFormSuccess(json.message);
        // Reset form
        setFormIc("");
        setFormNama("");
        setFormBidang("");
        setFormTelefon("");
        setFormTelegram("");
        setFormWhatsapp("");
        // Reload list
        fetchRoster();
        // Hide after timer
        setTimeout(() => {
          setShowAddForm(false);
          setFormSuccess(null);
        }, 1500);
      } else {
        setFormError(json.error || "Ralat ketika mendaftarkan personel.");
      }
    } catch (err) {
      setFormError("Koneksi gagal ke pelayan pangkalan data.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-white">
      {/* 1. Header and Add Trigger */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
            <LucideIcon name="Users" className="text-[#F5C000] animate-pulse" />
            Roster Personel Bersepadu Pasir Gudang
          </h2>
          <p className="text-xs text-gray-300 mt-1 font-medium">
            Direktori bersilang Guru Penyelaras ICT, Guru Perpustakaan & Media (GPM), dan Jurulatih Utama (JU) Daerah.
          </p>
        </div>

        {currentUser && (
          <button 
            onClick={() => setShowAddForm(true)}
            className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-4 py-2.5 rounded transition duration-150 flex items-center gap-1.5 shadow uppercase tracking-wider"
          >
            <LucideIcon name="Plus" size={14} />
            Daftar Personel Baharu
          </button>
        )}
      </div>

      {/* 2. Glassmorphic Modal Popup for Registering Personel */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0B1A3A] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden border border-[#F5C000]/20 transform transition duration-300 text-white">
            <div className="bg-gradient-to-r from-[#1C3A6E] to-[#060F26] p-5 text-white flex items-center justify-between border-b border-white/10">
              <div>
                <h3 className="font-black text-sm uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
                  <LucideIcon name="UserCheck" />
                  Daftar Profil Personel Baharu
                </h3>
                <p className="text-[10px] text-gray-400 font-medium">Sila masukkan butiran lengkap roster di bawah.</p>
              </div>
              <button 
                onClick={() => setShowAddForm(false)}
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <LucideIcon name="X" size={16} />
              </button>
            </div>

            <form onSubmit={handleRegisterRoster} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-xs bg-red-500/10 text-red-300 font-bold border border-red-550/20 rounded-xl leading-relaxed">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 text-xs bg-emerald-500/10 text-emerald-300 font-bold border border-emerald-550/20 rounded-xl">
                  {formSuccess}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Nombor IC (Gunakan 12 Angka)*:</label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    value={formIc}
                    onChange={(e) => setFormIc(e.target.value.replace(/\D/g, ""))}
                    placeholder="Contoh: 880505018888"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Nama Penuh Roster*:</label>
                  <input
                    type="text"
                    required
                    value={formNama}
                    onChange={(e) => setFormNama(e.target.value)}
                    placeholder="Contoh: Ahmad Kamal"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Sekolah Tugasan*:</label>
                  <select
                    value={formSchoolId}
                    onChange={(e) => setFormSchoolId(e.target.value)}
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  >
                    {schools.map((sch) => (
                      <option key={sch.id} value={sch.id} className="text-slate-800">
                        {sch.kod} - {sch.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Jenis Personel (Peranan)*:</label>
                  <select
                    value={formJenis}
                    onChange={(e) => setFormJenis(e.target.value)}
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  >
                    <option value="guru_ict" className="text-slate-800">💻 Guru Penyelaras ICT</option>
                    <option value="ju" className="text-slate-800">🥇 Jurulatih Utama (JU) Daerah</option>
                    <option value="gpm" className="text-slate-800">📚 Guru Perpustakaan & Media (GPM)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Zon PKG:</label>
                  <select
                    value={formPkg}
                    onChange={(e) => setFormPkg(e.target.value)}
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  >
                    <option value="PKG Pasir Gudang" className="text-slate-800">PKG Pasir Gudang</option>
                    <option value="PKG Masai" className="text-slate-800">PKG Masai</option>
                    <option value="PKG Johor Bahru" className="text-slate-800">PKG Johor Bahru</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Bidang Kepakaran Utama:</label>
                  <input
                    type="text"
                    value={formBidang}
                    onChange={(e) => setFormBidang(e.target.value)}
                    placeholder="Cth: Automasi PSS, Google workspace, Sijil AI"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#F5C000] text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">No Telefon:</label>
                  <input
                    type="text"
                    value={formTelefon}
                    onChange={(e) => setFormTelefon(e.target.value)}
                    placeholder="012-3456789"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Telegram Handle:</label>
                  <input
                    type="text"
                    value={formTelegram}
                    onChange={(e) => setFormTelegram(e.target.value)}
                    placeholder="@username"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Whatsapp:</label>
                  <input
                    type="text"
                    value={formWhatsapp}
                    onChange={(e) => setFormWhatsapp(e.target.value)}
                    placeholder="012-3456789"
                    className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="bg-white/10 hover:bg-white/15 text-white font-black px-4 py-2 rounded text-xs uppercase"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black px-5 py-2 rounded text-xs flex items-center gap-1.5 uppercase"
                >
                  {saving ? "Mendaftarkan..." : "Sahkan & Daftar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Filters Section */}
      <div className="bg-[#0B1A3A] p-5 rounded-2xl border border-[#F5C000]/10 shadow-lg grid grid-cols-1 md:grid-cols-4 gap-4 items-end text-white">
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-[#F5C000] mb-1.5 flex items-center gap-1">
            <LucideIcon name="Search" size={13} />
            Carian Nama / IC / Bidang:
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Taip carian anda..."
            className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3.5 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-[#F5C000]"
          />
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5">Saring Peranan:</label>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
          >
            <option value="semua" className="text-slate-800">Semua Peranan</option>
            <option value="guru_ict" className="text-slate-800">Penyelaras ICT</option>
            <option value="ju" className="text-slate-800">Jurulatih Utama (JU)</option>
            <option value="gpm" className="text-slate-800">GPM (Perpustakaan & Media)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1.5">Saring Sekolah:</label>
          <select
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className="w-full bg-[#1C3A6E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#F5C000]"
          >
            <option value="semua" className="text-slate-800">Semua Sekolah</option>
            {schools.map((sch) => (
              <option key={sch.id} value={sch.id} className="text-slate-800">
                {sch.kod} - {sch.nama}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            setSearchTerm("");
            setSelectedRole("semua");
            setSelectedSchool("semua");
          }}
          className="w-full bg-white/10 hover:bg-white/15 text-white font-black text-xs p-2.5 rounded transition flex items-center justify-center gap-1 border border-white/20 uppercase tracking-wider"
        >
          <LucideIcon name="RefreshCw" size={13} />
          Reset Penapis
        </button>
      </div>

      {/* 4. Personnel Listing Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-[#1C3A6E] border-t-[#F5C000] rounded-full animate-spin"></div>
          <p className="text-xs text-gray-400 mt-3 font-semibold uppercase tracking-wider">Memuatkan kumpulan personel...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {personelList.length === 0 ? (
            <div className="col-span-full bg-[#0B1A3A] p-12 text-center rounded-2xl border border-[#F5C000]/10">
              <p className="text-gray-400 text-sm font-semibold uppercase tracking-wider animate-pulse">Tiada rekod personel dijumpai.</p>
            </div>
          ) : (
            personelList.map((rp) => (
              <div 
                key={rp.id} 
                className="bg-[#0B1A3A] rounded-2xl overflow-hidden border border-[#F5C000]/10 shadow-lg flex flex-col justify-between hover:scale-[1.02] transition duration-200"
              >
                {/* Visual Card Banner Accent depending on user role */}
                <div className={`h-2.5 ${
                  rp.jenis_personel === "guru_ict" ? "bg-[#1C3A6E]" :
                  rp.jenis_personel === "ju" ? "bg-[#F5C000]" : "bg-emerald-500"
                }`}></div>

                <div className="p-5 flex-1 space-y-4">
                  {/* Photo & Basics */}
                  <div className="flex items-center gap-3">
                    <img 
                      src={rp.foto_path} 
                      alt={rp.nama} 
                      className="w-12 h-12 rounded-full border border-white/15 bg-white/5 object-cover"
                    />
                    <div>
                      <h4 className="font-extrabold text-white text-sm line-clamp-1">{rp.nama}</h4>
                      <span className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded mt-1.5 border ${
                        rp.jenis_personel === "guru_ict" ? "bg-[#1C3A6E] text-white border-white/20" :
                        rp.jenis_personel === "ju" ? "bg-[#F5C000] text-[#0B1A3A] border-[#F5C000]/25" :
                        "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      }`}>
                        {rp.jenis_personel === "guru_ict" ? "💻 Penyelaras ICT" :
                         rp.jenis_personel === "ju" ? "🥇 Jurulatih Utama" : "📚 GPM PSS"}
                      </span>
                    </div>
                  </div>

                  {/* Relational details */}
                  <div className="space-y-1.5 border-t border-white/10 pt-3 text-xs text-gray-300">
                    <p className="font-bold text-white line-clamp-1 flex items-center gap-1.5">
                      <LucideIcon name="Building" size={12} className="text-[#F5C000] shrink-0" />
                      {rp.sekolah_nama} ({rp.sekolah_kod})
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-gray-400 font-bold">
                      <LucideIcon name="MapPin" size={12} className="text-[#F5C000] shrink-0" />
                      {rp.pkg}
                    </p>
                  </div>

                  {/* Skills summary */}
                  <div className="space-y-1 bg-[#1C3A6E]/50 p-2.5 rounded border border-white/5">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Kepakaran:</p>
                    <p className="text-[11px] text-gray-350 leading-snug line-clamp-2">{rp.bidang_kepakaran}</p>
                  </div>
                </div>

                {/* Card footer: contacts & social */}
                <div className="px-5 py-3 border-t border-white/10 bg-[#060F26] flex items-center justify-between text-xs font-semibold">
                  <div className="flex gap-2">
                    {rp.telegram && (
                      <a 
                        href={`https://t.me/${rp.telegram.replace("@", "")}`} 
                        target="_blank" 
                        referrerPolicy="no-referrer"
                        className="text-[#F5C000] hover:text-[#FFD84A] transition"
                        title="Telegram Roster"
                      >
                        <LucideIcon name="Send" size={14} />
                      </a>
                    )}
                    {rp.whatsapp && (
                      <a 
                        href={`https://wa.me/${rp.whatsapp.replace(/\D/g, "")}`} 
                        target="_blank" 
                        referrerPolicy="no-referrer"
                        className="text-emerald-400 hover:text-emerald-300 transition"
                        title="WhatsApp Roster"
                      >
                        <LucideIcon name="MessageSquare" size={14} />
                      </a>
                    )}
                  </div>
                  
                  <span className="text-[9px] font-black uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                    {rp.status_kemaskini}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
