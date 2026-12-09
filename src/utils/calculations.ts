import { createDefaultClassSetting } from "../data/initialState";
import type {
  ClassRef,
  ClassSetting,
  ColumnKatrolConfig,
  ComputedStudentRow,
  IntervalBounds,
  PredikatInfo,
  RdmAppState,
  SubjectData,
} from "../types/rdm";

export function getActiveSubject(state: RdmAppState): SubjectData {
  return state.subjects.find((s) => s.id === state.activeSubjectId) || state.subjects[0];
}

export function getSubjectClasses(state: RdmAppState, subj: SubjectData): ClassRef[] {
  if (!subj) return state.classes || [];
  if (!Array.isArray(subj.classes) || subj.classes.length === 0) {
    subj.classes = (state.classes || []).map((c) => ({ id: c.id, name: c.name }));
  }
  return subj.classes;
}

export function getActiveClassId(state: RdmAppState, subj: SubjectData): string {
  const clsList = getSubjectClasses(state, subj);
  const found = clsList.find((c) => c.id === state.activeClassId);
  return found ? found.id : clsList[0]?.id || "X-1";
}

export function getActiveClassSettings(subj: SubjectData, classId: string): ClassSetting {
  if (!subj.classSettings[classId]) {
    subj.classSettings[classId] = createDefaultClassSetting(73, 10);
  }
  return subj.classSettings[classId];
}

export function getSumatifColumnCount(subj: SubjectData, classId: string): number {
  const cs = getActiveClassSettings(subj, classId);
  return Math.max(1, cs.tps ? cs.tps.length : 10);
}

export function applyColumnKatrol(
  rawValues: Array<number | null>,
  cfg: ColumnKatrolConfig | undefined,
  kktp: number,
): Array<number | null> {
  if (!cfg || cfg.mode === "none") return rawValues;

  const validNums = rawValues
    .filter((v): v is number => v !== null && v !== undefined && !Number.isNaN(Number(v)))
    .map(Number);

  if (validNums.length === 0) return rawValues;

  const minRaw = Math.min(...validNums);
  const maxRaw = Math.max(...validNums);

  return rawValues.map((v) => {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return null;
    const num = Number(v);
    let out = num;

    if (cfg.mode === "floor") {
      out = Math.max(kktp, num);
    } else if (cfg.mode === "boost") {
      out = num + (Number(cfg.boost ?? cfg.min) || 0);
    } else if (cfg.mode === "linear") {
      const tMin = Number(cfg.min ?? 75);
      const tMax = Number(cfg.max ?? 95);
      if (maxRaw === minRaw) {
        out = Math.max(tMin, Math.min(tMax, num));
      } else {
        out = tMin + ((num - minRaw) / (maxRaw - minRaw)) * (tMax - tMin);
      }
    }
    return Math.floor(Math.max(0, Math.min(100, out)));
  });
}

export function getIntervalBounds(kktp: number): IntervalBounds {
  const k = Math.max(50, Math.min(95, Math.round(Number(kktp) || 73)));
  const span = 100 - k;
  const step = Math.max(1, Math.floor(span / 3));
  const cbMin = k;
  const cbMax = Math.min(98, k + step);
  const bMin = cbMax + 1;
  const bMax = Math.min(99, bMin + step);
  const sbMin = bMax + 1;
  return { k, cbMin, cbMax, bMin, bMax, sbMin };
}

export function getPredikatInfo(score: number | null, kktp: number): PredikatInfo {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return {
      label: "-",
      desc: "Belum diisi",
      badgeCls: "bg-slate-100 text-slate-500 border-slate-300",
    };
  }
  const s = Number(score);
  const b = getIntervalBounds(kktp);
  if (s >= b.sbMin) {
    return {
      label: "SB",
      desc: "Sangat Baik (A)",
      badgeCls: "bg-emerald-100 text-emerald-800 border-emerald-300",
    };
  }
  if (s >= b.bMin) {
    return {
      label: "B",
      desc: "Baik (B)",
      badgeCls: "bg-sky-100 text-sky-800 border-sky-300",
    };
  }
  if (s >= b.cbMin) {
    return {
      label: "CB",
      desc: "Cukup Baik (C)",
      badgeCls: "bg-amber-100 text-amber-800 border-amber-300",
    };
  }
  return {
    label: "BT",
    desc: "Belum Tuntas (D)",
    badgeCls: "bg-rose-100 text-rose-800 border-rose-300",
  };
}

export function computeClassRows(
  state: RdmAppState,
  subj: SubjectData,
  classId: string,
): ComputedStudentRow[] {
  const students = state.classStudents[classId] || [];
  const cs = getActiveClassSettings(subj, classId);
  const sumatifCount = getSumatifColumnCount(subj, classId);
  const kktp = Number(cs.kktp) || 73;
  const bSum = Number(cs.bobotSumatif ?? 60);
  const bSas = Number(cs.bobotSas ?? 40);
  const totalBobot = bSum + bSas || 100;

  const scoresMap = subj.scoresByClass[classId] || {};

  // 1. Katrol per kolom Sumatif
  const effSumCols: Array<Array<number | null>> = [];
  for (let c = 0; c < sumatifCount; c++) {
    const rawCol = students.map((st) => {
      const rec = scoresMap[st.id];
      return rec && Array.isArray(rec.s) && rec.s[c] !== undefined ? rec.s[c] : null;
    });
    effSumCols[c] = applyColumnKatrol(rawCol, cs.colKatrol[`s_${c}`], kktp);
  }

  // 2. Katrol kolom SAS
  const rawSasCol = students.map((st) => (scoresMap[st.id] ? scoresMap[st.id].sas : null));
  const effSasCol = applyColumnKatrol(rawSasCol, cs.colKatrol["sas"], kktp);

  // 3. Hitung R dan NA Awal
  const baseRows = students.map((st, idx) => {
    const rawRec = scoresMap[st.id] || { s: [], sas: null, smtLalu: null };
    const effSumRow: Array<number | null> = [];
    const filledSum: number[] = [];
    for (let c = 0; c < sumatifCount; c++) {
      const v = effSumCols[c][idx];
      effSumRow.push(v);
      if (v !== null && v !== undefined && !Number.isNaN(Number(v))) {
        filledSum.push(Number(v));
      }
    }
    const avgSum =
      filledSum.length > 0 ? Math.round(filledSum.reduce((a, b) => a + b, 0) / filledSum.length) : null;
    const effSas = effSasCol[idx];

    let naAwal: number | null = null;
    if (avgSum !== null && effSas !== null && !Number.isNaN(Number(effSas))) {
      naAwal = Math.round((avgSum * bSum + Number(effSas) * bSas) / totalBobot);
    } else if (avgSum !== null) {
      naAwal = avgSum;
    } else if (effSas !== null && !Number.isNaN(Number(effSas))) {
      naAwal = Math.round(Number(effSas));
    }

    return {
      student: st,
      rawRec,
      effSumRow,
      effSas,
      avgSum,
      naAwal,
    };
  });

  // 4. Katrol Nilai Akhir (NA RDM)
  const validNaAwal = baseRows
    .map((r) => r.naAwal)
    .filter((v): v is number => v !== null && !Number.isNaN(v));
  const minNa = validNaAwal.length > 0 ? Math.min(...validNaAwal) : 0;
  const maxNa = validNaAwal.length > 0 ? Math.max(...validNaAwal) : 100;

  return baseRows.map((r) => {
    let naRdm: number | null = null;
    if (r.naAwal !== null) {
      let cal = r.naAwal;
      if (cs.katrolMode === "floor") {
        cal = Math.max(kktp, r.naAwal);
      } else if (cs.katrolMode === "boost") {
        cal = r.naAwal + (Number(cs.katrolMin) || 0);
      } else if (cs.katrolMode === "linear") {
        const tMin = Number(cs.katrolMin ?? 75);
        const tMax = Number(cs.katrolMax ?? 95);
        if (maxNa === minNa) {
          cal = Math.max(tMin, Math.min(tMax, r.naAwal));
        } else {
          cal = tMin + ((r.naAwal - minNa) / (maxNa - minNa)) * (tMax - tMin);
        }
      }

      if (cs.noDropSmtLalu && r.rawRec.smtLalu !== null && !Number.isNaN(Number(r.rawRec.smtLalu))) {
        cal = Math.max(cal, Number(r.rawRec.smtLalu));
      }

      naRdm = Math.round(Math.max(0, Math.min(100, cal)));
    }

    return {
      ...r,
      naRdm,
      predInfo: getPredikatInfo(naRdm, kktp),
    };
  });
}

export function getDefaultTitimangsa(schoolName: string): string {
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const now = new Date();
  const schoolWords = String(schoolName || "Cikaramas").trim().split(/\s+/);
  const city = schoolWords[schoolWords.length - 1] || "Cikaramas";
  return `${city}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function generateAssessmentDocFaviconDataUrl(): string {
  if (typeof document === "undefined") return "";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.beginPath();
    ctx.arc(32, 32, 30.5, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "#5962B2");
    grad.addColorStop(1, "#485098");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(20, 14);
    ctx.lineTo(44, 14);
    ctx.quadraticCurveTo(46, 14, 46, 16);
    ctx.lineTo(46, 40);
    ctx.lineTo(38, 48);
    ctx.lineTo(20, 48);
    ctx.quadraticCurveTo(18, 48, 18, 46);
    ctx.lineTo(18, 16);
    ctx.quadraticCurveTo(18, 14, 20, 14);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(38, 48);
    ctx.lineTo(38, 40);
    ctx.lineTo(46, 40);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(23, 21);
    ctx.lineTo(41, 21);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(32, 33, 8.2, -0.45 * Math.PI, 1.38 * Math.PI);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(28.5, 37.5);
    ctx.lineTo(32, 27.5);
    ctx.lineTo(35.5, 37.5);
    ctx.moveTo(29.6, 34.5);
    ctx.lineTo(34.4, 34.5);
    ctx.stroke();

    return canvas.toDataURL("image/png");
  } catch {
    return "";
  }
}

export function calcColMean(vals: Array<number | string | null | undefined>): string {
  const clean = vals
    .filter((v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v)))
    .map(Number);
  return clean.length > 0 ? (clean.reduce((a, b) => a + b, 0) / clean.length).toFixed(1) : "-";
}

export function suggestNextLevelClass(className: string): {
  target: string | null;
  isGraduating: boolean;
} {
  const trimmed = (className || "").trim();
  if (!trimmed) return { target: null, isGraduating: false };

  const romanRules: Array<{ pattern: RegExp; next: string | null }> = [
    { pattern: /^XII(?=$|[-_\s.])/i, next: null },
    { pattern: /^XI(?=$|[-_\s.])/i, next: "XII" },
    { pattern: /^X(?=$|[-_\s.])/i, next: "XI" },
    { pattern: /^IX(?=$|[-_\s.])/i, next: null },
    { pattern: /^VIII(?=$|[-_\s.])/i, next: "IX" },
    { pattern: /^VII(?=$|[-_\s.])/i, next: "VIII" },
    { pattern: /^VI(?=$|[-_\s.])/i, next: null },
    { pattern: /^V(?=$|[-_\s.])/i, next: "VI" },
    { pattern: /^IV(?=$|[-_\s.])/i, next: "V" },
    { pattern: /^III(?=$|[-_\s.])/i, next: "IV" },
    { pattern: /^II(?=$|[-_\s.])/i, next: "III" },
    { pattern: /^I(?=$|[-_\s.])/i, next: "II" },
  ];

  for (const rule of romanRules) {
    if (rule.pattern.test(trimmed)) {
      if (rule.next === null) return { target: null, isGraduating: true };
      return { target: trimmed.replace(rule.pattern, rule.next), isGraduating: false };
    }
  }

  const numMatch = trimmed.match(/^(1[0-2]|[1-9])(?=$|[-_\s.A-Za-z])/);
  if (numMatch) {
    const level = Number(numMatch[1]);
    if (level === 12 || level === 9 || level === 6) {
      return { target: null, isGraduating: true };
    }
    return {
      target: String(level + 1) + trimmed.slice(numMatch[1].length),
      isGraduating: false,
    };
  }

  return { target: trimmed, isGraduating: false };
}

