import React from "react";
import type { ClassSetting } from "../types/rdm";
import { normalizeTpText, validateRdmTp } from "../utils/aiHelpers";
import { getIntervalBounds } from "../utils/calculations";

interface IntervalAndTpSectionProps {
  classId: string;
  classSettings: ClassSetting;
  aiMateriListText: string;
  onAiMateriListChange: (val: string) => void;
  onOpenAiGenerator: () => void;
  onCopyTpsToOtherClasses: () => void;
  onUpdateTp: (idx: number, val: string) => void;
}

export const IntervalAndTpSection: React.FC<IntervalAndTpSectionProps> = ({
  classId,
  classSettings,
  aiMateriListText,
  onAiMateriListChange,
  onOpenAiGenerator,
  onCopyTpsToOtherClasses,
  onUpdateTp,
}) => {
  const kktp = Number(classSettings.kktp) || 73;
  const bounds = getIntervalBounds(kktp);
  const tps = classSettings.tps || [];
  const sumatifCount = Math.max(1, tps.length);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 space-y-2.5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Interval Ketercapaian (<span>{classId}</span>)
          </h2>
          <span className="text-[11px] font-bold text-blue-700">
            KKTP: <span>{bounds.k}</span>
          </span>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
            <span className="font-bold text-emerald-900">SB (Sangat Baik / A)</span>
            <span className="font-extrabold text-emerald-800">{bounds.sbMin} – 100</span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200">
            <span className="font-bold text-sky-900">B (Baik / B)</span>
            <span className="font-extrabold text-sky-800">
              {bounds.bMin} – {bounds.bMax}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200">
            <span className="font-bold text-amber-900">CB (Cukup Baik / C)</span>
            <span className="font-extrabold text-amber-800">
              {bounds.cbMin} – {bounds.cbMax}
            </span>
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200">
            <span className="font-bold text-rose-900">BT (Belum Tuntas / D)</span>
            <span className="font-extrabold text-rose-800">&lt; {bounds.k}</span>
          </div>
        </div>
      </div>

      <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Deskripsi Tujuan Pembelajaran (TP 1 – <span>{sumatifCount}</span>) — Khusus Kelas{" "}
              <span className="text-blue-700">{classId}</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Format otomatis siap salin ke kolom TP / Materi RDM (Rapor Digital Madrasah).
            </p>
          </div>

          <div className="w-full">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Daftar Materi / TP yang kamu mau{" "}
              <span className="font-semibold text-emerald-700">(cara paling mudah &amp; paling akurat — isi ini saja)</span>
            </label>
            <textarea
              id="aiGenMateriList"
              rows={4}
              spellCheck={false}
              value={aiMateriListText}
              onChange={(e) => onAiMateriListChange(e.target.value)}
              placeholder={"Contoh (satu materi per baris):\nPengukuran dan Besaran\nVektor\nGerak Lurus\nHukum Newton\nEnergi Terbarukan"}
              className="w-full min-h-[84px] border border-emerald-300 rounded-lg px-3 py-2 text-xs leading-relaxed font-medium bg-emerald-50/40 focus:border-emerald-500 outline-none resize-y"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Jika diisi, AI <b>tidak akan mengubah atau mengganti daftar materimu</b> — AI menyusun tiap baris menjadi TP siap RDM (KKO huruf awal kecil, tanpa titik akhir, maks. 120 karakter) dan memetakan KBC-nya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="text-[11px] font-bold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 px-3 py-1 rounded-lg shadow-xs flex items-center gap-1 transition"
            >
              <span>✨</span> Generate AI (CP / ATP)
            </button>
            <button
              type="button"
              onClick={onCopyTpsToOtherClasses}
              className="text-[11px] font-bold text-slate-700 hover:text-blue-700 bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 px-2.5 py-1 rounded-lg transition"
            >
              Salin TP ke Kelas Lain...
            </button>
          </div>
        </div>

        <div id="tpEditorGrid" className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {Array.from({ length: sumatifCount }, (_, idx) => {
            const val = tps[idx] || "";
            const check = validateRdmTp(val);
            const trimmed = val.trim();
            return (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
                <div className="flex items-start gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-emerald-300 font-bold text-[11px] shrink-0">
                    TP {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    placeholder={`contoh: mengidentifikasi besaran dan satuan dalam pengukuran`}
                    value={val}
                    onChange={(e) => onUpdateTp(idx, e.target.value)}
                    className="w-full text-xs text-slate-700 bg-transparent focus:bg-white rounded p-1 outline-none focus:ring-2 focus:ring-blue-500 resize-y"
                  />
                </div>
                {trimmed && (
                  <div className="flex flex-wrap items-center justify-between gap-1 pl-1">
                    <span className="text-[10px] text-slate-500 truncate max-w-[78%]" title={`Menunjukkan penguasaan yang baik dalam ${trimmed}`}>
                      <b className="text-slate-600">RDM:</b> “Menunjukkan penguasaan yang baik dalam {trimmed}”
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!check.isValid && (
                        <button
                          type="button"
                          onClick={() => onUpdateTp(idx, normalizeTpText(val))}
                          title={check.warnings.join(" • ")}
                          className="text-[10px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-1.5 py-0.5 rounded transition"
                        >
                          Rapikan RDM
                        </button>
                      )}
                      <span
                        className={`text-[10px] font-bold ${
                          check.length > 120 ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {check.length}/120
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
