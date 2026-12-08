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
  const [serverDirectAvailable, setServerDirectAvailable] = useState(false);
  const [gasAiAvailable, setGasAiAvailable] = useState(false);
  const [gasEndpointNeedsUpdate, setGasEndpointNeedsUpdate] = useState(false);
  const [gasNeedsKey, setGasNeedsKey] = useState(false);
  const [aiTransport, setAiTransport] = useState<"auto" | "server" | "gas">("auto");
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
  const [openaiInvalidFormat, setOpenaiInvalidFormat] = useState(false);
  const [apiEndpointMissing, setApiEndpointMissing] = useState(false);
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
      setServerDirectAvailable(false);
      setGasAiAvailable(false);
      return;
    }
    setServerAiAvailable(null);
    setApiEndpointMissing(false);
    setGasEndpointNeedsUpdate(false);
    setGasNeedsKey(false);
    let cancelled = false;

    const checkServerPromise = fetch("/api/gemini/status", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          return { available: false, __endpointMissing: true };
        }
        const ct = r.headers.get("content-type") || "";
        if (!ct.includes("application/json")) {
          return { available: false, __endpointMissing: true };
        }
        return r.json();
      })
      .catch(() => ({ available: false, __endpointMissing: true }));

    const checkGasPromise = gasConfig?.webAppUrl
      ? getGasAiStatus(gasConfig)
          .then((res) => ({ ok: true as const, res }))
          .catch((err) => ({
            ok: false as const,
            error: err instanceof Error ? err.message : String(err),
          }))
      : Promise.resolve(null);

    Promise.all([checkServerPromise, checkGasPromise]).then(([srv, gas]) => {
      if (cancelled) return;

      const srvMissing = Boolean(srv?.__endpointMissing);
      const srvAvail = Boolean(srv?.available ?? srv?.configured);
      const srvProvs = {
        groq: Boolean(srv?.providers?.groq),
        openai: Boolean(srv?.providers?.openai),
        gemini: Boolean(srv?.providers?.gemini),
        ollama: Boolean(srv?.providers?.ollama),
      };

      let gasAvail = false;
      let gasProvs = { groq: false, openai: false, gemini: false, ollama: false };
      if (gas) {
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
        } else {
          if (/Action GET tidak dikenal/i.test(gas.error || "")) {
            setGasEndpointNeedsUpdate(true);
          }
        }
      }

      setServerDirectAvailable(srvAvail);
      setGasAiAvailable(gasAvail);
      setApiEndpointMissing(srvMissing);
      setOpenaiInvalidFormat(Boolean(srv?.openaiKeyInvalidFormat));

      const combinedAvail = srvAvail || gasAvail;
      setServerAiAvailable(combinedAvail);

      if (srvAvail && gasAvail) {
        setAiTransport("auto");
      } else if (gasAvail) {
        setAiTransport("gas");
      } else if (srvAvail) {
        setAiTransport("server");
      } else {
        setAiTransport("auto");
      }

      const mergedProvs = {
        groq: (srvAvail && srvProvs.groq) || (gasAvail && gasProvs.groq),
        openai: (srvAvail && srvProvs.openai) || (gasAvail && gasProvs.openai),
        gemini: (srvAvail && srvProvs.gemini) || (gasAvail && gasProvs.gemini),
        ollama: (srvAvail && srvProvs.ollama) || (gasAvail && gasProvs.ollama),
      };
      setAvailableProviders(mergedProvs);

      const activeCount = [
        mergedProvs.groq,
        mergedProvs.openai,
        mergedProvs.gemini,
        mergedProvs.ollama,
      ].filter(Boolean).length;
      if (activeCount > 1) {
        setSelectedProvider("auto");
      } else if (mergedProvs.groq) {
        setSelectedProvider("groq");
      } else if (mergedProvs.openai) {
        setSelectedProvider("openai");
      } else if (mergedProvs.gemini) {
        setSelectedProvider("gemini");
      } else if (mergedProvs.ollama) {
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

      const shouldUseGas =
        Boolean(gasConfig?.webAppUrl) &&
        (aiTransport === "gas" || (aiTransport === "auto" && !serverDirectAvailable && gasAiAvailable));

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
        if (shouldUseGas && gasConfig) {
          resData = await generateTpViaGas(gasConfig, requestPayload, controller.signal);
        } else {
          const resp = await fetch("/api/gemini/generate-tp", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
            signal: controller.signal,
            body: JSON.stringify(requestPayload),
          });

          const rawText = await resp.text();
          const trimmed = rawText.trim();
          if (trimmed.startsWith("<") || !resp.ok) {
            if (gasConfig?.webAppUrl && gasAiAvailable) {
              resData = await generateTpViaGas(gasConfig, requestPayload, controller.signal);
            } else if (trimmed.startsWith("<")) {
              if (resp.redirected) {
                throw new Error("Sesi server preview kedaluwarsa — silakan muat ulang (refresh) halaman.");
              }
              const titleMatch = trimmed.match(/<title[^>]*>([^<]+)<\/title>/i);
              const pageTitle = titleMatch ? ` (${titleMatch[1].trim()})` : "";
              throw new Error(
                resp.ok
                  ? `Server AI tidak tersedia di halaman ini${pageTitle}. Hubungkan lewat Google Apps Script atau jalankan melalui server online.`
                  : `Server AI timeout / gangguan gateway (HTTP ${resp.status}).`,
              );
            } else {
              throw new Error(`HTTP ${resp.status} dari server AI.`);
            }
          } else {
            try {
              resData = JSON.parse(trimmed);
            } catch {
              throw new Error(`Respons server bukan JSON yang valid (HTTP ${resp.status}).`);
            }
          }
        }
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

      setResultBadge(`AI ONLINE (${modelUsed}) • ${cleanMapel} ${cleanKelas}`);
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

  return (
    <div
      id="aiTpGeneratorModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 md:p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden text-xs">
        <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center text-sm">
              ✨
            </span>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">
                Generate AI — CP / ATP &amp; Lingkup Materi Siap RDM
              </h3>
              <p className="text-[11px] text-indigo-200">
                Susun Capaian Pembelajaran, Lingkup Materi &amp; butir TP siap RDM lalu centang yang ingin diterapkan ke kelas{" "}
                <span className="font-bold text-emerald-300">{classId}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                isOnline && serverAiAvailable === true
                  ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
                  : isOnline && serverAiAvailable === null
                    ? "bg-slate-700 text-slate-200 border-slate-500"
                    : "bg-amber-500/20 text-amber-200 border-amber-400/50"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline && serverAiAvailable === true
                    ? "bg-emerald-400"
                    : isOnline && serverAiAvailable === null
                      ? "bg-slate-300 animate-pulse"
                      : "bg-amber-400 animate-pulse"
                }`}
              />
              {isOnline && serverAiAvailable === true
                ? gasAiAvailable && (!serverDirectAvailable || aiTransport === "gas")
                  ? "Apps Script AI Siap"
                  : selectedProvider === "groq"
                    ? "Groq Online Siap"
                    : selectedProvider === "openai"
                      ? "ChatGPT Online Siap"
                      : selectedProvider === "gemini"
                        ? "Gemini Online Siap"
                        : selectedProvider === "ollama"
                          ? "Ollama Siap"
                          : "AI Online Siap"
                : isOnline && serverAiAvailable === null
                  ? "Mengecek AI..."
                  : !isOnline
                    ? "Offline"
                    : "Server AI Mati"}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-300 hover:text-white text-xl font-bold px-2 leading-none"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          <div
            className={`rounded-xl px-3 py-2 border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
              isOnline && serverAiAvailable === true
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : isOnline && serverAiAvailable === null
                  ? "bg-slate-50 border-slate-200 text-slate-700"
                  : "bg-rose-50 border-rose-300 text-rose-950"
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  isOnline && serverAiAvailable === true
                    ? "bg-emerald-500"
                    : isOnline && serverAiAvailable === null
                      ? "bg-slate-400 animate-pulse"
                      : "bg-rose-500"
                }`}
              />
              <span>
                {isOnline && serverAiAvailable === true ? (
                  <>
                    <b>
                      {selectedProvider === "groq"
                        ? "Groq AI Online Siap"
                        : selectedProvider === "openai"
                          ? "ChatGPT (OpenAI) Online Siap"
                          : selectedProvider === "gemini"
                            ? "Gemini AI Online Siap"
                            : selectedProvider === "ollama"
                              ? "Ollama AI Siap"
                              : "AI Online Siap (Otomatis)"}
                    </b>{" "}
                    — Terhubung ke{" "}
                    {gasAiAvailable && (!serverDirectAvailable || aiTransport === "gas")
                      ? "Google Apps Script ("
                      : "server ("}
                    {[
                      availableProviders.groq ? "Groq" : "",
                      availableProviders.openai ? "ChatGPT" : "",
                      availableProviders.gemini ? "Gemini" : "",
                      availableProviders.ollama ? "Ollama" : "",
                    ]
                      .filter(Boolean)
                      .join(" / ") || "AI"}
                    ).
                    {openaiInvalidFormat && (
                      <span className="block text-amber-700 font-semibold mt-0.5">
                        Catatan: API Key ChatGPT di Secrets belum berformat <code>sk-...</code>, sehingga otomatis memakai mesin AI lain yang aktif.
                      </span>
                    )}
                  </>
                ) : isOnline && serverAiAvailable === null ? (
                  <>
                    <b>Memeriksa koneksi server AI &amp; Apps Script...</b>
                  </>
                ) : !isOnline ? (
                  <>
                    <b>Perangkat Offline</b> — Generator AI hanya berjalan secara online (butuh koneksi internet).
                  </>
                ) : (
                  <>
                    <b>Server AI Tidak Aktif</b> —{" "}
                    {gasEndpointNeedsUpdate
                      ? "Apps Script Anda sudah terhubung, tetapi masih versi lama. Salin kode Apps Script terbaru lalu Deploy sebagai Versi Baru dan isi API Key di Properti Skrip."
                      : gasNeedsKey
                        ? "Apps Script sudah siap, tinggal tambahkan GROQ_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY / OLLAMA_BASE_URL di Setelan Proyek -> Properti Skrip pada script.google.com."
                        : apiEndpointMissing
                          ? "Server /api belum aktif di host ini. Anda bisa menghubungkan AI langsung via Google Apps Script (klik tombol di kanan) agar berjalan di mana saja."
                          : openaiInvalidFormat
                            ? "API Key ChatGPT di Secrets belum berformat 'sk-...' dan API Key Groq / Gemini belum terbaca."
                            : "API Key belum terbaca di server. Anda bisa memasangnya di Server atau langsung lewat Google Apps Script."}
                  </>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isOnline && serverDirectAvailable && gasAiAvailable && (
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-emerald-900">Jalur:</span>
                  <select
                    value={aiTransport}
                    onChange={(e) => setAiTransport(e.target.value as "auto" | "server" | "gas")}
                    className="border border-emerald-300 bg-white text-slate-800 font-bold rounded-md px-2 py-0.5 text-[11px] outline-none"
                  >
                    <option value="auto">Otomatis</option>
                    <option value="gas">Apps Script</option>
                    <option value="server">Server (/api)</option>
                  </select>
                </div>
              )}
              {isOnline &&
                [
                  availableProviders.groq,
                  availableProviders.openai,
                  availableProviders.gemini,
                  availableProviders.ollama,
                ].filter(Boolean).length > 1 && (
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-emerald-900">Mesin AI:</span>
                  <select
                    value={selectedProvider}
                    onChange={(e) =>
                      setSelectedProvider(e.target.value as "auto" | "groq" | "openai" | "gemini" | "ollama")
                    }
                    className="border border-emerald-300 bg-white text-slate-800 font-bold rounded-md px-2 py-0.5 text-[11px] outline-none"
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
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] shrink-0 transition"
                >
                  ☁️ Atur via Apps Script
                </button>
              )}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Mata Pelajaran</label>
                <input
                  type="text"
                  value={mapel}
                  onChange={(e) => setMapel(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Kelas / Fase</label>
                <input
                  type="text"
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Semester</label>
                <select
                  value={smt}
                  onChange={(e) => setSmt(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white focus:border-indigo-500 outline-none"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Kurikulum</label>
                <select
                  value={kurikulum}
                  onChange={(e) => {
                    const nextKur = e.target.value;
                    setKurikulum(nextKur);
                    setShowKbc(nextKur.toLowerCase().includes("cinta") || nextKur.toLowerCase().includes("kbc"));
                  }}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white focus:border-indigo-500 outline-none"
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
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">
                  Topik / Materi Pokok di Sekolah Anda (Opsional — satu materi per baris atau pisahkan dengan titik koma)
                </label>
                <span className="text-[10px] text-indigo-600 font-semibold">
                  Jika diisi, AI menjaga materi Anda tanpa menebak materi lain
                </span>
              </div>
              <textarea
                rows={2}
                value={customTopics}
                onChange={(e) => setCustomTopics(e.target.value)}
                placeholder={"Contoh (satu per baris):\nPengukuran dan Besaran\nVektor\nGerak Lurus"}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-white focus:border-indigo-500 outline-none resize-y"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700 text-[11px]">
                  Prompt Perintah AI (Dapat Diedit Bebas)
                </label>
                <span className="text-[10px] text-slate-500">
                  Format otomatis menyesuaikan kolom TP RDM (KKO awal kecil, tanpa titik, maks. 120 kar)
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
                className="w-full min-h-[72px] border border-slate-300 rounded-lg px-3 py-2 text-xs leading-relaxed font-medium bg-white focus:border-indigo-500 outline-none resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Jumlah Butir TP:</label>
                <select
                  value={tpMode}
                  onChange={(e) => setTpMode(e.target.value as "auto" | "manual")}
                  className="border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold bg-white"
                >
                  <option value="auto">Otomatis (Sesuai Kurikulum &amp; Semester)</option>
                  <option value="manual">Manual (Tentukan Sendiri)</option>
                </select>
                {tpMode === "manual" && (
                  <select
                    value={tpCount}
                    onChange={(e) => setTpCount(Number(e.target.value))}
                    className="border border-indigo-300 rounded-lg px-2 py-1 text-xs font-bold bg-indigo-50 text-indigo-900"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <option key={n} value={n}>
                        {n} TP
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="font-semibold text-slate-600">Gaya hasil:</span>
                <label className="inline-flex items-center gap-1 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="aiGenStyle"
                    value="rdm"
                    checked={aiStyle === "rdm"}
                    onChange={() => setAiStyle("rdm")}
                    className="text-indigo-600"
                  />{" "}
                  RDM Ketat (siap kolom RDM)
                </label>
                <label className="inline-flex items-center gap-1 font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="aiGenStyle"
                    value="bebas"
                    checked={aiStyle === "bebas"}
                    onChange={() => setAiStyle("bebas")}
                    className="text-indigo-600"
                  />{" "}
                  Bebas (kalimat utuh)
                </label>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={handleGenerate}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-lg shadow-xs flex items-center gap-1.5 transition"
              >
                <span>✨</span>{" "}
                <span>{hasGenerated ? "Buat Ulang CP / ATP" : "Buat CP / ATP & Lingkup Materi"}</span>
              </button>
            </div>
          </div>

          {isLoading && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-center space-y-1.5">
              <div className="inline-block w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <div className="font-bold text-indigo-900">
                AI sedang menyusun Capaian Pembelajaran (CP), Lingkup Materi, dan ATP siap RDM...
              </div>
              <div className="text-[11px] text-indigo-700">
                Menyesuaikan fase kelas, semester, aturan format RDM, dan kurikulum yang dipilih.
              </div>
            </div>
          )}

          {errorMsg && !isLoading && (
            <div className="bg-rose-50 border border-rose-300 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs">
                <div className="font-extrabold text-rose-900">Gagal Menghasilkan CP / ATP dari Server AI</div>
                <p className="text-rose-800 leading-relaxed">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={handleGenerate}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3.5 py-1.5 rounded-lg text-xs shrink-0 transition"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {hasGenerated && !isLoading && (
            <div className="space-y-3">
              <div className="rounded-xl p-3 space-y-1 border bg-emerald-50/70 border-emerald-200">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
                    Capaian Pembelajaran (CP)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border bg-emerald-100 text-emerald-800 border-emerald-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {resultBadge}
                  </span>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed font-medium">{cpText}</p>
                {dimensiCoverText && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">{dimensiCoverText}</p>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-100 px-3 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-slate-800 text-[11px] uppercase">
                      Pilih Lingkup Materi &amp; Tujuan Pembelajaran (TP)
                    </span>
                    {isKbc && (
                      <label className="ml-2 inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showKbc}
                          onChange={(e) => setShowKbc(e.target.checked)}
                          className="rounded text-rose-600"
                        />{" "}
                        Tampilkan KBC
                      </label>
                    )}
                    <span className="ml-1.5 text-[11px] font-bold text-indigo-700">
                      ({selectedCount} dari {items.length} dipilih)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.map((it) => ({ ...it, checked: true })))}
                      className="font-bold text-indigo-700 hover:underline"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.map((it) => ({ ...it, checked: false })))}
                      className="font-semibold text-slate-600 hover:underline"
                    >
                      Batal Pilih
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 max-h-[260px] overflow-y-auto bg-white">
                  {items.map((item, idx) => {
                    const validation = validateRdmTp(item.tp);
                    return (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 p-2.5 hover:bg-indigo-50/50 cursor-pointer transition"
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
                          className="mt-1 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-emerald-300 font-bold text-[10px]">
                                TP {idx + 1}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-bold text-[10px]">
                                {item.lingkup}
                              </span>
                              {showKbc && item.kbc && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 border border-rose-200 font-bold text-[10px] leading-relaxed inline-block">
                                  ♥ KBC: {formatShortKbcBadge(item.kbc)}
                                </span>
                              )}
                            </div>
                            <span
                              className={`text-[10px] font-bold ${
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
                            className="w-full text-xs text-slate-800 bg-slate-50 focus:bg-white border border-slate-200 focus:border-indigo-400 rounded px-2 py-1.5 outline-none resize-y leading-relaxed"
                          />
                          {aiStyle === "rdm" && item.tp.trim() && (
                            <p className="text-[10px] text-slate-500 leading-snug">
                              <b>Pratinjau di Rapor RDM:</b> “Menunjukkan penguasaan yang baik dalam {item.tp.trim()}.”
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="aiApplyMode"
                      value="replace"
                      checked={applyMode === "replace"}
                      onChange={() => setApplyMode("replace")}
                      className="text-indigo-600"
                    />
                    <span>
                      Ganti isi TP mulai dari <b>TP 1</b>
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="aiApplyMode"
                      value="append"
                      checked={applyMode === "append"}
                      onChange={() => setApplyMode("append")}
                      className="text-indigo-600"
                    />
                    <span>
                      Isi ke slot <b>TP yang masih kosong</b>
                    </span>
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleApply}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-1.5 rounded-lg shadow-xs flex items-center gap-1.5 transition"
                >
                  <span>✔</span> Terapkan TP Terpilih ke Kelas <span>{classId}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
