import React, { useState } from "react";
import type { ClassRef, ClassSetting, KatrolMode, RdmAppState, SubjectData } from "../types/rdm";
import { getDefaultTitimangsa } from "../utils/calculations";

interface SubjectClassNavProps {
  state: RdmAppState;
  activeSubject: SubjectData;
  activeClassId: string;
  subjectClasses: ClassRef[];
  classSettings: ClassSetting;
  onSelectSubject: (id: string) => void;
  onAddSubject: () => void;
  onDeleteSubject: (id: string) => void;
  onSelectClass: (id: string) => void;
  onAddClass: () => void;
  onDeleteClass: (id: string) => void;
  onUpdateMetaField: (field: keyof RdmAppState, value: string) => void;
  onUpdateSubjectMetaField: (field: "teacherName" | "teacherNip", value: string) => void;
  onUpdateClassSetting: (
    field: "kktp" | "bobotSumatif" | "bobotSas" | "katrolMode" | "katrolMin" | "katrolMax" | "noDropSmtLalu",
    value: string | number | boolean,
  ) => void;
  onResetClassKatrol: () => void;
  onCopyClassSettings: () => void;
}

export const SubjectClassNav: React.FC<SubjectClassNavProps> = ({
  state,
  activeSubject,
  activeClassId,
  subjectClasses,
  classSettings,
  onSelectSubject,
  onAddSubject,
  onDeleteSubject,
  onSelectClass,
  onAddClass,
  onDeleteClass,
  onUpdateMetaField,
  onUpdateSubjectMetaField,
  onUpdateClassSetting,
  onResetClassKatrol,
  onCopyClassSettings,
}) => {
  const [panelOpen, setPanelOpen] = useState(true);
  const canDeleteSubject = state.subjects.length > 1;
  const canDeleteClass = subjectClasses.length > 1;
  const katrolMode: KatrolMode = classSettings.katrolMode || "none";

  const showParam1 = katrolMode === "linear" || katrolMode === "boost";
  const showParam2 = katrolMode === "linear";

  const archives = Object.values(state.semesterArchives || {});
  const hasArchives = archives.length > 0;
  const archiveYears = Array.from(
    new Set(archives.map((arc) => (arc.academicYear || "").trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  const currentAcademicYear = (state.academicYear || "").trim();
  const hasCurrentYearInArchives =
    currentAcademicYear !== "" && archiveYears.includes(currentAcademicYear);

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm px-3.5 py-2.5 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">MAPEL:</span>
          <div id="subjectTabsContainer" className="flex flex-wrap items-center gap-1.5">
            {state.subjects.map((s) => {
              const isActive = s.id === activeSubject.id;
              return (
                <div
                  key={s.id}
                  className={`inline-flex items-center rounded-full transition ${
                    isActive ? "bg-blue-600 text-white shadow-xs" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSubject(s.id)}
                    className={`pl-3 ${canDeleteSubject ? "pr-1.5" : "pr-3"} py-1 text-xs font-bold`}
                  >
                    {s.name}
                  </button>
                  {canDeleteSubject && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(s.id)}
                      title={`Hapus mapel ${s.name}`}
                      className={`pr-2.5 pl-0.5 py-1 text-xs font-extrabold leading-none transition ${
                        isActive ? "text-blue-100 hover:text-rose-200" : "text-slate-400 hover:text-rose-600"
                      }`}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onAddSubject}
            className="text-xs font-semibold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-dashed border-slate-300 hover:border-blue-400 px-2.5 py-1 rounded-full transition"
          >
            + Mapel
          </button>
          {canDeleteSubject && (
            <button
              type="button"
              id="btnDeleteActiveSubject"
              onClick={() => onDeleteSubject(activeSubject.id)}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-full transition"
              title="Hapus mata pelajaran aktif beserta seluruh nilainya"
            >
              Hapus Mapel
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">KELAS:</span>
          <div id="classTabsContainer" className="flex flex-wrap items-center gap-1.5">
            {subjectClasses.map((c) => {
              const isActive = c.id === activeClassId;
              const cnt = (state.classStudents[c.id] || []).length;
              return (
                <div
                  key={c.id}
                  className={`inline-flex items-center rounded-full transition ${
                    isActive ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectClass(c.id)}
                    className={`pl-3 ${canDeleteClass ? "pr-1.5" : "pr-3"} py-1 text-xs font-bold flex items-center gap-1.5`}
                  >
                    <span>{c.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? "bg-emerald-800/60 text-emerald-100" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {cnt}
                    </span>
                  </button>
                  {canDeleteClass && (
                    <button
                      type="button"
                      onClick={() => onDeleteClass(c.id)}
                      title={`Hapus kelas ${c.name} dari mapel ${activeSubject.name}`}
                      className={`pr-2.5 pl-0.5 py-1 text-xs font-extrabold leading-none transition ${
                        isActive ? "text-emerald-100 hover:text-rose-200" : "text-slate-400 hover:text-rose-600"
                      }`}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onAddClass}
            className="text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50 border border-dashed border-slate-300 hover:border-emerald-400 px-2.5 py-1 rounded-full transition"
          >
            + Kelas
          </button>
          {canDeleteClass && (
            <button
              type="button"
              id="btnDeleteActiveClass"
              onClick={() => onDeleteClass(activeClassId)}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-full transition"
              title="Hapus kelas aktif"
            >
              Hapus Kelas
            </button>
          )}
          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            className="ml-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 shadow-xs transition"
          >
            <span>Atur Katrol &amp; Bobot</span>
            <span className="text-[10px]">{panelOpen ? "▲" : "▼"}</span>
          </button>
        </div>
      </div>

      {panelOpen && (
        <div id="katrolSettingsPanel" className="mt-2 pt-2 border-t border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Pengaturan Kelas <span className="underline">{activeClassId}</span>
              </span>
              <span className="text-[10px] text-slate-500">
                KKTP, Bobot &amp; Katrol berlaku khusus untuk kelas aktif.
              </span>
            </div>
            <button
              type="button"
              onClick={onCopyClassSettings}
              className="text-[10px] font-bold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md transition"
            >
              Salin Pengaturan ke Kelas Lain
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 text-xs">
            <div className="lg:col-span-5 bg-blue-50/60 rounded-lg px-2.5 py-2 border border-blue-200 flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-blue-900 uppercase text-[10px] tracking-wide">
                  KKTP &amp; Bobot ({activeClassId})
                </span>
                <span className="text-[10px] text-slate-500 truncate">
                  Interval predikat otomatis dari KKTP
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="block text-[10px] text-slate-600 mb-0.5">KKTP</label>
                  <input
                    type="number"
                    min={50}
                    max={95}
                    value={classSettings.kktp}
                    onChange={(e) => onUpdateClassSetting("kktp", e.target.value)}
                    className="w-full border border-blue-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-center bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-600 mb-0.5">Sumatif (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.bobotSumatif}
                    onChange={(e) => onUpdateClassSetting("bobotSumatif", e.target.value)}
                    className="w-full border border-blue-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-center bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-600 mb-0.5">SAS (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.bobotSas}
                    onChange={(e) => onUpdateClassSetting("bobotSas", e.target.value)}
                    className="w-full border border-blue-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-center bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-emerald-50/60 rounded-lg px-2.5 py-2 border border-emerald-200 flex flex-col justify-between gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-emerald-900 uppercase text-[10px] tracking-wide">
                  Kalibrasi / Katrol NA ({activeClassId})
                </span>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1 text-[10px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(classSettings.noDropSmtLalu)}
                      onChange={(e) => onUpdateClassSetting("noDropSmtLalu", e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    <span>
                      Min = <b>Smt Lalu</b>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={onResetClassKatrol}
                    className="text-[10px] font-semibold text-rose-600 hover:underline"
                  >
                    Reset Katrol
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                <div className="sm:col-span-6">
                  <label className="block text-[10px] text-slate-600 mb-0.5">Metode Katrol</label>
                  <select
                    value={katrolMode}
                    onChange={(e) => onUpdateClassSetting("katrolMode", e.target.value)}
                    className="w-full border border-emerald-300 rounded px-1.5 py-0.5 text-[11px] font-semibold bg-white"
                  >
                    <option value="none">Tanpa Katrol NA (Murni)</option>
                    <option value="linear">Katrol Proporsional (Min-Max)</option>
                    <option value="floor">Katrol Batas Bawah (KKTP)</option>
                    <option value="boost">Tambah Poin Tetap (+Poin)</option>
                  </select>
                </div>
                <div className={`sm:col-span-3 ${showParam1 ? "" : "opacity-40 pointer-events-none"}`}>
                  <label className="block text-[10px] text-slate-600 mb-0.5">
                    {katrolMode === "boost" ? "Tambah (+)" : "Target Min"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.katrolMin ?? 75}
                    onChange={(e) => onUpdateClassSetting("katrolMin", e.target.value)}
                    className="w-full border border-emerald-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-center bg-white"
                  />
                </div>
                <div className={`sm:col-span-3 ${showParam2 ? "" : "opacity-40 pointer-events-none"}`}>
                  <label className="block text-[10px] text-slate-600 mb-0.5">Target Maks</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.katrolMax ?? 95}
                    onChange={(e) => onUpdateClassSetting("katrolMax", e.target.value)}
                    className="w-full border border-emerald-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-center bg-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg px-2.5 py-2 border border-slate-200">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 text-xs">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Nama Sekolah</label>
                <input
                  type="text"
                  value={state.schoolName || ""}
                  onChange={(e) => onUpdateMetaField("schoolName", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Tahun Pelajaran</label>
                {hasArchives ? (
                  <select
                    value={currentAcademicYear || archiveYears[0] || ""}
                    onChange={(e) => onUpdateMetaField("academicYear", e.target.value)}
                    title="Pilih Tahun Pelajaran dari arsip semester yang tersimpan"
                    className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                  >
                    {!hasCurrentYearInArchives && currentAcademicYear && (
                      <option value={currentAcademicYear}>
                        {currentAcademicYear} (Belum Diarsip)
                      </option>
                    )}
                    {archiveYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={state.academicYear || ""}
                    onChange={(e) => onUpdateMetaField("academicYear", e.target.value)}
                    placeholder="2026/2027"
                    className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Semester</label>
                <select
                  value={state.semester || "Genap"}
                  onChange={(e) => onUpdateMetaField("semester", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Titimangsa</label>
                <input
                  type="text"
                  placeholder="Cikaramas, 15 Juni 2026"
                  value={state.titimangsa || getDefaultTitimangsa(state.schoolName)}
                  onChange={(e) => onUpdateMetaField("titimangsa", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Kepala Sekolah</label>
                <input
                  type="text"
                  placeholder="Nama Kepala"
                  value={state.principalName || ""}
                  onChange={(e) => onUpdateMetaField("principalName", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">NIP / NBM Kepala</label>
                <input
                  type="text"
                  placeholder="NIP / NBM"
                  value={state.principalNip || ""}
                  onChange={(e) => onUpdateMetaField("principalNip", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Nama Guru Mapel</label>
                <input
                  type="text"
                  value={activeSubject.teacherName || ""}
                  onChange={(e) => onUpdateSubjectMetaField("teacherName", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">NIP / NBM Guru</label>
                <input
                  type="text"
                  placeholder="NIP / NBM"
                  value={activeSubject.teacherNip || ""}
                  onChange={(e) => onUpdateSubjectMetaField("teacherNip", e.target.value)}
                  className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px] font-medium bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
