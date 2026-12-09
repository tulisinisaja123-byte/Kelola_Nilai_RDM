import React, { useEffect, useState } from "react";
import type {
  ClassRef,
  ClassSetting,
  ColumnKatrolConfig,
  ComputedStudentRow,
  CustomDialogOptions,
  KatrolMode,
  RdmAppState,
  SemesterArchiveItem,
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
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Katrol Kolom {label}</h3>
            <p className="text-[11px] text-blue-700 font-semibold">Berlaku khusus untuk kelas {classId}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2">
            ×
          </button>
        </div>
        <div className="space-y-2.5">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Metode Katrol Kolom</label>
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
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-slate-50"
            >
              <option value="none">Murni (Tanpa Katrol Kolom)</option>
              <option value="floor">Angkat Nilai &lt; KKTP ke Batas Minimal</option>
              <option value="linear">Katrol Proporsional (Rentang Min – Max)</option>
              <option value="boost">Tambah Poin Tetap (+Poin)</option>
            </select>
          </div>
          <div className="space-y-2">
            {mode === "floor" && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Batas Minimal Nilai (Default KKTP: {classSettings.kktp})
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={minVal}
                  onChange={(e) => setMinVal(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                />
              </div>
            )}
            {mode === "linear" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Minimal</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={minVal}
                    onChange={(e) => setMinVal(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Maksimal</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={maxVal}
                    onChange={(e) => setMaxVal(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                  />
                </div>
              </div>
            )}
            {mode === "boost" && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tambah Poin (+)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={boostVal}
                  onChange={(e) => setBoostVal(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold"
                />
              </div>
            )}
            {mode === "none" && <p className="text-slate-500 italic">Kolom menggunakan nilai asli tanpa katrol.</p>}
          </div>
        </div>
        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onSave(colKey, null);
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold"
          >
            Reset Kolom
          </button>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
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
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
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
  const avgVal = validNas.length ? (validNas.reduce((a, b) => a + b, 0) / validNas.length).toFixed(2) : "-";

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Simulasi Distribusi &amp; Statistik Kelas <span>{classId}</span>
            </h3>
            <p className="text-[11px] text-slate-500">Ringkasan ketuntasan KKTP dan sebaran predikat RDM kelas aktif.</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2">
            ×
          </button>
        </div>
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[10px] text-slate-500 font-bold uppercase">Rata-Rata NA</div>
              <div className="text-base font-extrabold text-slate-900 mt-0.5">{avgVal}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-[10px] text-emerald-700 font-bold uppercase">Tertinggi</div>
              <div className="text-base font-extrabold text-emerald-800 mt-0.5">{maxVal}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-[10px] text-amber-700 font-bold uppercase">Terendah</div>
              <div className="text-base font-extrabold text-amber-800 mt-0.5">{minVal}</div>
            </div>
          </div>
          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-blue-950">Ketuntasan KKTP ({kktp})</div>
              <div className="text-[11px] text-slate-600">Total {total} siswa di kelas {classId}</div>
            </div>
            <div className="text-right font-extrabold">
              <span className="text-emerald-700">{tuntas} Tuntas</span> • <span className="text-rose-600">{belum} Belum</span>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-900 font-extrabold">SB: {countSB}</div>
            <div className="p-2 rounded-lg bg-sky-100 text-sky-900 font-extrabold">B: {countB}</div>
            <div className="p-2 rounded-lg bg-amber-100 text-amber-900 font-extrabold">CB: {countCB}</div>
            <div className="p-2 rounded-lg bg-rose-100 text-rose-900 font-extrabold">BT: {countBT}</div>
          </div>
        </div>
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button type="button" onClick={onClose} className="px-4 py-1.5 rounded-lg bg-slate-900 text-white font-bold">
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
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full p-4 sm:p-5 space-y-3 text-xs max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 shrink-0">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Kelola Siswa Kelas <span>{classId}</span> ({students.length} siswa)
            </h3>
            <p className="text-[11px] text-slate-500">
              Ubah daftar nama atau pindahkan siswa ke kelas lain di sekolah ini.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2">
            ×
          </button>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition ${
              activeTab === "edit"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            📝 Edit Daftar Nama (Teks)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("move")}
            className={`flex-1 py-1.5 px-3 rounded-lg font-bold transition ${
              activeTab === "move"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🔀 Pindah Kelas Siswa
          </button>
        </div>

        {activeTab === "edit" ? (
          <>
            <textarea
              rows={11}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Satu nama siswa per baris..."
              className="w-full border border-slate-300 rounded-lg p-2.5 font-semibold uppercase bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
              💡 Untuk <strong>kenaikan tingkat massal</strong> saat ganti tahun ajaran (misal X → XI → XII), buka tombol{" "}
              <strong>📅 Arsip Smt → Buat Semester / Tahun Ajaran Baru</strong>.
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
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
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
              >
                Simpan Daftar Siswa
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-3 overflow-y-auto pr-0.5">
            {students.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500 italic">
                Belum ada siswa di kelas {classId} untuk dipindahkan.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-blue-50/70 border border-blue-200 rounded-xl p-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                      Pindahkan Siswa Terpilih ke Kelas:
                    </label>
                    <select
                      value={targetClassId}
                      onChange={(e) => setTargetClassId(e.target.value)}
                      className="w-full border border-blue-300 rounded-lg px-2 py-1.5 font-bold bg-white"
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
                      <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                        Nama Kelas Baru
                      </label>
                      <input
                        type="text"
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                        placeholder="Contoh: XI-3"
                        className="w-full border border-blue-300 rounded-lg px-2.5 py-1.5 font-bold uppercase bg-white"
                      />
                    </div>
                  ) : (
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={carryScores}
                          onChange={(e) => setCarryScores(e.target.checked)}
                          className="rounded border-blue-400 text-blue-600 w-4 h-4"
                        />
                        <span className="text-[11px] font-semibold text-slate-700">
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
                      className="rounded border-blue-400 text-blue-600 w-4 h-4"
                    />
                    <span className="text-[11px] font-semibold text-slate-700">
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
                    className="flex-1 min-w-[160px] border border-slate-300 rounded-lg px-2.5 py-1 text-[11px] bg-white"
                  />
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setSelectedIds(filteredStudents.map((s) => s.id))}
                      className="font-bold text-blue-600 hover:underline"
                    >
                      Pilih Semua
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="font-semibold text-slate-600 hover:underline"
                    >
                      Kosongkan
                    </button>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl bg-slate-50 max-h-56 overflow-y-auto divide-y divide-slate-200">
                  {filteredStudents.map((st, idx) => {
                    const checked = selectedIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className={`flex items-center gap-2.5 px-3 py-1.5 cursor-pointer select-none transition ${
                          checked ? "bg-blue-50" : "hover:bg-white"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIds((prev) => (prev.includes(st.id) ? prev : [...prev, st.id]));
                            } else {
                              setSelectedIds((prev) => prev.filter((id) => id !== st.id));
                            }
                          }}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span className="text-[10px] font-bold text-slate-400 w-5">{idx + 1}.</span>
                        <span className="font-semibold text-slate-800 flex-1">{st.name}</span>
                      </label>
                    );
                  })}
                </div>
              </>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-semibold text-slate-500">
                {selectedIds.length} siswa dipilih
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleConfirmMove}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold transition"
                >
                  Pindahkan {selectedIds.length > 0 ? `(${selectedIds.length})` : ""} ke{" "}
                  {targetClassId === "__NEW__" ? newClassName.trim().toUpperCase() || "Kelas Baru" : targetClassId}
                </button>
              </div>
            </div>
          </div>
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
      className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-4 space-y-3 text-xs">
        <h3 className="text-sm font-extrabold text-slate-900">{dialog.title}</h3>
        <p className="text-slate-600 leading-relaxed whitespace-pre-line">{dialog.message}</p>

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
            className="w-full border border-slate-300 rounded-lg px-3 py-1.5 font-bold bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-blue-500"
          />
        )}

        {isChecklist && dialog.classOptions && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Pilih kelas tujuan penyalinan:</span>
              <div className="space-x-2">
                <button
                  type="button"
                  onClick={() => setCheckedIds(dialog.classOptions!.map((o) => o.id))}
                  className="font-bold text-blue-600 hover:underline"
                >
                  Semua
                </button>
                <span>|</span>
                <button
                  type="button"
                  onClick={() => setCheckedIds([])}
                  className="font-semibold text-slate-600 hover:underline"
                >
                  Kosongkan
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl">
              {dialog.classOptions.map((opt) => {
                const isChecked = checkedIds.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-400 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setCheckedIds((prev) => (prev.includes(opt.id) ? prev : [...prev, opt.id]));
                        } else {
                          setCheckedIds((prev) => prev.filter((id) => id !== opt.id));
                        }
                      }}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="font-bold text-slate-800">{opt.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleOk}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold"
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
  onUpdateSubjectMetaField: (field: "teacherName" | "teacherNip", value: string) => void;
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
      className="fixed inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center z-[65] p-3 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold">
              Pratinjau Siap Cetak — <span className="text-emerald-300">{activeClassId}</span>
            </h3>
            <p className="text-[11px] text-slate-300">
              Atur Titimangsa &amp; Penandatangan di bawah ini, lalu cetak atau unduh versi Word (.doc).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDownloadWord}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer transition"
            >
              📄 Unduh Word (.doc)
            </button>
            <button
              type="button"
              onClick={() => printHtmlDocumentSafely(fullDocHtml)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition"
            >
              🖨️ Cetak Halaman
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold cursor-pointer transition"
            >
              Tutup
            </button>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Titimangsa</label>
            <input
              type="text"
              value={state.titimangsa || getDefaultTitimangsa(state.schoolName)}
              onChange={(e) => onUpdateMetaField("titimangsa", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Kepala Sekolah / Madrasah</label>
            <input
              type="text"
              value={state.principalName || ""}
              onChange={(e) => onUpdateMetaField("principalName", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">NIP / NBM Kepala</label>
            <input
              type="text"
              value={state.principalNip || ""}
              onChange={(e) => onUpdateMetaField("principalNip", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Guru Mata Pelajaran</label>
            <input
              type="text"
              value={activeSubject.teacherName || ""}
              onChange={(e) => onUpdateSubjectMetaField("teacherName", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-0.5">NIP / NBM Guru</label>
            <input
              type="text"
              value={activeSubject.teacherNip || ""}
              onChange={(e) => onUpdateSubjectMetaField("teacherNip", e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2 py-1 bg-white font-medium"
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 no-print"
    >
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">📱 Pindah Perangkat</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 font-bold text-lg leading-none"
          >
            ×
          </button>
        </div>
        <p className="text-[12px] text-slate-600 leading-relaxed">
          Data nilai tersimpan di browser perangkat ini, bukan di dalam file HTML. Supaya data ikut pindah ke laptop / HP lain, pakai file Cadangan (JSON) — 2 langkah ini:
        </p>
        <div className="space-y-2 text-[12px] leading-relaxed">
          <div className="border border-violet-200 bg-violet-50 rounded-lg p-2.5">
            <p className="font-bold text-violet-900">Langkah 1 — Di perangkat LAMA (yang ada datanya)</p>
            <p className="text-slate-700">
              Klik tombol di bawah, file <b>Backup_Nilai_RDM_*.json</b> akan terunduh. Kirim file itu ke perangkat baru (WA / flashdisk / email / Google Drive).
            </p>
            <button
              type="button"
              onClick={onExportBackup}
              className="mt-1.5 bg-violet-600 hover:bg-violet-500 text-white font-bold px-3 py-1.5 rounded-lg text-[12px]"
            >
              📥 Unduh Data (File Cadangan JSON)
            </button>
          </div>
          <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-2.5">
            <p className="font-bold text-emerald-900">Langkah 2 — Di perangkat BARU</p>
            <p className="text-slate-700">
              Buka file HTML ini di perangkat baru, buka menu ini lagi, lalu pilih file Cadangan JSON tadi. Semua data — nilai, siswa, TP, pengaturan kelas — langsung pindah.
            </p>
            <label className="inline-block mt-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg text-[12px] cursor-pointer">
              📂 Pilih File Cadangan JSON dari Perangkat Lain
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
        <p className="text-[11px] text-slate-500">
          Catatan: file HTML-nya sama di semua perangkat — yang pindah hanya file Cadangan JSON-nya. Jangan kirim file HTML-nya saja, karena datanya tidak ada di dalam file HTML.
        </p>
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 no-print"
    >
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-4 space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">📋 Isi Template Resmi RDM</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 font-bold text-lg leading-none"
          >
            ×
          </button>
        </div>
        <p className="text-[12px] text-slate-600 leading-relaxed">
          Unggah template <b>kosong</b> (Nilai Sumatif atau SAS) yang Anda unduh langsung dari aplikasi RDM. Aplikasi ini akan mengisi nilai, materi, dan KKTP ke dalam template itu —{" "}
          <b>tanpa mengubah struktur template sama sekali</b> (proteksi sheet, validasi angka, dan tata letak asli tetap utuh). Hasilnya siap diunggah kembali ke RDM.
        </p>
        <div className="text-[12px] font-bold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5">
          Target pengisian: {subjectName} — Kelas {classId}
        </div>
        <div className="border border-amber-300 bg-amber-50 rounded-lg p-3 space-y-2">
          <label className="block w-full text-center bg-amber-600 hover:bg-amber-500 text-white font-bold px-3 py-2 rounded-lg text-[12px] cursor-pointer">
            📂 Pilih File Template RDM (.xlsx)
            <input type="file" accept=".xlsx" className="hidden" onChange={handleFile} />
          </label>
          <p className="text-[10px] text-amber-800">
            Cocokkan nama siswa dilakukan berdasarkan <b>Nama</b> (karena aplikasi ini belum menyimpan NISN). Pastikan nama siswa di aplikasi sama persis ejaannya dengan yang di template RDM.
          </p>
        </div>
        <div className="text-[12px] leading-relaxed">
          {status.kind === "loading" && <p className="text-slate-500">⏳ Memproses...</p>}
          {status.kind === "error" && (
            <p className="text-rose-700 font-bold">❌ Gagal memproses file: {status.message}</p>
          )}
          {status.kind === "success" && (
            <div>
              <p className="font-bold text-emerald-700">
                ✅ Berhasil! File terisi sudah terunduh ({status.filename}).
              </p>
              <p className="mt-1">
                Jenis template: <b>{status.templateType === "sumatif" ? "Nilai Sumatif" : "SAS"}</b> • Siswa cocok:{" "}
                <b>{status.matched.length}</b>
              </p>
              {status.unmatched.length > 0 && (
                <div className="mt-1 text-rose-700">
                  <p className="font-bold">
                    ⚠️ {status.unmatched.length} nama di template TIDAK ditemukan di aplikasi (nilainya dikosongkan — periksa ejaan nama di kedua tempat):
                  </p>
                  <ul className="list-disc pl-5">
                    {status.unmatched.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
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
  const [importMode, setImportMode] = useState<"match_or_replace" | "replace_students">("match_or_replace");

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
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Impor Data &amp; Unduh Template (<span className="text-blue-700">{classId}</span>)
            </h3>
            <p className="text-[11px] text-slate-500">
              Unduh template Excel/CSV siap isi atau unggah file nilai maupun cadangan JSON.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-lg font-bold px-2">
            ×
          </button>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2">
          <div className="font-bold text-emerald-900 text-[11px] uppercase">
            1. Unduh Template Siap Isi (Otomatis Memuat Nama Siswa Kelas Aktif)
          </div>
          <p className="text-[11px] text-slate-600">
            Gunakan template di bawah ini agar urutan kolom (Nama Siswa, Sumatif 1..N, SAS, Nilai Smt Lalu) langsung sesuai saat diimpor kembali.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={onDownloadTemplateExcel}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition"
            >
              <span>📥</span> Template Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={onDownloadTemplateCsv}
              className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <span>📄</span> Template CSV (.csv)
            </button>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="font-bold text-slate-800 text-[11px] uppercase">2. Pilih File untuk Diimpor</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mode Impor Excel / CSV</label>
              <select
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as "match_or_replace" | "replace_students")}
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white"
              >
                <option value="match_or_replace">Cocokkan Nama / Urutan Baris</option>
                <option value="replace_students">Ganti Daftar Siswa &amp; Nilai Kelas Ini</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">File (.xlsx, .xls, .csv, .json)</label>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.json"
                onChange={handleFileChange}
                className="w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Mendukung file <b>Template Excel/CSV</b>, file ekspor <b>VIEW_NILAI_RDM_*.xlsx</b>, maupun file cadangan penuh{" "}
            <b>Backup_Nilai_RDM_*.json</b>.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold"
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
  onCreateNewSemester,
  onToast,
}) => {
  const [archiveTitle, setArchiveTitle] = useState("");
  const [newAcademicYear, setNewAcademicYear] = useState("");
  const [newSemester, setNewSemester] = useState<"Ganjil" | "Genap">("Ganjil");
  const [carryOver, setCarryOver] = useState(true);
  const [promotionMode, setPromotionMode] = useState<"same" | "promote">("same");
  const [classMapping, setClassMapping] = useState<Record<string, string>>({});
  const [studentOverrides, setStudentOverrides] = useState<Record<string, string>>({});
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const defName = `TP ${state.academicYear || "2025/2026"} - Smt ${state.semester || "Genap"}`;
      setArchiveTitle(defName);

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
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-5 no-print"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full flex flex-col text-xs max-h-[92vh] overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 shrink-0 bg-white">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">📅 Arsip &amp; Manajemen Semester Berkelanjutan</h3>
            <p className="text-[11px] text-slate-500">
              Simpan arsip semester ini atau buat semester / tahun ajaran baru tanpa merubah data semester sebelumnya.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl font-bold px-2">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

        <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
          <div className="font-bold text-blue-900 uppercase text-[11px]">
            Status Aktif Saat Ini: TP {state.academicYear} • Smt {state.semester}
          </div>
          <p className="text-[11px] text-slate-600">
            Anda dapat menyimpan arsip semester ini kapan saja agar nilainya tersimpan permanen sebagai sejarah akademik, lalu beralih ke semester berikutnya.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              value={archiveTitle}
              onChange={(e) => setArchiveTitle(e.target.value)}
              placeholder="Nama Arsip (Cth: Smt Genap 2025/2026)"
              className="flex-1 border border-blue-300 rounded-lg px-2.5 py-1.5 font-bold bg-white text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!archiveTitle.trim()) {
                  onToast("Nama arsip tidak boleh kosong.");
                  return;
                }
                onSaveArchive(archiveTitle.trim());
                onToast(`Berhasil menyimpan arsip: ${archiveTitle.trim()}`);
              }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3.5 py-1.5 rounded-lg shadow-xs transition"
            >
              💾 Simpan Arsip Semester Ini
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-slate-800 uppercase text-[11px]">Daftar Arsip Semester Tersimpan ({archives.length})</div>
          {archives.length === 0 ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-center italic">
              Belum ada arsip semester tersimpan. Klik "Simpan Arsip Semester Ini" untuk membuat arsip pertama Anda.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {archives.map((arc) => (
                <div
                  key={arc.id}
                  className="p-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-between gap-2 transition"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">{arc.name}</div>
                    <div className="text-[10px] text-slate-500">
                      TP {arc.academicYear} • Smt {arc.semester} • Diperbarui: {new Date(arc.updatedAt).toLocaleString("id-ID")}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadArchive(arc.id);
                        onToast(`Berhasil beralih ke arsip: ${arc.name}`);
                        onClose();
                      }}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1 rounded-lg text-[11px]"
                    >
                      Buka / Muat
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(arc.data, null, 2));
                        const a = document.createElement("a");
                        a.href = dataStr;
                        a.download = `Arsip_${arc.name.replace(/\s+/g, "_")}.json`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                      }}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-2 py-1 rounded-lg text-[11px]"
                      title="Unduh Arsip JSON"
                    >
                      ⬇️ JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteArchive(arc.id);
                        onToast(`Arsip ${arc.name} berhasil dihapus.`);
                      }}
                      className="bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-2 py-1 rounded-lg text-[11px] transition shrink-0"
                      title="Hapus Arsip"
                    >
                      🗑️ Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2.5">
          <div className="font-bold text-emerald-900 uppercase text-[11px]">
            + Buat Semester / Tahun Ajaran Baru
          </div>
          <p className="text-[11px] text-slate-600">
            Mulai semester baru dengan lembar nilai bersih. Saat berganti tahun ajaran, siswa dapat dinaikkan tingkatnya secara otomatis (X → XI → XII) maupun disesuaikan per siswa.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Tahun Pelajaran Baru</label>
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
                className="w-full border border-emerald-300 rounded-lg px-2.5 py-1.5 font-bold bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Semester Baru</label>
              <select
                value={newSemester}
                onChange={(e) => setNewSemester(e.target.value as "Ganjil" | "Genap")}
                className="w-full border border-emerald-300 rounded-lg px-2.5 py-1.5 font-bold bg-white"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={carryOver}
              onChange={(e) => setCarryOver(e.target.checked)}
              className="rounded border-emerald-400 text-emerald-600 w-4 h-4"
            />
            <span className="font-bold text-emerald-950">
              Bawa serta (carry over) daftar nama siswa dari semester saat ini
            </span>
          </label>

          {carryOver && (
            <div className="bg-white border border-emerald-200 rounded-xl p-2.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  Penempatan Kelas Siswa:
                </span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPromotionMode("same")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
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
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      promotionMode === "promote"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    🎓 Naik Tingkat / Pindah Kelas
                  </button>
                </div>
              </div>

              {promotionMode === "same" && isChangingYear && (
                <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  Tahun pelajaran berubah dari <strong>{state.academicYear}</strong> ke{" "}
                  <strong>{newAcademicYear}</strong>. Pilih <strong>Naik Tingkat / Pindah Kelas</strong> jika siswa kelas X perlu naik ke XI, XI ke XII, dan XII lulus.
                </div>
              )}

              {promotionMode === "promote" && (
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-600">
                    Atur tujuan kenaikan masing-masing kelas. Klik <strong>Atur Siswa</strong> jika ada siswa yang pindah kelas atau tinggal kelas:
                  </div>
                  <div className="space-y-2">
                    {state.classes.map((srcCls) => {
                      const stList = state.classStudents[srcCls.id] || [];
                      const targetVal = classMapping[srcCls.id] || srcCls.id;
                      const isExpanded = expandedClassId === srcCls.id;
                      const overrideCount = stList.filter((st) =>
                        Boolean(studentOverrides[`${srcCls.id}::${st.id}`]),
                      ).length;

                      return (
                        <div
                          key={srcCls.id}
                          className="border border-slate-200 rounded-xl bg-slate-50/80 overflow-hidden"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2">
                            <div className="flex items-center gap-2 min-w-[140px]">
                              <span className="font-extrabold text-slate-900 text-xs">{srcCls.name}</span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                ({stList.length} siswa)
                              </span>
                            </div>

                            <div className="flex items-center gap-2 flex-1 min-w-[260px]">
                              <span className="text-slate-400 font-bold">➔</span>
                              <select
                                value={targetVal}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  setClassMapping((prev) => ({ ...prev, [srcCls.id]: nextVal }));
                                }}
                                className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white"
                              >
                                <option value="__GRADUATE__">🎓 Lulus / Alumni (Kosongkan)</option>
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
                                  setExpandedClassId((prev) => (prev === srcCls.id ? null : srcCls.id))
                                }
                                className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border transition shrink-0 ${
                                  overrideCount > 0
                                    ? "bg-amber-100 text-amber-800 border-amber-300"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                {isExpanded ? "Tutup Daftar" : "Atur Siswa"}
                                {overrideCount > 0 ? ` (${overrideCount} diubah)` : ""}
                              </button>
                            )}
                          </div>

                          {isExpanded && stList.length > 0 && (
                            <div className="border-t border-slate-200 bg-white px-3.5 py-3 grid grid-cols-1 md:grid-cols-2 gap-2 max-h-72 overflow-y-auto">
                              {stList.map((st, idx) => {
                                const ovKey = `${srcCls.id}::${st.id}`;
                                const ovVal = studentOverrides[ovKey] || "";
                                return (
                                  <div
                                    key={st.id}
                                    className="flex items-center justify-between gap-2 text-[11px] py-1 px-2 rounded-lg bg-slate-50/70 border border-slate-100"
                                  >
                                    <span className="truncate font-semibold text-slate-800" title={st.name}>
                                      {idx + 1}. {st.name}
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
                                      className={`border rounded-md px-2 py-1 text-[11px] font-bold shrink-0 max-w-[175px] ${
                                        ovVal
                                          ? "border-amber-400 bg-amber-50 text-amber-900"
                                          : "border-slate-300 bg-white text-slate-700"
                                      }`}
                                    >
                                      <option value="">
                                        Ikut Kelas ({targetVal === "__GRADUATE__" ? "Lulus" : `→ ${targetVal}`})
                                      </option>
                                      <option value="__GRADUATE__">🎓 Lulus / Keluar</option>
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

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-emerald-900">
                    <span>
                      Ringkasan: <strong>{promotionStats.promoted}</strong> naik/pindah kelas •{" "}
                      <strong>{promotionStats.stayed}</strong> tetap •{" "}
                      <strong>{promotionStats.graduated}</strong> lulus/keluar
                    </span>
                    <span className="text-[10px] text-emerald-700">
                      Kelas baru (misal X) otomatis dikosongkan untuk siswa baru.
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
                  mode: carryOver ? promotionMode : "same",
                  classMapping,
                  studentOverrides,
                });
                onToast(`Berhasil membuat Semester Baru: TP ${newAcademicYear.trim()} – Smt ${newSemester}`);
                onClose();
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-lg shadow-xs transition"
            >
              ✨ Buat Semester Baru &amp; Arsipkan Semester Ini
            </button>
          </div>
        </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3 bg-slate-50/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
