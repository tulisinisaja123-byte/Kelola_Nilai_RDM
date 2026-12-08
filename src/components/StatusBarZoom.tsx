import React from "react";
import { useOnlineStatus } from "../hooks/usePWA";

interface StatusBarZoomProps {
  selectionSummary: string;
  zoom: number;
  onSetZoom: (val: number) => void;
  isSignedIn?: boolean;
  cloudSyncState?: "idle" | "syncing" | "synced" | "offline" | "error";
  cloudProviderLabel?: string;
}

export const StatusBarZoom: React.FC<StatusBarZoomProps> = ({
  selectionSummary,
  zoom,
  onSetZoom,
  isSignedIn = false,
  cloudSyncState = "idle",
  cloudProviderLabel = "Cloud",
}) => {
  const isOnline = useOnlineStatus();

  const cloudLabel = !isSignedIn
    ? "Mode Lokal (Belum Terhubung Cloud)"
    : !isOnline || cloudSyncState === "offline"
      ? `Antre Sinkron ${cloudProviderLabel} (Offline)`
      : cloudSyncState === "syncing"
        ? `Menyinkronkan ${cloudProviderLabel}...`
        : cloudSyncState === "error"
          ? `Gagal Sinkron ${cloudProviderLabel}`
          : `${cloudProviderLabel} Tersinkron`;

  return (
    <div
      id="excelStatusBar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-slate-100 border-t border-slate-300 px-3 md:px-4 py-1 flex items-center justify-between text-[11px] text-slate-600 select-none no-print"
    >
      <div className="flex items-center gap-2 truncate">
        <span
          className={`inline-flex items-center gap-1.5 font-semibold px-2 py-0.5 rounded border ${
            isOnline
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-amber-50 text-amber-800 border-amber-300"
          }`}
          title={
            isOnline
              ? "Terhubung ke internet — seluruh fitur AI Online & sinkronisasi siap"
              : "Perangkat sedang offline — Aplikasi tetap berjalan penuh & data tersimpan lokal di browser"
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`}
          />
          {isOnline ? "Online" : "Mode Offline"}
        </span>
        <span
          className={`hidden sm:inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded border ${
            isSignedIn && isOnline && cloudSyncState !== "error"
              ? "bg-sky-50 text-sky-800 border-sky-200"
              : "bg-slate-200/70 text-slate-700 border-slate-300"
          }`}
        >
          {cloudLabel}
        </span>
        <span className="hidden md:inline text-slate-500 border-l border-slate-300 pl-2.5">
          © 2026 <strong className="text-slate-700">ip.id</strong> — Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang
        </span>
        {selectionSummary && (
          <span id="excelSelectionSummary" className="hidden sm:inline text-slate-500">
            {selectionSummary}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0" title="Perbesar / Perkecil Tampilan (Seperti Excel)">
        <button
          type="button"
          onClick={() => onSetZoom(zoom - 10)}
          className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-bold text-sm leading-none transition"
          title="Perkecil (-10%)"
        >
          −
        </button>
        <input
          id="excelZoomRange"
          type="range"
          min={60}
          max={160}
          step={5}
          value={zoom}
          onChange={(e) => onSetZoom(Number(e.target.value))}
          className="excel-zoom-slider"
        />
        <button
          type="button"
          onClick={() => onSetZoom(zoom + 10)}
          className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-bold text-sm leading-none transition"
          title="Perbesar (+10%)"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => onSetZoom(100)}
          id="excelZoomPercentLabel"
          className="min-w-[40px] text-right font-semibold text-slate-700 hover:text-blue-700 transition"
          title="Klik untuk reset ke 100%"
        >
          {zoom}%
        </button>
      </div>
    </div>
  );
};
