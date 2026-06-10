import React, { useState, useEffect } from "react";
import LucideIcon from "./LucideIcon.js";
import { ImportLog, User } from "../types.js";

interface TetapanSistemProps {
  currentUser: User | null;
  settings: Record<string, string>;
  onSettingsUpdate: (updated: Record<string, string>) => void;
}

export default function TetapanSistem({ currentUser, settings, onSettingsUpdate }: TetapanSistemProps) {
  const [heroTajuk, setHeroTajuk] = useState(settings.hero_tajuk || "");
  const [heroTagline, setHeroTagline] = useState(settings.hero_tagline || "");
  const [bannerUrl, setBannerUrl] = useState(settings.hero_banner_url || "");
  const [footerCopy, setFooterCopy] = useState(settings.footer_hakcipta || "");
  
  // Google Sheets configurations
  const [sheetUrl, setSheetUrl] = useState("");
  
  const [logs, setLogs] = useState<ImportLog[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [updatingSettings, setUpdatingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchLogs = async () => {
    try {
      const res = await fetch("/api/sync-logs");
      if (res.ok) {
        const json = await res.json();
        setLogs(json.logs);
        if (json.sheetUrl) {
          setSheetUrl(json.sheetUrl);
        }
      }
    } catch (e) {
      console.error("Failed to load logs and urls", e);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleUpdateCMS = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingSettings(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hero_tajuk: heroTajuk.trim(),
          hero_tagline: heroTagline.trim(),
          hero_banner_url: bannerUrl.trim(),
          footer_hakcipta: footerCopy.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok) {
        onSettingsUpdate(json.settings);
        setStatusMsg({ type: "success", text: "Konfigurasi teks & CMS portal bersepadu eUSTP telah berjaya dikemaskini!" });
      } else {
        setStatusMsg({ type: "error", text: json.error || "Gagal menyimpan tetapan." });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: "Komunikasi ke pelayan ralat." });
    } finally {
      setUpdatingSettings(false);
    }
  };

  const triggerGoogleSheetsSync = async () => {
    if (!sheetUrl.trim()) {
      setStatusMsg({ type: "error", text: "Sila masukkan pautan Google Sheets terlebih dahulu." });
      return;
    }

    setSyncing(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/sync-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet_url: sheetUrl.trim(),
          user_name: currentUser?.name || "System Admin"
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setStatusMsg({ type: "success", text: json.message });
        fetchLogs(); // Reload logs list to display newly created entry
      } else {
        setStatusMsg({ type: "error", text: json.error || "Penyeragaman Google Sheets gagal." });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: "Gagal memproses penyeragaman (koneksi ditutup)." });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in text-white/90">
      {/* Overview */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 shadow-xl">
        <h2 className="text-xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
          <LucideIcon name="Settings" className="text-[#F5C000] animate-spin-slow" />
          Kawasan Pentadbiran & Tetapan Sistem eUSTP
        </h2>
        <p className="text-xs text-gray-400 mt-1 font-semibold">
          Ubah suai hiasan antara muka pengguna (CMS), konfigurasi tajuk bando, dan picu integrasi penyeragaman pangkalan data Google Sheets secara bersilang.
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 text-xs font-bold rounded border ${
          statusMsg.type === "success" 
            ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" 
            : "bg-red-500/10 text-red-300 border-red-500/20"
        }`}>
          {statusMsg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Dynamic CMS Configurations Form */}
        <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 shadow-xl space-y-4">
          <h3 className="font-extrabold text-[#F5C000] text-xs uppercase tracking-widest flex items-center gap-1.5 border-b border-white/10 pb-3">
            <LucideIcon name="Edit" className="text-[#F5C000]" />
            Konfigurasi Kandungan & Pengurusan CMS Portal
          </h3>

          <form onSubmit={handleUpdateCMS} className="space-y-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Tajuk Utama Banner (Hero):</label>
              <input
                type="text"
                required
                value={heroTajuk}
                onChange={(e) => setHeroTajuk(e.target.value)}
                placeholder="eUSTP Portal Bersepadu"
                className="w-full bg-[#0C152E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Kesan Jurus Mesra Tagline (Typewriter):</label>
              <input
                type="text"
                required
                value={heroTagline}
                onChange={(e) => setHeroTagline(e.target.value)}
                placeholder="Pusat Transformasi Digital & Sumber Pendidikan Lestari"
                className="w-full bg-[#0C152E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">URL Latar Belakang Gambar Hero Banner:</label>
              <input
                type="url"
                required
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://images.unsplash.com/photo-X..."
                className="w-full bg-[#0C152E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Pernyataan Hakcipta Kaki Tapak (Footer Copy):</label>
              <input
                type="text"
                required
                value={footerCopy}
                onChange={(e) => setFooterCopy(e.target.value)}
                placeholder="© 2026 PPD Pasir Gudang. Hak Cipta Terpelihara."
                className="w-full bg-[#0C152E] border border-white/10 rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={updatingSettings}
              className="w-full bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs p-3 rounded transition shadow flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
            >
              {updatingSettings ? "Menyimpan CMS..." : "Simpan Kemaskini Portal"}
            </button>
          </form>
        </div>

        {/* Google Sheets Sync Controller and Synchronization logs */}
        <div className="space-y-6">
          <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 shadow-xl space-y-4">
            <div>
              <h3 className="font-extrabold text-[#F5C000] text-xs uppercase tracking-widest flex items-center gap-1.5">
                <LucideIcon name="Cloud" className="text-[#F5C000]" />
                Interaksi Penyeragaman Google Sheets
              </h3>
              <p className="text-[10px] text-gray-400 mt-1 font-semibold">
                Pautkan URL helaian Google Sheets yang membendala data mentah sekolah (termasuk DCS, NILAM, TVPSS) untuk melajukan pemetaan maklumat (upsert).
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Pautan Google Sheets URL (Satu Sumber Kebenaran):</label>
                <input
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/your-sheet-id/edit"
                  className="w-full bg-[#0C152E] border border-white/10 rounded px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-[#F5C000]/40"
                />
              </div>

              <button
                onClick={triggerGoogleSheetsSync}
                disabled={syncing}
                className="w-full bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs p-3 rounded transition shadow flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
              >
                {syncing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-[#0B1A3A] border-t-transparent rounded-full animate-spin"></div>
                    Segerakkan Google Sheets...
                  </>
                ) : (
                  <>
                    <LucideIcon name="RefreshCw" size={13} />
                    Mula Segerak & Upsert MySQL
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Import sync run logs */}
          <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 shadow-xl space-y-3">
            <h4 className="font-black text-[10px] uppercase tracking-widest text-[#F5C000] border-b border-white/10 pb-2 flex items-center justify-between">
              <span>Sejarah Kemasukan Data Mentah</span>
              <span className="text-gray-400 text-[10px] lowercase text-right">database logs</span>
            </h4>

            <div className="max-h-[160px] overflow-y-auto space-y-2.5 pr-1">
              {logs.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4 uppercase tracking-wider font-semibold">Tiada rekod penyeragaman dijumpai.</p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="p-3 bg-[#1C3A6E]/20 rounded border border-white/5 text-[11px] text-gray-300 flex justify-between gap-3 shadow-inner">
                    <div className="space-y-1">
                      <p className="font-extrabold text-white uppercase tracking-wider text-xs">Modul: {log.modul}</p>
                      <p className="text-[10px] text-gray-400 truncate">Fail: {log.nama_fail}</p>
                      <p className="text-[10px] text-emerald-400 font-black font-mono">
                        Berjaya: {log.berjaya} | Gagal: {log.gagal}
                      </p>
                    </div>
                    <div className="text-right text-[10px] text-gray-400 font-mono flex flex-col justify-between">
                      <span className="font-semibold">{log.timestamp}</span>
                      <span className="text-[9px] bg-[#0C152E] px-1.5 py-0.5 rounded text-gray-350 font-sans self-end font-bold uppercase tracking-wider border border-white/5">
                        oleh {log.uploaded_by}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
