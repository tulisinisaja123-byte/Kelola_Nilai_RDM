import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileEdit,
  FileSpreadsheet,
  FileText,
  FolderUp,
  GraduationCap,
  History,
  Info,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import type {
  ClassRef,
  ClassSetting,
  ColumnKatrolConfig,
  ComputedStudentRow,
  CustomDialogOptions,
  KatrolMode,
  RdmAppState,
  Student,
  StudentPromotionConfig,
  SubjectData,
} from "../types/rdm";
import { getDefaultTitimangsa, suggestNextLevelClass } from "../utils/calculations";
import {
  buildPrintableHtmlDocument,
  extractBodyInnerHtml,
  fillRdmTemplate,
  printHtmlDocumentSafely,
} from "../utils/exportHelpers";

const inputCls =
  "w-full border border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 rounded-md px-3 py-2 text-[13px] font-medium bg-white text-slate-900 outline-none transition-colors";

/* ==================== MODAL KATROL PER KOLOM ==================== */
interface ColKatrolModalProps {
  open: boolean;
  colKey: string | null;
  classId: string;
  classSettings: ClassSetting;
  onClose: () => void;
  onSave: (colKey: string, cfg: ColumnKatrolConfig | null) => void;
}

export const ColKatrolModal: React.FC<ColKatrolModalProps> = ({
  open,
  colKey,
  classId,
  classSettings,
  onClose,
  onSave,
}) => {
  const [mode, setMode] = useState<KatrolMode>("none");
  const [minVal, setMinVal] = useState<number>(73);
  const [maxVal, setMaxVal] = useState<number>(95);
  const [boostVal, setBoostVal] = useState<number>(5);

  useEffect(() => {
    if (!open || !colKey) return;
    const existing = classSettings.colKatrol?.[colKey];
    setMode(existing?.mode || "none");
    setMinVal(existing?.min ?? (existing?.mode === "linear" ? 75 : classSettings.kktp));
    setMaxVal(existing?.max ?? 95);
    setBoostVal(existing?.boost ?? 5);
  }, [open, colKey, classSettings]);

  if (!open || !colKey) return null;

  const label = colKey === "sas" ? "SAS" : `SUM ${Number(colKey.split("_")[1]) + 1}`;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Katrol Kolom {label}
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Berlaku khusus kelas {classId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Metode Katrol Kolom
            </label>
            <select
              value={mode}
              onChange={(e) => {
                const next = e.target.value as KatrolMode;
                setMode(next);
                if (next === "floor" && !classSettings.colKatrol?.[colKey]) {
                  setMinVal(classSettings.kktp);
                } else if (next === "linear" && !classSettings.colKatrol?.[colKey]) {
                  setMinVal(75);
                  setMaxVal(95);
                }
              }}
              className={`${inputCls} font-semibold`}
            >
              <option value="none">Murni (Tanpa Katrol Kolom)</option>
              <option value="floor">Angkat Nilai &lt; KKTP ke Batas Minimal</option>
              <option value="linear">Katrol Proporsional (Rentang Min – Max)</option>
              <option value="boost">Tambah Poin Tetap (+Poin)</option>
            </select>
          </div>

          <div className="space-y-2.5">
            {mode === "floor" && (
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Batas Minimal Nilai (Default KKTP:{" "}
                  <span className="font-num">{classSettings.kktp}</span>)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={minVal}
                  onChange={(e) => setMinVal(Number(e.target.value))}
                  className={`${inputCls} font-num font-bold`}
                />
              </div>
            )}
            {mode === "linear" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Target Minimal
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={minVal}
                    onChange={(e) => setMinVal(Number(e.target.value))}
                    className={`${inputCls} font-num font-bold`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Target Maksimal
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={maxVal}
                    onChange={(e) => setMaxVal(Number(e.target.value))}
                    className={`${inputCls} font-num font-bold`}
                  />
                </div>
              </div>
            )}
            {mode === "boost" && (
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Tambah Poin (+)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={boostVal}
                  onChange={(e) => setBoostVal(Number(e.target.value))}
                  className={`${inputCls} font-num font-bold`}
                />
              </div>
            )}
            {mode === "none" && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                Kolom menggunakan nilai asli siswa tanpa penyesuaian katrol.
              </p>
            )}
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSave(colKey, null);
              onClose();
            }}
            className="px-3 py-1.5 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.85} />
            <span>Reset Kolom</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                if (mode === "none") {
                  onSave(colKey, null);
                } else {
                  onSave(colKey, { mode, min: minVal, max: maxVal, boost: boostVal });
                }
                onClose();
              }}
              className="px-4 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
            >
              Terapkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL SIMULASI DISTRIBUSI ==================== */
interface DistributionModalProps {
  open: boolean;
  classId: string;
  kktp: number;
  rows: ComputedStudentRow[];
  onClose: () => void;
}

export const DistributionModal: React.FC<DistributionModalProps> = ({
  open,
  classId,
  kktp,
  rows,
  onClose,
}) => {
  if (!open) return null;

  const validNas = rows.map((r) => r.naRdm).filter((v): v is number => v !== null);
  const total = rows.length;
  const tuntas = validNas.filter((v) => v >= Number(kktp)).length;
  const belum = validNas.length - tuntas;

  const countSB = rows.filter((r) => r.predInfo.label === "SB").length;
  const countB = rows.filter((r) => r.predInfo.label === "B").length;
  const countCB = rows.filter((r) => r.predInfo.label === "CB").length;
  const countBT = rows.filter((r) => r.predInfo.label === "BT").length;

  const minVal = validNas.length ? Math.min(...validNas) : "-";
  const maxVal = validNas.length ? Math.max(...validNas) : "-";
  const avgVal = validNas.length
    ? (validNas.reduce((a, b) => a + b, 0) / validNas.length).toFixed(2)
    : "-";

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Statistik &amp; Distribusi Kelas {classId}
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Ketuntasan KKTP dan sebaran predikat RDM kelas aktif
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          {/* Hairline 3-col KPI strip */}
          <div className="grid grid-cols-3 border border-slate-200 rounded-lg divide-x divide-slate-200 bg-white">
            <div className="p-3 text-center">
              <div className="text-xs font-semibold text-slate-600">Rata-Rata NA</div>
              <div className="text-xl font-bold font-num text-slate-900 mt-1">{avgVal}</div>
            </div>
            <div className="p-3 text-center">
              <div className="text-xs font-semibold text-emerald-800">Tertinggi</div>
              <div className="text-xl font-bold font-num text-emerald-700 mt-1">{maxVal}</div>
            </div>
            <div className="p-3 text-center">
              <div className="text-xs font-semibold text-amber-800">Terendah</div>
              <div className="text-xl font-bold font-num text-amber-700 mt-1">{minVal}</div>
            </div>
          </div>

          {/* Ketuntasan KKTP row */}
          <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900">
                Ketuntasan KKTP (<span className="font-num">{kktp}</span>)
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Total <span className="font-num font-semibold text-slate-800">{total}</span> siswa
                di kelas {classId}
              </div>
            </div>
            <div className="text-xs font-bold font-num flex items-center gap-2">
              <span className="text-emerald-700">{tuntas} Tuntas</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-rose-700">{belum} Belum</span>
            </div>
          </div>

          {/* 4-col Predikat strip */}
          <div>
            <div className="text-xs font-semibold text-slate-700 mb-1.5">Sebaran Predikat RDM</div>
            <div className="grid grid-cols-4 border border-slate-200 rounded-lg divide-x divide-slate-200 bg-white text-center">
              <div className="py-2.5 px-2 border-t-2 border-t-emerald-600">
                <div className="text-xs font-bold text-emerald-800">SB</div>
                <div className="text-base font-bold font-num text-slate-900 mt-0.5">{countSB}</div>
              </div>
              <div className="py-2.5 px-2 border-t-2 border-t-sky-600">
                <div className="text-xs font-bold text-sky-800">B</div>
                <div className="text-base font-bold font-num text-slate-900 mt-0.5">{countB}</div>
              </div>
              <div className="py-2.5 px-2 border-t-2 border-t-amber-500">
                <div className="text-xs font-bold text-amber-800">CB</div>
                <div className="text-base font-bold font-num text-slate-900 mt-0.5">{countCB}</div>
              </div>
              <div className="py-2.5 px-2 border-t-2 border-t-rose-600">
                <div className="text-xs font-bold text-rose-800">BT</div>
                <div className="text-base font-bold font-num text-slate-900 mt-0.5">{countBT}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL KELOLA SISWA ==================== */
interface StudentsModalProps {
  open: boolean;
  classId: string;
  students: Student[];
  availableClasses: ClassRef[];
  onClose: () => void;
  onSave: (names: string[]) => void;
  onMoveStudents: (studentIds: string[], targetClassId: string, carryScores: boolean) => void;
  onToast: (msg: string) => void;
}

export const StudentsModal: React.FC<StudentsModalProps> = ({
  open,
  classId,
  students,
  availableClasses,
  onClose,
  onSave,
  onMoveStudents,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<"edit" | "move">("edit");
  const [text, setText] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetClassId, setTargetClassId] = useState("");
  const [newClassName, setNewClassName] = useState("");
  const [carryScores, setCarryScores] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const otherClasses = availableClasses.filter((c) => c.id !== classId);

  useEffect(() => {
    if (open) {
      setText(students.map((s) => s.name).join("\n"));
      setSelectedIds([]);
      setSearchQuery("");
      setNewClassName("");
      setActiveTab("edit");
      const firstOther = availableClasses.find((c) => c.id !== classId);
      setTargetClassId(firstOther ? firstOther.id : "__NEW__");
      setCarryScores(true);
    }
  }, [open, students, classId, availableClasses]);

  if (!open) return null;

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const handleConfirmMove = () => {
    if (selectedIds.length === 0) {
      onToast("Pilih minimal 1 siswa yang akan dipindahkan.");
      return;
    }
    const resolvedTarget =
      targetClassId === "__NEW__" ? newClassName.trim().toUpperCase() : targetClassId;
    if (!resolvedTarget) {
      onToast("Masukkan nama kelas tujuan terlebih dahulu.");
      return;
    }
    if (resolvedTarget === classId) {
      onToast("Kelas tujuan harus berbeda dengan kelas asal.");
      return;
    }
    onMoveStudents(selectedIds, resolvedTarget, carryScores);
    setSelectedIds([]);
    setNewClassName("");
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden text-[13px]">
        <div className="px-4 sm:px-5 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 shrink-0 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Kelola Siswa Kelas {classId} (
                <span className="font-num">{students.length}</span> siswa)
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Ubah daftar nama atau pindahkan siswa ke kelas lain di sekolah ini
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Underline Tabs */}
        <div className="px-4 sm:px-5 border-b border-slate-200 flex items-center gap-1 bg-slate-50/70 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors ${
              activeTab === "edit"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" strokeWidth={1.85} />
            <span>Edit Daftar Nama (Teks)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("move")}
            className={`px-3 py-2.5 text-xs font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors ${
              activeTab === "move"
                ? "border-emerald-700 text-emerald-800"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" strokeWidth={1.85} />
            <span>Pindah Kelas Siswa</span>
          </button>
        </div>

        {activeTab === "edit" ? (
          <>
            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
              <textarea
                rows={11}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Satu nama siswa per baris..."
                className="w-full border border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 rounded-md p-3 text-[13px] leading-relaxed font-semibold uppercase text-slate-900 bg-white outline-none transition-colors"
              />
              <div className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 leading-relaxed">
                <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" strokeWidth={1.85} />
                <span>
                  Untuk <strong>kenaikan tingkat massal</strong> saat ganti tahun ajaran (misal X → XI → XII), buka menu{" "}
                  <strong>Arsip Smt → Buat Semester / Tahun Ajaran Baru</strong>.
                </span>
              </div>
            </div>
            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const lines = text
                    .split(/\r?\n/)
                    .map((l) => l.trim().toUpperCase())
                    .filter(Boolean);
                  onSave(lines);
                  onClose();
                }}
                className="px-4 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
              >
                Simpan Daftar Siswa
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
              {students.length === 0 ? (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-center text-xs text-slate-600">
                  Belum ada siswa di kelas {classId} untuk dipindahkan.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-slate-200 bg-slate-50/70 rounded-lg p-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-800 mb-1">
                        Pindahkan Siswa Terpilih ke Kelas:
                      </label>
                      <select
                        value={targetClassId}
                        onChange={(e) => setTargetClassId(e.target.value)}
                        className={`${inputCls} font-semibold`}
                      >
                        {otherClasses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                        <option value="__NEW__">+ Buat Kelas Baru...</option>
                      </select>
                    </div>
                    {targetClassId === "__NEW__" ? (
                      <div>
                        <label className="block text-xs font-semibold text-slate-800 mb-1">
                          Nama Kelas Baru
                        </label>
                        <input
                          type="text"
                          value={newClassName}
                          onChange={(e) => setNewClassName(e.target.value)}
                          placeholder="Contoh: XI-3"
                          className={`${inputCls} font-bold uppercase`}
                        />
                      </div>
                    ) : (
                      <div className="flex items-end pb-1.5">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={carryScores}
                            onChange={(e) => setCarryScores(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
                          />
                          <span className="text-xs font-medium text-slate-800">
                            Bawa serta nilai yang sudah terisi
                          </span>
                        </label>
                      </div>
                    )}
                  </div>

                  {targetClassId === "__NEW__" && (
                    <label className="flex items-center gap-2 cursor-pointer select-none px-1">
                      <input
                        type="checkbox"
                        checked={carryScores}
                        onChange={(e) => setCarryScores(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
                      />
                      <span className="text-xs font-medium text-slate-800">
                        Bawa serta nilai yang sudah terisi ke kelas baru
                      </span>
                    </label>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama siswa..."
                      className="flex-1 min-w-[180px] border border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 rounded-md px-3 py-1.5 text-[13px] text-slate-900 bg-white outline-none"
                    />
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedIds(filteredStudents.map((s) => s.id))}
                        className="font-semibold text-emerald-700 hover:underline"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="font-medium text-slate-700 hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg bg-white max-h-56 overflow-y-auto divide-y divide-slate-200">
                    {filteredStudents.map((st, idx) => {
                      const checked = selectedIds.includes(st.id);
                      return (
                        <label
                          key={st.id}
                          className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer select-none transition-colors ${
                            checked ? "bg-emerald-50/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedIds((prev) =>
                                  prev.includes(st.id) ? prev : [...prev, st.id],
                                );
                              } else {
                                setSelectedIds((prev) => prev.filter((id) => id !== st.id));
                              }
                            }}
                            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                          />
                          <span className="text-xs font-num font-semibold text-slate-500 w-6">
                            {idx + 1}.
                          </span>
                          <span className="font-semibold text-slate-900 flex-1 text-[13px]">
                            {st.name}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-700">
                <span className="font-num">{selectedIds.length}</span> siswa dipilih
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleConfirmMove}
                  className="px-4 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors"
                >
                  Pindahkan {selectedIds.length > 0 ? `(${selectedIds.length})` : ""} ke{" "}
                  {targetClassId === "__NEW__"
                    ? newClassName.trim().toUpperCase() || "Kelas Baru"
                    : targetClassId}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ==================== MODAL DIALOG KUSTOM ==================== */
interface CustomDialogModalProps {
  dialog: CustomDialogOptions | null;
  onResolve: (val: boolean | string | string[] | null) => void;
}

export const CustomDialogModal: React.FC<CustomDialogModalProps> = ({ dialog, onResolve }) => {
  const [inputValue, setInputValue] = useState("");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!dialog) return;
    setInputValue(dialog.defaultValue || "");
    if (Array.isArray(dialog.classOptions)) {
      setCheckedIds(dialog.classOptions.filter((o) => o.checked).map((o) => o.id));
    } else {
      setCheckedIds([]);
    }
  }, [dialog]);

  if (!dialog) return null;

  const isInput = Boolean(dialog.showInput);
  const isChecklist = Array.isArray(dialog.classOptions);

  const handleCancel = () => {
    onResolve(isInput || isChecklist ? null : false);
  };

  const handleOk = () => {
    if (isChecklist) {
      onResolve(checkedIds);
    } else {
      onResolve(isInput ? inputValue : true);
    }
  };

  return (
    <div
      id="customDialogModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
      className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden text-[13px]">
        <div className="px-4 py-3 bg-[#0b1915] text-white flex items-center justify-between gap-2 border-b border-emerald-900/50">
          <h3 className="text-sm font-bold text-white truncate">{dialog.title}</h3>
          <button
            type="button"
            onClick={handleCancel}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-line">
            {dialog.message}
          </p>

          {isInput && (
            <input
              type="text"
              autoFocus
              value={inputValue}
              placeholder={dialog.placeholder || ""}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleOk();
                if (e.key === "Escape") handleCancel();
              }}
              className={`${inputCls} font-semibold`}
            />
          )}

          {isChecklist && dialog.classOptions && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-700">
                <span className="font-semibold">Pilih kelas tujuan penyalinan:</span>
                <div className="space-x-2">
                  <button
                    type="button"
                    onClick={() => setCheckedIds(dialog.classOptions!.map((o) => o.id))}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Semua
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => setCheckedIds([])}
                    className="font-medium text-slate-600 hover:underline"
                  >
                    Kosongkan
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                {dialog.classOptions.map((opt) => {
                  const isChecked = checkedIds.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-md border cursor-pointer select-none transition-colors ${
                        isChecked
                          ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                          : "bg-white border-slate-200 hover:border-emerald-300 text-slate-800"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCheckedIds((prev) =>
                              prev.includes(opt.id) ? prev : [...prev, opt.id],
                            );
                          } else {
                            setCheckedIds((prev) => prev.filter((id) => id !== opt.id));
                          }
                        }}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                      <span className="text-xs font-bold">{opt.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-3.5 py-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleOk}
            className="px-4 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
          >
            {dialog.confirmText || "OK"}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL PRATINJAU CETAK ==================== */
interface PrintPreviewModalProps {
  open: boolean;
  state: RdmAppState;
  activeSubject: SubjectData;
  activeClassId: string;
  onUpdateMetaField: (field: keyof RdmAppState, value: string) => void;
  onUpdateSubjectMetaField: (field: "teacherName" | "teacherNip" | "teacherNipLabel", value: string) => void;
  onDownloadWord: () => void;
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  state,
  activeSubject,
  activeClassId,
  onUpdateMetaField,
  onUpdateSubjectMetaField,
  onDownloadWord,
  onClose,
}) => {
  if (!open) return null;

  const fullDocHtml = buildPrintableHtmlDocument(state, false);
  const previewInnerHtml = extractBodyInnerHtml(fullDocHtml);

  return (
    <div
      id="printPreviewModal"
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-[65] p-3 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-[#0b1915] text-white flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Pratinjau Siap Cetak — <span className="text-emerald-300">{activeClassId}</span>
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Atur titimangsa dan penandatangan sebelum mencetak atau mengunduh versi Word (.doc)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownloadWord}
              className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-300" strokeWidth={1.85} />
              <span>Unduh Word (.doc)</span>
            </button>
            <button
              type="button"
              onClick={() => printHtmlDocumentSafely(fullDocHtml)}
              className="px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={1.85} />
              <span>Cetak Halaman</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Titimangsa</label>
            <input
              type="text"
              value={state.titimangsa || getDefaultTitimangsa(state.schoolName)}
              onChange={(e) => onUpdateMetaField("titimangsa", e.target.value)}
              className="w-full border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-[13px] bg-white font-medium text-slate-900 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kepala Sekolah / Madrasah
            </label>
            <input
              type="text"
              value={state.principalName || ""}
              onChange={(e) => onUpdateMetaField("principalName", e.target.value)}
              className="w-full border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-[13px] bg-white font-medium text-slate-900 outline-none"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <input
                type="text"
                placeholder="NIP / NBM"
                value={state.principalNipLabel ?? "NIP / NBM"}
                onChange={(e) => onUpdateMetaField("principalNipLabel", e.target.value)}
                className="w-24 text-[11px] font-bold text-slate-800 bg-white focus:border-emerald-700 rounded px-1.5 py-0.5 outline-none border border-slate-300"
                title="Ketik label identitas (mis. NIP, NBM, NIY, NUPTK)"
              />
              <span className="text-xs font-semibold text-slate-700">Kepala</span>
            </div>
            <input
              type="text"
              placeholder="Nomor Identitas"
              value={state.principalNip || ""}
              onChange={(e) => onUpdateMetaField("principalNip", e.target.value)}
              className="w-full border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-[13px] font-num bg-white font-medium text-slate-900 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Guru Mata Pelajaran
            </label>
            <input
              type="text"
              value={activeSubject.teacherName || ""}
              onChange={(e) => onUpdateSubjectMetaField("teacherName", e.target.value)}
              className="w-full border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-[13px] bg-white font-medium text-slate-900 outline-none"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <input
                type="text"
                placeholder="NIP / NBM"
                value={activeSubject.teacherNipLabel ?? "NIP / NBM"}
                onChange={(e) => onUpdateSubjectMetaField("teacherNipLabel", e.target.value)}
                className="w-24 text-[11px] font-bold text-slate-800 bg-white focus:border-emerald-700 rounded px-1.5 py-0.5 outline-none border border-slate-300"
                title="Ketik label identitas (mis. NIP, NBM, NIY, NUPTK)"
              />
              <span className="text-xs font-semibold text-slate-700">Guru</span>
            </div>
            <input
              type="text"
              placeholder="Nomor Identitas"
              value={activeSubject.teacherNip || ""}
              onChange={(e) => onUpdateSubjectMetaField("teacherNip", e.target.value)}
              className="w-full border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-[13px] font-num bg-white font-medium text-slate-900 outline-none"
            />
          </div>
        </div>

        <div
          id="printPreviewBody"
          className="p-4 overflow-auto flex-1 bg-white text-black"
          dangerouslySetInnerHTML={{ __html: previewInnerHtml }}
        />
      </div>
    </div>
  );
};

/* ==================== MODAL PINDAH PERANGKAT ==================== */
interface PindahPerangkatModalProps {
  open: boolean;
  onClose: () => void;
  onExportBackup: () => void;
  onImportJsonFile: (file: File) => void;
}

export const PindahPerangkatModal: React.FC<PindahPerangkatModalProps> = ({
  open,
  onClose,
  onExportBackup,
  onImportJsonFile,
}) => {
  if (!open) return null;

  return (
    <div
      id="pindahPerangkatModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Pindah Perangkat (Cadangan JSON)
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Pindahkan seluruh data nilai ke laptop atau HP lain
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <p className="text-[13px] text-slate-700 leading-relaxed">
            Data nilai tersimpan di browser perangkat ini, bukan di dalam file HTML. Supaya data ikut
            pindah ke perangkat lain, gunakan file Cadangan JSON melalui 2 langkah berikut:
          </p>

          <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
            <div className="p-3.5 space-y-2">
              <div className="text-xs font-bold text-slate-900">
                <span className="font-num text-emerald-700 mr-1.5">01.</span>
                Di Perangkat Lama (yang berisi data)
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Unduh file{" "}
                <strong className="font-semibold text-slate-900">
                  Backup_Nilai_RDM_*.json
                </strong>
                , lalu kirim ke perangkat baru melalui WhatsApp, flashdisk, email, atau Google Drive.
              </p>
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-2 rounded-md text-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Unduh File Cadangan (.json)</span>
              </button>
            </div>

            <div className="p-3.5 space-y-2">
              <div className="text-xs font-bold text-slate-900">
                <span className="font-num text-emerald-700 mr-1.5">02.</span>
                Di Perangkat Baru
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Buka aplikasi ini di perangkat baru, buka menu ini lagi, lalu pilih file Cadangan
                JSON tadi agar seluruh nilai, siswa, TP, dan pengaturan kelas langsung termuat.
              </p>
              <label className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-3.5 py-2 rounded-md text-xs cursor-pointer transition-colors">
                <FolderUp className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Pilih File Cadangan JSON</span>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImportJsonFile(file);
                      onClose();
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Catatan: file aplikasi HTML sama di semua perangkat — yang perlu dipindahkan hanya file{" "}
            <strong className="font-semibold text-slate-800">Backup_Nilai_RDM_*.json</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL ISI TEMPLATE RESMI RDM ==================== */
interface RdmTemplateFillModalProps {
  open: boolean;
  state: RdmAppState;
  subjectName: string;
  classId: string;
  onClose: () => void;
}

export const RdmTemplateFillModal: React.FC<RdmTemplateFillModalProps> = ({
  open,
  state,
  subjectName,
  classId,
  onClose,
}) => {
  const [status, setStatus] = useState<
    | { kind: "idle" }
    | { kind: "loading" }
    | {
        kind: "success";
        filename: string;
        templateType: "sumatif" | "sas";
        matched: string[];
        unmatched: string[];
      }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  useEffect(() => {
    if (open) setStatus({ kind: "idle" });
  }, [open]);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus({ kind: "loading" });
    try {
      const buf = await file.arrayBuffer();
      const result = await fillRdmTemplate(state, buf);
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "TERISI_" + file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      setStatus({
        kind: "success",
        filename: "TERISI_" + file.name,
        templateType: result.templateType,
        matched: result.matched,
        unmatched: result.unmatched,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
    e.target.value = "";
  };

  return (
    <div
      id="rdmTemplateFillModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 shrink-0 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Isi Template Resmi RDM (.xlsx)
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Target: {subjectName} · Kelas {classId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto flex-1">
          <p className="text-[13px] text-slate-700 leading-relaxed">
            Unggah template <strong className="text-slate-900">kosong</strong> (Nilai Sumatif atau
            SAS) yang Anda unduh langsung dari aplikasi RDM. Aplikasi ini akan mengisi nilai,
            materi, dan KKTP ke dalam template tersebut{" "}
            <strong className="text-slate-900">tanpa mengubah struktur aslinya</strong> (proteksi
            sheet, validasi angka, dan tata letak tetap utuh).
          </p>

          <div className="border border-dashed border-emerald-400 bg-slate-50/70 rounded-lg p-4 space-y-2.5">
            <label className="w-full inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-4 py-2.5 rounded-md text-xs cursor-pointer transition-colors">
              <Upload className="w-4 h-4" strokeWidth={1.85} />
              <span>Pilih File Template RDM (.xlsx)</span>
              <input type="file" accept=".xlsx" className="hidden" onChange={handleFile} />
            </label>
            <p className="text-xs text-slate-700 leading-relaxed">
              Pencocokan siswa dilakukan berdasarkan <strong className="text-slate-900">Nama</strong>
              . Pastikan ejaan nama siswa di aplikasi sama dengan ejaan di template RDM.
            </p>
          </div>

          {status.kind !== "idle" && (
            <div className="border-t border-slate-200 pt-3 text-[13px] leading-relaxed">
              {status.kind === "loading" && (
                <div className="flex items-center gap-2 text-slate-700 font-medium">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700" strokeWidth={2} />
                  <span>Sedang memproses template RDM...</span>
                </div>
              )}
              {status.kind === "error" && (
                <div className="flex items-start gap-2 text-rose-700 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                  <span>Gagal memproses file: {status.message}</span>
                </div>
              )}
              {status.kind === "success" && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2 font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" strokeWidth={2} />
                    <span>File terisi berhasil diunduh ({status.filename}).</span>
                  </div>
                  <p className="text-xs text-slate-700">
                    Jenis template:{" "}
                    <strong className="text-slate-900">
                      {status.templateType === "sumatif" ? "Nilai Sumatif" : "SAS"}
                    </strong>{" "}
                    · Siswa cocok:{" "}
                    <strong className="font-num text-slate-900">{status.matched.length}</strong>
                  </p>
                  {status.unmatched.length > 0 && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-800 space-y-1">
                      <div className="flex items-start gap-1.5 text-xs font-bold">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
                        <span>
                          {status.unmatched.length} nama di template tidak ditemukan di aplikasi
                          (nilainya dikosongkan — periksa ejaan nama):
                        </span>
                      </div>
                      <ul className="list-disc pl-6 text-xs space-y-0.5">
                        {status.unmatched.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL IMPOR & TEMPLATE NILAI ==================== */
interface ImportDataModalProps {
  open: boolean;
  classId: string;
  onClose: () => void;
  onDownloadTemplateExcel: () => void;
  onDownloadTemplateCsv: () => void;
  onImportSpreadsheet: (file: File, mode: "match_or_replace" | "replace_students") => void;
  onImportJsonFile: (file: File) => void;
}

export const ImportDataModal: React.FC<ImportDataModalProps> = ({
  open,
  classId,
  onClose,
  onDownloadTemplateExcel,
  onDownloadTemplateCsv,
  onImportSpreadsheet,
  onImportJsonFile,
}) => {
  const [importMode, setImportMode] = useState<"match_or_replace" | "replace_students">(
    "match_or_replace",
  );

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".json")) {
      onImportJsonFile(file);
    } else {
      onImportSpreadsheet(file, importMode);
    }
    e.target.value = "";
    onClose();
  };

  return (
    <div
      id="importDataModal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden text-[13px]">
        <div className="px-4 py-3.5 bg-[#0b1915] text-white flex items-center justify-between gap-3 border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white leading-tight truncate">
                Impor Data &amp; Unduh Template ({classId})
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Unduh template siap isi atau unggah file nilai maupun cadangan JSON
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="divide-y divide-slate-200">
          <div className="p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-900">
              <span className="font-num text-emerald-700 mr-1.5">01.</span>
              Unduh Template Siap Isi (Memuat Nama Siswa Kelas Aktif)
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              Gunakan template ini agar urutan kolom (Nama Siswa, Sumatif 1..N, SAS, Nilai Smt Lalu)
              langsung sesuai saat diimpor kembali.
            </p>
            <div className="flex flex-wrap gap-2 pt-0.5">
              <button
                type="button"
                onClick={onDownloadTemplateExcel}
                className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3.5 py-2 rounded-md inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Template Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={onDownloadTemplateCsv}
                className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-3.5 py-2 rounded-md inline-flex items-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.85} />
                <span>Template CSV (.csv)</span>
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3 bg-slate-50/50">
            <div className="text-xs font-bold text-slate-900">
              <span className="font-num text-emerald-700 mr-1.5">02.</span>
              Pilih File untuk Diimpor
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Mode Impor Excel / CSV
                </label>
                <select
                  value={importMode}
                  onChange={(e) =>
                    setImportMode(e.target.value as "match_or_replace" | "replace_students")
                  }
                  className={`${inputCls} font-semibold`}
                >
                  <option value="match_or_replace">Cocokkan Nama / Urutan Baris</option>
                  <option value="replace_students">Ganti Daftar Siswa &amp; Nilai Kelas Ini</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  File (.xlsx, .xls, .csv, .json)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.json"
                  onChange={handleFileChange}
                  className="w-full text-xs text-slate-700 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-700 file:text-white hover:file:bg-emerald-800 cursor-pointer"
                />
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mendukung file <strong className="text-slate-800">Template Excel/CSV</strong>, file
              ekspor <strong className="text-slate-800">VIEW_NILAI_RDM_*.xlsx</strong>, maupun
              cadangan penuh <strong className="text-slate-800">Backup_Nilai_RDM_*.json</strong>.
            </p>
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MODAL ARSIP & MANAJEMEN SEMESTER ==================== */
interface SemesterArchivesModalProps {
  open: boolean;
  state: RdmAppState;
  onClose: () => void;
  onSaveArchive: (archiveName: string) => void;
  onLoadArchive: (archiveId: string) => void;
  onDeleteArchive: (archiveId: string) => void;
  onApplyArchiveAsSmtLalu: (archiveId: string) => void;
  onCreateNewSemester: (
    academicYear: string,
    semester: string,
    promotion: StudentPromotionConfig,
  ) => void;
  onToast: (msg: string) => void;
}

export const SemesterArchivesModal: React.FC<SemesterArchivesModalProps> = ({
  open,
  state,
  onClose,
  onSaveArchive,
  onLoadArchive,
  onDeleteArchive,
  onApplyArchiveAsSmtLalu,
  onCreateNewSemester,
  onToast,
}) => {
  const [archiveTitle, setArchiveTitle] = useState("");
  const [newAcademicYear, setNewAcademicYear] = useState("");
  const [newSemester, setNewSemester] = useState<"Ganjil" | "Genap">("Ganjil");
  const [carryOver, setCarryOver] = useState(true);
  const [carryOverSmtLalu, setCarryOverSmtLalu] = useState(true);
  const [promotionMode, setPromotionMode] = useState<"same" | "promote">("same");
  const [classMapping, setClassMapping] = useState<Record<string, string>>({});
  const [studentOverrides, setStudentOverrides] = useState<Record<string, string>>({});
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const defName = `TP ${state.academicYear || "2025/2026"} - Smt ${state.semester || "Genap"}`;
      setArchiveTitle(defName);
      setCarryOverSmtLalu(true);

      const curYear = state.academicYear || "2025/2026";
      const curSmt = state.semester || "Genap";
      let computedNextYear = curYear;
      if (curSmt === "Ganjil") {
        setNewAcademicYear(curYear);
        setNewSemester("Genap");
        setPromotionMode("same");
      } else {
        const parts = curYear.split("/");
        if (parts.length === 2 && !Number.isNaN(Number(parts[0])) && !Number.isNaN(Number(parts[1]))) {
          const y1 = Number(parts[0]) + 1;
          const y2 = Number(parts[1]) + 1;
          computedNextYear = `${y1}/${y2}`;
        }
        setNewAcademicYear(computedNextYear);
        setNewSemester("Ganjil");
        setPromotionMode(computedNextYear !== curYear ? "promote" : "same");
      }

      const initialMap: Record<string, string> = {};
      state.classes.forEach((cls) => {
        const suggestion = suggestNextLevelClass(cls.id);
        initialMap[cls.id] = suggestion.isGraduating ? "__GRADUATE__" : suggestion.target || cls.id;
      });
      setClassMapping(initialMap);
      setStudentOverrides({});
      setExpandedClassId(null);
    }
  }, [open, state]);

  if (!open) return null;

  const archives = Object.values(state.semesterArchives || {});
  const isChangingYear =
    newAcademicYear.trim() !== "" && newAcademicYear.trim() !== (state.academicYear || "").trim();

  const promotionStats = (() => {
    let promoted = 0;
    let stayed = 0;
    let graduated = 0;
    state.classes.forEach((cls) => {
      const stList = state.classStudents[cls.id] || [];
      const defaultTarget = classMapping[cls.id] || cls.id;
      stList.forEach((st) => {
        const override = studentOverrides[`${cls.id}::${st.id}`];
        const finalTarget = override || defaultTarget;
        if (finalTarget === "__GRADUATE__") graduated++;
        else if (finalTarget === cls.id) stayed++;
        else promoted++;
      });
    });
    return { promoted, stayed, graduated };
  })();

  const existingClassIds = new Set(state.classes.map((c) => c.id));
  const suggestedNewClassIds = Array.from(
    new Set(
      state.classes
        .map((c) => suggestNextLevelClass(c.id).target)
        .filter((t): t is string => typeof t === "string" && t.length > 0)
        .filter((t) => !existingClassIds.has(t)),
    ),
  );

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-5xl w-full flex flex-col text-[13px] max-h-[92vh] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0 bg-[#0b1915] text-white border-b border-emerald-900/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-emerald-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                Arsip &amp; Manajemen Semester Berkelanjutan
              </h3>
              <p className="text-xs text-emerald-200 font-medium mt-0.5 truncate">
                Simpan arsip semester ini atau buat semester baru tanpa mengubah data sebelumnya
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white hover:bg-white/10 p-1.5 rounded-md transition-colors shrink-0"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
          {/* Section 1: Save current semester */}
          <div className="p-4 sm:p-5 space-y-2.5 bg-slate-50/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900">
                <span className="font-num text-emerald-700 mr-1.5">01.</span>
                Status Aktif: TP <span className="font-num">{state.academicYear}</span> · Smt{" "}
                {state.semester}
              </div>
              <span className="text-xs text-slate-600">
                Simpan salinan permanen sebelum beralih semester
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={archiveTitle}
                onChange={(e) => setArchiveTitle(e.target.value)}
                placeholder="Nama Arsip (Cth: Smt Genap 2025/2026)"
                className={`${inputCls} flex-1 min-w-[220px] font-semibold`}
              />
              <button
                type="button"
                onClick={() => {
                  if (!archiveTitle.trim()) {
                    onToast("Nama arsip tidak boleh kosong.");
                    return;
                  }
                  onSaveArchive(archiveTitle.trim());
                }}
                className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Simpan Arsip Semester Ini</span>
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nilai Akhir (<strong className="text-slate-800">NA RDM</strong>) dari arsip ini
              otomatis mengisi kolom <strong className="text-slate-800">Nilai Smt Lalu</strong>{" "}
              saat membuat semester baru, atau ikut memperbarui arsip semester berikutnya jika sudah
              tersimpan.
            </p>
          </div>

          {/* Section 2: Saved archives */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <div className="text-xs font-bold text-slate-900">
              Daftar Arsip Semester Tersimpan (<span className="font-num">{archives.length}</span>)
            </div>
            {archives.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 text-center">
                Belum ada arsip semester tersimpan. Klik{" "}
                <strong className="text-slate-800">Simpan Arsip Semester Ini</strong> untuk membuat
                arsip pertama Anda.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-48 overflow-y-auto bg-white">
                {archives.map((arc) => (
                  <div
                    key={arc.id}
                    className="px-3.5 py-2.5 hover:bg-slate-50 flex flex-wrap items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-[13px] truncate">{arc.name}</div>
                      <div className="text-xs text-slate-600 font-num mt-0.5">
                        TP {arc.academicYear} · Smt {arc.semester} · Diperbarui:{" "}
                        {new Date(arc.updatedAt).toLocaleString("id-ID")}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadArchive(arc.id);
                          onToast(`Berhasil beralih ke arsip: ${arc.name}`);
                          onClose();
                        }}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-3 py-1.5 rounded-md text-xs transition-colors"
                      >
                        Buka / Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onApplyArchiveAsSmtLalu(arc.id);
                        }}
                        className="bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 font-semibold px-2.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1 transition-colors"
                        title="Ambil Nilai Akhir (NA RDM) dari arsip ini ke kolom Nilai Smt Lalu pada semester aktif saat ini"
                      >
                        <History className="w-3.5 h-3.5" strokeWidth={1.85} />
                        <span>Jadikan Smt Lalu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const dataStr =
                            "data:text/json;charset=utf-8," +
                            encodeURIComponent(JSON.stringify(arc.data, null, 2));
                          const a = document.createElement("a");
                          a.href = dataStr;
                          a.download = `Arsip_${arc.name.replace(/\s+/g, "_")}.json`;
                          document.body.appendChild(a);
                          a.click();
                          a.remove();
                        }}
                        className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold px-2.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1 transition-colors"
                        title="Unduh Arsip JSON"
                      >
                        <Download className="w-3.5 h-3.5" strokeWidth={1.85} />
                        <span>JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteArchive(arc.id);
                          onToast(`Arsip ${arc.name} berhasil dihapus.`);
                        }}
                        className="bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold px-2.5 py-1.5 rounded-md text-xs inline-flex items-center gap-1 transition-colors"
                        title="Hapus Arsip"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.85} />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 3: Create New Semester */}
          <div className="p-4 sm:p-5 space-y-3 bg-slate-50/40">
            <div>
              <div className="text-xs font-bold text-slate-900">
                <span className="font-num text-emerald-700 mr-1.5">02.</span>
                Buat Semester / Tahun Ajaran Baru
              </div>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                Mulai semester baru dengan lembar nilai bersih. Saat berganti tahun ajaran, siswa
                dapat dinaikkan tingkatnya secara otomatis (X → XI → XII) maupun disesuaikan per
                siswa.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Tahun Pelajaran Baru
                </label>
                <input
                  type="text"
                  value={newAcademicYear}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewAcademicYear(val);
                    if (val.trim() && val.trim() !== (state.academicYear || "").trim()) {
                      setPromotionMode("promote");
                    } else {
                      setPromotionMode("same");
                    }
                  }}
                  placeholder="2026/2027"
                  className={`${inputCls} font-num font-bold`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  Semester Baru
                </label>
                <select
                  value={newSemester}
                  onChange={(e) => setNewSemester(e.target.value as "Ganjil" | "Genap")}
                  className={`${inputCls} font-semibold`}
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 pt-0.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={carryOver}
                onChange={(e) => setCarryOver(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4"
              />
              <span className="text-xs font-semibold text-slate-900">
                Bawa serta (carry over) daftar nama siswa dari semester saat ini
              </span>
            </label>

            {carryOver && (
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
                <label className="flex items-start gap-2 pb-2.5 border-b border-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={carryOverSmtLalu}
                    onChange={(e) => setCarryOverSmtLalu(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 w-4 h-4 shrink-0"
                  />
                  <span className="text-xs font-semibold text-slate-900 leading-relaxed">
                    Isi otomatis <strong className="text-emerald-800">Nilai Smt Lalu</strong> dari
                    Nilai Akhir (<strong className="text-slate-900">NA RDM</strong>) semester saat
                    ini
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">Penempatan Kelas Siswa:</span>
                  <div className="inline-flex rounded-md bg-slate-100 p-0.5 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPromotionMode("same")}
                      className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                        promotionMode === "same"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Tetap di Kelas Sama
                    </button>
                    <button
                      type="button"
                      onClick={() => setPromotionMode("promote")}
                      className={`px-3 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        promotionMode === "promote"
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <GraduationCap className="w-3.5 h-3.5" strokeWidth={1.85} />
                      <span>Naik Tingkat / Pindah Kelas</span>
                    </button>
                  </div>
                </div>

                {promotionMode === "same" && isChangingYear && (
                  <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 leading-relaxed">
                    Tahun pelajaran berubah dari{" "}
                    <strong className="font-num">{state.academicYear}</strong> ke{" "}
                    <strong className="font-num">{newAcademicYear}</strong>. Pilih{" "}
                    <strong>Naik Tingkat / Pindah Kelas</strong> jika siswa kelas X perlu naik ke
                    XI, XI ke XII, dan XII lulus.
                  </div>
                )}

                {promotionMode === "promote" && (
                  <div className="space-y-2.5">
                    <div className="text-xs text-slate-700">
                      Atur tujuan kenaikan masing-masing kelas. Klik <strong>Atur Siswa</strong>{" "}
                      jika ada siswa yang pindah kelas atau tinggal kelas:
                    </div>
                    <div className="border border-slate-200 rounded-lg divide-y divide-slate-200">
                      {state.classes.map((srcCls) => {
                        const stList = state.classStudents[srcCls.id] || [];
                        const targetVal = classMapping[srcCls.id] || srcCls.id;
                        const isExpanded = expandedClassId === srcCls.id;
                        const overrideCount = stList.filter((st) =>
                          Boolean(studentOverrides[`${srcCls.id}::${st.id}`]),
                        ).length;

                        return (
                          <div key={srcCls.id} className="bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
                              <div className="flex items-center gap-2 min-w-[140px]">
                                <span className="font-bold text-slate-900 text-[13px]">
                                  {srcCls.name}
                                </span>
                                <span className="text-xs font-num font-medium text-slate-600">
                                  ({stList.length} siswa)
                                </span>
                              </div>

                              <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                                <select
                                  value={targetVal}
                                  onChange={(e) => {
                                    const nextVal = e.target.value;
                                    setClassMapping((prev) => ({ ...prev, [srcCls.id]: nextVal }));
                                  }}
                                  className="flex-1 border border-slate-300 focus:border-emerald-700 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white outline-none"
                                >
                                  <option value="__GRADUATE__">Lulus / Alumni (Kosongkan)</option>
                                  {suggestedNewClassIds.map((newId) => (
                                    <option key={newId} value={newId}>
                                      {newId} (Buat Kelas Baru)
                                    </option>
                                  ))}
                                  {state.classes.map((destCls) => (
                                    <option key={destCls.id} value={destCls.id}>
                                      {destCls.id === srcCls.id
                                        ? `${destCls.name} (Tetap / Tinggal Kelas)`
                                        : destCls.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {stList.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedClassId((prev) =>
                                      prev === srcCls.id ? null : srcCls.id,
                                    )
                                  }
                                  className={`text-xs font-semibold px-3 py-1.5 rounded-md border transition-colors shrink-0 ${
                                    overrideCount > 0
                                      ? "bg-amber-50 text-amber-900 border-amber-300"
                                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                  }`}
                                >
                                  {isExpanded ? "Tutup Daftar" : "Atur Siswa"}
                                  {overrideCount > 0 ? ` (${overrideCount} diubah)` : ""}
                                </button>
                              )}
                            </div>

                            {isExpanded && stList.length > 0 && (
                              <div className="border-t border-slate-200 bg-slate-50/70 px-3.5 py-3 grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto">
                                {stList.map((st, idx) => {
                                  const ovKey = `${srcCls.id}::${st.id}`;
                                  const ovVal = studentOverrides[ovKey] || "";
                                  return (
                                    <div
                                      key={st.id}
                                      className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-md bg-white border border-slate-200"
                                    >
                                      <span
                                        className="truncate font-semibold text-slate-900"
                                        title={st.name}
                                      >
                                        <span className="font-num text-slate-500 mr-1">
                                          {idx + 1}.
                                        </span>
                                        {st.name}
                                      </span>
                                      <select
                                        value={ovVal}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setStudentOverrides((prev) => {
                                            const next = { ...prev };
                                            if (!val) delete next[ovKey];
                                            else next[ovKey] = val;
                                            return next;
                                          });
                                        }}
                                        className={`border rounded-md px-2 py-1 text-xs font-semibold shrink-0 max-w-[180px] outline-none ${
                                          ovVal
                                            ? "border-amber-400 bg-amber-50 text-amber-900"
                                            : "border-slate-300 bg-white text-slate-800"
                                        }`}
                                      >
                                        <option value="">
                                          Ikut Kelas (
                                          {targetVal === "__GRADUATE__" ? "Lulus" : `→ ${targetVal}`}
                                          )
                                        </option>
                                        <option value="__GRADUATE__">Lulus / Keluar</option>
                                        {suggestedNewClassIds.map((newId) => (
                                          <option key={newId} value={newId}>
                                            → {newId} (Baru)
                                          </option>
                                        ))}
                                        {state.classes.map((destCls) => (
                                          <option key={destCls.id} value={destCls.id}>
                                            {destCls.id === srcCls.id
                                              ? `Tetap di ${destCls.name}`
                                              : `Pindah ke ${destCls.name}`}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-emerald-50/70 border border-emerald-200 rounded-md px-3 py-2 text-emerald-950">
                      <span>
                        Ringkasan: <strong className="font-num">{promotionStats.promoted}</strong>{" "}
                        naik/pindah kelas ·{" "}
                        <strong className="font-num">{promotionStats.stayed}</strong> tetap ·{" "}
                        <strong className="font-num">{promotionStats.graduated}</strong>{" "}
                        lulus/keluar
                      </span>
                      <span className="text-emerald-800">
                        Kelas baru otomatis dikosongkan untuk siswa baru.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!newAcademicYear.trim()) {
                    onToast("Tahun pelajaran baru wajib diisi.");
                    return;
                  }
                  onCreateNewSemester(newAcademicYear.trim(), newSemester, {
                    carryOverStudents: carryOver,
                    carryOverSmtLalu: carryOver ? carryOverSmtLalu : false,
                    mode: carryOver ? promotionMode : "same",
                    classMapping,
                    studentOverrides,
                  });
                  onClose();
                }}
                className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-md inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>Buat Semester Baru &amp; Arsipkan Semester Ini</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
