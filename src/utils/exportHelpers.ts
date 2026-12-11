import JSZip from "jszip";
import XLSX from "xlsx-js-style";
import type { RdmAppState, SubjectData } from "../types/rdm";
import {
  computeClassRows,
  getActiveClassId,
  getActiveClassSettings,
  getActiveSubject,
  getDefaultTitimangsa,
  getIntervalBounds,
  getSubjectClasses,
  getSumatifColumnCount,
} from "./calculations";

export function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function triggerDownload(content: BlobPart, mime: string, filename: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseScoreCell(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).replace(",", ".").trim();
  if (str === "" || str === "-") return null;
  const num = Number(str);
  if (Number.isNaN(num)) return null;
  return Math.max(0, Math.min(100, num));
}

export function createStyledSheetForClass(
  state: RdmAppState,
  subj: SubjectData,
  classId: string,
): Record<string, any> {
  const cs = getActiveClassSettings(subj, classId);
  const sumatifCount = getSumatifColumnCount(subj, classId);
  const rows = computeClassRows(state, subj, classId);
  const kktp = Number(cs.kktp) || 73;

  const borderThin = {
    top: { style: "thin", color: { rgb: "000000" } },
    bottom: { style: "thin", color: { rgb: "000000" } },
    left: { style: "thin", color: { rgb: "000000" } },
    right: { style: "thin", color: { rgb: "000000" } },
  };
  const fontBase = { name: "Times New Roman", sz: 10, color: { rgb: "000000" } };
  const fontBold = { name: "Times New Roman", sz: 10, bold: true, color: { rgb: "000000" } };
  const fontTitle = { name: "Times New Roman", sz: 12, bold: true, color: { rgb: "000000" } };
  const headerFill = { fgColor: { rgb: "D9E1F2" } };

  const styleTitle = { font: fontTitle, alignment: { horizontal: "center", vertical: "center" } };
  const styleMetaLabel = { font: fontBold, alignment: { horizontal: "left", vertical: "center" } };
  const styleMetaVal = { font: fontBold, alignment: { horizontal: "left", vertical: "center" } };
  const styleHeader = {
    font: fontBold,
    fill: headerFill,
    border: borderThin,
    alignment: { horizontal: "center", vertical: "center", wrapText: true },
  };
  const styleCellCenter = { font: fontBase, border: borderThin, alignment: { horizontal: "center", vertical: "center" } };
  const styleCellCenterBold = { font: fontBold, border: borderThin, alignment: { horizontal: "center", vertical: "center" } };
  const styleCellLeft = { font: fontBase, border: borderThin, alignment: { horizontal: "left", vertical: "center" } };

  const ws: Record<string, any> = {};
  const merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = [];
  const setCell = (r: number, c: number, v: unknown, style: any, zFmt?: string) => {
    const ref = XLSX.utils.encode_cell({ r, c });
    const cell: Record<string, any> = { v: v === undefined || v === null ? "" : v, s: style };
    if (typeof v === "number" && !Number.isNaN(v)) {
      cell.t = "n";
      if (zFmt) cell.z = zFmt;
    } else {
      cell.t = "s";
    }
    ws[ref] = cell;
  };

  const colR = 2 + sumatifCount;
  const colSas = colR + 1;
  const colNa = colR + 2;
  const colPred = colR + 3;
  const colSmtLalu = colR + 4;
  const colKet = colR + 5;
  const colSideCode = colKet + 2;
  const colSideDesc = colKet + 3;

  setCell(0, 0, "DAFTAR NILAI SUMATIF", styleTitle);
  merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: colKet } });

  setCell(1, 0, (state.schoolName || "MAS MUHAMMADIYAH CIKARAMAS").toUpperCase(), styleTitle);
  merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: colKet } });

  const metaRightCol = Math.max(6, colR - 1);
  setCell(2, 0, "Kelas", styleMetaLabel);
  merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: 1 } });
  setCell(2, 2, classId, styleMetaVal);
  setCell(2, metaRightCol, "Semester", styleMetaLabel);
  merges.push({ s: { r: 2, c: metaRightCol }, e: { r: 2, c: metaRightCol + 1 } });
  setCell(2, metaRightCol + 2, `: ${state.semester || "Genap"}`, styleMetaVal);
  merges.push({ s: { r: 2, c: metaRightCol + 2 }, e: { r: 2, c: colKet } });

  setCell(3, 0, "Mata Pelajaran", styleMetaLabel);
  merges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: 1 } });
  setCell(3, 2, subj.name, styleMetaVal);
  merges.push({ s: { r: 3, c: 2 }, e: { r: 3, c: 4 } });
  setCell(3, metaRightCol, "Tahun Pelajaran", styleMetaLabel);
  merges.push({ s: { r: 3, c: metaRightCol }, e: { r: 3, c: metaRightCol + 1 } });
  setCell(3, metaRightCol + 2, `: ${state.academicYear || "2025/2026"}`, styleMetaVal);
  merges.push({ s: { r: 3, c: metaRightCol + 2 }, e: { r: 3, c: colKet } });

  setCell(4, 0, "KKTP", styleMetaLabel);
  merges.push({ s: { r: 4, c: 0 }, e: { r: 4, c: 1 } });
  setCell(4, 2, kktp, styleMetaVal);
  setCell(4, metaRightCol, "Bobot", styleMetaLabel);
  merges.push({ s: { r: 4, c: metaRightCol }, e: { r: 4, c: metaRightCol + 1 } });
  setCell(4, metaRightCol + 2, Number(cs.bobotSumatif) || 60, {
    ...styleMetaVal,
    alignment: { horizontal: "center", vertical: "center" },
  });
  setCell(4, metaRightCol + 3, Number(cs.bobotSas) || 40, {
    ...styleMetaVal,
    alignment: { horizontal: "center", vertical: "center" },
  });

  setCell(5, 0, "NO", styleHeader);
  setCell(6, 0, "", styleHeader);
  merges.push({ s: { r: 5, c: 0 }, e: { r: 6, c: 0 } });

  setCell(5, 1, "NAMA SISWA", styleHeader);
  setCell(6, 1, "", styleHeader);
  merges.push({ s: { r: 5, c: 1 }, e: { r: 6, c: 1 } });

  setCell(5, 2, "SUMATIF (LINGKUP MATERI / TP)", styleHeader);
  for (let c = 3; c <= colR; c++) setCell(5, c, "", styleHeader);
  merges.push({ s: { r: 5, c: 2 }, e: { r: 5, c: colR } });

  for (let c = 0; c < sumatifCount; c++) {
    setCell(6, 2 + c, c + 1, styleHeader);
  }
  setCell(6, colR, "R", styleHeader);

  const singleHeaders = [
    { col: colSas, label: "SAS" },
    { col: colNa, label: "NA" },
    { col: colPred, label: "PRED" },
    { col: colSmtLalu, label: "NILAI\nSMT\nLALU" },
    { col: colKet, label: "KET. SMT\nLALU" },
  ];
  singleHeaders.forEach((h) => {
    setCell(5, h.col, h.label, styleHeader);
    setCell(6, h.col, "", styleHeader);
    merges.push({ s: { r: 5, c: h.col }, e: { r: 6, c: h.col } });
  });

  const bounds = getIntervalBounds(kktp);
  setCell(5, colSideCode, "KODE", styleHeader);
  setCell(5, colSideDesc, "INTERVAL KETERCAPAIAN", styleHeader);
  const intervals = [
    { code: "BT", desc: `Belum Tuntas (0 - ${bounds.k - 1})` },
    { code: "CB", desc: `Cukup Baik (${bounds.cbMin} - ${bounds.cbMax})` },
    { code: "B", desc: `Baik (${bounds.bMin} - ${bounds.bMax})` },
    { code: "SB", desc: `Sangat Baik (${bounds.sbMin} - 100)` },
  ];
  intervals.forEach((iv, idx) => {
    setCell(6 + idx, colSideCode, iv.code, styleCellCenter);
    setCell(6 + idx, colSideDesc, iv.desc, styleCellLeft);
  });

  setCell(11, colSideCode, "", styleHeader);
  setCell(11, colSideDesc, "DESKRIPSI TP / LINGKUP MATERI", styleHeader);
  for (let t = 0; t < sumatifCount; t++) {
    setCell(12 + t, colSideCode, t + 1, styleCellCenter, "0");
    setCell(12 + t, colSideDesc, cs.tps?.[t] || "", styleCellLeft);
  }

  rows.forEach((r, idx) => {
    const rowIdx = 7 + idx;
    setCell(rowIdx, 0, idx + 1, styleCellCenter, "0");
    setCell(rowIdx, 1, r.student.name || "", styleCellLeft);

    for (let c = 0; c < sumatifCount; c++) {
      const val = r.effSumRow[c];
      const fmt = val !== null && val !== undefined && !Number.isInteger(val) ? "0.0" : "0";
      setCell(rowIdx, 2 + c, val !== null && val !== undefined ? val : "", styleCellCenter, fmt);
    }

    setCell(rowIdx, colR, r.avgSum !== null ? Number(r.avgSum.toFixed(1)) : "", styleCellCenter, "0.0");
    const sasVal = r.effSas;
    const sasFmt = sasVal !== null && sasVal !== undefined && !Number.isInteger(sasVal) ? "0.0" : "0";
    setCell(rowIdx, colSas, sasVal !== null && sasVal !== undefined ? sasVal : "", styleCellCenter, sasFmt);
    setCell(rowIdx, colNa, r.naRdm !== null ? r.naRdm : "", styleCellCenterBold, "0");
    setCell(rowIdx, colPred, r.naRdm !== null ? r.predInfo.label : "", styleCellCenter);

    const prevRaw = r.rawRec.smtLalu;
    const prevVal = prevRaw !== null && prevRaw !== undefined && !Number.isNaN(Number(prevRaw)) ? Number(prevRaw) : null;
    const prevFmt = prevVal !== null && !Number.isInteger(prevVal) ? "0.0" : "0";
    setCell(rowIdx, colSmtLalu, prevVal !== null ? prevVal : "", styleCellCenter, prevFmt);

    let ketStr = "";
    if (r.naRdm !== null && prevVal !== null) {
      const diff = r.naRdm - Math.round(prevVal);
      if (diff > 0) ketStr = `▲ Naik (+${diff})`;
      else if (diff < 0) ketStr = `▼ Menurun (${diff})`;
      else ketStr = "■ Tetap (0)";
    }
    setCell(rowIdx, colKet, ketStr, styleCellCenter);
  });

  const avgRowIdx = 7 + rows.length;
  const calcColAvg = (arr: Array<number | string | null | undefined>) => {
    const valid = arr
      .filter((v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v)))
      .map(Number);
    return valid.length ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1)) : "";
  };

  setCell(avgRowIdx, 0, "", styleHeader);
  setCell(avgRowIdx, 1, "RATA-RATA KELAS", styleHeader);
  for (let c = 0; c < sumatifCount; c++) {
    const val = calcColAvg(rows.map((r) => r.effSumRow[c]));
    setCell(avgRowIdx, 2 + c, val, styleHeader, val !== "" ? "0.0" : undefined);
  }
  const avgR = calcColAvg(rows.map((r) => r.avgSum));
  const avgSas = calcColAvg(rows.map((r) => r.effSas));
  const avgNa = calcColAvg(rows.map((r) => r.naRdm));
  const avgSmt = calcColAvg(rows.map((r) => r.rawRec.smtLalu));

  setCell(avgRowIdx, colR, avgR, styleHeader, avgR !== "" ? "0.0" : undefined);
  setCell(avgRowIdx, colSas, avgSas, styleHeader, avgSas !== "" ? "0.0" : undefined);
  setCell(avgRowIdx, colNa, avgNa, styleHeader, avgNa !== "" ? "0.0" : undefined);
  setCell(avgRowIdx, colPred, "", styleHeader);
  setCell(avgRowIdx, colSmtLalu, avgSmt, styleHeader, avgSmt !== "" ? "0.0" : undefined);
  setCell(avgRowIdx, colKet, "", styleHeader);

  const maxRow = Math.max(avgRowIdx, 12 + sumatifCount - 1);
  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxRow, c: colSideDesc } });
  ws["!merges"] = merges;

  const colsCfg = [{ wch: 5 }, { wch: 30 }];
  for (let c = 0; c < sumatifCount; c++) colsCfg.push({ wch: 5 });
  colsCfg.push(
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 6 },
    { wch: 9 },
    { wch: 15 },
    { wch: 3 },
    { wch: 6 },
    { wch: 52 },
  );
  ws["!cols"] = colsCfg;

  const rowHeights = [
    { hpt: 20 },
    { hpt: 20 },
    { hpt: 18 },
    { hpt: 18 },
    { hpt: 18 },
    { hpt: 22 },
    { hpt: 22 },
  ];
  for (let r = 7; r <= maxRow; r++) {
    rowHeights[r] = { hpt: 20 };
  }
  ws["!rows"] = rowHeights;
  return ws;
}

export function exportExcelClass(state: RdmAppState): string {
  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const wb = XLSX.utils.book_new();
  const ws = createStyledSheetForClass(state, subj, classId);
  const safeSheetName = `${subj.name}_${classId}`.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  XLSX.writeFile(wb, `VIEW_NILAI_RDM_${subj.name}_${classId}.xlsx`);
  return `File Excel kelas ${classId} berhasil diunduh.`;
}

export function exportExcelAllClasses(state: RdmAppState): string {
  const subj = getActiveSubject(state);
  const wb = XLSX.utils.book_new();
  getSubjectClasses(state, subj).forEach((c) => {
    const ws = createStyledSheetForClass(state, subj, c.id);
    const safeSheetName = `${subj.name}_${c.id}`.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  });
  XLSX.writeFile(wb, `VIEW_NILAI_RDM_${subj.name}_SEMUA_KELAS.xlsx`);
  return `File Excel semua kelas (${subj.name}) berhasil diunduh.`;
}

export function downloadImportTemplateExcel(state: RdmAppState): string {
  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const sumatifCount = getSumatifColumnCount(subj, classId);
  const students = state.classStudents[classId] || [];

  const headers = ["NO", "NAMA SISWA"];
  for (let i = 1; i <= sumatifCount; i++) headers.push(`SUM ${i}`);
  headers.push("SAS", "NILAI SMT LALU");

  const aoa: Array<Array<string | number>> = [headers];
  students.forEach((st, idx) => {
    const row: Array<string | number> = [idx + 1, st.name];
    for (let i = 0; i < sumatifCount; i++) row.push("");
    row.push("", "");
    aoa.push(row);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const headerStyle = {
    font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
    fill: { fgColor: { rgb: "1E3A8A" } },
    alignment: { horizontal: "center", vertical: "center" },
  };
  for (let c = 0; c < headers.length; c++) {
    const ref = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[ref]) ws[ref].s = headerStyle;
  }

  const colsCfg = [{ wch: 5 }, { wch: 32 }];
  for (let i = 0; i < sumatifCount; i++) colsCfg.push({ wch: 11 });
  colsCfg.push({ wch: 10 }, { wch: 16 });
  ws["!cols"] = colsCfg;

  const wb = XLSX.utils.book_new();
  const sheetName = `Template_${classId}`.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `Template_Impor_Nilai_${subj.name}_${classId}.xlsx`);
  return `Template Excel kelas ${classId} berhasil diunduh.`;
}

export function downloadImportTemplateCsv(state: RdmAppState): string {
  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const sumatifCount = getSumatifColumnCount(subj, classId);
  const students = state.classStudents[classId] || [];

  const headers = ["NO", "NAMA SISWA"];
  for (let i = 1; i <= sumatifCount; i++) headers.push(`SUM ${i}`);
  headers.push("SAS", "NILAI SMT LALU");

  const lines = [headers.join(",")];
  students.forEach((st, idx) => {
    const safeName = `"${String(st.name || "").replace(/"/g, '""')}"`;
    const blanks = Array(sumatifCount + 2).fill("").join(",");
    lines.push(`${idx + 1},${safeName},${blanks}`);
  });

  triggerDownload(
    `\uFEFF${lines.join("\r\n")}`,
    "text/csv;charset=utf-8",
    `Template_Impor_Nilai_${subj.name}_${classId}.csv`,
  );
  return `Template CSV kelas ${classId} berhasil diunduh.`;
}

export function parseSpreadsheetRowsToClass(
  state: RdmAppState,
  arrayBuffer: ArrayBuffer,
  mode: "match_or_replace" | "replace_students",
): { nextState: RdmAppState; importedCount: number; classId: string } {
  const data = new Uint8Array(arrayBuffer);
  const workbook = XLSX.read(data, { type: "array" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rowsAoa: Array<Array<unknown>> = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });

  if (!rowsAoa || rowsAoa.length < 2) {
    throw new Error("File kosong atau tidak memiliki baris data.");
  }

  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(10, rowsAoa.length); r++) {
    const joined = rowsAoa[r].map((c) => String(c || "").toUpperCase()).join("|");
    if (joined.includes("NAMA") || joined.includes("SUMATIF") || joined.includes("SUM ")) {
      headerRowIdx = r;
      break;
    }
  }

  const headerCells = rowsAoa[headerRowIdx].map((c) => String(c || "").trim().toUpperCase());
  let nameColIdx = headerCells.findIndex((h) => h.includes("NAMA"));
  if (nameColIdx === -1) nameColIdx = 1;

  const nextState: RdmAppState = JSON.parse(JSON.stringify(state));
  const subj = getActiveSubject(nextState);
  const classId = getActiveClassId(nextState, subj);
  if (!nextState.classStudents[classId]) nextState.classStudents[classId] = [];
  if (!subj.scoresByClass[classId]) subj.scoresByClass[classId] = {};

  const sumatifIndices: number[] = [];
  headerCells.forEach((h, idx) => {
    if (h.includes("SUMATIF") || h.startsWith("SUM ") || /^S\d+$/.test(h) || /^TP\s*\d+$/.test(h)) {
      sumatifIndices.push(idx);
    }
  });
  const sasColIdx = headerCells.findIndex((h) => h === "SAS" || h.includes("SUMATIF AKHIR"));
  const smtLaluColIdx = headerCells.findIndex((h) => h.includes("SMT LALU") || h.includes("SEBELUM"));

  const dataRows = rowsAoa.slice(headerRowIdx + 1).filter((row) => {
    const nameVal = String(row[nameColIdx] || "").trim().toUpperCase();
    return nameVal !== "" && !nameVal.startsWith("RATA-RATA") && !nameVal.startsWith("JUMLAH");
  });

  if (dataRows.length === 0) {
    throw new Error("Tidak ditemukan baris data siswa yang valid pada file.");
  }

  const currentSumatifCount = getSumatifColumnCount(subj, classId);
  const effectiveSumCount = Math.max(currentSumatifCount, sumatifIndices.length || 10);

  if (mode === "replace_students") {
    const newStudents: RdmAppState["classStudents"][string] = [];
    const newScores: RdmAppState["subjects"][number]["scoresByClass"][string] = {};
    dataRows.forEach((row, idx) => {
      const stName = String(row[nameColIdx] || `SISWA ${idx + 1}`).trim().toUpperCase();
      const stId = `${classId}_s_${Date.now()}_${idx}`;
      newStudents.push({ id: stId, name: stName });

      const sArr: Array<number | null> = Array(effectiveSumCount).fill(null);
      if (sumatifIndices.length > 0) {
        sumatifIndices.forEach((colI, sIdx) => {
          sArr[sIdx] = parseScoreCell(row[colI]);
        });
      } else {
        for (let sIdx = 0; sIdx < effectiveSumCount; sIdx++) {
          sArr[sIdx] = parseScoreCell(row[nameColIdx + 1 + sIdx]);
        }
      }

      const sasVal =
        sasColIdx !== -1
          ? parseScoreCell(row[sasColIdx])
          : parseScoreCell(row[nameColIdx + 1 + effectiveSumCount]);
      const smtRaw = smtLaluColIdx !== -1 ? parseScoreCell(row[smtLaluColIdx]) : null;
      newScores[stId] = {
        s: sArr,
        sas: sasVal,
        smtLalu: smtRaw !== null ? Math.round(smtRaw) : null,
      };
    });

    nextState.classStudents[classId] = newStudents;
    subj.scoresByClass[classId] = newScores;
  } else {
    const students = nextState.classStudents[classId];
    dataRows.forEach((row, rIdx) => {
      const rawName = String(row[nameColIdx] || "").trim().toUpperCase();
      let targetSt = students.find((s) => s.name.trim().toUpperCase() === rawName);
      if (!targetSt && rIdx < students.length) {
        targetSt = students[rIdx];
      }
      if (!targetSt) {
        const newId = `${classId}_s_${Date.now()}_${students.length}`;
        targetSt = { id: newId, name: rawName || `SISWA ${students.length + 1}` };
        students.push(targetSt);
      }
      if (!subj.scoresByClass[classId][targetSt.id]) {
        subj.scoresByClass[classId][targetSt.id] = {
          s: Array(effectiveSumCount).fill(null),
          sas: null,
          smtLalu: null,
        };
      }
      const rec = subj.scoresByClass[classId][targetSt.id];
      if (!Array.isArray(rec.s)) rec.s = Array(effectiveSumCount).fill(null);

      if (sumatifIndices.length > 0) {
        sumatifIndices.forEach((colI, sIdx) => {
          const v = parseScoreCell(row[colI]);
          if (v !== null) rec.s[sIdx] = v;
        });
      } else {
        for (let sIdx = 0; sIdx < effectiveSumCount; sIdx++) {
          const v = parseScoreCell(row[nameColIdx + 1 + sIdx]);
          if (v !== null) rec.s[sIdx] = v;
        }
      }

      const sasIdxUse = sasColIdx !== -1 ? sasColIdx : nameColIdx + 1 + effectiveSumCount;
      const sasV = parseScoreCell(row[sasIdxUse]);
      if (sasV !== null) rec.sas = sasV;

      if (smtLaluColIdx !== -1) {
        const smtV = parseScoreCell(row[smtLaluColIdx]);
        if (smtV !== null) rec.smtLalu = Math.round(smtV);
      }
    });
  }

  return { nextState, importedCount: dataRows.length, classId };
}

function rdmXmlEscape(s: unknown): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function rdmDecodeXmlEntities(s: string): string {
  return String(s)
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function rdmNormalizeName(s: string): string {
  return String(s || "").trim().toUpperCase().replace(/\s+/g, " ");
}

async function rdmGetSheetFileMap(zip: JSZip): Promise<Record<string, string>> {
  const wbFile = zip.file("xl/workbook.xml");
  const relsFile = zip.file("xl/_rels/workbook.xml.rels");
  if (!wbFile || !relsFile) throw new Error("Struktur workbook template RDM tidak lengkap.");
  const wbXml = await wbFile.async("string");
  const relsXml = await relsFile.async("string");
  const sheetNameToRid: Record<string, string> = {};
  const re1 = /<sheet\b[^>]*\bname="([^"]*)"[^>]*\br:id="([^"]*)"[^>]*\/>/g;
  let m: RegExpExecArray | null;
  while ((m = re1.exec(wbXml))) sheetNameToRid[m[1]] = m[2];
  if (Object.keys(sheetNameToRid).length === 0) {
    const re1b = /<sheet\b[^>]*\br:id="([^"]*)"[^>]*\bname="([^"]*)"[^>]*\/>/g;
    while ((m = re1b.exec(wbXml))) sheetNameToRid[m[2]] = m[1];
  }
  const ridToTarget: Record<string, string> = {};
  const re2 = /<Relationship\b[^>]*\bId="([^"]*)"[^>]*\bTarget="([^"]*)"[^>]*\/>/g;
  while ((m = re2.exec(relsXml))) ridToTarget[m[1]] = m[2];
  const sheetNameToFile: Record<string, string> = {};
  for (const name of Object.keys(sheetNameToRid)) {
    let target = ridToTarget[sheetNameToRid[name]];
    if (!target) continue;
    if (!target.startsWith("worksheets/")) target = "worksheets/" + target.split("/").pop();
    sheetNameToFile[name] = "xl/" + target;
  }
  return sheetNameToFile;
}

function rdmParseSharedStrings(xml: string): string[] {
  if (!xml) return [];
  const items: string[] = [];
  const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m: RegExpExecArray | null;
  while ((m = siRe.exec(xml))) {
    const inner = m[1];
    let text = "";
    const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tRe.exec(inner))) text += tm[1];
    items.push(rdmDecodeXmlEntities(text));
  }
  return items;
}

function rdmGetCellText(xml: string, sharedStrings: string[], coord: string): string {
  const re = new RegExp(`<c r="${coord}"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)`);
  const m = re.exec(xml);
  if (!m) return "";
  const attrs = m[1] || "";
  const body = m[2] || "";
  const tMatch = /t="([^"]*)"/.exec(attrs);
  const type = tMatch ? tMatch[1] : null;
  if (!body) return "";
  if (type === "s") {
    const vMatch = /<v>([\s\S]*?)<\/v>/.exec(body);
    if (!vMatch) return "";
    const idx = parseInt(vMatch[1], 10);
    return sharedStrings[idx] || "";
  }
  if (type === "inlineStr") {
    const tTextMatch = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body);
    return rdmDecodeXmlEntities(tTextMatch ? tTextMatch[1] : "");
  }
  const vMatch = /<v>([\s\S]*?)<\/v>/.exec(body);
  return vMatch ? vMatch[1] : "";
}

function rdmPatchCell(xml: string, coord: string, kind: "text" | "number", value: string | number): string {
  const selfClose = new RegExp(`<c r="${coord}"([^>]*)/>`);
  const withBody = new RegExp(`<c r="${coord}"([^>]*)>([\\s\\S]*?)</c>`);
  function buildTag(attrs: string): string {
    const cleanAttrs = attrs.replace(/\s+t="[^"]*"/, "");
    if (kind === "text") {
      return `<c r="${coord}"${cleanAttrs} t="inlineStr"><is><t xml:space="preserve">${rdmXmlEscape(value)}</t></is></c>`;
    }
    return `<c r="${coord}"${cleanAttrs}><v>${value}</v></c>`;
  }
  if (selfClose.test(xml)) return xml.replace(selfClose, (_f, a) => buildTag(a));
  if (withBody.test(xml)) return xml.replace(withBody, (_f, a) => buildTag(a));
  return xml;
}

function rdmGetDropdownOptionsForCell(xml: string, coord: string): string[] {
  const dvRe = /<dataValidation\b([^>]*)>([\s\S]*?)<\/dataValidation>/g;
  const coordUpper = coord.toUpperCase();
  const sqrefMatchRe = new RegExp(`(?:^|\\s)${coordUpper}(?::${coordUpper})?(?:\\s|$)`, "i");
  let m: RegExpExecArray | null;
  while ((m = dvRe.exec(xml))) {
    const attrs = m[1] || "";
    const body = m[2] || "";
    if (!/\btype="list"/i.test(attrs)) continue;
    const sqrefMatch = /\bsqref="([^"]*)"/i.exec(attrs);
    if (!sqrefMatch || !sqrefMatchRe.test(sqrefMatch[1].trim())) continue;
    const fMatch = /<formula1\b[^>]*>([\s\S]*?)<\/formula1>/i.exec(body);
    if (!fMatch) continue;
    const decoded = rdmDecodeXmlEntities(fMatch[1]).trim();
    if (decoded.startsWith('"') && decoded.endsWith('"') && decoded.length >= 2) {
      return decoded
        .slice(1, -1)
        .split(",")
        .map((opt) => opt.trim())
        .filter(Boolean);
    }
  }
  return [];
}

export async function fillRdmTemplate(
  state: RdmAppState,
  arrayBuffer: ArrayBuffer,
): Promise<{ blob: Blob; matched: string[]; unmatched: string[]; templateType: "sumatif" | "sas" }> {
  const zip = await JSZip.loadAsync(arrayBuffer);
  const sheetMap = await rdmGetSheetFileMap(zip);
  const sheetNames = Object.keys(sheetMap);
  const sumSheets = sheetNames.filter((n) => /^SUM\s*\d+$/i.test(n.trim()));
  const sasSheets = sheetNames.filter((n) => /^SAS/i.test(n.trim()));
  let templateType: "sumatif" | "sas";
  if (sumSheets.length > 0) templateType = "sumatif";
  else if (sasSheets.length > 0) templateType = "sas";
  else throw new Error('Jenis template tidak dikenali (tidak ada sheet "SUM n" maupun "SAS").');

  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const cs = getActiveClassSettings(subj, classId);
  const rows = computeClassRows(state, subj, classId);

  const ssFile = zip.file("xl/sharedStrings.xml");
  const sharedStringsXml = ssFile ? await ssFile.async("string") : "";
  const sharedStrings = rdmParseSharedStrings(sharedStringsXml);

  const byName: Record<string, (typeof rows)[number]> = {};
  rows.forEach((r) => {
    byName[rdmNormalizeName(r.student.name)] = r;
  });

  const matched: string[] = [];
  const unmatched: string[] = [];

  async function processSheet(sheetName: string, columnIndex: number) {
    const file = sheetMap[sheetName];
    const sheetZipFile = zip.file(file);
    if (!sheetZipFile) return;
    let xml = await sheetZipFile.async("string");

    const currentB2 = rdmGetCellText(xml, sharedStrings, "B2").trim();
    const b2Options = rdmGetDropdownOptionsForCell(xml, "B2");
    const isInvalidCurrentB2 =
      !currentB2 ||
      (templateType === "sas" && /^SAS\s*(ganjil|genap)$/i.test(currentB2)) ||
      (b2Options.length > 0 && !b2Options.includes(currentB2));

    if (isInvalidCurrentB2) {
      let label: string;
      if (templateType === "sumatif") {
        const expected = `SUM ${columnIndex + 1}`;
        label = b2Options.find((opt) => opt.toUpperCase() === expected) || expected;
      } else {
        const sheetNumMatch = /^SAS\s*(\d+)$/i.exec(sheetName.trim());
        const fallbackSas = sheetNumMatch ? `SAS ${sheetNumMatch[1]}` : "SAS 1";
        if (b2Options.length === 1) {
          label = b2Options[0];
        } else if (b2Options.length > 1) {
          label =
            b2Options.find((opt) => opt.toUpperCase() === fallbackSas.toUpperCase()) ||
            b2Options.find((opt) => /\b1\b/.test(opt)) ||
            b2Options[0];
        } else {
          label = fallbackSas;
        }
      }
      xml = rdmPatchCell(xml, "B2", "text", label);
    }
    if (templateType === "sumatif") {
      const materi = cs.tps && cs.tps[columnIndex] ? String(cs.tps[columnIndex]).trim() : "";
      if (materi) xml = rdmPatchCell(xml, "B3", "text", materi);
      xml = rdmPatchCell(xml, "C5", "number", Number(cs.kktp) || 73);
    }

    let r = 7;
    while (true) {
      const coordE = "E" + r;
      const nameInTemplate = rdmGetCellText(xml, sharedStrings, coordE);
      if (!nameInTemplate) break;
      const norm = rdmNormalizeName(nameInTemplate);
      const rec = byName[norm];
      if (rec) {
        const val = templateType === "sumatif" ? rec.effSumRow[columnIndex] : rec.effSas;
        if (val !== null && val !== undefined && !Number.isNaN(Number(val))) {
          xml = rdmPatchCell(xml, "F" + r, "number", Math.round(Number(val)));
        }
        if (!matched.includes(nameInTemplate)) matched.push(nameInTemplate);
      } else {
        if (!unmatched.includes(nameInTemplate)) unmatched.push(nameInTemplate);
      }
      r++;
      if (r > 300) break;
    }
    zip.file(file, xml);
  }

  if (templateType === "sumatif") {
    for (const sn of sumSheets) {
      const m = /^SUM\s*(\d+)$/i.exec(sn.trim());
      if (!m) continue;
      const num = parseInt(m[1], 10);
      const columnIndex = num - 1;
      if (columnIndex < 0 || columnIndex >= (rows[0] ? rows[0].effSumRow.length : 0)) continue;
      await processSheet(sn, columnIndex);
    }
  } else {
    for (const sn of sasSheets) await processSheet(sn, 0);
  }

  const outBlob = await zip.generateAsync({ type: "blob" });
  return { blob: outBlob, matched, unmatched, templateType };
}

export function buildPrintableHtmlDocument(state: RdmAppState, isWordDoc = false): string {
  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const cs = getActiveClassSettings(subj, classId);
  const sumatifCount = getSumatifColumnCount(subj, classId);
  const rows = computeClassRows(state, subj, classId);
  const kktp = Number(cs.kktp) || 73;

  const activeSumIndices: number[] = [];
  for (let c = 0; c < sumatifCount; c++) {
    const hasAnyScore = rows.some((r) => r.effSumRow[c] !== null && r.effSumRow[c] !== undefined);
    const hasTpDesc = Boolean(cs.tps?.[c] && String(cs.tps[c]).trim() !== "");
    if (hasAnyScore || hasTpDesc) {
      activeSumIndices.push(c);
    }
  }
  if (activeSumIndices.length === 0 && sumatifCount > 0) {
    activeSumIndices.push(0);
  }
  const activeSumCount = activeSumIndices.length;

  const titimangsaText =
    state.titimangsa && state.titimangsa.trim() ? state.titimangsa.trim() : getDefaultTitimangsa(state.schoolName);
  const principalNameText =
    state.principalName && state.principalName.trim()
      ? state.principalName.trim()
      : ".................................................";
  const principalLabel =
    state.principalNipLabel && state.principalNipLabel.trim() ? state.principalNipLabel.trim() : "NIP/NBM";
  const teacherLabel =
    subj.teacherNipLabel && subj.teacherNipLabel.trim() ? subj.teacherNipLabel.trim() : "NIP/NBM";

  const principalNipText =
    state.principalNip && state.principalNip.trim()
      ? `${principalLabel}. ${state.principalNip.trim()}`
      : `${principalLabel}. ....................................`;
  const teacherNameText =
    subj.teacherName && subj.teacherName.trim()
      ? subj.teacherName.trim()
      : ".................................................";
  const teacherNipText =
    subj.teacherNip && subj.teacherNip.trim()
      ? `${teacherLabel}. ${subj.teacherNip.trim()}`
      : `${teacherLabel}. ....................................`;
  const schoolUpper = (state.schoolName || "MAS MUHAMMADIYAH CIKARAMAS").toUpperCase();
  const isMadrasah = /MADRASAH|\bMA\b|\bMAS\b|\bMTS\b|\bMI\b/i.test(schoolUpper);
  const headRoleTitle = isMadrasah ? "Kepala Madrasah," : "Kepala Sekolah,";

  const calcColAvg = (arr: Array<number | string | null | undefined>) => {
    const valid = arr
      .filter((v) => v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v)))
      .map(Number);
    return valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1) : "-";
  };

  const sumNumHeaders = activeSumIndices.map((c) => `<th>${c + 1}</th>`).join("");

  const bodyRows = rows
    .map((r, i) => {
      const sumTds = activeSumIndices
        .map((c) => {
          const val = r.effSumRow[c];
          return `<td>${val !== null && val !== undefined ? Math.round(val) : ""}</td>`;
        })
        .join("");

      let ketText = "-";
      if (r.naRdm !== null && r.rawRec.smtLalu !== null && r.rawRec.smtLalu !== undefined && !Number.isNaN(Number(r.rawRec.smtLalu))) {
        const diff = r.naRdm - Math.round(Number(r.rawRec.smtLalu));
        if (diff > 0) ketText = `Naik (+${diff})`;
        else if (diff < 0) ketText = `Turun (${diff})`;
        else ketText = "Tetap (0)";
      }

      return `<tr>
        <td>${i + 1}</td>
        <td class="left">${escapeHtml(r.student.name || "")}</td>
        ${sumTds}
        <td><b>${r.avgSum !== null ? r.avgSum.toFixed(1) : "-"}</b></td>
        <td>${r.effSas !== null && r.effSas !== undefined ? Math.round(r.effSas) : ""}</td>
        <td>${r.naAwal !== null ? r.naAwal.toFixed(1) : "-"}</td>
        <td><b>${r.naRdm !== null ? r.naRdm : "-"}</b></td>
        <td><b>${r.naRdm !== null ? r.predInfo.label : "-"}</b></td>
        <td>${r.rawRec.smtLalu ?? ""}</td>
        <td>${ketText}</td>
      </tr>`;
    })
    .join("");

  const avgSumTds = activeSumIndices
    .map((c) => `<td>${calcColAvg(rows.map((r) => r.effSumRow[c]))}</td>`)
    .join("");

  const bounds = getIntervalBounds(kktp);
  const tpRowsHtml = activeSumIndices
    .map(
      (t) => `
      <tr>
        <td style="width:44px;text-align:center;font-weight:bold;">TP ${t + 1}</td>
        <td class="left">${escapeHtml(cs.tps?.[t] || "-")}</td>
      </tr>`,
    )
    .join("");

  const htmlOpenTag = isWordDoc
    ? `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40" lang="id">`
    : `<html lang="id">`;

  const wordXmlHead = isWordDoc
    ? `<!--[if gte mso 9]><xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml><![endif]-->`
    : "";

  const totalRowsWeight = rows.length + activeSumIndices.length;
  const isDense = totalRowsWeight > 24;
  const isVeryDense = totalRowsWeight > 32;
  const cellPad = isVeryDense ? "1.5px 3px" : isDense ? "2px 3.5px" : "2.5px 4px";
  const gridFont = isVeryDense ? "7.5pt" : isDense ? "8pt" : "8.5pt";
  const signHeight = isVeryDense ? "34px" : isDense ? "40px" : "46px";

  return `<!DOCTYPE html>
${htmlOpenTag}
<head>
<meta charset="UTF-8">
<title>Daftar Nilai Sumatif &amp; RDM ${escapeHtml(subj.name)} ${escapeHtml(classId)}</title>
${wordXmlHead}
<style>
  @page Section1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 0.65cm 0.9cm 0.65cm 0.9cm; }
  div.Section1 { page: Section1; }
  @page { size: A4 landscape; margin: 6.5mm 9mm; }
  body { font-family: "Times New Roman", serif; font-size: 8.5pt; color: #000; margin: 0; }
  h2, h3 { text-align: center; margin: 0; text-transform: uppercase; line-height: 1.15; }
  h2 { font-size: 11pt; }
  h3 { font-size: 10pt; }
  .meta { width: 100%; margin: 4px 0 5px 0; font-weight: bold; font-size: 8.5pt; border: none; border-collapse: collapse; }
  .meta td { border: none; padding: 1px 4px; text-align: left; }
  table.grid { display: table !important; width: 100%; border-collapse: collapse; font-size: ${gridFont}; }
  table.grid th, table.grid td { border: 1px solid #000; padding: ${cellPad}; text-align: center; line-height: 1.15; }
  table.grid td.left { text-align: left; }
  table.grid th { background: #d9e1f2; font-weight: bold; }
  table.layout-bottom { width: 100%; border-collapse: collapse; margin-top: 6px; page-break-inside: avoid; }
  table.layout-bottom > tbody > tr > td { border: none; padding: 0; vertical-align: top; }
  table.sign-table { width: 100%; border-collapse: collapse; margin-top: 8px; page-break-inside: avoid; font-size: 8.5pt; line-height: 1.15; }
  table.sign-table td { border: none; padding: 1px 0; vertical-align: top; }
  @media print {
    html, body { height: 100%; }
    div.Section1 { page-break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="Section1">
  <h2>DAFTAR NILAI SUMATIF &amp; KALIBRASI RDM</h2>
  <h3>${escapeHtml(schoolUpper)}</h3>
  <table class="meta">
    <tr>
      <td style="width:3.5%; padding:0;"></td>
      <td style="width:12%; white-space:nowrap; padding-left:0;">Kelas</td>
      <td style="width:52%;">: ${escapeHtml(classId)}</td>
      <td style="width:12.5%; white-space:nowrap;">Semester</td>
      <td style="width:20%; padding-right:0; text-align:left;">: ${escapeHtml(state.semester || "Genap")}</td>
    </tr>
    <tr>
      <td style="padding:0;"></td>
      <td style="white-space:nowrap; padding-left:0;">Mata Pelajaran</td>
      <td>: ${escapeHtml(subj.name)}</td>
      <td style="white-space:nowrap;">Tahun Pelajaran</td>
      <td style="padding-right:0; text-align:left;">: ${escapeHtml(state.academicYear || "2025/2026")}</td>
    </tr>
    <tr>
      <td style="padding:0;"></td>
      <td style="white-space:nowrap; padding-left:0;">KKTP</td>
      <td>: ${kktp}</td>
      <td style="white-space:nowrap;">Bobot Penilaian</td>
      <td style="padding-right:0; text-align:left;">: Sumatif ${cs.bobotSumatif}% | SAS ${cs.bobotSas}%</td>
    </tr>
  </table>
  <table class="grid">
    <thead>
      <tr>
        <th rowspan="2" style="width:24px">NO</th>
        <th rowspan="2" style="width:185px">NAMA SISWA</th>
        <th colspan="${activeSumCount + 1}">SUMATIF (LINGKUP MATERI / TP)</th>
        <th rowspan="2">SAS</th>
        <th rowspan="2">NA AWAL</th>
        <th colspan="2">NA (RDM)</th>
        <th rowspan="2">SMT LALU</th>
        <th rowspan="2">KET. SMT LALU</th>
      </tr>
      <tr>
        ${sumNumHeaders}
        <th>R</th>
        <th>NILAI</th><th>PRED</th>
      </tr>
    </thead>
    <tbody>${bodyRows}</tbody>
    <tfoot>
      <tr style="background:#f1f5f9;font-weight:bold;">
        <td colspan="2">RATA-RATA KELAS</td>
        ${avgSumTds}
        <td>${calcColAvg(rows.map((r) => r.avgSum))}</td>
        <td>${calcColAvg(rows.map((r) => r.effSas))}</td>
        <td>${calcColAvg(rows.map((r) => r.naAwal))}</td>
        <td>${calcColAvg(rows.map((r) => r.naRdm))}</td>
        <td>-</td>
        <td>${calcColAvg(rows.map((r) => r.rawRec.smtLalu))}</td>
        <td>-</td>
      </tr>
    </tfoot>
  </table>

  <table class="layout-bottom">
    <tr>
      <td style="width:31%; padding-right:8px;">
        <table class="grid">
          <thead>
            <tr>
              <th style="width:44px">KODE</th>
              <th>INTERVAL KETERCAPAIAN</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><b>BT</b></td><td class="left">Belum Tuntas (0 - ${bounds.k - 1})</td></tr>
            <tr><td><b>CB</b></td><td class="left">Cukup Baik (${bounds.cbMin} - ${bounds.cbMax})</td></tr>
            <tr><td><b>B</b></td><td class="left">Baik (${bounds.bMin} - ${bounds.bMax})</td></tr>
            <tr><td><b>SB</b></td><td class="left">Sangat Baik (${bounds.sbMin} - 100)</td></tr>
          </tbody>
        </table>
      </td>
      <td style="width:69%;">
        <table class="grid">
          <thead>
            <tr>
              <th style="width:42px">TP</th>
              <th>DESKRIPSI TP / LINGKUP MATERI (${escapeHtml(classId)})</th>
            </tr>
          </thead>
          <tbody>
            ${tpRowsHtml}
          </tbody>
        </table>
      </td>
    </tr>
  </table>

  <table class="sign-table">
    <tr>
      <td style="width:3.5%; padding:0;"></td>
      <td style="width:36.5%; text-align:left; padding-left:0;">
        <div>Mengetahui,</div>
        <div>${headRoleTitle}</div>
        <div style="height:${signHeight};"></div>
        <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(principalNameText)}</div>
        <div>${escapeHtml(principalNipText)}</div>
      </td>
      <td style="width:27.5%;"></td>
      <td style="width:32.5%; text-align:left; padding-right:0;">
        <div>${escapeHtml(titimangsaText)}</div>
        <div>Guru Mata Pelajaran,</div>
        <div style="height:${signHeight};"></div>
        <div style="font-weight:bold; text-decoration:underline;">${escapeHtml(teacherNameText)}</div>
        <div>${escapeHtml(teacherNipText)}</div>
      </td>
    </tr>
  </table>
  <div style="margin-top:4px; text-align:right; font-size:6.5pt; color:#666; font-style:italic;">
    &copy; 2026 ip.id &mdash; Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang
  </div>
</div>
</body>
</html>`;
}

export function extractBodyInnerHtml(htmlStr: string): string {
  const parser = new DOMParser();
  const parsedDoc = parser.parseFromString(htmlStr, "text/html");
  const styleTags = Array.from(parsedDoc.head.querySelectorAll("style"))
    .map((s) => {
      const scopedCss = (s.textContent || "")
        .replace(/(^|\})\s*body\s*\{/g, "$1 .rdm-print-preview-root {")
        .replace(/(^|\})\s*h2\s*,\s*h3\s*\{/g, "$1 .rdm-print-preview-root h2, .rdm-print-preview-root h3 {")
        .replace(/(^|\})\s*h2\s*\{/g, "$1 .rdm-print-preview-root h2 {")
        .replace(/(^|\})\s*h3\s*\{/g, "$1 .rdm-print-preview-root h3 {");
      return `<style>${scopedCss}</style>`;
    })
    .join("");
  return `${styleTags}<div class="rdm-print-preview-root">${parsedDoc.body.innerHTML}</div>`;
}

export function printHtmlDocumentSafely(htmlStr: string): void {
  try {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlStr);
      doc.close();
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          window.print();
        }
        setTimeout(() => iframe.remove(), 1500);
      }, 250);
    } else {
      iframe.remove();
      window.print();
    }
  } catch {
    window.print();
  }
}

export function downloadWordDocCurrentClass(state: RdmAppState): string {
  const subj = getActiveSubject(state);
  const classId = getActiveClassId(state, subj);
  const docContent = "\uFEFF" + buildPrintableHtmlDocument(state, true);
  const safeSubj = String(subj.name || "Mapel").replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeCls = String(classId || "Kelas").replace(/[^a-zA-Z0-9_-]/g, "_");
  triggerDownload(docContent, "application/msword;charset=utf-8", `Daftar_Nilai_RDM_${safeSubj}_${safeCls}.doc`);
  return `Dokumen Word (.doc) kelas ${classId} berhasil diunduh.`;
}

export function exportBackupJson(state: RdmAppState): string {
  triggerDownload(
    JSON.stringify(state, null, 2),
    "application/json",
    `Backup_Nilai_RDM_${new Date().toISOString().slice(0, 10)}.json`,
  );
  return "Backup JSON berhasil diunduh.";
}

export async function buildStandaloneOfflineHtmlString(state: RdmAppState): Promise<string> {
  const safeJson = JSON.stringify(state).replace(/</g, "\\u003c");
  try {
    const res = await fetch("/assets/aistudio/Aplikasi_Nilai_RDM_Offline_2026-12-07_6a327a30.html");
    if (res.ok) {
      const rawHtml = await res.text();
      return rawHtml.replace(
        /<script id="embeddedInitialStateScript">[\s\S]*?<\/script>/,
        `<script id="embeddedInitialStateScript">window.__EMBEDDED_RDM_STATE__ = ${safeJson};</script>`,
      );
    }
  } catch {
    // Fallback
  }
  return buildPrintableHtmlDocument(state, false);
}

export async function downloadOfflineHtml(state: RdmAppState): Promise<string> {
  const fullHtml = await buildStandaloneOfflineHtmlString(state);
  const today = new Date().toISOString().slice(0, 10);
  triggerDownload(fullHtml, "text/html;charset=utf-8", `Aplikasi_Nilai_RDM_Offline_${today}.html`);
  return "File HTML Offline lengkap berhasil diunduh.";
}

export async function downloadInnoSetupExePackage(state: RdmAppState): Promise<string> {
  const fullHtml = await buildStandaloneOfflineHtmlString(state);
  const schoolClean = (state.schoolName || "MAS Muhammadiyah Cikaramas").replace(/"/g, "'");

  const csharpSource = `using System;
using System.IO;
using System.Reflection;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Windows.Forms;

[assembly: AssemblyTitle("Setup Daftar Nilai Sumatif dan RDM")]
[assembly: AssemblyCompany("ip.id - Guru MAS Muhammadiyah Cikaramas Kab. Sumedang")]
[assembly: AssemblyProduct("Daftar Nilai Sumatif dan Kalibrasi Skor RDM")]
[assembly: AssemblyVersion("1.0.0.0")]

namespace RdmSetup {
  static class Program {
    [STAThread]
    static void Main() {
      Application.EnableVisualStyles();
      Application.SetCompatibleTextRenderingDefault(false);
      string school = "${schoolClean}";
      DialogResult ask = MessageBox.Show(
        "Selamat datang di Installer Aplikasi Desktop:\\n" +
        "DAFTAR NILAI SUMATIF & KALIBRASI SKOR RDM\\n\\n" +
        "Hak Cipta: ip.id - Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang\\n" +
        "Sekolah Default: " + school + "\\n\\n" +
        "Klik YES untuk memasang aplikasi ke komputer ini dan membuat Shortcut di Desktop.",
        "Setup Daftar Nilai Sumatif & RDM (v1.0)",
        MessageBoxButtons.YesNo,
        MessageBoxIcon.Information
      );
      if (ask != DialogResult.Yes) return;

      try {
        string appDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Aplikasi-Nilai-RDM");
        Directory.CreateDirectory(appDir);

        string htmlPath = Path.Combine(appDir, "Daftar_Nilai_Sumatif_RDM.html");
        using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("Daftar_Nilai_Sumatif_RDM.html"))
        using (FileStream fs = new FileStream(htmlPath, FileMode.Create, FileAccess.Write)) {
          s.CopyTo(fs);
        }

        string icoPath = Path.Combine(appDir, "app_icon.ico");
        CreateAppIcon(icoPath);

        string vbsPath = Path.Combine(appDir, "Jalankan_Nilai_RDM.vbs");
        string profileDir = Path.Combine(appDir, "AppProfile");
        string fileUri = new Uri(htmlPath).AbsoluteUri;
        string q = "\\"";
        string vbs =
          "Set shell = CreateObject(" + q + "WScript.Shell" + q + ")\\r\\n" +
          "Set fso = CreateObject(" + q + "Scripting.FileSystemObject" + q + ")\\r\\n" +
          "paths = Array(" +
            q + @"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" + q + "," +
            q + @"C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" + q + "," +
            q + @"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" + q + "," +
            q + @"C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" + q + ")\\r\\n" +
          "ok = False\\r\\n" +
          "For Each p In paths\\r\\n" +
          "  If fso.FileExists(p) Then\\r\\n" +
          "    shell.Run " + q + q + q + q + " & p & " + q + q + q + " --app=" + q + q + fileUri + q + q + " --user-data-dir=" + q + q + profileDir + q + q + " --window-size=1366,768" + q + ", 1, False\\r\\n" +
          "    ok = True : Exit For\\r\\n" +
          "  End If\\r\\n" +
          "Next\\r\\n" +
          "If Not ok Then shell.Run " + q + q + q + htmlPath + q + q + q + ", 1, False\\r\\n";
        File.WriteAllText(vbsPath, vbs);

        string deskLnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Daftar Nilai Sumatif RDM.lnk");
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        dynamic wsh = Activator.CreateInstance(shellType);
        dynamic sc = wsh.CreateShortcut(deskLnk);
        sc.TargetPath = "wscript.exe";
        sc.Arguments = "\\"" + vbsPath + "\\"";
        sc.WorkingDirectory = appDir;
        sc.IconLocation = icoPath;
        sc.Save();

        MessageBox.Show(
          "Instalasi berhasil!\\nShortcut 'Daftar Nilai Sumatif RDM' telah dibuat di Desktop.\\nAplikasi akan langsung dibuka.",
          "Instalasi Selesai",
          MessageBoxButtons.OK,
          MessageBoxIcon.Information
        );
        Process.Start("wscript.exe", "\\"" + vbsPath + "\\"");
      } catch (Exception ex) {
        MessageBox.Show("Gagal memasang: " + ex.Message, "Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
      }
    }

    static void CreateAppIcon(string dest) {
      using (Bitmap bmp = new Bitmap(64, 64))
      using (Graphics g = Graphics.FromImage(bmp)) {
        g.SmoothingMode = SmoothingMode.AntiAlias;
        using (GraphicsPath gp = new GraphicsPath()) {
          gp.AddEllipse(1, 1, 62, 62);
          g.SetClip(gp);
        }
        g.FillRectangle(new SolidBrush(Color.FromArgb(86, 95, 172)), 0, 0, 64, 32);
        g.FillRectangle(new SolidBrush(Color.FromArgb(74, 82, 153)), 0, 32, 64, 32);
        using (Pen p = new Pen(Color.White, 2.8f)) {
          g.DrawPolygon(p, new Point[] {
            new Point(19, 15), new Point(44, 15), new Point(44, 40), new Point(37, 47), new Point(19, 47)
          });
          g.DrawLine(p, 37, 47, 37, 40);
          g.DrawLine(p, 37, 40, 44, 40);
          g.DrawArc(p, 23, 24, 17, 17, -75, 330);
          g.DrawLine(p, 28, 37, 32, 27);
          g.DrawLine(p, 32, 27, 35, 37);
          g.DrawLine(p, 29, 34, 34, 34);
        }
        using (MemoryStream ms = new MemoryStream()) {
          bmp.Save(ms, ImageFormat.Png);
          byte[] png = ms.ToArray();
          using (FileStream fs = new FileStream(dest, FileMode.Create))
          using (BinaryWriter bw = new BinaryWriter(fs)) {
            bw.Write((short)0);
            bw.Write((short)1);
            bw.Write((short)1);
            bw.Write((byte)64);
            bw.Write((byte)64);
            bw.Write((byte)0);
            bw.Write((byte)0);
            bw.Write((short)1);
            bw.Write((short)32);
            bw.Write(png.Length);
            bw.Write(22);
            bw.Write(png);
          }
        }
      }
    }
  }
}`;

  const bytes = new TextEncoder().encode(csharpSource);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  const csBase64 = btoa(bin);

  const batBuilder = `@echo off
title Perakit 1 File EXE Mandiri - Daftar Nilai Sumatif dan RDM (ip.id)
cd /d "%~dp0"
echo =======================================================================
echo   PERAKIT 1 FILE INSTALLER .EXE MANDIRI - DAFTAR NILAI SUMATIF DAN RDM
echo   Hak Cipta: ip.id - Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang
echo =======================================================================
echo.

if not exist "Daftar_Nilai_Sumatif_RDM.html" (
  echo [GAGAL] File Daftar_Nilai_Sumatif_RDM.html tidak ditemukan di folder ini!
  echo Pastikan kedua file berada di folder yang sama ^(misalnya folder Downloads^).
  pause
  exit /b
)

set "CSC="
if exist "%SystemRoot%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe" set "CSC=%SystemRoot%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"
if "%CSC%"=="" if exist "%SystemRoot%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe" set "CSC=%SystemRoot%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"

if "%CSC%"=="" (
  echo [GAGAL] Compiler .NET Framework Windows tidak ditemukan.
  pause
  exit /b
)

echo [1/2] Menyiapkan kode sumber installer C# dan membungkus HTML...
set "B64FILE=%TEMP%\\RdmInstallerBuild_%RANDOM%.b64"
set "CSFILE=%TEMP%\\RdmInstallerBuild_%RANDOM%.cs"
set "OUTEXE=%~dp0Setup_Daftar_Nilai_RDM.exe"

> "%B64FILE%" echo ${csBase64}
"%SystemRoot%\\System32\\certutil.exe" -f -decode "%B64FILE%" "%CSFILE%" >nul
del /q "%B64FILE%" >nul 2>&1

echo [2/2] Mengompilasi menjadi 1 file tunggal Setup_Daftar_Nilai_RDM.exe ...
"%CSC%" /nologo /target:winexe /out:"%OUTEXE%" /resource:"%~dp0Daftar_Nilai_Sumatif_RDM.html",Daftar_Nilai_Sumatif_RDM.html /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:Microsoft.CSharp.dll "%CSFILE%"
del /q "%CSFILE%" >nul 2>&1

echo.
if exist "%OUTEXE%" (
  echo =======================================================================
  echo   [BERHASIL!] 1 FILE TUNGGAL SIAP SEBAR SUDAH JADI:
  echo   %OUTEXE%
  echo =======================================================================
  if exist "%SystemRoot%\\explorer.exe" "%SystemRoot%\\explorer.exe" /select,"%OUTEXE%"
) else (
  echo [GAGAL] Terjadi kendala saat mengompilasi file EXE.
)
pause
`;

  triggerDownload(fullHtml, "text/html;charset=utf-8", "Daftar_Nilai_Sumatif_RDM.html");
  setTimeout(() => {
    triggerDownload(batBuilder, "application/bat", "RAKIT_JADI_1_FILE_EXE.bat");
  }, 500);
  return "2 file terunduh! Klik 2x RAKIT_JADI_1_FILE_EXE.bat untuk menghasilkan 1 file Setup_Daftar_Nilai_RDM.exe.";
}

export function downloadDesktopInstallerHta(state: RdmAppState): string {
  const schoolClean = escapeHtml(state.schoolName || "MAS Muhammadiyah Cikaramas");
  const htaHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta http-equiv="X-UA-Compatible" content="IE=9">
<title>Installer Aplikasi Desktop — Daftar Nilai Sumatif &amp; RDM (ip.id)</title>
<HTA:APPLICATION
  ID="RdmDesktopInstaller"
  APPLICATIONNAME="Installer Aplikasi Desktop Nilai RDM"
  BORDER="dialog"
  BORDERSTYLE="normal"
  CAPTION="yes"
  MAXIMIZEBUTTON="no"
  MINIMIZEBUTTON="yes"
  SCROLL="no"
  SINGLEINSTANCE="yes"
  SYSMENU="yes"
  WINDOWSTATE="normal"
/>
<style>
  body { margin: 0; padding: 0; background-color: #eef2f6; color: #1e293b; font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 12.5px; }
  .header-bar { background-color: #0f172a; color: #ffffff; padding: 11px 18px; border-bottom: 3px solid #10b981; }
  .header-title { font-size: 14.5px; font-weight: bold; margin: 0; }
  .header-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
  .content-wrap { padding: 12px 16px; }
  .card { background-color: #ffffff; border: 1px solid #cbd5e1; padding: 11px 14px; margin-bottom: 10px; }
  .field-label { display: block; font-weight: bold; color: #334155; font-size: 11.5px; margin-bottom: 4px; }
  .field-group { margin-bottom: 9px; }
  .field-group-last { margin-bottom: 0; }
  table.input-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; }
  table.input-tbl td { padding: 0; vertical-align: middle; }
  table.input-tbl td.btn-cell { width: 104px; padding-left: 8px; }
  input.txt-box { width: 100%; box-sizing: border-box; height: 28px; padding: 0 8px; border: 1px solid #94a3b8; background-color: #f8fafc; color: #0f172a; font-size: 12px; }
  button.btn-browse { width: 100%; height: 28px; background-color: #f1f5f9; border: 1px solid #64748b; color: #1e293b; font-size: 11.5px; font-weight: bold; cursor: pointer; }
  .checks-card { background-color: #ffffff; border: 1px solid #cbd5e1; padding: 9px 14px; margin-bottom: 10px; }
  .chk-row { display: block; margin-bottom: 4px; color: #1e293b; font-size: 11.5px; cursor: pointer; }
  .chk-row-last { display: block; margin-bottom: 0; color: #1e293b; font-size: 11.5px; cursor: pointer; }
  button.btn-install { width: 100%; height: 38px; background-color: #059669; border: 1px solid #047857; color: #ffffff; font-size: 13px; font-weight: bold; cursor: pointer; }
  .footer-bar { margin-top: 7px; font-size: 10.5px; color: #64748b; text-align: center; }
</style>
<script language="VBScript">
  Sub Window_OnLoad()
    Dim winW, contentH
    winW = 640
    window.resizeTo winW, 640
    AutoDetectHtml()
    contentH = document.body.scrollHeight + 44
    If contentH < 520 Then contentH = 520
    If contentH > screen.availHeight - 30 Then contentH = screen.availHeight - 30
    window.resizeTo winW, contentH
    window.moveTo (screen.availWidth - winW) / 2, (screen.availHeight - contentH) / 2
  End Sub
  Sub AutoDetectHtml()
    On Error Resume Next
    Dim fso, shell, dlFolder, curFolder, folders(1), fldPath, folder, file, newestFile, newestDate
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set shell = CreateObject("WScript.Shell")
    dlFolder = shell.ExpandEnvironmentStrings("%USERPROFILE%") & "\\Downloads"
    curFolder = fso.GetParentFolderName(Replace(Replace(document.location.pathname, "/", "\\"), "%20", " "))
    If Left(curFolder, 1) = "\\" And Mid(curFolder, 3, 1) = ":" Then curFolder = Mid(curFolder, 2)
    folders(0) = dlFolder
    folders(1) = curFolder
    For Each fldPath In folders
      If fldPath <> "" And fso.FolderExists(fldPath) Then
        Set folder = fso.GetFolder(fldPath)
        For Each file In folder.Files
          If LCase(fso.GetExtensionName(file.Name)) = "html" Then
            If InStr(1, file.Name, "Nilai_RDM", 1) > 0 Or InStr(1, file.Name, "rdm", 1) > 0 Then
              If IsEmpty(newestDate) Or file.DateLastModified > newestDate Then
                newestDate = file.DateLastModified
                newestFile = file.Path
              End If
            End If
          End If
        Next
      End If
    Next
    If newestFile <> "" Then document.getElementById("txtHtml").value = newestFile
  End Sub
  Sub BrowseHtml()
    document.getElementById("fileHtmlPicker").click()
  End Sub
  Sub OnHtmlPicked()
    Dim v
    v = document.getElementById("fileHtmlPicker").value
    If v <> "" Then document.getElementById("txtHtml").value = v
  End Sub
  Sub BrowseDir()
    On Error Resume Next
    Dim sh, fld
    Set sh = CreateObject("Shell.Application")
    Set fld = sh.BrowseForFolder(0, "Pilih Folder Tujuan Instalasi:", 0, 17)
    If Not fld Is Nothing Then document.getElementById("txtDir").value = fld.Self.Path
  End Sub
  Sub RunInstall()
    On Error Resume Next
    Dim fso, wsh, htmlSrc, installDir, targetHtml, vbsPath, profileDir, fileUri, q
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set wsh = CreateObject("WScript.Shell")
    htmlSrc = Trim(document.getElementById("txtHtml").value)
    installDir = Trim(document.getElementById("txtDir").value)
    If htmlSrc = "" Or Not fso.FileExists(htmlSrc) Then
      MsgBox "Silakan pilih terlebih dahulu file HTML hasil klik tombol 'Unduh HTML Offline Mandiri' di aplikasi!", vbExclamation, "File HTML Belum Dipilih"
      Exit Sub
    End If
    If installDir = "" Then installDir = "C:\\Aplikasi-Nilai-RDM"
    If Not fso.FolderExists(installDir) Then fso.CreateFolder(installDir)
    targetHtml = installDir & "\\Daftar_Nilai_Sumatif_RDM.html"
    fso.CopyFile htmlSrc, targetHtml, True
    vbsPath = installDir & "\\Jalankan_Nilai_RDM.vbs"
    profileDir = installDir & "\\AppProfile"
    fileUri = "file:///" & Replace(targetHtml, "\\", "/")
    q = Chr(34)
    Dim vbsTxt
    Set vbsTxt = fso.CreateTextFile(vbsPath, True, False)
    vbsTxt.WriteLine "Set shell = CreateObject(" & q & "WScript.Shell" & q & ")"
    If document.getElementById("chkAppWindow").checked Then
      vbsTxt.WriteLine "Set fso = CreateObject(" & q & "Scripting.FileSystemObject" & q & ")"
      vbsTxt.WriteLine "edgePaths = Array(" & q & "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" & q & ", " & q & "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe" & q & ", " & q & "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" & q & ", " & q & "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe" & q & ")"
      vbsTxt.WriteLine "launched = False"
      vbsTxt.WriteLine "For Each p In edgePaths"
      vbsTxt.WriteLine "  If fso.FileExists(p) Then"
      vbsTxt.WriteLine "    shell.Run " & q & q & q & q & " & p & " & q & q & q & " --app=" & q & q & fileUri & q & q & " --user-data-dir=" & q & q & profileDir & q & q & " --window-size=1366,768" & q & ", 1, False"
      vbsTxt.WriteLine "    launched = True"
      vbsTxt.WriteLine "    Exit For"
      vbsTxt.WriteLine "  End If"
      vbsTxt.WriteLine "Next"
      vbsTxt.WriteLine "If Not launched Then shell.Run " & q & q & q & targetHtml & q & q & q & ", 1, False"
    Else
      vbsTxt.WriteLine "shell.Run " & q & q & q & targetHtml & q & q & q & ", 1, False"
    End If
    vbsTxt.Close
    If document.getElementById("chkShortcut").checked Then
      Dim deskDir, lnkPath, sc
      deskDir = wsh.SpecialFolders("Desktop")
      lnkPath = deskDir & "\\Daftar Nilai Sumatif RDM.lnk"
      Set sc = wsh.CreateShortcut(lnkPath)
      sc.TargetPath = "wscript.exe"
      sc.Arguments = q & vbsPath & q
      sc.WorkingDirectory = installDir
      sc.IconLocation = "shell32.dll,70"
      sc.Save
    End If
    MsgBox "Instalasi berhasil! Aplikasi Desktop Daftar Nilai Sumatif & RDM sudah terpasang di:" & vbCrLf & installDir, vbInformation, "Instalasi Selesai"
    If document.getElementById("chkLaunchNow").checked Then wsh.Run "wscript.exe " & q & vbsPath & q, 1, False
    window.close()
  End Sub
</script>
</head>
<body>
  <div class="header-bar">
    <div class="header-title">Installer Aplikasi Desktop &mdash; Daftar Nilai Sumatif &amp; RDM</div>
    <div class="header-sub">&copy; ip.id &mdash; Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang</div>
  </div>
  <div class="content-wrap">
    <div class="card">
      <div class="field-group">
        <label class="field-label">1. Nama Sekolah / Madrasah:</label>
        <input type="text" id="txtSchool" class="txt-box" value="${schoolClean}" />
      </div>
      <div class="field-group">
        <label class="field-label">2. File Aplikasi HTML (hasil klik tombol 'Unduh HTML Offline Mandiri'):</label>
        <table class="input-tbl"><tr>
          <td><input type="text" id="txtHtml" class="txt-box" placeholder="Klik tombol Pilih HTML..." /></td>
          <td class="btn-cell"><button type="button" class="btn-browse" onclick="BrowseHtml()">Pilih HTML...</button></td>
        </tr></table>
        <input type="file" id="fileHtmlPicker" accept=".html,.htm" style="display:none" onchange="OnHtmlPicked()" />
      </div>
      <div class="field-group-last">
        <label class="field-label">3. Folder Tujuan Instalasi:</label>
        <table class="input-tbl"><tr>
          <td><input type="text" id="txtDir" class="txt-box" value="C:\\Aplikasi-Nilai-RDM" /></td>
          <td class="btn-cell"><button type="button" class="btn-browse" onclick="BrowseDir()">Pilih Folder...</button></td>
        </tr></table>
      </div>
    </div>
    <div class="checks-card">
      <label class="chk-row"><input type="checkbox" id="chkShortcut" checked /> Buat pintasan (Shortcut) di Desktop</label>
      <label class="chk-row"><input type="checkbox" id="chkAppWindow" checked /> Buka sebagai jendela aplikasi desktop mandiri</label>
      <label class="chk-row-last"><input type="checkbox" id="chkLaunchNow" checked /> Langsung jalankan aplikasi Daftar Nilai RDM setelah instalasi selesai</label>
    </div>
    <button type="button" class="btn-install" onclick="RunInstall()">Pasang Aplikasi Desktop RDM Sekarang</button>
    <div class="footer-bar">&copy; 2026 ip.id &mdash; Guru MAS Muhammadiyah Cikaramas, Kab. Sumedang</div>
  </div>
</body>
</html>`;
  triggerDownload(htaHtml, "application/hta", "Installer_Aplikasi_Nilai_RDM.hta");
  return "Installer Desktop (.hta) profesional berhasil diunduh!";
}
