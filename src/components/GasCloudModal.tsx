import React, { useEffect, useMemo, useState } from "react";
import {
  buildGoogleAppsScriptCode,
  generateDefaultGasSecret,
  isValidGasWebAppUrl,
  type GasCloudConfig,
} from "../services/gasCloudSync";

interface GasCloudModalProps {
  open: boolean;
  config: GasCloudConfig | null;
  isBusy: boolean;
  onClose: () => void;
  onConnect: (cfg: GasCloudConfig) => Promise<void>;
  onUploadNow: () => Promise<void>;
  onDownloadNow: () => Promise<void>;
  onUpdateAutoSync: (autoSync: boolean) => void;
  onDisconnect: () => void;
  onSwitchToFirebase?: () => void;
  onToast: (msg: string) => void;
}

export const GasCloudModal: React.FC<GasCloudModalProps> = ({
  open,
  config,
  isBusy,
  onClose,
  onConnect,
  onUploadNow,
  onDownloadNow,
  onUpdateAutoSync,
  onDisconnect,
  onSwitchToFirebase,
  onToast,
}) => {
  const [urlInput, setUrlInput] = useState("");
  const [secretInput, setSecretInput] = useState("");
  const [autoSyncInput, setAutoSyncInput] = useState(true);
  const [showCodePreview, setShowCodePreview] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUrlInput(config?.webAppUrl || "");
    setSecretInput(config?.secretKey || generateDefaultGasSecret());
    setAutoSyncInput(config ? config.autoSync : true);
  }, [open, config]);

  const generatedScript = useMemo(
    () => buildGoogleAppsScriptCode(secretInput.trim()),
    [secretInput],
  );

  if (!open) return null;

  const isConnected = Boolean(config?.webAppUrl);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(generatedScript);
      onToast("Kode Google Apps Script berhasil disalin!");
    } catch {
      setShowCodePreview(true);
      onToast("Silakan salin kode dari kotak pratinjau di bawah.");
    }
  };

  const handleSubmitConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = urlInput.trim();
    if (!isValidGasWebAppUrl(cleanedUrl)) {
      onToast(
        "URL tidak valid. Pastikan memakai URL Web App dari Google Apps Script yang berakhiran /exec.",
      );
      return;
    }
    await onConnect({
      webAppUrl: cleanedUrl,
      secretKey: secretInput.trim(),
      autoSync: autoSyncInput,
      lastSyncedAt: config?.lastSyncedAt,
    });
  };

  const formattedLastSync = config?.lastSyncedAt
    ? new Date(config.lastSyncedAt).toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 md:p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col text-xs overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <span>☁️</span> Cloud Backup &amp; Mesin AI — Google Apps Script
            </h3>
            <p className="text-[11px] text-emerald-300 font-medium mt-0.5">
              Simpan data ke Google Drive sekaligus jalankan Generator AI CP/ATP via Apps Script — jalan di Vercel, localhost, maupun HTML offline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white text-xl font-bold px-2 leading-none"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-4 md:p-5 overflow-y-auto space-y-4">
          {isConnected && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="font-extrabold text-emerald-900 text-xs">
                    Google Apps Script Terhubung
                  </span>
                </div>
                {formattedLastSync && (
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    Terakhir sinkron: {formattedLastSync}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-800">
                File cadangan disimpan otomatis di Google Drive Anda pada folder{" "}
                <strong>RDM Nilai Cloud Backup / rdm_nilai_cloud.json</strong>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onUploadNow}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold transition"
                >
                  {isBusy ? "Memproses..." : "⬆️ Simpan ke Drive Sekarang"}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onDownloadNow}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold transition"
                >
                  ⬇️ Muat Data dari Drive
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onDisconnect}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition ml-auto"
                >
                  🔌 Putuskan Koneksi
                </button>
              </div>
            </div>
          )}

          {/* Langkah 1: Kode Script */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-extrabold text-slate-900 text-xs">
                Langkah 1: Pasang Skrip di Google Apps Script (Sekali Saja)
              </h4>
              <a
                href="https://script.google.com/home"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-bold text-blue-700 hover:text-blue-800 underline"
              >
                Buka script.google.com ↗
              </a>
            </div>

            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-700 leading-relaxed">
              <li>
                Buka <strong>script.google.com</strong> lalu klik <strong>Proyek Baru (New Project)</strong>.
              </li>
              <li>
                Hapus isi bawaan, salin &amp; tempel kode di bawah, lalu tekan <strong>Simpan (Ctrl+S)</strong>.
              </li>
              <li>
                <strong>(Opsional untuk Generator AI):</strong> Di <code>script.google.com</code>, buka{" "}
                <strong>Setelan Proyek (ikon ⚙️)</strong> → <strong>Properti Skrip (Script Properties)</strong>, lalu
                tambahkan salah satu kredensial AI Anda: <code>GROQ_API_KEY</code>, <code>OPENAI_API_KEY</code>,{" "}
                <code>GEMINI_API_KEY</code>, atau untuk Ollama tambahkan <code>OLLAMA_BASE_URL</code> (beserta{" "}
                <code>OLLAMA_MODEL</code>, mis. <code>llama3.1</code>).
              </li>
              <li>
                Klik <strong>Terapkan (Deploy)</strong> → <strong>Deployment baru</strong> (atau{" "}
                <strong>Kelola Deployment → Edit → Versi Baru</strong> jika memperbarui skrip lama) → pilih{" "}
                <strong>Aplikasi Web (Web app)</strong>.
              </li>
              <li>
                Pilih <strong>Jalankan sebagai: Saya (Me)</strong> dan{" "}
                <strong>Yang memiliki akses: Siapa saja (Anyone)</strong> → klik <strong>Terapkan</strong>, beri izin
                akses Google Drive &amp; permintaan eksternal, lalu salin <strong>URL Aplikasi Web</strong>.
              </li>
            </ol>

            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 leading-relaxed space-y-1">
              <p>
                <strong>💡 Jika muncul peringatan &ldquo;Google hasn&apos;t verified this app&rdquo;:</strong> Itu{" "}
                <strong>normal &amp; aman</strong> karena skrip tersebut Anda buat sendiri di akun Google Anda. Klik{" "}
                <strong>Advanced (Lanjutan)</strong> → <strong>Go to ... (unsafe)</strong> →{" "}
                <strong>Allow / Continue (Izinkan)</strong>.
              </p>
              <p>
                <strong>🔑 Jika memperbarui skrip lama untuk fitur AI:</strong> Di editor <code>script.google.com</code>,
                pilih fungsi <code>otorisasiIzinSekarang</code> lalu klik <strong>Jalankan (Run)</strong> sekali agar
                izin koneksi eksternal (<code>UrlFetchApp</code>) disetujui, baru deploy <strong>Versi Baru</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end pt-1">
              <div className="sm:col-span-5">
                <label className="block font-bold text-slate-700 mb-1">
                  Kunci Rahasia (Keamanan Akses)
                </label>
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={secretInput}
                    onChange={(e) => setSecretInput(e.target.value)}
                    placeholder="Contoh: RDM-Rahasia123"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono text-[11px] bg-white outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {!isConnected && (
                    <button
                      type="button"
                      onClick={() => setSecretInput(generateDefaultGasSecret())}
                      title="Acak ulang kunci rahasia"
                      className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-bold text-slate-600"
                    >
                      🔄
                    </button>
                  )}
                </div>
              </div>
              <div className="sm:col-span-7 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold transition"
                >
                  📋 Salin Kode Apps Script
                </button>
                <button
                  type="button"
                  onClick={() => setShowCodePreview((v) => !v)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold transition"
                >
                  {showCodePreview ? "Sembunyikan Kode" : "Lihat Kode"}
                </button>
              </div>
            </div>

            {showCodePreview && (
              <textarea
                readOnly
                rows={10}
                value={generatedScript}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full border border-slate-300 rounded-lg p-2.5 font-mono text-[10px] bg-slate-900 text-emerald-300 leading-relaxed"
              />
            )}
          </div>

          {/* Langkah 2: Tempel URL Web App */}
          <form
            onSubmit={handleSubmitConnect}
            className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-3"
          >
            <h4 className="font-extrabold text-slate-900 text-xs">
              Langkah 2: Tempel URL Aplikasi Web (Web App URL)
            </h4>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                URL Web App Google Apps Script
              </label>
              <input
                type="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono text-[11px] bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSyncInput}
                onChange={(e) => {
                  setAutoSyncInput(e.target.checked);
                  if (isConnected) {
                    onUpdateAutoSync(e.target.checked);
                  }
                }}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Sinkronkan otomatis ke Google Drive setiap kali nilai atau data diubah
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {onSwitchToFirebase ? (
                <button
                  type="button"
                  onClick={onSwitchToFirebase}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline font-semibold"
                >
                  Atau gunakan Login Google (Firebase)
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold shadow-sm transition"
                >
                  {isBusy
                    ? "Menghubungkan..."
                    : isConnected
                      ? "Simpan & Uji Koneksi"
                      : "🔗 Hubungkan & Sinkronkan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
