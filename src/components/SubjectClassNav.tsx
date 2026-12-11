import { ChevronDown, ChevronUp, Copy, Plus, RotateCcw, SlidersHorizontal, Trash2, X } from "lucide-react";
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
  onUpdateSubjectMetaField: (field: "teacherName" | "teacherNip" | "teacherNipLabel", value: string) => void;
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

  const inputCls =
    "w-full border border-slate-300 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-600/20 rounded-md px-2.5 py-1.5 text-xs font-medium bg-white text-slate-900 outline-none transition-colors";

  return (
    <section className="bg-white rounded-lg border border-slate-200 px-3.5 py-3 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Mapel Segmented Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-700 mr-1">Mapel</span>
          <div
            id="subjectTabsContainer"
            className="inline-flex flex-wrap items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
          >
            {state.subjects.map((s) => {
              const isActive = s.id === activeSubject.id;
              return (
                <div
                  key={s.id}
                  className={`inline-flex items-center rounded-md transition-colors duration-150 ${
                    isActive
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSubject(s.id)}
                    className={`pl-2.5 ${canDeleteSubject ? "pr-1" : "pr-2.5"} py-1 text-xs font-semibold whitespace-nowrap`}
                  >
                    {s.name}
                  </button>
                  {canDeleteSubject && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(s.id)}
                      title={`Hapus mapel ${s.name}`}
                      className={`pr-2 pl-0.5 py-1 text-xs leading-none transition-colors ${
                        isActive ? "text-emerald-200 hover:text-white" : "text-slate-400 hover:text-rose-600"
                      }`}
                    >
                      <X className="w-3 h-3" strokeWidth={2} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onAddSubject}
            className="text-xs font-semibold text-slate-600 hover:text-emerald-800 bg-white hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 px-2.5 py-1 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Mapel</span>
          </button>
          {canDeleteSubject && (
            <button
              type="button"
              id="btnDeleteActiveSubject"
              onClick={() => onDeleteSubject(activeSubject.id)}
              className="text-xs font-medium text-slate-500 hover:text-rose-700 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-2 py-1 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Hapus mata pelajaran aktif beserta seluruh nilainya"
            >
              <Trash2 className="w-3 h-3" strokeWidth={1.75} />
              <span>Hapus</span>
            </button>
          )}
        </div>

        {/* Kelas Segmented Tabs + Settings Toggle */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-700 mr-1">Kelas</span>
          <div
            id="classTabsContainer"
            className="inline-flex flex-wrap items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
          >
            {subjectClasses.map((c) => {
              const isActive = c.id === activeClassId;
              const cnt = (state.classStudents[c.id] || []).length;
              return (
                <div
                  key={c.id}
                  className={`inline-flex items-center rounded-md transition-colors duration-150 ${
                    isActive
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "text-slate-700 hover:text-slate-900 hover:bg-white/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectClass(c.id)}
                    className={`pl-2.5 ${canDeleteClass ? "pr-1" : "pr-2.5"} py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap`}
                  >
                    <span>{c.name}</span>
                    <span
                      className={`font-num text-[11px] ${
                        isActive ? "text-emerald-100" : "text-slate-500"
                      }`}
                    >
                      ({cnt})
                    </span>
                  </button>
                  {canDeleteClass && (
                    <button
                      type="button"
                      onClick={() => onDeleteClass(c.id)}
                      title={`Hapus kelas ${c.name} dari mapel ${activeSubject.name}`}
                      className={`pr-2 pl-0.5 py-1 text-xs leading-none transition-colors ${
                        isActive ? "text-emerald-200 hover:text-white" : "text-slate-400 hover:text-rose-600"
                      }`}
                    >
                      <X className="w-3 h-3" strokeWidth={2} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onAddClass}
            className="text-xs font-semibold text-slate-600 hover:text-emerald-800 bg-white hover:bg-emerald-50/60 border border-slate-200 hover:border-emerald-300 px-2.5 py-1 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Kelas</span>
          </button>
          {canDeleteClass && (
            <button
              type="button"
              id="btnDeleteActiveClass"
              onClick={() => onDeleteClass(activeClassId)}
              className="text-xs font-medium text-slate-500 hover:text-rose-700 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 px-2 py-1 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Hapus kelas aktif"
            >
              <Trash2 className="w-3 h-3" strokeWidth={1.75} />
              <span>Hapus</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPanelOpen((prev) => !prev)}
            className={`ml-0.5 text-xs font-semibold px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
              panelOpen
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Katrol &amp; Identitas</span>
            {panelOpen ? (
              <ChevronUp className="w-3.5 h-3.5 opacity-80" strokeWidth={2} />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-80" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>

      {panelOpen && (
        <div id="katrolSettingsPanel" className="mt-3 pt-3 border-t border-slate-200 space-y-3">
          {/* Sub-header unboxed metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
              <span className="font-bold text-slate-900">
                Pengaturan Kelas <span className="text-emerald-700">{activeClassId}</span>
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs text-slate-600">
                KKTP, bobot, dan kalibrasi berlaku khusus untuk kelas aktif
              </span>
            </div>
            <button
              type="button"
              onClick={onCopyClassSettings}
              className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 bg-emerald-50/70 hover:bg-emerald-100/80 border border-emerald-200 px-3 py-1 rounded-md inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Salin Pengaturan ke Kelas Lain</span>
            </button>
          </div>

          {/* Single-level hairline grid (no nested colored boxes) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-slate-50/40">
            <div className="lg:col-span-5 p-3 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 text-xs">
                  KKTP &amp; Bobot ({activeClassId})
                </span>
                <span className="text-xs text-slate-600 truncate">
                  Interval predikat mengikuti KKTP
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">KKTP</label>
                  <input
                    type="number"
                    min={50}
                    max={95}
                    value={classSettings.kktp}
                    onChange={(e) => onUpdateClassSetting("kktp", e.target.value)}
                    className={`${inputCls} font-num font-bold text-center`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sumatif (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.bobotSumatif}
                    onChange={(e) => onUpdateClassSetting("bobotSumatif", e.target.value)}
                    className={`${inputCls} font-num font-bold text-center`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">SAS (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.bobotSas}
                    onChange={(e) => onUpdateClassSetting("bobotSas", e.target.value)}
                    className={`${inputCls} font-num font-bold text-center`}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-3 flex flex-col justify-between gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 text-xs">
                  Kalibrasi / Katrol NA ({activeClassId})
                </span>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(classSettings.noDropSmtLalu)}
                      onChange={(e) => onUpdateClassSetting("noDropSmtLalu", e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>
                      Batas bawah <strong className="font-semibold">Smt Lalu</strong>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={onResetClassKatrol}
                    className="text-xs font-semibold text-slate-600 hover:text-rose-700 inline-flex items-center gap-1 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Reset Katrol</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Metode Katrol</label>
                  <select
                    value={katrolMode}
                    onChange={(e) => onUpdateClassSetting("katrolMode", e.target.value)}
                    className={`${inputCls} font-semibold`}
                  >
                    <option value="none">Tanpa Katrol NA (Murni)</option>
                    <option value="linear">Katrol Proporsional (Min-Max)</option>
                    <option value="floor">Katrol Batas Bawah (KKTP)</option>
                    <option value="boost">Tambah Poin Tetap (+Poin)</option>
                  </select>
                </div>
                <div className={`sm:col-span-3 ${showParam1 ? "" : "opacity-40 pointer-events-none"}`}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    {katrolMode === "boost" ? "Tambah (+)" : "Target Min"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.katrolMin ?? 75}
                    onChange={(e) => onUpdateClassSetting("katrolMin", e.target.value)}
                    className={`${inputCls} font-num font-bold text-center`}
                  />
                </div>
                <div className={`sm:col-span-3 ${showParam2 ? "" : "opacity-40 pointer-events-none"}`}>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Target Maks</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={classSettings.katrolMax ?? 95}
                    onChange={(e) => onUpdateClassSetting("katrolMax", e.target.value)}
                    className={`${inputCls} font-num font-bold text-center`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* School & Teacher Identity Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 pt-0.5 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nama Sekolah</label>
              <input
                type="text"
                value={state.schoolName || ""}
                onChange={(e) => onUpdateMetaField("schoolName", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tahun Pelajaran</label>
              {hasArchives ? (
                <select
                  value={currentAcademicYear || archiveYears[0] || ""}
                  onChange={(e) => onUpdateMetaField("academicYear", e.target.value)}
                  title="Pilih Tahun Pelajaran dari arsip semester yang tersimpan"
                  className={`${inputCls} font-num`}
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
                  className={`${inputCls} font-num`}
                />
              )}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={state.semester || "Genap"}
                onChange={(e) => onUpdateMetaField("semester", e.target.value)}
                className={inputCls}
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Titimangsa</label>
              <input
                type="text"
                placeholder="Cikaramas, 15 Juni 2026"
                value={state.titimangsa || getDefaultTitimangsa(state.schoolName)}
                onChange={(e) => onUpdateMetaField("titimangsa", e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Kepala Sekolah</label>
              <input
                type="text"
                placeholder="Nama Kepala"
                value={state.principalName || ""}
                onChange={(e) => onUpdateMetaField("principalName", e.target.value)}
                className={inputCls}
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
                <span className="text-[11px] font-semibold text-slate-700">Kepala</span>
              </div>
              <input
                type="text"
                placeholder="Nomor Identitas"
                value={state.principalNip || ""}
                onChange={(e) => onUpdateMetaField("principalNip", e.target.value)}
                className={`${inputCls} font-num`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nama Guru Mapel</label>
              <input
                type="text"
                value={activeSubject.teacherName || ""}
                onChange={(e) => onUpdateSubjectMetaField("teacherName", e.target.value)}
                className={inputCls}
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
                <span className="text-[11px] font-semibold text-slate-700">Guru</span>
              </div>
              <input
                type="text"
                placeholder="Nomor Identitas"
                value={activeSubject.teacherNip || ""}
                onChange={(e) => onUpdateSubjectMetaField("teacherNip", e.target.value)}
                className={`${inputCls} font-num`}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
