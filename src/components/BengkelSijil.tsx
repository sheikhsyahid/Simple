import React, { useState, useEffect } from "react";
import LucideIcon from "./LucideIcon.js";
import { Bengkel, PendaftaranBengkel, User, Sekolah } from "../types.js";

interface BengkelSijilProps {
  currentUser: User | null;
  schools: Sekolah[];
}

export default function BengkelSijil({ currentUser, schools }: BengkelSijilProps) {
  const [bengkelList, setBengkelList] = useState<Bengkel[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Registration States
  const [selectedBengkel, setSelectedBengkel] = useState<Bengkel | null>(null);
  const [namaPeserta, setNamaPeserta] = useState("");
  const [emelPeserta, setEmelPeserta] = useState("");
  const [telPeserta, setTelPeserta] = useState("");
  const [sekolahPeserta, setSekolahPeserta] = useState("");
  const [registeredTicket, setRegisteredTicket] = useState<PendaftaranBengkel | null>(null);
  const [registering, setRegistering] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Scanner/Attendance States
  const [qrTokenInput, setQrTokenInput] = useState("");
  const [scanMessage, setScanMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [scannedLogs, setScannedLogs] = useState<Array<{ nama: string; masa: string; tajuk: string }>>([]);
  const [scanning, setScanning] = useState(false);

  const fetchBengkel = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bengkel");
      if (res.ok) {
        const json = await res.json();
        setBengkelList(json);
      }
    } catch (e) {
      console.error("Failed to load workshops", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBengkel();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBengkel || !namaPeserta || !emelPeserta) {
      setErrorMessage("Sila lengkapkan maklumat wajib.");
      return;
    }

    setRegistering(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/bengkel/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bengkel_id: selectedBengkel.id,
          nama_peserta: namaPeserta.trim(),
          emel_peserta: emelPeserta.trim(),
          telefon_peserta: telPeserta.trim(),
          sekolah: sekolahPeserta,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setRegisteredTicket(json.pendaftaran);
        setNamaPeserta("");
        setEmelPeserta("");
        setTelPeserta("");
      } else {
        setErrorMessage(json.error || "Pendaftaran gagal.");
      }
    } catch (err) {
      setErrorMessage("Talian pelayan terputus semasa pendaftaran.");
    } finally {
      setRegistering(false);
    }
  };

  const handleScanAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrTokenInput) return;

    setScanMessage(null);
    try {
      const res = await fetch("/api/bengkel/scan-kehadiran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: qrTokenInput.trim() }),
      });

      const json = await res.json();
      if (res.ok) {
        setScanMessage({ type: "success", text: json.message });
        setScannedLogs(prev => [
          {
            nama: json.peserta.nama_peserta,
            masa: new Date().toLocaleTimeString(),
            tajuk: json.bengkel
          },
          ...prev
        ]);
        setQrTokenInput("");
      } else {
        setScanMessage({ type: "error", text: json.error });
      }
    } catch (err) {
      setScanMessage({ type: "error", text: "Gagal berhubung dengan enjin pengesah kehadiran." });
    }
  };

  // Mock Camera scanning process
  const triggerMockScan = () => {
    setScanning(true);
    setScanMessage(null);
    setTimeout(() => {
      // Simulate scanning one of the tokens: TOKEN-REG1-B1
      setQrTokenInput("TOKEN-REG1-B1");
      setScanning(false);
      // Submit immediately
      setTimeout(() => {
        const fakeBtnSubmit = document.getElementById("btn-submit-scanner");
        if (fakeBtnSubmit) {
          fakeBtnSubmit.click();
        }
      }, 550);
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in text-white animate-fade-in">
      {/* 1. Introductory Header */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg">
        <h2 className="text-xl font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
          <LucideIcon name="QrCode" className="text-[#F5C000] animate-bounce" />
          Pendaftaran & Pengesah Kehadiran Bengkel Daerah
        </h2>
        <p className="text-xs text-gray-300 mt-1 font-medium">
          Penyelaras boleh mendaftar bengkel secara awam tanpa log masuk. Tiket pas masuk QR disahkan oleh urusetia di lokasi latihan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left column: Workshop List & Registration Popup form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-4">
            <h3 className="font-black text-xs uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
              <LucideIcon name="Calendar" size={18} className="text-[#F5C000]" />
              Siri Latihan Kompetensi & Bengkel Mendatang
            </h3>

            {loading ? (
              <div className="flex justify-center p-8">
                <div className="w-8 h-8 border-3 border-[#1C3A6E] border-t-[#F5C000] rounded-full animate-spin"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {bengkelList.map((bg) => (
                  <div key={bg.id} className="p-4 border border-white/5 bg-[#1C3A6E]/30 rounded-xl hover:border-[#F5C000]/25 transition flex flex-col md:flex-row justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span className="bg-[#F5C000] text-[#040C1E] text-[9px] font-black uppercase px-2 py-0.5 rounded">
                          {bg.status.replace("_", " ")}
                        </span>
                        <h4 className="font-extrabold text-[#F5C000] text-sm uppercase tracking-wide">{bg.tajuk}</h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-300">
                        <p className="flex items-center gap-1.5 font-bold text-gray-200">
                          <LucideIcon name="Clock" size={13} className="text-[#F5C000] shrink-0" />
                          {bg.tarikh} | {bg.masa}
                        </p>
                        <p className="flex items-center gap-1.5 truncate">
                          <LucideIcon name="MapPin" size={13} className="text-[#F5C000] shrink-0" />
                          {bg.tempat}
                        </p>
                        <p className="flex items-center gap-1.5 md:col-span-2">
                          <LucideIcon name="User" size={13} className="text-[#F5C000] shrink-0" />
                          Penceramah Utama: {bg.penceramah}
                        </p>
                      </div>
                    </div>

                    <div className="self-end md:self-center flex flex-col items-end gap-1.5">
                      <button
                        onClick={() => {
                          setSelectedBengkel(bg);
                          setRegisteredTicket(null);
                        }}
                        className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-4 py-2 rounded transition shadow uppercase tracking-wider cursor-pointer"
                      >
                        Pilih & Daftar Awam
                      </button>
                      <span className="text-[10px] font-bold text-gray-400">Had: {bg.limit_pendaftaran} Tempat</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Select Registration Form */}
          {selectedBengkel && (
            <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/25 shadow-xl space-y-4 animate-scale-up">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Mendaftarkan untuk:</span>
                  <h4 className="font-black text-base text-[#F5C000] uppercase tracking-wider leading-tight">{selectedBengkel.tajuk}</h4>
                </div>
                <button 
                  onClick={() => setSelectedBengkel(null)}
                  className="text-gray-400 hover:text-white p-1.5 cursor-pointer"
                >
                  <LucideIcon name="X" size={15} />
                </button>
              </div>

              {!registeredTicket ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  {errorMessage && (
                    <p className="p-3 bg-red-500/10 text-red-300 text-xs font-bold rounded-xl border border-red-500/20">
                      {errorMessage}
                    </p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Nama Penuh Calon:*</label>
                      <input
                        type="text"
                        required
                        value={namaPeserta}
                        onChange={(e) => setNamaPeserta(e.target.value)}
                        placeholder="Masukkan nama penuh"
                        className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Emel Penyelaras (KPM/DELIMa):*</label>
                      <input
                        type="email"
                        required
                        value={emelPeserta}
                        onChange={(e) => setEmelPeserta(e.target.value)}
                        placeholder="Contoh: user@moe-dl.edu.my"
                        className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">No Telefon Bimbit:*</label>
                      <input
                        type="tel"
                        required
                        value={telPeserta}
                        placeholder="Contoh: 0137788445"
                        onChange={(e) => setTelPeserta(e.target.value)}
                        className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Sekolah / Organisasi:*</label>
                      <select
                        value={sekolahPeserta}
                        onChange={(e) => setSekolahPeserta(e.target.value)}
                        className="w-full bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white outline-none"
                      >
                        <option value="" className="text-slate-800">-- Pilih Sekolah --</option>
                        {schools.map(s => (
                          <option key={s.id} value={s.nama} className="text-slate-800">{s.nama}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-2">
                    <button
                      type="submit"
                      disabled={registering}
                      className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-6 py-2.5 rounded shadow transition duration-200 flex items-center gap-1.5 uppercase tracking-wider cursor-pointer"
                    >
                      <img src="https://img.icons8.com/color/16/google-logo.png" alt="Google Logo" />
                      {registering ? "Mengisytihar..." : "Daftar Terus & Sila Jana QR"}
                    </button>
                  </div>
                </form>
              ) : (
                /* Ticket Pass Output with QR Code */
                <div className="bg-gradient-to-br from-[#060F26] to-[#1C3A6E] text-white p-5 rounded-2xl border border-[#F5C000]/20 shadow-inner flex flex-col md:flex-row items-center gap-6">
                  <div className="bg-white p-2 rounded shrink-0 shadow">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${registeredTicket.qr_code_token}`} 
                      alt="Tiket QR Pas Masuk"
                      className="w-36 h-36 border border-slate-100"
                    />
                  </div>
                  
                  <div className="space-y-2 text-center md:text-left text-xs flex-1">
                    <span className="bg-[#F5C000] text-[#0B1A3A] font-black text-[9px] uppercase px-2.5 py-0.5 rounded tracking-widest">
                      Pas QR Masuk Pengesahan
                    </span>
                    <h5 className="font-black text-base text-[#F5C000] mt-1.5 uppercase tracking-wider">{registeredTicket.nama_peserta}</h5>
                    <p className="text-gray-200 font-bold uppercase tracking-wide">{registeredTicket.sekolah}</p>
                    <p className="text-[10px] text-gray-400 font-mono tracking-widest mt-1.5 uppercase">
                      KOD TIKET: {registeredTicket.qr_code_token}
                    </p>
                    <p className="text-[10px] text-emerald-400 flex items-center justify-center md:justify-start gap-1 font-black uppercase tracking-wider pt-1">
                      <LucideIcon name="CheckCircle" size={11} />
                      Terdaftar dalam Pangkalan RAG Awam eUSTP
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Admin attendance scanning panel */}
        <div className="space-y-6">
          <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h3 className="font-black text-xs uppercase tracking-widest text-[#F5C000] flex items-center gap-1.5">
                <LucideIcon name="Camera" className="text-[#F5C000]" />
                Sahkan Kehadiran Bengkel (Admin)
              </h3>
              <p className="text-[10px] text-gray-400 mt-0.5 font-medium uppercase tracking-wider">Scanned check-in verification engine.</p>
            </div>

            <form onSubmit={handleScanAttendance} className="space-y-4">
              {scanMessage && (
                <div className={`p-3 text-xs font-bold rounded border ${
                  scanMessage.type === "success" 
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/20" 
                    : "bg-red-500/15 text-red-300 border-red-500/20"
                }`}>
                  {scanMessage.text}
                </div>
              )}

              {/* Simulated camera display screen */}
              <div className="relative rounded-2xl overflow-hidden aspect-video bg-[#060F26] flex flex-col items-center justify-center text-white border border-white/10">
                {scanning ? (
                  <div className="space-y-3 text-center">
                    <div className="w-8 h-8 mx-auto border-3 border-[#F5C000] border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-[10px] text-gray-300 font-bold uppercase tracking-wider">Menjejaki Img Token QR...</p>
                    {/* Laser line effect */}
                    <div className="absolute left-0 w-full h-0.5 bg-[#F5C000] top-1/2 -translate-y-1/2 animate-bounce"></div>
                  </div>
                ) : (
                  <div className="text-center space-y-1.5 p-4 relative z-10">
                    <LucideIcon name="QrCode" size={24} className="mx-auto text-gray-600" />
                    <p className="text-[11px] text-gray-400 font-bold uppercase tracking-wide">Pengesan Kamera Digital bersedia.</p>
                    <button
                      type="button"
                      onClick={triggerMockScan}
                      className="inline-block bg-[#F5C000] hover:bg-[#FFD84A] font-black text-[9px] px-3.5 py-1.5 rounded text-[#0B1A3A] mt-2 border border-white/5 transition uppercase tracking-wider cursor-pointer"
                    >
                      Aktifkan Imbas Kamera
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Masukkan Kod Tiket QR Secara Manual:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={qrTokenInput}
                    onChange={(e) => setQrTokenInput(e.target.value)}
                    placeholder="Contoh: TOKEN-REG1-B1"
                    className="flex-1 bg-[#1C3A6E] border border-white/15 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white outline-none font-mono"
                  />
                  <button
                    type="submit"
                    id="btn-submit-scanner"
                    className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-4 rounded uppercase tracking-wider cursor-pointer"
                  >
                    Guna
                  </button>
                </div>
              </div>
            </form>

            {/* Check-in Audit Logs logs */}
            <div className="pt-2">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-white/10 pb-1.5 mb-2 flex items-center justify-between">
                <span>Log Kehadiran Semasa</span>
                <span className="text-emerald-400 font-black flex items-center gap-0.5 uppercase text-[9px]">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                  synced
                </span>
              </p>

              <div className="max-h-[140px] overflow-y-auto space-y-2.5">
                {scannedLogs.length === 0 ? (
                  <p className="text-[10px] text-gray-400 text-center py-4 uppercase tracking-wider font-semibold">Sila imbas kod pas QR untuk melihat pengesahan.</p>
                ) : (
                  scannedLogs.map((log, i) => (
                    <div key={i} className="p-2.5 bg-[#1C3A6E]/50 rounded border border-white/5 text-[11px] flex justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-white uppercase tracking-wide line-clamp-1">{log.nama}</p>
                        <p className="text-[10px] text-gray-300 truncate mt-0.5">{log.tajuk}</p>
                      </div>
                      <span className="text-[10px] text-gray-400 font-mono shrink-0 font-medium">{log.masa}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
