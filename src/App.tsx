import React, { useState, useEffect } from "react";
import LucideIcon from "./components/LucideIcon.js";
import PublicDashboard from "./components/PublicDashboard.js";
import SekolahDigital from "./components/SekolahDigital.js";
import RosterPersonel from "./components/RosterPersonel.js";
import BengkelSijil from "./components/BengkelSijil.js";
import PpgLatihan from "./components/PpgLatihan.js";
import RagAi from "./components/RagAi.js";
import TetapanSistem from "./components/TetapanSistem.js";

import { User, Sekolah } from "./types.js";

export default function App() {
  const [activeRoute, setActiveRoute] = useState<string>("dashboard");
  const [settings, setSettings] = useState<Record<string, string>>({
    hero_tajuk: "eUSTP Portal Bersepadu",
    hero_tagline: "Pusat Transformasi Digital & Sumber Pendidikan Lestari",
    hero_banner_url: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=1200",
    footer_hakcipta: "© 2026 eUSTP PPD Pasir Gudang. Hak Cipta Terpelihara."
  });
  const [schools, setSchools] = useState<Sekolah[]>([]);
  const [loading, setLoading] = useState(true);

  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginInput, setLoginInput] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Mobile drawer states
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Directly browse specific school state
  const [initialSchoolKod, setInitialSchoolKod] = useState<string | undefined>(undefined);

  // Load initial settings, schools and checks session
  useEffect(() => {
    const bootstrap = async () => {
      setLoading(true);
      try {
        const [settingsRes, schoolsRes, sessionRes] = await Promise.all([
          fetch("/api/settings"),
          fetch("/api/sekolah"),
          fetch("/api/auth/session")
        ]);

        if (settingsRes.ok) {
          const sJson = await settingsRes.json();
          setSettings(sJson);
        }
        if (schoolsRes.ok) {
          const schJson = await schoolsRes.json();
          setSchools(schJson);
        }
        if (sessionRes.ok) {
          const sessJson = await sessionRes.json();
          if (sessJson.user) {
            setCurrentUser(sessJson.user);
          }
        }
      } catch (e) {
        console.error("eUSTP: Critical setup fetch communication interrupted", e);
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginInput || !loginPassword) {
      setLoginError("Sila masukkan Emel/IC dan Kata Laluan.");
      return;
    }

    setLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credential: loginInput.trim(),
          password: loginPassword
        })
      });

      const json = await res.json();
      if (res.ok) {
        setCurrentUser(json.user);
        setShowLoginModal(false);
        setLoginInput("");
        setLoginPassword("");
        
        // Auto navigate or locks view for ICT coordinators based on target school
        if (json.user.role === "penyelaras_ict" && json.user.sekolah_id) {
          setActiveRoute("sekolah");
        }
      } else {
        setLoginError(json.error || "Log masuk gagal. Sila cuba lagi.");
      }
    } catch (err) {
      setLoginError("Sambungan pelayan gagal diuji.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {
      console.warn("Logout endpoint could not be synced");
    }
    setCurrentUser(null);
    setActiveRoute("dashboard");
  };

  // Dedicated action to display chosen school directly from anywhere
  const navigateToSchoolProfile = (kod: string) => {
    setInitialSchoolKod(kod);
    setActiveRoute("sekolah");
  };

  // Base dynamic navigation parsed representing database `nav_struktur`
  const defaultNavItems = [
    { key: "dashboard", label: "Dashboard KPI", icon: "Home", isPublic: true },
    { key: "sekolah", label: "Sekolah Digital", icon: "Building", isPublic: true },
    { key: "roster", label: "Direktori Roster", icon: "Users", isPublic: true },
    { key: "bengkel", label: "Latihan & QR", icon: "QrCode", isPublic: true },
    { key: "ppg", label: "Modul PPG", icon: "Briefcase", isPublic: true },
    { key: "rag", label: "Sembang RAG AI", icon: "Sparkles", isPublic: true },
    { key: "tetapan", label: "Urus & Sync", icon: "Settings", isPublic: false, adminOnly: true }
  ];

  // Filters visible nav elements dynamically based on user session role
  const renderedNavItems = defaultNavItems.filter(item => {
    if (item.adminOnly) {
      return currentUser && ["superadmin", "admin"].includes(currentUser.role);
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#060F26] text-white flex flex-col font-sans">
      
      {/* Dynamic Topbar Navigation */}
      <header className="sticky top-0 z-40 bg-[#1C3A6E] border-b border-[#F5C000]/20 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Hamburger Button for smaller resolutions */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded bg-white/5 hover:bg-white/10 text-white"
              title="Menu"
            >
              <LucideIcon name="Menu" size={18} />
            </button>
            
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#F5C000] rounded flex items-center justify-center font-black text-[#0B1A3A] text-lg">E</div>
              <div>
                <h1 className="text-sm md:text-base font-black tracking-tighter text-[#F5C000] leading-none">eUSTP</h1>
                <p className="text-[9px] text-gray-400 uppercase tracking-widest leading-none mt-1">Pasir Gudang</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentUser && (
              <div className="hidden md:flex flex-col items-end text-right text-xs">
                <span className="font-extrabold text-white">{currentUser.name}</span>
                <span className="text-[10px] text-[#F5C000] uppercase font-black tracking-widest mt-0.5">
                  {currentUser.role === "superadmin" ? "SUPER ADMIN" :
                   currentUser.role === "admin" ? "PENTADBIR PPD" : "PENYELARAS ICT"}
                </span>
              </div>
            )}

            {currentUser ? (
              <button 
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white font-black text-xs px-3.5 py-2 rounded shadow flex items-center gap-1.5 transition"
              >
                <LucideIcon name="LogOut" size={13} />
                <span className="hidden sm:inline">KELUAR</span>
              </button>
            ) : (
              <button 
                onClick={() => {
                  setLoginError(null);
                  setShowLoginModal(true);
                }}
                className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs px-4 py-2 rounded shadow transition flex items-center gap-1.5"
                id="top-lnk-login"
              >
                <LucideIcon name="LogIn" size={13} />
                LOG MASUK AHLI
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        
        {/* Responsive Drawer Menu for Mobile viewports */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Scrim Overlay */}
            <div 
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            ></div>
            
            <div className="relative flex flex-col w-64 max-w-xs bg-slate-900 text-white p-5 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-black text-sm text-primary-gold">Menu Navigasi eUSTP</span>
                <button 
                  onClick={() => setMobileMenuOpen(false)} 
                  className="p-1 rounded-full bg-white/5 text-slate-400"
                >
                  <LucideIcon name="X" size={16} />
                </button>
              </div>

              <nav className="flex-1 space-y-1.5">
                {renderedNavItems.map(item => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setActiveRoute(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left font-bold text-xs p-3 rounded-xl flex items-center gap-2.5 transition ${
                      activeRoute === item.key 
                        ? "bg-primary-gold text-slate-950" 
                        : "text-slate-300 hover:bg-slate-850 hover:text-white"
                    }`}
                  >
                    <LucideIcon name={item.icon} size={15} />
                    {item.label}
                  </button>
                ))}
              </nav>

              <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-450 text-center font-medium">
                PPD Pasir Gudang, Johor.
              </div>
            </div>
          </div>
        )}

        {/* Solid Static Left Sidebar Navigation for Desktop resolutions */}
        <aside className="w-64 shrink-0 hidden lg:flex flex-col p-6 space-y-6 border-r border-[#F5C000]/20 bg-[#0B1A3A] text-white">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-widest text-[#F5C000]/65 font-black">Menu Utama</span>
            <p className="text-[9px] text-[#F5C000]/40 font-mono">KONFIGURASI JSON</p>
          </div>

          <nav className="space-y-1">
            {renderedNavItems.map(item => (
              <button
                key={item.key}
                onClick={() => {
                  setActiveRoute(item.key);
                  // Clean school deep references once deselected
                  if (item.key !== "sekolah") setInitialSchoolKod(undefined);
                }}
                className={`w-full text-left font-black text-xs p-3 flex items-center gap-2.5 transition border-r-4 ${
                  activeRoute === item.key 
                    ? "bg-[#F5C000]/10 text-[#F5C000] border-[#F5C000]" 
                    : "text-gray-400 border-transparent hover:text-[#F5C000]"
                }`}
              >
                <div className={activeRoute === item.key ? "text-[#F5C000]" : "text-gray-500"}>
                  <LucideIcon name={item.icon} size={15} />
                </div>
                {item.label}
              </button>
            ))}
          </nav>

          {/* Quick Helpful guidelines info box */}
          <div className="flex-1 flex flex-col justify-end">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2 text-xs">
              <p className="font-extrabold text-[#F5C000] uppercase tracking-wide text-[10px] flex items-center gap-1">
                <LucideIcon name="Shield" size={11} />
                STATUS PENYELARAS
              </p>
              <p className="text-gray-400 leading-relaxed text-[11px]">
                {currentUser 
                  ? `Log masuk sah: @${currentUser.role.toUpperCase()}` 
                  : "Mod awam sedia digunakan. Sila duga pendaftaran sekolah."}
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-4 md:p-8 overflow-x-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-12 h-12 border-4 border-primary-blue border-t-primary-gold rounded-full animate-spin"></div>
              <p className="text-sm font-semibold text-slate-500 mt-4">Memuatkan portal bersepadu eUSTP...</p>
            </div>
          ) : (
            <>
              {activeRoute === "dashboard" && (
                <PublicDashboard 
                  settings={settings} 
                  onTriggerLogin={() => {
                    setLoginError(null);
                    setShowLoginModal(true);
                  }}
                  onNavigateToSchool={navigateToSchoolProfile}
                />
              )}
              {activeRoute === "sekolah" && (
                <SekolahDigital 
                  currentUser={currentUser} 
                  schools={schools}
                  initialSchoolKod={initialSchoolKod}
                  onNavigateToRoster={() => setActiveRoute("roster")}
                />
              )}
              {activeRoute === "roster" && (
                <RosterPersonel 
                  currentUser={currentUser} 
                  schools={schools}
                />
              )}
              {activeRoute === "bengkel" && (
                <BengkelSijil 
                  currentUser={currentUser} 
                  schools={schools} 
                />
              )}
              {activeRoute === "ppg" && (
                <PpgLatihan 
                  currentUser={currentUser} 
                  schools={schools}
                />
              )}
              {activeRoute === "rag" && (
                <RagAi />
              )}
              {activeRoute === "tetapan" && (
                <TetapanSistem 
                  currentUser={currentUser}
                  settings={settings}
                  onSettingsUpdate={(updated) => setSettings(updated)}
                />
              )}
            </>
          )}
        </main>

      </div>

      {/* Footer copyright */}
      <footer className="bg-[#060F26] border-t border-white/5 py-6 px-8 flex flex-col md:flex-row items-center justify-between gap-3 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] mt-auto" style={{ borderTopWidth: '1px' }}>
        <span>{settings.footer_hakcipta || "© 2026 eUSTP PPD Pasir Gudang. Hak Cipta Terpelihara."}</span>
        <span className="text-[#F5C000]/60">v2.0-Flash Integrated</span>
      </footer>

      {/* Glassmorphism Dual Login Modal Popup */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center glass-modal p-4 animate-fade-in">
          <div className="bg-[#0B1A3A] rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden border border-[#F5C000]/25 transform transition-all">
            <div className="bg-[#1C3A6E] p-6 text-white text-center space-y-1 border-b border-[#F5C000]/10">
              <h3 className="font-black text-sm uppercase tracking-wider flex items-center justify-center gap-1.5 text-[#F5C000]">
                <LucideIcon name="Shield" size={17} />
                LOG MASUK eUSTP
              </h3>
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">PPD Pasir Gudang</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
              {loginError && (
                <div className="p-3 text-xs bg-red-950/40 text-red-100 font-bold border border-red-500/20 rounded-lg leading-normal text-center">
                  {loginError}
                </div>
              )}

              <div className="space-y-1 bg-[#F5C000]/5 p-2.5 rounded border border-[#F5C000]/15 text-[10px] text-gray-300 font-semibold mb-2 leading-relaxed">
                <p>💡 <strong>Guna Kredo DELIMa KPM Sekolah</strong> (@moe-dl.edu.my) atau <strong>No IC / Emel Pentadbir PPD</strong> untuk log masuk.</p>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-black uppercase tracking-wider text-[#F5C000]">Nombor IC atau Emel Pengguna:*</label>
                <input
                  type="text"
                  required
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="Cth: JEA1041@moe-dl.edu.my atau 880505..."
                  className="w-full bg-[#060F26] border border-[#F5C000]/20 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-black uppercase tracking-wider text-[#F5C000]">Kata Laluan:*</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#060F26] border border-[#F5C000]/20 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-[#F5C000] text-white"
                />
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-[#F5C000]/10">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="bg-transparent hover:bg-white/5 border border-white/20 text-white font-bold px-4 py-2 rounded text-xs transition duration-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black px-5 py-2 rounded text-xs shadow transition duration-200"
                >
                  {loggingIn ? "Memproses..." : "Sahkan & Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
