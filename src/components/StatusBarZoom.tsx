import { Cloud, Minus, Plus, Wifi, WifiOff } from "lucide-react";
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
    ? "Mode Lokal"
    : !isOnline || cloudSyncState === "offline"
      ? `Antre Sinkron ${cloudProviderLabel}`
      : cloudSyncState === "syncing"
        ? `Menyinkronkan ${cloudProviderLabel}...`
        : cloudSyncState === "error"
          ? `Gagal Sinkron ${cloudProviderLabel}`
          : `${cloudProviderLabel} Tersinkron`;

  return (
    <div
      id="excelStatusBar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-3 md:px-4 py-1.5 flex items-center justify-between text-xs text-slate-700 select-none no-print"
    >
      <div className="flex items-center gap-2.5 truncate">
        <span
          className={`inline-flex items-center gap-1.5 font-semibold ${
            isOnline ? "text-emerald-800" : "text-amber-800"
          }`}
          title={
            isOnline
              ? "Terhubung ke internet — seluruh fitur AI Online & sinkronisasi siap"
              : "Perangkat sedang offline — Aplikasi tetap berjalan penuh & data tersimpan lokal di browser"
          }
        >
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-700 shrink-0" strokeWidth={2} />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" strokeWidth={2} />
          )}
          <span>{isOnline ? "Online" : "Offline"}</span>
        </span>

        <span aria-hidden="true" className="hidden sm:inline text-slate-300">·</span>

        <span
          className={`hidden sm:inline-flex items-center gap-1.5 font-medium ${
            isSignedIn && isOnline && cloudSyncState !== "error" ? "text-slate-800" : "text-slate-600"
          }`}
        >
          <Cloud className="w-3.5 h-3.5 text-slate-500 shrink-0" strokeWidth={1.85} />
          <span>{cloudLabel}</span>
        </span>

        <span aria-hidden="true" className="hidden md:inline text-slate-300">·</span>

        <span className="hidden md:inline text-slate-600">
          © 2026 <strong className="font-semibold text-slate-800">ip.id</strong>
        </span>

        {selectionSummary && (
          <>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">·</span>
            <span id="excelSelectionSummary" className="hidden sm:inline font-num text-emerald-800 font-semibold">
              {selectionSummary}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0" title="Perbesar / Perkecil Tampilan">
        <button
          type="button"
          onClick={() => onSetZoom(zoom - 10)}
          className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-100 active:bg-slate-200 text-slate-700 transition-colors"
          title="Perkecil (-10%)"
          aria-label="Perkecil zoom"
        >
          <Minus className="w-3 h-3" strokeWidth={2} />
        </button>
        <input
          id="excelZoomRange"
          type="range"
          min={30}
          max={160}
          step={5}
          value={zoom}
          onChange={(e) => onSetZoom(Number(e.target.value))}
          className="excel-zoom-slider"
        />
        <button
          type="button"
          onClick={() => onSetZoom(zoom + 10)}
          className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-100 active:bg-slate-200 text-slate-700 transition-colors"
          title="Perbesar (+10%)"
          aria-label="Perbesar zoom"
        >
          <Plus className="w-3 h-3" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => onSetZoom(100)}
          id="excelZoomPercentLabel"
          className="min-w-[40px] text-right font-num font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
          title="Klik untuk reset ke 100%"
        >
          {zoom}%
        </button>
      </div>
    </div>
  );
};
