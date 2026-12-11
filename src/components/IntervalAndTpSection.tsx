import { Copy, Sparkles, Wand2 } from "lucide-react";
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

  const intervals = [
    { code: "SB", label: "Sangat Baik (A)", range: `${bounds.sbMin} – 100`, dotCls: "bg-emerald-600", textCls: "text-emerald-800" },
    { code: "B", label: "Baik (B)", range: `${bounds.bMin} – ${bounds.bMax}`, dotCls: "bg-sky-600", textCls: "text-slate-800" },
    { code: "CB", label: "Cukup Baik (C)", range: `${bounds.cbMin} – ${bounds.cbMax}`, dotCls: "bg-amber-500", textCls: "text-amber-800" },
    { code: "BT", label: "Belum Tuntas (D)", range: `< ${bounds.k}`, dotCls: "bg-rose-600", textCls: "text-rose-700" },
  ];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Interval Ketercapaian */}
      <div className="lg:col-span-4 bg-white rounded-lg border border-slate-200 p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2 className="text-[13px] font-bold text-slate-900">
              Interval Ketercapaian ({classId})
            </h2>
            <span className="text-xs font-num font-bold text-emerald-800">
              KKTP {bounds.k}
            </span>
          </div>
          <div className="divide-y divide-slate-100 text-[13px] mt-1">
            {intervals.map((item) => (
              <div key={item.code} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-1.5 h-4 rounded-xs shrink-0 ${item.dotCls}`} />
                  <span className="font-bold text-slate-900">{item.code}</span>
                  <span className="text-slate-700 truncate">{item.label}</span>
                </div>
                <span className={`font-num font-bold shrink-0 ${item.textCls}`}>{item.range}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-600 pt-2.5 border-t border-slate-200 leading-relaxed">
          Rentang predikat dihitung otomatis berdasarkan nilai KKTP kelas aktif.
        </p>
      </div>

      {/* Deskripsi TP */}
      <div className="lg:col-span-8 bg-white rounded-lg border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div>
            <h2 className="text-[13px] font-bold text-slate-900">
              Deskripsi Tujuan Pembelajaran (TP 1 – {sumatifCount}) <span aria-hidden="true" className="text-slate-300">·</span>{" "}
              <span className="text-emerald-700">Kelas {classId}</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Format otomatis siap salin ke kolom TP / Materi RDM.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.85} />
              <span>Generate AI (CP / ATP)</span>
            </button>
            <button
              type="button"
              onClick={onCopyTpsToOtherClasses}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.75} />
              <span>Salin TP ke Kelas Lain</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">
            Daftar Materi / TP <span className="font-normal text-slate-600">(satu materi per baris, opsional untuk AI)</span>
          </label>
          <textarea
            id="aiGenMateriList"
            rows={3}
            spellCheck={false}
            value={aiMateriListText}
            onChange={(e) => onAiMateriListChange(e.target.value)}
            placeholder={"Contoh:\nPengukuran dan Besaran\nVektor\nGerak Lurus\nHukum Newton"}
            className="w-full min-h-[76px] border border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 rounded-md px-3 py-2 text-[13px] leading-relaxed font-medium text-slate-900 bg-white outline-none resize-y transition-colors"
          />
          <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
            Jika diisi, AI menyusun tiap baris menjadi kalimat TP siap RDM (diawali kata kerja operasional huruf kecil, tanpa titik akhir, maks. 120 karakter).
          </p>
        </div>

        <div id="tpEditorGrid" className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {Array.from({ length: sumatifCount }, (_, idx) => {
            const val = tps[idx] || "";
            const check = validateRdmTp(val);
            const trimmed = val.trim();
            return (
              <div key={idx} className="bg-slate-50/70 border border-slate-200 rounded-md p-2.5 space-y-1.5">
                <div className="flex items-start gap-2">
                  <span className="font-num px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs shrink-0">
                    TP {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    placeholder="contoh: mengidentifikasi besaran dan satuan dalam pengukuran"
                    value={val}
                    onChange={(e) => onUpdateTp(idx, e.target.value)}
                    className="w-full text-[13px] leading-snug text-slate-900 bg-transparent focus:bg-white rounded p-1 outline-none focus:ring-1 focus:ring-emerald-700 resize-y"
                  />
                </div>
                {trimmed && (
                  <div className="flex flex-wrap items-center justify-between gap-1 pl-1">
                    <span
                      className="text-[11px] text-slate-700 truncate max-w-[74%]"
                      title={`Menunjukkan penguasaan yang baik dalam ${trimmed}`}
                    >
                      <strong className="font-semibold text-slate-900">RDM:</strong> “Menunjukkan penguasaan yang baik dalam {trimmed}”
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!check.isValid && (
                        <button
                          type="button"
                          onClick={() => onUpdateTp(idx, normalizeTpText(val))}
                          title={check.warnings.join(" • ")}
                          className="text-[11px] font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded inline-flex items-center gap-1 transition-colors"
                        >
                          <Wand2 className="w-3 h-3" strokeWidth={2} />
                          <span>Rapikan</span>
                        </button>
                      )}
                      <span
                        className={`font-num text-[11px] font-bold ${
                          check.length > 120 ? "text-amber-700" : "text-emerald-800"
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
