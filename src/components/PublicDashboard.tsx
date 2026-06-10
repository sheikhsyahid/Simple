import React, { useEffect, useState } from "react";
import LucideIcon from "./LucideIcon.js";
import { KpiIndikator, Pengumuman } from "../types.js";

interface DashboardData {
  indicators: KpiIndikator[];
  topSchools: {
    delima: Array<{ nama: string; kod: string; nilai: number }>;
    dcs: Array<{ nama: string; kod: string; nilai: number }>;
  };
  summary: {
    totalSchools: number;
    delimaAvg: number;
    dcsAvg: number;
    rosterCount: number;
    guruCount: number;
  };
}

interface PublicDashboardProps {
  settings: Record<string, string>;
  onTriggerLogin: () => void;
  onNavigateToSchool: (kod: string) => void;
}

export default function PublicDashboard({ settings, onTriggerLogin, onNavigateToSchool }: PublicDashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [announcements, setAnnouncements] = useState<Pengumuman[]>([]);
  const [selectedAnnTab, setSelectedAnnTab] = useState<"umum" | "sekolah" | "penyelaras">("umum");
  const [loading, setLoading] = useState(true);

  // Typewriter effect variables
  const [typewriterText, setTypewriterText] = useState("");
  const wordToType = settings.hero_tagline || "Pusat Transformasi Digital & Sumber Pendidikan Lestari";

  useEffect(() => {
    let index = 0;
    const timer = setInterval(() => {
      setTypewriterText((prev) => prev + wordToType.charAt(index));
      index++;
      if (index >= wordToType.length) {
        clearInterval(timer);
      }
    }, 45);

    return () => clearInterval(timer);
  }, [wordToType]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, annRes] = await Promise.all([
          fetch("/api/dashboard-kpi"),
          fetch("/api/pengumuman"),
        ]);
        
        if (dashRes.ok) {
          const dashJson = await dashRes.json();
          setData(dashJson);
        }
        if (annRes.ok) {
          const annJson = await annRes.json();
          setAnnouncements(annJson);
        }
      } catch (e) {
        console.error("Failed to load dashboard statistics", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredAnnouncements = announcements.filter(
    (a) => a.tab === selectedAnnTab && a.status === "aktif"
  );

  return (
    <div className="space-y-8 animate-fade-in text-white">
      {/* 1. Dynamic Hero Banner with Typewriter */}
      <div 
        className="relative rounded-2xl overflow-hidden shadow-xl min-h-[340px] flex items-center p-8 md:p-12 text-white bg-cover bg-center transition-all duration-500 border border-[#F5C000]/10"
        style={{ 
          backgroundImage: `linear-gradient(to right, rgba(6, 15, 38, 0.95) 40%, rgba(11, 26, 58, 0.7) 100%), url(${settings.hero_banner_url || 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200'})` 
        }}
      >
        <div className="max-w-2xl space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2 bg-[#F5C000]/20 text-[#F5C000] px-3.5 py-1.5 rounded text-[10px] font-black uppercase tracking-widest border border-[#F5C000]/40 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#F5C000] animate-ping"></span>
            Pejabat Pendidikan Daerah Pasir Gudang
          </div>
          
          <h1 className="text-3.5xl md:text-5xl font-black tracking-tighter leading-tight pt-2 drop-shadow-md uppercase">
            {settings.hero_tajuk || "eUSTP Portal Bersepadu"}
          </h1>
          
          <p className="text-lg md:text-xl font-bold text-gray-300 min-h-[48px] border-l-3 border-[#F5C000] pl-3">
            {typewriterText}
            <span className="inline-block w-1.5 h-5 bg-[#F5C000] ml-1 animate-pulse"></span>
          </p>

          <p className="text-sm text-gray-400 max-w-lg leading-relaxed font-medium">
            Portal Sehenti pemantauan KPI Pendidikan Digital, pendaftaran Roster Guru ICT, guru penyelaras media (GPM), latihan pembangunan profesional, serta pembantu pintar RAG.
          </p>

          <div className="pt-4 flex flex-wrap gap-3">
            <button 
              onClick={onTriggerLogin}
              className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black px-6 py-2.5 rounded transition duration-200 shadow-lg flex items-center gap-2 text-sm uppercase"
              id="hero-lnk-login"
            >
              <LucideIcon name="LogIn" size={16} />
              LOG MASUK PORTAL SEKOLAH
            </button>
            <a 
              href="#kpi-dashboard"
              className="bg-white/10 hover:bg-white/20 text-white font-black px-5 py-2.5 rounded border border-white/25 backdrop-blur-sm transition duration-200 text-sm flex items-center gap-2 uppercase"
            >
              <LucideIcon name="Activity" size={16} className="text-[#F5C000]" />
              LIHAT ANALISIS KPI
            </a>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
          <div className="w-12 h-12 border-4 border-primary-blue border-t-primary-gold rounded-full animate-spin"></div>
          <p className="text-slate-500 text-sm font-medium">Memuatkan data portal bersepadu eUSTP...</p>
        </div>
      ) : (
        <>
          {/* 2. Key Statistics Counts */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: "Sekolah Berdaftar", val: data?.summary.totalSchools || 6, sub: "Menengah & Rendah", icon: "Building", color: "text-[#F5C000]", bg: "bg-[#1C3A6E]", border: "border-white/20" },
              { label: "Roster Personel", val: data?.summary.rosterCount || 4, sub: "Guru ICT, JU & GPM", icon: "Users", color: "text-white", bg: "bg-white/10", border: "border-white/10" },
              { label: "Kumpulan Guru", val: data?.summary.guruCount || 248, sub: "Kakitangan Akademik", icon: "Briefcase", color: "text-white", bg: "bg-white/10", border: "border-white/10" },
              { label: "Purata DELIMa", val: `${(data?.summary.delimaAvg || 86.8).toFixed(1)}%`, sub: "Log masuk daerah", icon: "LogIn", color: "text-[#F5C000]", bg: "bg-[#1C3A6E]", border: "border-[#F5C000]" },
              { label: "Purata DCS", val: `${(data?.summary.dcsAvg || 3.9).toFixed(2)} ★`, sub: "Skor gred kompetensi", icon: "Award", color: "text-white", bg: "bg-white/10", border: "border-white/10" },
            ].map((stat, idx) => (
              <div key={idx} className={`bg-[#1C3A6E] p-5 rounded-xl border-b-4 ${stat.border} shadow-lg flex flex-col justify-between hover:scale-[1.02] transition duration-200`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#F5C000]">{stat.label}</span>
                  <div className={`p-2 rounded bg-[#0B1A3A]/80 ${stat.color}`}>
                    <LucideIcon name={stat.icon} size={18} />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className="text-3xl font-black italic tracking-tight text-white">{stat.val}</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-1.5 leading-none">{stat.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="kpi-dashboard">
            {/* 3. Core KPI Monitor (Left 2 columns) */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg text-white">
                <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="text-lg font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
                      <LucideIcon name="Activity" className="text-[#F5C000]" />
                      Status KPI Semasa PPD Pasir Gudang
                    </h2>
                    <p className="text-xs text-gray-300 mt-1 font-medium">
                      Perbandingan antara baseline TOV, Pencapaian Sebenar Daerah (AR), dan Sasaran (ETR) 2026.
                    </p>
                  </div>
                  <span className="bg-[#F5C000] text-[#0B1A3A] text-[10px] font-black px-2.5 py-1 rounded uppercase tracking-wider">
                     Live
                  </span>
                </div>

                <div className="space-y-6">
                  {data?.indicators.map((kpi) => {
                    const progress = Math.min(100, ((kpi.ar || 0) / (kpi.skor_penuh || 100)) * 100);

                    return (
                      <div key={kpi.id} className="p-4 rounded border border-white/5 bg-white/5 hover:bg-white/10 transition">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-[#1C3A6E] rounded text-[#F5C000] border border-[#F5C000]/10">
                              <LucideIcon name={kpi.ikon} size={18} />
                            </div>
                            <div>
                              <h4 className="text-sm font-black uppercase tracking-wide text-[#F5C000]">{kpi.nama_kpi}</h4>
                              <p className="text-xs text-gray-400 mt-0.5 font-medium">{kpi.catatan}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold bg-[#060F26] p-1.5 px-3 rounded border border-white/10 self-start md:self-auto">
                            <span className="text-gray-400">TOV: <strong className="text-white">{kpi.tov}{kpi.unit}</strong></span>
                            <span className="text-[#F5C000]">|</span>
                            <span className="text-[#F5C000]">AR: <strong>{kpi.ar}{kpi.unit}</strong></span>
                            <span className="text-gray-400">|</span>
                            <span className="text-gray-300">ETR: <strong>{kpi.etr}{kpi.unit}</strong></span>
                          </div>
                        </div>

                        {/* Progress meter */}
                        <div className="relative pt-1">
                          <div className="overflow-hidden h-2 text-xs flex rounded bg-white/10">
                            <div 
                              style={{ width: `${progress}%` }} 
                              className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center transition-all duration-1000 bg-[#F5C000]`}
                            ></div>
                          </div>
                          
                          <div className="flex justify-between items-center text-[10px] mt-1.5 text-gray-405 font-mono">
                            <span>0{kpi.unit}</span>
                            <span className="font-extrabold uppercase text-[#F5C000] tracking-wide">
                              Pencapaian: {progress.toFixed(0)}% daripada Skor Penuh ({kpi.skor_penuh}{kpi.unit})
                            </span>
                            <span>{kpi.skor_penuh}{kpi.unit}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Announcements Widget */}
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/10 pb-4">
                  <div>
                    <h2 className="text-lg font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2">
                      <LucideIcon name="AlertCircle" className="text-[#F5C000]" />
                      Pengumuman & Makluman Terkini
                    </h2>
                    <p className="text-xs text-gray-400 mt-1 font-medium">Maklumat mesra untuk penyelarasan di peringkat daerah.</p>
                  </div>

                  <div className="flex gap-1 bg-[#060F26] p-1 rounded">
                    {[
                      { key: "umum", label: "Umum" },
                      { key: "sekolah", label: "Sekolah" },
                      { key: "penyelaras", label: "Penyelaras" },
                    ].map((t) => (
                      <button
                        key={t.key}
                        onClick={() => setSelectedAnnTab(t.key as any)}
                        className={`px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-wider transition-all duration-150 ${
                          selectedAnnTab === t.key
                            ? "bg-[#F5C000] text-[#0B1A3A]"
                            : "text-gray-400 hover:text-white"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredAnnouncements.length === 0 ? (
                    <div className="text-center py-8 text-gray-400 font-bold uppercase text-xs tracking-wider">
                      <p>Tiada pengumuman aktif dalam tab ini.</p>
                    </div>
                  ) : (
                    filteredAnnouncements.map((ann) => (
                      <div key={ann.id} className="p-4 bg-white/5 rounded border-l-2 border-[#F5C000] hover:bg-white/10 transition flex gap-3">
                        <span className="text-2xl mt-0.5">{ann.emoji}</span>
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-extrabold text-white text-sm leading-snug">{ann.tajuk}</h4>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1 font-mono">
                              <LucideIcon name="Clock" size={10} />
                              {ann.tarikh_siar}
                            </span>
                          </div>
                          <p className="text-xs text-gray-300 leading-relaxed font-semibold">{ann.kandungan}</p>
                          {ann.pautan && (
                            <a 
                              href={ann.pautan} 
                              className="inline-flex items-center gap-1 text-[11px] font-black text-[#F5C000] hover:underline"
                            >
                              Pautan Berkaitan
                              <LucideIcon name="ExternalLink" size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* 4. Gamified Leaderboard & School Search (Right column) */}
            <div className="space-y-6">
              {/* Leaderboard */}
              <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-[#F5C000]/10 shadow-lg text-white">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#F5C000] flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
                  <LucideIcon name="Award" className="text-[#F5C000]" />
                  Kedudukan Terbaik Sekolah
                </h3>

                <div className="space-y-6">
                  {/* Category 1: DELIMa */}
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center justify-between">
                      <span>Log Masuk DELIMa</span>
                      <span className="text-[#F5C000]">Top 3</span>
                    </h4>

                    <div className="space-y-2.5">
                      {data?.topSchools.delima.map((sch, index) => (
                        <div 
                          key={index} 
                          className="flex items-center justify-between p-2.5 rounded border border-white/5 bg-white/5 hover:bg-white/10 transition cursor-pointer"
                          onClick={() => onNavigateToSchool(sch.kod)}
                        >
                          <div className="flex items-center gap-2.5 text-xs">
                            <span className={`w-5 h-5 flex items-center justify-center rounded font-black text-[10px] ${
                              index === 0 ? "bg-[#F5C000] text-[#0B1A3A]" :
                              index === 1 ? "bg-[#1C3A6E] text-white" : "bg-white/10 text-gray-300"
                            }`}>
                              {index + 1}
                            </span>
                            <div>
                              <p className="font-extrabold text-white line-clamp-1">{sch.nama}</p>
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">{sch.kod}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-black text-[#F5C000] bg-[#1C3A6E]/80 px-2 py-1 rounded border border-[#F5C000]/10 shadow">
                            {sch.nilai}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Category 2: DCS */}
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center justify-between">
                      <span>Skor Digital (DCS)</span>
                      <span className="text-[#F5C000]">Top 3</span>
                    </h4>

                    <div className="space-y-2.5">
                      {data?.topSchools.dcs.map((sch, index) => (
                        <div 
                          key={index} 
                          className="flex items-center justify-between p-2.5 rounded border border-white/5 bg-white/5 hover:bg-white/10 transition cursor-pointer"
                          onClick={() => onNavigateToSchool(sch.kod)}
                        >
                          <div className="flex items-center gap-2.5 text-xs">
                            <span className={`w-5 h-5 flex items-center justify-center rounded font-black text-[10px] ${
                              index === 0 ? "bg-[#F5C000] text-[#0B1A3A]" :
                              index === 1 ? "bg-[#1C3A6E] text-white" : "bg-white/10 text-gray-300"
                            }`}>
                              {index + 1}
                            </span>
                            <div>
                              <p className="font-extrabold text-white line-clamp-1">{sch.nama}</p>
                              <p className="text-[10px] text-gray-400 font-mono mt-0.5">{sch.kod}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-black text-[#F5C000] bg-[#1C3A6E] px-2 py-1 rounded border border-[#F5C000]/10 shadow flex items-center gap-0.5">
                            {sch.nilai} ★
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick School Search Guide */}
              <div className="bg-[#1C3A6E] p-6 rounded-2xl text-white border-b-4 border-[#F5C000] shadow-xl">
                <h3 className="font-black tracking-widest text-[11px] uppercase flex items-center gap-2 mb-2 text-[#F5C000]">
                  <LucideIcon name="Building" />
                  Semak Sekolah Anda
                </h3>
                <p className="text-xs text-gray-300 leading-relaxed mb-4 font-medium">
                  Layari profil digital sekolah bersepadu untuk melihat analisis jurang kecemerlangan, penarafan, dan pelan tindakan intervensi ICT secara terus.
                </p>

                <div className="space-y-2">
                  <button 
                    onClick={() => onNavigateToSchool("JEA1041")}
                    className="w-full text-left text-xs bg-[#0B1A3A]/60 hover:bg-[#0B1A3A]/80 border border-white/5 p-2.5 rounded transition flex items-center justify-between font-mono font-bold"
                  >
                    <span>SMK Pasir Gudang (JEA1041)</span>
                    <LucideIcon name="ExternalLink" size={13} className="text-[#F5C000]" />
                  </button>
                  <button 
                    onClick={() => onNavigateToSchool("JBA1051")}
                    className="w-full text-left text-xs bg-[#0B1A3A]/60 hover:bg-[#0B1A3A]/80 border border-white/5 p-2.5 rounded transition flex items-center justify-between font-mono font-bold"
                  >
                    <span>SK Pasir Gudang 1 (JBA1051)</span>
                    <LucideIcon name="ExternalLink" size={13} className="text-[#F5C000]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
