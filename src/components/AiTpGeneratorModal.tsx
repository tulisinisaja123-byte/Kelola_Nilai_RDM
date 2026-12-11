import { AlertCircle, Check, Cloud, Loader2, RefreshCw, Sparkles, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useOnlineStatus } from "../hooks/usePWA";
import {
  generateTpViaGas,
  getGasAiStatus,
  type GasCloudConfig,
} from "../services/gasCloudSync";
import type { AiGeneratedTpItem } from "../types/rdm";
import {
  buildAiPromptPreview,
  DELAPAN_DIMENSI_NAMES,
  formatShortKbcBadge,
  getDimensiCovered,
  normalizeKbcText,
  normalizeTpText,
  parseCustomTopicsInput,
  validateRdmTp,
} from "../utils/aiHelpers";

interface AiTpGeneratorModalProps {
  open: boolean;
  schoolName?: string;
  subjectName: string;
  classId: string;
  semester: string;
  materiListText: string;
  gasConfig?: GasCloudConfig | null;
  onOpenGasModal?: () => void;
  onClose: () => void;
  onApplyTps: (items: string[], mode: "replace" | "append") => void;
  onToast: (msg: string) => void;
}

export const AiTpGeneratorModal: React.FC<AiTpGeneratorModalProps> = ({
  open,
  schoolName,
  subjectName,
  classId,
  semester,
  materiListText,
  gasConfig,
  onOpenGasModal,
  onClose,
  onApplyTps,
  onToast,
}) => {
  const defaultKurikulum = /madrasah|\bmas?\b|\bmts\b|\bmi\b|\bman\b/i.test(schoolName || "")
    ? "Kurikulum Merdeka Berbasis Cinta (KBC Kemenag)"
    : "Kurikulum Merdeka (BOSP / Kemendikdasmen)";

  const [mapel, setMapel] = useState(subjectName);
  const [kelas, setKelas] = useState(classId);
  const [smt, setSmt] = useState(semester || "Genap");
  const [kurikulum, setKurikulum] = useState(defaultKurikulum);
  const [customTopics, setCustomTopics] = useState("");
  const [promptText, setPromptText] = useState("");
  const [promptEdited, setPromptEdited] = useState(false);

  const [tpMode, setTpMode] = useState<"auto" | "manual">("auto");
  const [tpCount, setTpCount] = useState(4);
  const [aiStyle, setAiStyle] = useState<"rdm" | "bebas">("rdm");

  const isOnline = useOnlineStatus();
  const [serverAiAvailable, setServerAiAvailable] = useState<boolean | null>(null);
  const [gasAiAvailable, setGasAiAvailable] = useState(false);
  const [gasEndpointNeedsUpdate, setGasEndpointNeedsUpdate] = useState(false);
  const [gasNeedsKey, setGasNeedsKey] = useState(false);
  const [availableProviders, setAvailableProviders] = useState<{
    groq: boolean;
    openai: boolean;
    gemini: boolean;
    ollama: boolean;
  }>({
    groq: false,
    openai: false,
    gemini: false,
    ollama: false,
  });
  const [selectedProvider, setSelectedProvider] = useState<"auto" | "groq" | "openai" | "gemini" | "ollama">("auto");
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  const [cpText, setCpText] = useState("");
  const [resultBadge, setResultBadge] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dimensiCoverText, setDimensiCoverText] = useState("");
  const [items, setItems] = useState<AiGeneratedTpItem[]>([]);
  const [showKbc, setShowKbc] = useState(false);
  const [applyMode, setApplyMode] = useState<"replace" | "append">("replace");

  useEffect(() => {
    if (!open) return;
    setMapel(subjectName || "Fisika");
    setKelas(classId || "X-1");
    setSmt(semester || "Genap");
    const initKurikulum = /madrasah|\bmas?\b|\bmts\b|\bmi\b|\bman\b/i.test(schoolName || "")
      ? "Kurikulum Merdeka Berbasis Cinta (KBC Kemenag)"
      : "Kurikulum Merdeka (BOSP / Kemendikdasmen)";
    setKurikulum(initKurikulum);
    const preTopics = materiListText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join("\n");
    setCustomTopics(preTopics);
    setPromptEdited(false);
    setHasGenerated(false);
    setErrorMsg(null);
    setIsLoading(false);
    setShowKbc(initKurikulum.toLowerCase().includes("cinta") || initKurikulum.toLowerCase().includes("kbc"));
    setPromptText(
      buildAiPromptPreview(
        subjectName || "Fisika",
        classId || "X-1",
        semester || "Genap",
        initKurikulum,
        preTopics,
      ),
    );
  }, [open, schoolName, subjectName, classId, semester, materiListText]);

  useEffect(() => {
    if (!open) return;
    if (!isOnline) {
      setServerAiAvailable(false);
      setGasAiAvailable(false);
      return;
    }
    setGasEndpointNeedsUpdate(false);
    setGasNeedsKey(false);

    if (!gasConfig?.webAppUrl) {
      setGasAiAvailable(false);
      setServerAiAvailable(false);
      setAvailableProviders({ groq: false, openai: false, gemini: false, ollama: false });
      setSelectedProvider("auto");
      return;
    }

    setServerAiAvailable(null);
    let cancelled = false;

    getGasAiStatus(gasConfig)
      .then((res) => ({ ok: true as const, res }))
      .catch((err) => ({
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      }))
      .then((gas) => {
        if (cancelled) return;

        let gasAvail = false;
        let gasProvs = { groq: false, openai: false, gemini: false, ollama: false };
        if (gas.ok) {
          gasAvail = Boolean(gas.res.available);
          gasProvs = {
            groq: Boolean(gas.res.providers?.groq),
            openai: Boolean(gas.res.providers?.openai),
            gemini: Boolean(gas.res.providers?.gemini),
            ollama: Boolean(gas.res.providers?.ollama),
          };
          if (!gasAvail) {
            setGasNeedsKey(true);
          }
        } else if (/Action GET tidak dikenal/i.test(gas.error || "")) {
          setGasEndpointNeedsUpdate(true);
        }

        setGasAiAvailable(gasAvail);
        setServerAiAvailable(gasAvail);
        setAvailableProviders(gasProvs);

        const activeCount = [
          gasProvs.groq,
          gasProvs.openai,
          gasProvs.gemini,
          gasProvs.ollama,
        ].filter(Boolean).length;
        if (activeCount > 1) {
          setSelectedProvider("auto");
        } else if (gasProvs.groq) {
          setSelectedProvider("groq");
        } else if (gasProvs.openai) {
          setSelectedProvider("openai");
        } else if (gasProvs.gemini) {
          setSelectedProvider("gemini");
        } else if (gasProvs.ollama) {
          setSelectedProvider("ollama");
        } else {
          setSelectedProvider("auto");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, isOnline, gasConfig]);

  useEffect(() => {
    if (!open || promptEdited) return;
    setPromptText(buildAiPromptPreview(mapel, kelas, smt, kurikulum, customTopics));
  }, [open, mapel, kelas, smt, kurikulum, customTopics, promptEdited]);

  if (!open) return null;

  const isKbc =
    kurikulum.toLowerCase().includes("cinta") || kurikulum.toLowerCase().includes("kbc");

  const handleGenerate = async () => {
    const cleanMapel = mapel.trim() || subjectName || "Mata Pelajaran";
    const cleanKelas = kelas.trim() || classId || "X-1";
    const isAutoMode = tpMode === "auto";
    const fixedTopics = parseCustomTopicsInput(customTopics);
    const count = fixedTopics.length > 0 ? fixedTopics.length : isAutoMode ? 5 : tpCount;

    setIsLoading(true);
    setHasGenerated(false);
    setErrorMsg(null);

    try {
      if (!navigator.onLine) {
        throw new Error("Perangkat sedang offline. Sambungkan ke internet untuk menjalankan Generator AI.");
      }
      const requestPayload = {
        provider: selectedProvider,
        promptText,
        promptEdited,
        mapel: cleanMapel,
        kelas: cleanKelas,
        semester: smt,
        kurikulum,
        count,
        isAutoMode,
        style: aiStyle,
        aiStyle,
        fixedTopics,
      };

      if (!gasConfig?.webAppUrl || !gasAiAvailable) {
        throw new Error(
          "Generator AI CP/ATP hanya dapat digunakan setelah Google Drive (Apps Script) diseting dan diisi API Key (GROQ_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL) di Properti Skrip.",
        );
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 50000);
      let resData: {
        ok?: boolean;
        error?: string;
        provider?: string;
        modelUsed?: string;
        data?: { cp?: string; items?: Array<{ lingkup?: string; kbc?: string; tp?: string }> };
        cp?: string;
        items?: Array<{ lingkup?: string; kbc?: string; tp?: string }>;
      } = {};

      try {
        resData = await generateTpViaGas(gasConfig, requestPayload, controller.signal);
      } finally {
        window.clearTimeout(timeoutId);
      }

      const formatAiError = (rawErr: string): string => {
        if (/script\.external_request|UrlFetchApp\.fetch/i.test(rawErr)) {
          return "Apps Script belum mendapat izin akses internet eksternal (script.external_request). Buka script.google.com → pilih fungsi 'otorisasiIzinSekarang' lalu klik 'Jalankan (Run)' sekali di editor → setujui 'Tinjau Izin / Allow', lalu klik 'Terapkan → Kelola Deployment → Edit → Versi Baru'.";
        }
        if (/insufficient_quota|exceeded your current quota|no credits remaining|429|RESOURCE_EXHAUSTED/i.test(rawErr)) {
          return `Kuota atau kredit API AI habis (${rawErr}). Silakan isi saldo billing atau gunakan API Key gratis dari Groq (GROQ_API_KEY) / Google Gemini (GEMINI_API_KEY) di Properti Skrip Apps Script.`;
        }
        if (/503|UNAVAILABLE|high demand|overloaded/i.test(rawErr)) {
          return "Server AI pusat sedang mengalami kepadatan sementara (503). Silakan klik Coba Lagi beberapa saat lagi.";
        }
        if (/invalid_api_key|incorrect api key|403|401|API_KEY_INVALID|PERMISSION_DENIED/i.test(rawErr)) {
          return `API Key AI tidak valid atau belum aktif (${rawErr}).`;
        }
        if (rawErr.includes(" | ")) {
          return `Semua mesin AI gagal merespons — ${rawErr}`;
        }
        return rawErr;
      };

      if (resData.ok === false) {
        throw new Error(formatAiError(String(resData.error || "Gagal memanggil server AI")));
      }

      const payload = resData?.data || resData;
      if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
        throw new Error("Respons AI kosong — tidak ada butir TP yang dihasilkan.");
      }

      const modelUsed = resData?.modelUsed || "Gemini";
      const normalizedItems: AiGeneratedTpItem[] = payload.items.map((item, idx) => {
        const rawTextItem = String(item.tp || "").trim();
        const rawTp = aiStyle === "rdm" ? normalizeTpText(rawTextItem) : rawTextItem;
        const rawKbc = isKbc ? normalizeKbcText(String(item.kbc || "Cinta Ilmu (Penalaran Kritis)").trim()) : "";
        return {
          id: idx,
          lingkup: String(item.lingkup || `Materi ${idx + 1}`).trim(),
          kbc: rawKbc,
          tp: rawTp,
          checked: true,
        };
      });

      setItems(normalizedItems);
      setCpText(payload.cp || "-");
      setShowKbc(isKbc);

      if (isKbc) {
        const covered = getDimensiCovered(normalizedItems);
        const missing = DELAPAN_DIMENSI_NAMES.filter((d) => !covered.includes(d));
        setDimensiCoverText(
          `8 Dimensi Profil Lulusan tercover di ${normalizedItems.length} TP ini: ${
            covered.length ? covered.join(", ") : "belum ada"
          } (${covered.length} dari 8). ` +
            (missing.length
              ? `Belum tercover di TP ini (tercover lewat TP mapel / semester lain): ${missing.join(", ")}.`
              : "Semua dimensi sudah tercover."),
        );
      } else {
        setDimensiCoverText("");
      }

      setResultBadge(`AI Online (${modelUsed}) · ${cleanMapel} ${cleanKelas}`);
      setHasGenerated(true);
    } catch (err) {
      const rawMsg =
        err instanceof DOMException && err.name === "AbortError"
          ? "Waktu tunggu server AI habis (timeout). Silakan coba lagi."
          : err instanceof Error
            ? err.message
            : String(err);
      let msg = rawMsg;
      if (/script\.external_request|UrlFetchApp\.fetch/i.test(rawMsg)) {
        msg =
          "Apps Script belum mendapat izin akses internet eksternal (script.external_request). Buka script.google.com → pilih fungsi 'otorisasiIzinSekarang' (atau 'doGet') di toolbar atas lalu klik 'Jalankan (Run)' sekali → setujui 'Tinjau Izin / Allow', lalu klik 'Terapkan → Kelola Deployment → Edit → Versi Baru'.";
      } else if (/insufficient_quota|exceeded your current quota|no credits remaining|429|RESOURCE_EXHAUSTED/i.test(rawMsg)) {
        msg = `Kuota atau kredit API AI habis (${rawMsg}). Gunakan API Key Groq (GROQ_API_KEY) atau Google Gemini (GEMINI_API_KEY) di Properti Skrip Apps Script, atau isi saldo OpenAI.`;
      } else if (/503|UNAVAILABLE|high demand|overloaded/i.test(rawMsg)) {
        msg = "Server AI pusat sedang mengalami kepadatan sementara (503). Silakan klik Coba Lagi beberapa saat lagi.";
      } else if (/invalid_api_key|incorrect api key|403|401|API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
        msg = `API Key AI tidak valid atau belum aktif (${rawMsg}).`;
      }
      setErrorMsg(msg);
      setHasGenerated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedCount = items.filter((it) => it.checked).length;

  const handleApply = () => {
    const picked = items
      .filter((it) => it.checked && it.tp.trim() !== "")
      .map((it) => (aiStyle === "rdm" ? normalizeTpText(it.tp) : it.tp.trim()));
    if (picked.length === 0) {
      onToast("Silakan centang minimal 1 butir TP yang ingin diterapkan.");
      return;
    }
    onApplyTps(picked, applyMode);
    onClose();
  };

  const fieldCls =
    "w-full border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 rounded-md px-3 py-2 text-[13px] font-medium text-slate-900 bg-white outline-none transition-colors";

  return (
    <div
      id="aiTpGeneratorModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden text-[13px] text-slate-800">
        {/* Header Hijau Madrasah Solid */}
        <div className="px-5 py-3.5 bg-[#0b1915] border-b border-emerald-900/60 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-700/40 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-[15px] font-bold tracking-tight text-white truncate">
                Generator CP / ATP &amp; Lingkup Materi RDM
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                Susun Capaian Pembelajaran dan butir TP untuk kelas{" "}
                <strong className="font-semibold text-emerald-300">{classId}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-medium ${
                isOnline && serverAiAvailable === true
                  ? "text-emerald-300"
                  : isOnline && serverAiAvailable === null
                    ? "text-slate-300"
                    : "text-amber-300"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline && serverAiAvailable === true
                    ? "bg-emerald-400"
                    : isOnline && serverAiAvailable === null
                      ? "bg-slate-400"
                      : "bg-amber-400"
                }`}
              />
              {isOnline && serverAiAvailable === true
                ? "Apps Script Siap"
                : isOnline && serverAiAvailable === null
                  ? "Memeriksa Koneksi..."
                  : !isOnline
                    ? "Offline"
                    : "Perlu Apps Script"}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 p-1.5 rounded-md transition-colors"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* Status Connection Bar (unboxed hairline border, readable text) */}
          <div
            className={`rounded-lg px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2.5 text-xs leading-relaxed ${
              isOnline && serverAiAvailable === true
                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                : isOnline && serverAiAvailable === null
                  ? "bg-slate-50 border-slate-200 text-slate-700"
                  : "bg-amber-50/80 border-amber-300 text-slate-900"
            }`}
          >
            <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
              {isOnline && serverAiAvailable === true ? (
                <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" strokeWidth={2} />
              ) : isOnline && serverAiAvailable === null ? (
                <Loader2 className="w-4 h-4 text-slate-500 animate-spin shrink-0 mt-0.5" strokeWidth={2} />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" strokeWidth={2} />
              )}
              <span>
                {isOnline && serverAiAvailable === true ? (
                  <>
                    <strong className="font-semibold">
                      {selectedProvider === "groq"
                        ? "Groq AI (Apps Script) Siap"
                        : selectedProvider === "openai"
                          ? "ChatGPT (Apps Script) Siap"
                          : selectedProvider === "gemini"
                            ? "Gemini AI (Apps Script) Siap"
                            : selectedProvider === "ollama"
                              ? "Ollama (Apps Script) Siap"
                              : "Apps Script AI Siap"}
                    </strong>{" "}
                    <span aria-hidden="true">·</span> Terhubung ke Google Apps Script pribadi (
                    {[
                      availableProviders.groq ? "Groq" : "",
                      availableProviders.openai ? "ChatGPT" : "",
                      availableProviders.gemini ? "Gemini" : "",
                      availableProviders.ollama ? "Ollama" : "",
                    ]
                      .filter(Boolean)
                      .join(" / ") || "AI"}
                    ).
                  </>
                ) : isOnline && serverAiAvailable === null ? (
                  <strong className="font-semibold">Memeriksa koneksi Google Apps Script AI...</strong>
                ) : !isOnline ? (
                  <>
                    <strong className="font-semibold">Perangkat Offline</strong> — Generator AI memerlukan koneksi internet aktif.
                  </>
                ) : (
                  <>
                    <strong className="font-semibold">Perlu Atur Google Drive (Apps Script)</strong> —{" "}
                    {gasEndpointNeedsUpdate
                      ? "Apps Script Anda masih versi lama. Salin kode terbaru, Deploy sebagai Versi Baru, dan isi API Key di Properti Skrip."
                      : gasNeedsKey
                        ? "Apps Script sudah terhubung, tinggal tambahkan GROQ_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL di Properti Skrip pada script.google.com."
                        : "Login Google hanya untuk sinkronisasi nilai & cadangan Drive. Untuk Generator AI CP/ATP, hubungkan Google Apps Script pribadi Anda terlebih dahulu."}
                  </>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isOnline &&
                [
                  availableProviders.groq,
                  availableProviders.openai,
                  availableProviders.gemini,
                  availableProviders.ollama,
                ].filter(Boolean).length > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-800">Mesin AI:</span>
                    <select
                      value={selectedProvider}
                      onChange={(e) =>
                        setSelectedProvider(e.target.value as "auto" | "groq" | "openai" | "gemini" | "ollama")
                      }
                      className="border border-slate-300 bg-white text-slate-900 font-semibold rounded-md px-2.5 py-1 text-xs outline-none focus:border-emerald-600"
                    >
                      <option value="auto">Otomatis (Prioritas Aktif)</option>
                      {availableProviders.groq && <option value="groq">Groq AI</option>}
                      {availableProviders.openai && <option value="openai">ChatGPT (OpenAI)</option>}
                      {availableProviders.gemini && <option value="gemini">Google Gemini</option>}
                      {availableProviders.ollama && <option value="ollama">Ollama</option>}
                    </select>
                  </div>
                )}
              {isOnline && !serverAiAvailable && onOpenGasModal && (
                <button
                  type="button"
                  onClick={onOpenGasModal}
                  className="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Cloud className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.85} />
                  <span>Atur Google Apps Script</span>
                </button>
              )}
            </div>
          </div>

          {/* Form Controls (flat, clean hairline spacing, readable labels) */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Mata Pelajaran</label>
                <input
                  type="text"
                  value={mapel}
                  onChange={(e) => setMapel(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Kelas / Fase</label>
                <input
                  type="text"
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className={fieldCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Semester</label>
                <select
                  value={smt}
                  onChange={(e) => setSmt(e.target.value)}
                  className={fieldCls}
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">Kurikulum</label>
                <select
                  value={kurikulum}
                  onChange={(e) => {
                    const nextKur = e.target.value;
                    setKurikulum(nextKur);
                    setShowKbc(nextKur.toLowerCase().includes("cinta") || nextKur.toLowerCase().includes("kbc"));
                  }}
                  className={fieldCls}
                >
                  <option value="Kurikulum Merdeka Berbasis Cinta (KBC Kemenag)">
                    Kurikulum Merdeka Berbasis Cinta (KBC)
                  </option>
                  <option value="Kurikulum Merdeka (BOSP / Kemendikdasmen)">Kurikulum Merdeka</option>
                  <option value="Kurikulum Merdeka Deep Learning">Kurikulum Merdeka (Deep Learning)</option>
                  <option value="Kurikulum 2013 (K-13)">Kurikulum 2013 (K-13)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                <label className="font-semibold text-slate-800 text-xs">
                  Topik / Materi Pokok (Opsional, satu baris per materi)
                </label>
                <span className="text-xs text-emerald-700 font-medium">
                  Jika diisi, AI menyusun TP sesuai daftar materi Anda
                </span>
              </div>
              <textarea
                rows={3}
                value={customTopics}
                onChange={(e) => setCustomTopics(e.target.value)}
                placeholder={"Contoh:\nPengukuran dan Besaran\nVektor\nGerak Lurus"}
                className="w-full border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 rounded-md px-3 py-2 text-[13px] leading-relaxed font-medium text-slate-900 bg-white outline-none resize-y transition-colors"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                <label className="font-semibold text-slate-800 text-xs">
                  Prompt Perintah AI (Dapat Diedit)
                </label>
                <span className="text-xs text-slate-600">
                  Format TP RDM: KKO awal huruf kecil · tanpa titik · maks. 120 karakter
                </span>
              </div>
              <textarea
                rows={3}
                spellCheck={false}
                value={promptText}
                onChange={(e) => {
                  setPromptEdited(true);
                  setPromptText(e.target.value);
                }}
                className="w-full min-h-[82px] border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 rounded-md px-3 py-2 text-[13px] leading-relaxed font-normal text-slate-900 bg-slate-50/50 focus:bg-white outline-none resize-y transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="text-xs font-semibold text-slate-800">Jumlah Butir TP:</label>
                <select
                  value={tpMode}
                  onChange={(e) => setTpMode(e.target.value as "auto" | "manual")}
                  className="border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white outline-none focus:border-emerald-600"
                >
                  <option value="auto">Otomatis (Sesuai Kurikulum &amp; Semester)</option>
                  <option value="manual">Manual (Tentukan Sendiri)</option>
                </select>
                {tpMode === "manual" && (
                  <select
                    value={tpCount}
                    onChange={(e) => setTpCount(Number(e.target.value))}
                    className="border border-emerald-400 rounded-md px-2.5 py-1.5 text-xs font-num font-bold bg-emerald-50 text-emerald-900 outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} TP
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-slate-700">Gaya hasil:</span>
                <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="aiGenStyle"
                    value="rdm"
                    checked={aiStyle === "rdm"}
                    onChange={() => setAiStyle("rdm")}
                    className="text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>RDM Ketat</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="aiGenStyle"
                    value="bebas"
                    checked={aiStyle === "bebas"}
                    onChange={() => setAiStyle("bebas")}
                    className="text-emerald-700 focus:ring-emerald-600"
                  />
                  <span>Kalimat Utuh</span>
                </label>
              </div>

              <button
                type="button"
                disabled={isLoading || !isOnline || !gasAiAvailable}
                onClick={handleGenerate}
                className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold px-4 py-2 rounded-md inline-flex items-center gap-1.5 text-xs whitespace-nowrap transition-colors"
                title={
                  !gasAiAvailable
                    ? "Atur Google Drive (Apps Script) terlebih dahulu untuk mengaktifkan Generator AI"
                    : "Generate CP / ATP dan Lingkup Materi"
                }
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.85} />
                )}
                <span>{hasGenerated ? "Buat Ulang CP / ATP" : "Buat CP / ATP & Lingkup Materi"}</span>
              </button>
            </div>
          </div>

          {isLoading && (
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-lg p-4 text-center space-y-1.5">
              <Loader2 className="w-5 h-5 text-emerald-700 animate-spin mx-auto" strokeWidth={2} />
              <div className="font-semibold text-sm text-slate-900">
                Sedang menyusun Capaian Pembelajaran dan butir TP siap RDM...
              </div>
              <div className="text-xs text-slate-600">
                Menyesuaikan fase kelas, semester, format RDM, dan kurikulum yang dipilih.
              </div>
            </div>
          )}

          {errorMsg && !isLoading && (
            <div className="bg-rose-50 border border-rose-300 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs flex-1 min-w-[220px]">
                <div className="font-bold text-rose-900 text-[13px]">Gagal Menghasilkan CP / ATP dari Server AI</div>
                <p className="text-rose-800 leading-relaxed">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                className="bg-rose-700 hover:bg-rose-800 text-white font-semibold px-3.5 py-2 rounded-md text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {hasGenerated && !isLoading && (
            <div className="space-y-3.5 pt-1">
              <div className="rounded-lg p-3.5 space-y-1.5 border border-emerald-200 bg-emerald-50/45">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-emerald-950">
                    Capaian Pembelajaran (CP)
                  </span>
                  <span className="text-xs font-medium text-emerald-800">
                    {resultBadge}
                  </span>
                </div>
                <p className="text-[13px] text-slate-900 leading-relaxed">{cpText}</p>
                {dimensiCoverText && (
                  <p className="text-xs text-slate-700 leading-relaxed pt-1 border-t border-emerald-200/70">
                    {dimensiCoverText}
                  </p>
                )}
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-3.5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-900">
                      Pilih Lingkup Materi &amp; Tujuan Pembelajaran
                    </span>
                    {isKbc && (
                      <label className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showKbc}
                          onChange={(e) => setShowKbc(e.target.checked)}
                          className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                        />
                        <span>Tampilkan KBC</span>
                      </label>
                    )}
                    <span className="text-slate-600 font-num">
                      · {selectedCount} dari {items.length} dipilih
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.map((it) => ({ ...it, checked: true })))}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      Pilih Semua
                    </button>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.map((it) => ({ ...it, checked: false })))}
                      className="font-medium text-slate-600 hover:underline"
                    >
                      Batal Pilih
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 max-h-[280px] overflow-y-auto bg-white">
                  {items.map((item, idx) => {
                    const validation = validateRdmTp(item.tp);
                    return (
                      <label
                        key={item.id}
                        className="flex items-start gap-3 p-3 hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, checked } : it)),
                            );
                          }}
                          className="mt-1 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-num font-bold text-emerald-800">
                                TP {idx + 1}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-semibold text-slate-900">
                                {item.lingkup}
                              </span>
                              {showKbc && item.kbc && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <span className="text-emerald-700 font-medium">
                                    KBC: {formatShortKbcBadge(item.kbc)}
                                  </span>
                                </>
                              )}
                            </div>
                            <span
                              className={`font-num text-xs font-semibold ${
                                aiStyle === "rdm" && validation.length > 120
                                  ? "text-amber-700"
                                  : "text-emerald-700"
                              }`}
                            >
                              {validation.length}/120 kar
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={item.tp}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, tp: val } : it)),
                              );
                            }}
                            className="w-full text-[13px] text-slate-900 bg-slate-50/70 focus:bg-white border border-slate-200 focus:border-emerald-600 rounded-md px-2.5 py-1.5 outline-none resize-y leading-relaxed"
                          />
                          {aiStyle === "rdm" && item.tp.trim() && (
                            <p className="text-xs text-slate-600 leading-snug">
                              <strong className="font-semibold text-slate-700">Pratinjau RDM:</strong> “Menunjukkan penguasaan yang baik dalam {item.tp.trim()}.”
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name="aiApplyMode"
                      value="replace"
                      checked={applyMode === "replace"}
                      onChange={() => setApplyMode("replace")}
                      className="text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>
                      Ganti isi mulai dari <strong className="font-semibold">TP 1</strong>
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-medium text-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name="aiApplyMode"
                      value="append"
                      checked={applyMode === "append"}
                      onChange={() => setApplyMode("append")}
                      className="text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>
                      Isi ke slot <strong className="font-semibold">TP kosong</strong>
                    </span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleApply}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-4 py-2 rounded-md inline-flex items-center gap-1.5 text-xs whitespace-nowrap transition-colors"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>Terapkan TP ke Kelas {classId}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
