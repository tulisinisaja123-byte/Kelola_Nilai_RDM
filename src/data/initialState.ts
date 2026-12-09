import type { ClassSetting, RdmAppState } from "../types/rdm";
import defaultData from "./defaultData.json";

export const OFFLINE_STORAGE_KEY = "rdm_sumatif_calibration_v2_offline_v3";

export function createDefaultClassSetting(kktp = 73, sumatifCount = 10): ClassSetting {
  return {
    kktp,
    bobotSumatif: 60,
    bobotSas: 40,
    katrolMode: "none",
    katrolMin: 75,
    katrolMax: 95,
    noDropSmtLalu: false,
    colKatrol: {},
    tps: Array.from({ length: sumatifCount }, () => ""),
  };
}

export function createInitialSeedState(): RdmAppState {
  return JSON.parse(JSON.stringify(defaultData)) as RdmAppState;
}

export function seedInitialScoresIfEmpty(state: RdmAppState): void {
  if (!state.classes) state.classes = [];
  if (!state.classStudents) state.classStudents = {};
  if (!state.subjects) state.subjects = [];
  if (!state.colWidths) state.colWidths = {};
  if (state.titimangsa === undefined) state.titimangsa = "";
  if (state.principalName === undefined) state.principalName = "";
  if (state.principalNip === undefined) state.principalNip = "";

  if (state.semesterArchives) {
    const seenMap: Record<string, string> = {};
    const cleanedArchives: Record<string, any> = {};
    Object.entries(state.semesterArchives).forEach(([id, arc]) => {
      const key = `${arc.academicYear}_${arc.semester}`;
      if (!seenMap[key]) {
        seenMap[key] = id;
        cleanedArchives[id] = arc;
      } else {
        const existing = cleanedArchives[seenMap[key]];
        if (new Date(arc.updatedAt || 0) > new Date(existing.updatedAt || 0)) {
          delete cleanedArchives[seenMap[key]];
          cleanedArchives[id] = arc;
          seenMap[key] = id;
        }
      }
    });
    state.semesterArchives = cleanedArchives;
  }

  state.subjects.forEach((subj) => {
    if (!subj.classSettings) subj.classSettings = {};
    if (!subj.scoresByClass) subj.scoresByClass = {};
    if (!Array.isArray(subj.classes) || subj.classes.length === 0) {
      subj.classes = state.classes.map((c) => ({ id: c.id, name: c.name }));
    }
    subj.classes.forEach((cls) => {
      if (!state.classStudents[cls.id]) state.classStudents[cls.id] = [];
      if (!subj.classSettings[cls.id]) {
        subj.classSettings[cls.id] = {
          kktp: 73,
          bobotSumatif: 60,
          bobotSas: 40,
          katrolMode: "none",
          katrolMin: 75,
          katrolMax: 95,
          noDropSmtLalu: false,
          colKatrol: {},
          tps: Array.from({ length: 10 }, () => ""),
        };
      }
      const cs = subj.classSettings[cls.id];
      if (!cs.colKatrol) cs.colKatrol = {};
      if (!Array.isArray(cs.tps) || cs.tps.length === 0) {
        cs.tps = Array.from({ length: 10 }, () => "");
      }
      if (!subj.scoresByClass[cls.id]) subj.scoresByClass[cls.id] = {};
      const stList = state.classStudents[cls.id];
      stList.forEach((st) => {
        if (!subj.scoresByClass[cls.id][st.id]) {
          subj.scoresByClass[cls.id][st.id] = {
            s: Array.from({ length: cs.tps.length }, () => null),
            sas: null,
            smtLalu: null,
          };
        }
      });
    });
  });
}

export function loadInitialAppState(): RdmAppState {
  try {
    const saved = localStorage.getItem(OFFLINE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as RdmAppState;
      if (parsed && Array.isArray(parsed.subjects) && parsed.subjects.length > 0) {
        seedInitialScoresIfEmpty(parsed);
        return parsed;
      }
    }
  } catch {
    // fallback ke data bawaan
  }
  const initial = createInitialSeedState();
  seedInitialScoresIfEmpty(initial);
  return initial;
}
