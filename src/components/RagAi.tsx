import React, { useState, useEffect, useRef } from "react";
import LucideIcon from "./LucideIcon.js";

interface Message {
  sender: "user" | "ai";
  message: string;
}

interface ChunkMeta {
  id: string;
  document_id: string;
  text: string;
  chunk_index: number;
}

export default function RagAi() {
  const [messages, setMessages] = useState<Message[]>([
    { sender: "ai", message: "Salam sejahtera! Saya Asisten Pintar RAG eUSTP. Saya sedia membantu menjawab pekeliling atau dasar pendidikan digital seperti Dasar Pendidikan Digital Kebangsaan 2023 atau manual DELIMa." }
  ]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  
  // RAG Retrieved Context Chunk list
  const [retrievedChunks, setRetrievedChunks] = useState<ChunkMeta[]>([]);

  // Document Upload States
  const [docTitle, setDocTitle] = useState("");
  const [docText, setDocText] = useState("");
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    const queryText = userInput;
    setUserInput("");
    setMessages(prev => [...prev, { sender: "user", message: queryText }]);
    setLoading(true);
    setLatency(null);
    setRetrievedChunks([]);

    try {
      const res = await fetch("/api/rag-ai/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: queryText,
          history: messages.slice(-5) // Pass last 5 exchanges to back-end to persist context
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setMessages(prev => [...prev, { sender: "ai", message: json.text }]);
        if (json.latency_ms !== undefined) {
          setLatency(json.latency_ms);
        }
        if (json.chunks) {
          setRetrievedChunks(json.chunks);
        }
      } else {
        setMessages(prev => [...prev, { sender: "ai", message: `Maaf, ralat: ${json.error || "Gagal berhubung dengan pelayan AI."}` }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { sender: "ai", message: "Maaf, talian ke pelayan terputus. Sila semak sambungan API." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleDocsUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle || !docText) {
      setUploadMsg("Sila isi tajuk dan salin kandungan dokumen.");
      return;
    }

    setUploading(true);
    setUploadMsg(null);

    try {
      const res = await fetch("/api/rag-ai/upload-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: docTitle.trim(), text: docText.trim() }),
      });

      const json = await res.json();
      if (res.ok) {
        setUploadMsg(`Berjaya! Dokumen dibahagi kepada beberapa bahagian (chunking) dan sedia dicari oleh RAG.`);
        setDocTitle("");
        setDocText("");
      } else {
        setUploadMsg(json.error || "Gagal memuat naik dokumen.");
      }
    } catch (err) {
      setUploadMsg("Ralat koneksi semasa memautkan dokumen ke pelayan.");
    } finally {
      setUploading(false);
    }
  };

  // Example prompts for quick testing
  const selectExamplePrompt = (prompt: string) => {
    setUserInput(prompt);
  };

  return (
    <div className="space-y-8 animate-fade-in text-white/90">
      {/* Header Panel */}
      <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2 uppercase tracking-wide">
            <LucideIcon name="Sparkles" className="text-[#F5C000]" />
            Pembantu RAG AI Dasar Pendidikan Digital
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-medium">
            Enjin carian pintar rujukan dasar dan pekeliling KPM yang dibimbing oleh model Google Gemini.
          </p>
        </div>

        {latency !== null && (
          <div className="bg-[#0C152E] border border-white/10 rounded-xl px-3 py-1.5 flex items-center gap-2 font-mono text-[10px] text-gray-300 font-bold uppercase tracking-wider">
            <LucideIcon name="Clock" size={11} className="text-[#F5C000]" />
            <span>AI Latency: {latency}ms</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chat window interface in Middle (Columns 1 & 2) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#0B1A3A] rounded-2xl border border-white/5 flex flex-col h-[520px] overflow-hidden shadow-2xl">
            {/* Box Header Banner */}
            <div className="bg-gradient-to-r from-[#1C3A6E] to-[#0B1A3A] p-4 text-white flex items-center justify-between border-b border-white/5">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                <span className="font-extrabold uppercase tracking-widest text-[#F5C000] text-[10px]">Gemini eUSTP RAG Engine</span>
              </div>
              <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Bahasa Melayu</span>
            </div>

            {/* Conversational Screen */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#0C152E]/40">
              {messages.map((m, index) => (
                <div 
                  key={index} 
                  className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"} animate-scale-up`}
                >
                  <div className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed font-medium ${
                    m.sender === "user" 
                      ? "bg-[#1C3A6E] text-white rounded-tr-none border border-white/10" 
                      : "bg-[#0B1A3A] text-gray-200 rounded-tl-none border border-[#F5C000]/10"
                  }`}>
                    {m.message}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start items-center gap-2">
                  <div className="bg-[#0B1A3A] rounded-2xl rounded-tl-none p-4 border border-white/5 text-xs text-gray-400 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                    <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                    <span className="font-semibold uppercase tracking-wider text-[10px]">Mencari rujukan RAG...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Prompt Quick Suggestion Box */}
            <div className="px-5 py-2.5 bg-[#0C152E] border-t border-white/5 flex flex-wrap gap-1.5">
              <span className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider self-center mr-1">Saranan:</span>
              {[
                "Apakah KPI log masuk DELIMa daerah?",
                "Bagaimana meningkatkan DCS?",
                "Apakah peranan Penyelaras ICT?",
              ].map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => selectExamplePrompt(p)}
                  className="bg-[#1C3A6E] hover:bg-[#1C3A6E]/80 text-[#F5C000] text-[10px] font-black uppercase tracking-wider py-1 px-2.5 rounded border border-white/10 transition cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Submit block */}
            <form onSubmit={handleSend} className="p-4 border-t border-white/5 bg-[#0B1A3A] flex gap-2">
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Tanyakan soalan mengenai dasar teknologi atau kompetensi digital sekolah..."
                className="flex-1 bg-[#0C152E] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 font-medium"
              />
              <button
                type="submit"
                disabled={loading}
                className="bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] px-5 rounded-xl text-xs font-black uppercase tracking-wider transition flex items-center gap-1 shadow-lg cursor-pointer"
              >
                <LucideIcon name="Send" size={13} />
                Tanya
              </button>
            </form>
          </div>

          {/* RAG Context Chunks retrieved to explain transparency */}
          {retrievedChunks.length > 0 && (
            <div className="bg-[#0B1A3A]/40 p-5 rounded-2xl border border-[#F5C000]/10 space-y-3">
              <p className="text-[10px] font-black uppercase text-[#F5C000] tracking-widest flex items-center gap-1.5">
                <LucideIcon name="CheckCircle" size={13} />
                Segmen Rujukan Dasar yang Ditemui (RAG Context Chunks):
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {retrievedChunks.map((chunk, i) => (
                  <div key={chunk.id} className="bg-[#0B1A3A] p-3 rounded border border-white/5 text-[11px] text-gray-300 shadow leading-relaxed space-y-1">
                    <p className="text-[10px] font-black text-[#F5C000] uppercase tracking-wider">Sumber: {chunk.document_id} [Bahagian {chunk.chunk_index}]</p>
                    <p className="line-clamp-4 font-medium">{chunk.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right column: Document Parser & Indexer form */}
        <div className="space-y-6">
          <div className="bg-[#0B1A3A] p-6 rounded-2xl border border-white/5 space-y-4 shadow-xl">
            <div className="border-b border-white/10 pb-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-white flex items-center gap-1.5">
                <LucideIcon name="Upload" className="text-[#F5C000]" />
                Index Dokumen RAG Baharu
              </h3>
              <p className="text-[10px] text-gray-400 mt-0.5 font-semibold">Masukkan teks pekeliling untuk di-chunks secara real-time ke memori.</p>
            </div>

            <form onSubmit={handleDocsUpload} className="space-y-4">
              {uploadMsg && (
                <p className="p-3 bg-[#1C3A6E]/50 text-amber-200 text-xs font-bold rounded border border-[#F5C000]/10">
                  {uploadMsg}
                </p>
              )}

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Tajuk Dokumen / Pekeliling:</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Cth: Pekeliling KPM Bil 4/2026"
                  className="w-full bg-[#0C152E] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#F5C000]/40"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1">Teks Dasar Pendidikan Digital:</label>
                <textarea
                  required
                  rows={6}
                  value={docText}
                  onChange={(e) => setDocText(e.target.value)}
                  placeholder="Tempelkan paragraf dasar atau teks pekeliling rasmi di sini (pembahagian chunks dibuat setiap 1,000 aksara secara dinamik)..."
                  className="w-full bg-[#0C152E] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F5C000]/40 resize-none leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-[#F5C000] hover:bg-[#FFD84A] text-[#0B1A3A] font-black text-xs p-3 rounded transition shadow flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
              >
                {uploading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-[#0B1A3A] border-t-transparent rounded-full animate-spin"></div>
                    Memproses Chunks RAG...
                  </>
                ) : (
                  <>
                    <LucideIcon name="Upload" size={13} />
                    Sahkan & Index ke RAG
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}
