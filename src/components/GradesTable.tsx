import {
  BarChart3,
  FlaskConical,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  UserPlus,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ClassSetting, ComputedStudentRow, SubjectData } from "../types/rdm";
import { calcColMean } from "../utils/calculations";

interface GradesTableProps {
  classId: string;
  subject: SubjectData;
  classSettings: ClassSetting;
  rows: ComputedStudentRow[];
  colWidths: Record<string, number>;
  zoom: number;
  onSetZoom?: (val: number) => void;
  modalOpen: boolean;
  onAddSumatifColumn: () => void;
  onRemoveSumatifColumn: (colIdx: number) => void;
  onFillSampleData: () => void;
  onOpenDistributionModal: () => void;
  onAddNewStudentRow: () => void;
  onResetCurrentClassData: () => void;
  onOpenColumnKatrolModal: (colKey: string) => void;
  onStudentNameChange: (studentId: string, name: string) => void;
  onScoreChange: (studentId: string, type: "s" | "sas" | "smtLalu", colIdx: number, rawVal: string) => void;
  onRemoveStudentRow: (studentId: string) => void;
  onUpdateColWidth: (colKey: string, width: number | null, persist?: boolean) => void;
  onBulkSetCells: (updates: Array<{ r: number; c: number; val: number | null }>, toastMsg?: string) => void;
  onSelectionSummaryChange: (summary: string) => void;
  onToast: (msg: string) => void;
}

interface ScoreCellInputProps {
  value: number | null;
  row: number;
  col: number;
  step: number;
  title?: string;
  className: string;
  isPastingRef?: React.MutableRefObject<boolean>;
  onMouseDown: (e: React.MouseEvent<HTMLInputElement>) => void;
  onMouseEnter: () => void;
  onCommit: (rawVal: string) => void;
}

const ScoreCellInput: React.FC<ScoreCellInputProps> = ({
  value,
  row,
  col,
  step,
  title,
  className,
  isPastingRef,
  onMouseDown,
  onMouseEnter,
  onCommit,
}) => {
  const formattedProp = value !== null && value !== undefined ? String(value) : "";
  const [draft, setDraft] = useState<string>(formattedProp);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(formattedProp);
    }
  }, [formattedProp]);

  return (
    <input
      type="number"
      min={0}
      max={100}
      step={step}
      value={draft}
      data-row={row}
      data-col={col}
      title={title}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        focusedRef.current = false;
        if (isPastingRef?.current) return;
        if (draft !== formattedProp) {
          onCommit(draft);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          focusedRef.current = false;
          if (isPastingRef?.current) return;
          if (draft !== formattedProp) {
            onCommit(draft);
          }
        }
      }}
      onMouseDown={onMouseDown}
      onMouseEnter={onMouseEnter}
    />
  );
};

interface NameCellInputProps {
  value: string;
  className: string;
  onCommit: (val: string) => void;
}

const NameCellInput: React.FC<NameCellInputProps> = ({ value, className, onCommit }) => {
  const [draft, setDraft] = useState(value);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(value);
    }
  }, [value]);

  return (
    <input
      type="text"
      value={draft}
      className={className}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        focusedRef.current = false;
        if (draft !== value) {
          onCommit(draft);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
    />
  );
};

interface ExcelSelectionState {
  anchorR: number | null;
  anchorC: number | null;
  endR: number | null;
  endC: number | null;
  isSelecting: boolean;
  isFilling: boolean;
  fillEndR: number | null;
  fillEndC: number | null;
}

const EMPTY_SELECTION: ExcelSelectionState = {
  anchorR: null,
  anchorC: null,
  endR: null,
  endC: null,
  isSelecting: false,
  isFilling: false,
  fillEndR: null,
  fillEndC: null,
};

export const GradesTable: React.FC<GradesTableProps> = ({
  classId,
  classSettings,
  rows,
  colWidths,
  zoom,
  onSetZoom,
  modalOpen,
  onAddSumatifColumn,
  onRemoveSumatifColumn,
  onFillSampleData,
  onOpenDistributionModal,
  onAddNewStudentRow,
  onResetCurrentClassData,
  onOpenColumnKatrolModal,
  onStudentNameChange,
  onScoreChange,
  onRemoveStudentRow,
  onUpdateColWidth,
  onBulkSetCells,
  onSelectionSummaryChange,
  onToast,
}) => {
  const kktp = Number(classSettings.kktp) || 73;
  const sumatifCount = Math.max(1, classSettings.tps ? classSettings.tps.length : 10);

  const isCompact = sumatifCount > 11;
  const isUltraCompact = sumatifCount > 15;
  const numFontCls = isUltraCompact ? "text-[11px]" : isCompact ? "text-xs" : "text-[13px]";
  const gearBtnCls = isUltraCompact ? "w-3.5 h-3.5 text-[9px]" : "w-4 h-4 text-[10px]";

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const getW = useCallback(
    (key: string, defW: number) => {
      const custom = colWidths?.[key];
      return typeof custom === "number" && custom >= 28 ? custom : defW;
    },
    [colWidths],
  );

  const wNo = getW("no", isMobile ? 30 : 38);
  const defaultNameW = isMobile ? 132 : isUltraCompact ? 165 : isCompact ? 190 : 215;
  const wName = isMobile && !colWidths?.["name"] ? defaultNameW : getW("name", defaultNameW);
  const defaultSumW = isMobile ? 42 : isUltraCompact ? 38 : isCompact ? 42 : 48;
  const wR = getW("r", isCompact ? 46 : 56);
  const wSas = getW("sas", isCompact ? 54 : 66);
  const wNaAwal = getW("na_awal", isCompact ? 50 : 62);
  const wNilai = getW("nilai", isCompact ? 46 : 56);
  const wPred = getW("pred", isCompact ? 44 : 54);
  const wSmtLalu = getW("smtLalu", isCompact ? 60 : 74);
  const wKet = getW("ket", isCompact ? 80 : 96);
  const wAksi = getW("aksi", 38);

  const totalSumatifWidth = useMemo(() => {
    let total = 0;
    for (let i = 0; i < sumatifCount; i++) {
      total += getW(`s_${i}`, defaultSumW);
    }
    return total;
  }, [defaultSumW, getW, sumatifCount]);

  const totalMinTableWidth =
    wNo + wName + totalSumatifWidth + wR + wSas + wNaAwal + wNilai + wPred + wSmtLalu + wKet + wAksi;

  useEffect(() => {
    document.documentElement.style.setProperty("--col-no-width", `${wNo}px`);
  }, [wNo]);

  // Refs for floating synced header & resize
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const mainTableRef = useRef<HTMLTableElement>(null);
  const mainHeadRef = useRef<HTMLTableSectionElement>(null);
  const mainBodyRef = useRef<HTMLTableSectionElement>(null);
  const floatingDockRef = useRef<HTMLDivElement>(null);
  const floatingViewportRef = useRef<HTMLDivElement>(null);
  const floatingTableRef = useRef<HTMLTableElement>(null);
  const floatingHeadRef = useRef<HTMLTableSectionElement>(null);

  const [floatingVisible, setFloatingVisible] = useState(false);
  const [floatingTop, setFloatingTop] = useState(48);

  const syncFloatingTableHeader = useCallback(() => {
    const headerEl = document.getElementById("mainAppHeader");
    const dockEl = floatingDockRef.current;
    const viewportEl = floatingViewportRef.current;
    const floatTable = floatingTableRef.current;
    const floatHead = floatingHeadRef.current;
    const mainScroll = mainScrollRef.current;
    const mainTable = mainTableRef.current;
    const mainHead = mainHeadRef.current;
    const mainBody = mainBodyRef.current;

    if (!headerEl || !dockEl || !viewportEl || !floatTable || !floatHead || !mainScroll || !mainTable || !mainHead || !mainBody) {
      return;
    }

    const headerRect = headerEl.getBoundingClientRect();
    const topBoundary = headerRect.bottom > 0 ? headerRect.bottom : 0;
    const headRect = mainHead.getBoundingClientRect();
    const bodyRect = mainBody.getBoundingClientRect();

    const shouldShow = headRect.top < topBoundary - 1 && bodyRect.bottom > topBoundary + 44;
    if (!shouldShow) {
      setFloatingVisible(false);
      return;
    }

    setFloatingTop(Math.max(0, Math.round(topBoundary)));
    setFloatingVisible(true);

    const zoomFactor = (zoom || 100) / 100;
    const mainTableRect = mainTable.getBoundingClientRect();
    floatTable.style.width = `${mainTableRect.width / zoomFactor}px`;

    const origThs = mainHead.querySelectorAll("th");
    const floatThs = floatHead.querySelectorAll("th");
    if (origThs.length === floatThs.length) {
      for (let i = 0; i < origThs.length; i++) {
        const w = origThs[i].getBoundingClientRect().width / zoomFactor;
        floatThs[i].style.width = `${w}px`;
        floatThs[i].style.minWidth = `${w}px`;
        floatThs[i].style.maxWidth = `${w}px`;
      }
    }

    viewportEl.scrollLeft = mainScroll.scrollLeft;
  }, [zoom]);

  useEffect(() => {
    const id = requestAnimationFrame(syncFloatingTableHeader);
    return () => cancelAnimationFrame(id);
  }, [syncFloatingTableHeader, rows, sumatifCount, colWidths, zoom]);

  useEffect(() => {
    const handleScroll = () => syncFloatingTableHeader();
    const handleResize = () => syncFloatingTableHeader();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
    };
  }, [syncFloatingTableHeader]);

  // Two-finger pinch-to-zoom on table container for mobile
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 100,
  });

  useEffect(() => {
    const scrollEl = mainScrollRef.current;
    if (!scrollEl || !onSetZoom) return;

    const getTouchDist = (touches: TouchList) => {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const dist = getTouchDist(e.touches);
        if (dist > 10) {
          pinchRef.current = {
            active: true,
            startDist: dist,
            startZoom: zoomRef.current || 100,
          };
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchRef.current.active && pinchRef.current.startDist > 10) {
        e.preventDefault();
        const dist = getTouchDist(e.touches);
        const scale = dist / pinchRef.current.startDist;
        const nextZoom = Math.round(Math.max(30, Math.min(160, pinchRef.current.startZoom * scale)));
        onSetZoom(nextZoom);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchRef.current.active = false;
      }
    };

    scrollEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    scrollEl.addEventListener("touchmove", handleTouchMove, { passive: false });
    scrollEl.addEventListener("touchend", handleTouchEnd, { passive: true });
    scrollEl.addEventListener("touchcancel", handleTouchEnd, { passive: true });
    return () => {
      scrollEl.removeEventListener("touchstart", handleTouchStart);
      scrollEl.removeEventListener("touchmove", handleTouchMove);
      scrollEl.removeEventListener("touchend", handleTouchEnd);
      scrollEl.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [onSetZoom]);

  const handleToggleFitScreen = useCallback(() => {
    if (!onSetZoom) return;
    const scrollEl = mainScrollRef.current;
    const screenAvailW = scrollEl
      ? scrollEl.getBoundingClientRect().width
      : Math.max(300, window.innerWidth - 24);
    const fitZoom = Math.max(30, Math.min(100, Math.floor((screenAvailW / totalMinTableWidth) * 100)));
    if (zoom > fitZoom + 3 && fitZoom < 100) {
      onSetZoom(fitZoom);
      onToast(`Tabel diperkecil ke ${fitZoom}% agar pas di layar (cubit 2 jari untuk ubah ukuran).`);
    } else {
      onSetZoom(100);
      onToast("Ukuran tabel dikembalikan ke 100%.");
    }
  }, [onSetZoom, onToast, totalMinTableWidth, zoom]);

  // Column resizing
  const colResizeRef = useRef<{
    colKey: string;
    startX: number;
    startWidth: number;
    resizerEl: HTMLElement | null;
    latestWidth: number;
  } | null>(null);

  const startColumnResize = (e: React.MouseEvent<HTMLDivElement>, colKey: string) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    const thEl = target.closest("th");
    const zoomFactor = (zoom || 100) / 100;
    const currentW = thEl ? Math.round(thEl.getBoundingClientRect().width / zoomFactor) : getW(colKey, 56);
    colResizeRef.current = {
      colKey,
      startX: e.clientX,
      startWidth: currentW,
      resizerEl: target,
      latestWidth: currentW,
    };
    target.classList.add("is-resizing");
    document.body.classList.add("is-col-resizing");
  };

  const autoFitColumnWidth = (e: React.MouseEvent<HTMLDivElement>, colKey: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (colKey === "name") {
      let maxLen = 14;
      rows.forEach((r) => {
        if (r.student.name && r.student.name.length > maxLen) {
          maxLen = r.student.name.length;
        }
      });
      const autoW = Math.min(380, Math.max(165, maxLen * 8 + 28));
      onUpdateColWidth(colKey, autoW, true);
    } else {
      onUpdateColWidth(colKey, null, true);
    }
    onToast("Lebar kolom disesuaikan otomatis (Auto-Fit).");
  };

  // Excel selection & Fill Handle
  const [selection, setSelection] = useState<ExcelSelectionState>(EMPTY_SELECTION);
  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  const isPastingRef = useRef(false);

  // Reset selection if class switches
  useEffect(() => {
    setSelection(EMPTY_SELECTION);
  }, [classId]);

  const getSelectionBounds = useCallback((sel: ExcelSelectionState) => {
    if (sel.anchorR === null || sel.anchorC === null) return null;
    return {
      r1: Math.min(sel.anchorR, sel.endR ?? sel.anchorR),
      r2: Math.max(sel.anchorR, sel.endR ?? sel.anchorR),
      c1: Math.min(sel.anchorC, sel.endC ?? sel.anchorC),
      c2: Math.max(sel.anchorC, sel.endC ?? sel.anchorC),
    };
  }, []);

  const getCellValueAt = useCallback(
    (r: number, c: number): number | null => {
      const row = rows[r];
      if (!row) return null;
      if (c < sumatifCount) {
        const v = row.effSumRow?.[c];
        return v !== undefined && v !== null && !Number.isNaN(Number(v)) ? Number(v) : null;
      }
      if (c === sumatifCount) {
        return row.effSas !== undefined && row.effSas !== null && !Number.isNaN(Number(row.effSas))
          ? Number(row.effSas)
          : null;
      }
      if (c === sumatifCount + 1) {
        return row.rawRec.smtLalu !== undefined && row.rawRec.smtLalu !== null && !Number.isNaN(Number(row.rawRec.smtLalu))
          ? Number(row.rawRec.smtLalu)
          : null;
      }
      return null;
    },
    [rows, sumatifCount],
  );

  // Update selection status summary
  const bounds = useMemo(() => getSelectionBounds(selection), [selection, getSelectionBounds]);
  useEffect(() => {
    if (!bounds) {
      onSelectionSummaryChange("");
      return;
    }
    let count = 0;
    const nums: number[] = [];
    for (let r = bounds.r1; r <= bounds.r2; r++) {
      for (let c = bounds.c1; c <= bounds.c2; c++) {
        count++;
        const v = getCellValueAt(r, c);
        if (v !== null) nums.push(v);
      }
    }
    if (count > 1) {
      const avgStr = nums.length > 0 ? ` • Rata-rata blok: ${(nums.reduce((a, x) => a + x, 0) / nums.length).toFixed(1)}` : "";
      onSelectionSummaryChange(`Blok terpilih: ${count} sel${avgStr}`);
    } else {
      onSelectionSummaryChange("");
    }
  }, [bounds, getCellValueAt, onSelectionSummaryChange]);

  const commitExcelFill = useCallback(
    (sel: ExcelSelectionState) => {
      const b = getSelectionBounds(sel);
      if (!b || sel.fillEndR === null || sel.fillEndC === null) return;

      const tR1 = Math.min(b.r1, sel.fillEndR);
      const tR2 = Math.max(b.r2, sel.fillEndR);
      const tC1 = Math.min(b.c1, sel.fillEndC);
      const tC2 = Math.max(b.c2, sel.fillEndC);

      if (tR1 === b.r1 && tR2 === b.r2 && tC1 === b.c1 && tC2 === b.c2) return;

      const updates: Array<{ r: number; c: number; val: number | null }> = [];

      if (tR1 < b.r1 || tR2 > b.r2) {
        const srcLen = b.r2 - b.r1 + 1;
        for (let c = b.c1; c <= b.c2; c++) {
          const vals: Array<number | null> = [];
          for (let r = b.r1; r <= b.r2; r++) vals.push(getCellValueAt(r, c));
          const isSeries = srcLen >= 2 && vals.every((v): v is number => v !== null && !Number.isNaN(v));
          const step = isSeries ? (vals[srcLen - 1]! - vals[0]!) / (srcLen - 1) : 0;
          for (let r = tR1; r <= tR2; r++) {
            if (r >= b.r1 && r <= b.r2) continue;
            if (isSeries) {
              const v = Math.round((vals[0]! + step * (r - b.r1)) * 10) / 10;
              updates.push({ r, c, val: Math.max(0, Math.min(100, v)) });
            } else {
              const idx = (((r - b.r1) % srcLen) + srcLen) % srcLen;
              updates.push({ r, c, val: vals[idx] });
            }
          }
        }
      }

      if (tC1 < b.c1 || tC2 > b.c2) {
        const srcLen = b.c2 - b.c1 + 1;
        for (let r = b.r1; r <= b.r2; r++) {
          const vals: Array<number | null> = [];
          for (let c = b.c1; c <= b.c2; c++) vals.push(getCellValueAt(r, c));
          const isSeries = srcLen >= 2 && vals.every((v): v is number => v !== null && !Number.isNaN(v));
          const step = isSeries ? (vals[srcLen - 1]! - vals[0]!) / (srcLen - 1) : 0;
          for (let c = tC1; c <= tC2; c++) {
            if (c >= b.c1 && c <= b.c2) continue;
            if (isSeries) {
              const v = Math.round((vals[0]! + step * (c - b.c1)) * 10) / 10;
              updates.push({ r, c, val: Math.max(0, Math.min(100, v)) });
            } else {
              const idx = (((c - b.c1) % srcLen) + srcLen) % srcLen;
              updates.push({ r, c, val: vals[idx] });
            }
          }
        }
      }

      if (updates.length > 0) {
        onBulkSetCells(updates, "Nilai berhasil ditarik otomatis ke sel tujuan.");
      }

      setSelection({
        anchorR: tR1,
        anchorC: tC1,
        endR: tR2,
        endC: tC2,
        isSelecting: false,
        isFilling: false,
        fillEndR: null,
        fillEndC: null,
      });
    },
    [getCellValueAt, getSelectionBounds, onBulkSetCells],
  );

  // Global mousemove / mouseup for column resize & excel selection/fill
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (colResizeRef.current) {
        const zoomFactor = (zoom || 100) / 100;
        const deltaX = (e.clientX - colResizeRef.current.startX) / zoomFactor;
        const newW = Math.max(28, Math.min(480, Math.round(colResizeRef.current.startWidth + deltaX)));
        colResizeRef.current.latestWidth = newW;
        onUpdateColWidth(colResizeRef.current.colKey, newW, false);
        syncFloatingTableHeader();
      }
    };

    const handleMouseUp = () => {
      if (colResizeRef.current) {
        if (colResizeRef.current.resizerEl) colResizeRef.current.resizerEl.classList.remove("is-resizing");
        document.body.classList.remove("is-col-resizing");
        onUpdateColWidth(colResizeRef.current.colKey, colResizeRef.current.latestWidth, true);
        colResizeRef.current = null;
      }

      const sel = selectionRef.current;
      if (sel.isSelecting) {
        setSelection((prev) => ({ ...prev, isSelecting: false }));
      }
      if (sel.isFilling) {
        commitExcelFill(sel);
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [commitExcelFill, onUpdateColWidth, syncFloatingTableHeader, zoom]);

  // Global keydown & paste for Excel-like navigation, Copy, Paste, Delete
  useEffect(() => {
    const fallbackCopyText = (text: string, onDone: () => void) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        // Clipboard unavailable
      }
      document.body.removeChild(ta);
      onDone();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const b = getSelectionBounds(selectionRef.current);
      if (!b) return;

      const maxR = rows.length - 1;
      const maxC = sumatifCount + 1;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        const lines: string[] = [];
        for (let r = b.r1; r <= b.r2; r++) {
          const cols: string[] = [];
          for (let c = b.c1; c <= b.c2; c++) {
            const v = getCellValueAt(r, c);
            cols.push(v !== null && v !== undefined ? String(v) : "");
          }
          lines.push(cols.join("\t"));
        }
        const textToCopy = lines.join("\n");
        const doneCopy = () => onToast("Blok sel disalin ke clipboard.");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textToCopy).then(doneCopy).catch(() => fallbackCopyText(textToCopy, doneCopy));
        } else {
          fallbackCopyText(textToCopy, doneCopy);
        }
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && (b.r2 > b.r1 || b.c2 > b.c1)) {
        e.preventDefault();
        const updates: Array<{ r: number; c: number; val: null }> = [];
        for (let r = b.r1; r <= b.r2; r++) {
          for (let c = b.c1; c <= b.c2; c++) {
            updates.push({ r, c, val: null });
          }
        }
        onBulkSetCells(updates, "Nilai pada blok sel yang dipilih dikosongkan.");
        return;
      }

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter"].includes(e.key)) {
        const activeEl = document.activeElement as HTMLInputElement | null;
        if (activeEl && activeEl.tagName === "INPUT" && activeEl.type === "text") return;
        if (activeEl && activeEl.tagName === "TEXTAREA") return;
        if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.shiftKey) return;

        e.preventDefault();
        const cur = selectionRef.current;
        let nextR = (e.shiftKey ? cur.endR ?? cur.anchorR : cur.anchorR) ?? 0;
        let nextC = (e.shiftKey ? cur.endC ?? cur.anchorC : cur.anchorC) ?? 0;
        if (e.key === "ArrowUp") nextR = Math.max(0, nextR - 1);
        if (e.key === "ArrowDown" || e.key === "Enter") nextR = Math.min(maxR, nextR + 1);
        if (e.key === "ArrowLeft") nextC = Math.max(0, nextC - 1);
        if (e.key === "ArrowRight") nextC = Math.min(maxC, nextC + 1);

        if (e.shiftKey) {
          setSelection((prev) => ({ ...prev, endR: nextR, endC: nextC }));
        } else {
          setSelection((prev) => ({
            ...prev,
            anchorR: nextR,
            anchorC: nextC,
            endR: nextR,
            endC: nextC,
          }));
          const inp = mainBodyRef.current?.querySelector<HTMLInputElement>(
            `input[data-row="${nextR}"][data-col="${nextC}"]`,
          );
          if (inp) inp.focus();
        }
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (modalOpen) return;
      const b = getSelectionBounds(selectionRef.current);
      if (!b) return;
      const text = e.clipboardData?.getData("text") || "";
      if (!text || (!text.includes("\t") && !text.includes("\n"))) return;

      isPastingRef.current = true;
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      const maxC = sumatifCount + 1;
      const lines = text.replace(/\r\n/g, "\n").split("\n").filter((l) => l !== "");
      const updates: Array<{ r: number; c: number; val: number | null }> = [];

      lines.forEach((line, rOff) => {
        const r = b.r1 + rOff;
        if (r >= rows.length) return;
        line.split("\t").forEach((cellVal, cOff) => {
          const c = b.c1 + cOff;
          if (c > maxC) return;
          const clean = cellVal.replace(",", ".").trim();
          const parsed = clean === "" ? null : Number.isFinite(Number(clean)) ? Number(clean) : null;
          updates.push({ r, c, val: parsed });
        });
      });

      if (updates.length > 0) {
        onBulkSetCells(updates, "Data dari Excel berhasil ditempel ke blok sel.");
      }

      setTimeout(() => {
        isPastingRef.current = false;
      }, 250);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("paste", handlePaste);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("paste", handlePaste);
    };
  }, [getCellValueAt, getSelectionBounds, modalOpen, onBulkSetCells, onToast, rows.length, sumatifCount]);

  const handleCellMouseDown = (e: React.MouseEvent<HTMLInputElement>, r: number, c: number) => {
    if ((e.target as HTMLElement).classList.contains("excel-fill-handle")) return;
    if (e.shiftKey && selection.anchorR !== null) {
      setSelection((prev) => ({ ...prev, endR: r, endC: c }));
    } else {
      setSelection({
        anchorR: r,
        anchorC: c,
        endR: r,
        endC: c,
        isSelecting: true,
        isFilling: false,
        fillEndR: null,
        fillEndC: null,
      });
    }
  };

  const handleCellMouseEnter = (r: number, c: number) => {
    const sel = selectionRef.current;
    if (sel.isSelecting) {
      setSelection((prev) => ({ ...prev, endR: r, endC: c }));
    } else if (sel.isFilling) {
      const b = getSelectionBounds(sel);
      if (!b) return;
      const dRow = r > b.r2 ? r - b.r2 : r < b.r1 ? b.r1 - r : 0;
      const dCol = c > b.c2 ? c - b.c2 : c < b.c1 ? b.c1 - c : 0;
      if (dRow >= dCol) {
        setSelection((prev) => ({ ...prev, fillEndR: r, fillEndC: b.c2 }));
      } else {
        setSelection((prev) => ({ ...prev, fillEndR: b.r2, fillEndC: c }));
      }
    }
  };

  const startExcelFill = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const b = getSelectionBounds(selectionRef.current);
    if (!b) return;
    setSelection((prev) => ({
      ...prev,
      isFilling: true,
      fillEndR: b.r2,
      fillEndC: b.c2,
    }));
  };

  let fillBounds: { r1: number; r2: number; c1: number; c2: number } | null = null;
  if (bounds && selection.isFilling && selection.fillEndR !== null && selection.fillEndC !== null) {
    fillBounds = {
      r1: Math.min(bounds.r1, selection.fillEndR),
      r2: Math.max(bounds.r2, selection.fillEndR),
      c1: Math.min(bounds.c1, selection.fillEndC),
      c2: Math.max(bounds.c2, selection.fillEndC),
    };
  }

  const sasHasKatrol = classSettings.colKatrol["sas"] && classSettings.colKatrol["sas"].mode !== "none";

  const handleQuickFillColumn = useCallback(
    (c: number, rawInput: string, colLabel: string) => {
      const val = Number(rawInput);
      if (Number.isNaN(val) || val < 0 || val > 100) {
        onToast("Masukkan angka nilai antara 0 s.d. 100 untuk isi cepat.");
        return;
      }
      const updates = rows.map((_, rIdx) => ({ r: rIdx, c, val: Math.round(val * 10) / 10 }));
      onBulkSetCells(updates, `Semua nilai kolom ${colLabel} diisi cepat: ${val}`);
    },
    [rows, onBulkSetCells, onToast],
  );

  const renderHeaderRows = () => (
    <>
      <tr>
        <th
          rowSpan={2}
          data-col-width-key="no"
          style={{ width: `${wNo}px` }}
          className="resizable-col sticky-no bg-[#0f172a] text-white font-semibold px-1 py-2.5 border-r border-slate-700 text-center"
        >
          NO
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "no")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "no")}
          />
        </th>
        <th
          rowSpan={2}
          data-col-width-key="name"
          style={{ width: `${wName}px` }}
          className="resizable-col sticky-name bg-[#0f172a] text-white font-semibold px-2.5 py-2.5 border-r border-slate-700 text-left"
        >
          NAMA SISWA
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "name")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "name")}
            title="Seret untuk memperlebar kolom Nama Siswa • Klik ganda Auto-Fit"
          />
        </th>
        <th
          colSpan={sumatifCount + 1}
          className="bg-[#1e293b] text-white font-semibold py-1.5 px-2 border-b border-r border-slate-700 text-center tracking-wide truncate"
        >
          SUMATIF (LINGKUP MATERI / TP)
        </th>
        <th
          rowSpan={2}
          data-col-width-key="sas"
          style={{ width: `${wSas}px` }}
          className="resizable-col bg-[#0f172a] text-white font-semibold px-1 py-2 border-r border-slate-700 text-center"
        >
          <div className="flex items-center justify-center gap-1">
            <span>SAS</span>
            <button
              type="button"
              onClick={() => onOpenColumnKatrolModal("sas")}
              className={`${gearBtnCls} rounded flex items-center justify-center no-print transition-colors ${
                sasHasKatrol ? "bg-amber-400 text-slate-950" : "bg-white/10 hover:bg-white/20 text-slate-200"
              }`}
              title="Katrol Kolom SAS Khusus Kelas Ini"
              aria-label="Katrol kolom SAS"
            >
              <SlidersHorizontal className="w-2.5 h-2.5" strokeWidth={2} />
            </button>
          </div>
          <div className="mt-1 no-print flex justify-center">
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="00"
              title="Isi cepat semua siswa di kolom SAS (ketik nilai lalu tekan Enter)"
              className="w-9 text-center text-[10px] font-num py-0.5 px-0.5 bg-white/15 hover:bg-white/25 focus:bg-white focus:text-slate-900 text-white rounded border border-white/20 outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const target = e.currentTarget;
                  handleQuickFillColumn(sumatifCount, target.value, "SAS");
                  target.value = "";
                  target.blur();
                }
              }}
            />
          </div>
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "sas")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "sas")}
          />
        </th>
        <th
          rowSpan={2}
          data-col-width-key="na_awal"
          style={{ width: `${wNaAwal}px` }}
          className="resizable-col bg-[#0f172a] text-white font-semibold px-1 py-2 border-r border-slate-700 text-center leading-tight"
        >
          NA
          <br />
          AWAL
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "na_awal")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "na_awal")}
          />
        </th>
        <th colSpan={2} className="bg-[#064e3b] text-white font-semibold py-1.5 px-1 border-b border-r border-emerald-900 text-center">
          NA (RDM)
        </th>
        <th
          rowSpan={2}
          data-col-width-key="smtLalu"
          style={{ width: `${wSmtLalu}px` }}
          className="resizable-col bg-[#0f172a] text-white font-semibold px-1 py-2 border-r border-slate-700 text-center leading-tight"
        >
          NILAI
          <br />
          SMT LALU
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "smtLalu")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "smtLalu")}
          />
        </th>
        <th
          rowSpan={2}
          data-col-width-key="ket"
          style={{ width: `${wKet}px` }}
          className="resizable-col bg-[#0f172a] text-white font-semibold px-1 py-2 border-r border-slate-700 text-center leading-tight"
        >
          KET.
          <br />
          SMT LALU
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "ket")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "ket")}
          />
        </th>
        <th
          rowSpan={2}
          data-col-width-key="aksi"
          style={{ width: `${wAksi}px` }}
          className="bg-[#0f172a] text-white font-semibold px-1 py-2 text-center no-print"
        >
          AKSI
        </th>
      </tr>
      <tr id="sumatifSubHeaderRow">
        {Array.from({ length: sumatifCount }, (_, i) => {
          const tpDesc = classSettings.tps?.[i] || `SUM ${i + 1}`;
          const kCfg = classSettings.colKatrol?.[`s_${i}`];
          const hasKatrol = kCfg && kCfg.mode !== "none";
          const customW = getW(`s_${i}`, defaultSumW);
          return (
            <th
              key={i}
              data-col-width-key={`s_${i}`}
              style={{ width: `${customW}px` }}
              className="resizable-col group bg-[#1e293b] text-white font-semibold py-1.5 px-0.5 border-r border-slate-700 text-center"
              title={tpDesc}
            >
              <div className="flex flex-col items-center gap-0.5 overflow-hidden">
                <div className="flex items-center justify-center gap-0.5">
                  <span className={`font-num text-emerald-300 ${isUltraCompact ? "text-[10px]" : "text-[11px]"}`}>{i + 1}</span>
                  {sumatifCount > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveSumatifColumn(i)}
                      title={`Hapus Kolom Sumatif ${i + 1}`}
                      className="opacity-0 group-hover:opacity-100 text-rose-300 hover:text-rose-100 leading-none transition-opacity no-print"
                      aria-label={`Hapus kolom sumatif ${i + 1}`}
                    >
                      <X className="w-2.5 h-2.5" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenColumnKatrolModal(`s_${i}`)}
                  className={`${gearBtnCls} rounded flex items-center justify-center no-print transition-colors ${
                    hasKatrol ? "bg-amber-400 text-slate-950" : "bg-white/10 hover:bg-white/20 text-slate-300"
                  }`}
                  title={`Katrol Kolom Sumatif ${i + 1} Khusus Kelas ${classId}`}
                  aria-label={`Katrol kolom sumatif ${i + 1}`}
                >
                  <SlidersHorizontal className="w-2.5 h-2.5" strokeWidth={2} />
                </button>
              </div>
              <div className="mt-1 no-print flex justify-center">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="00"
                  title="Isi cepat semua siswa di kolom ini (ketik nilai lalu tekan Enter)"
                  className="w-9 text-center text-[10px] font-num py-0.5 px-0.5 bg-white/15 hover:bg-white/25 focus:bg-white focus:text-slate-900 text-white rounded border border-white/20 outline-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const target = e.currentTarget;
                      handleQuickFillColumn(i, target.value, `Sumatif ${i + 1}`);
                      target.value = "";
                      target.blur();
                    }
                  }}
                />
              </div>
              <div
                className="col-resizer no-print"
                onMouseDown={(e) => startColumnResize(e, `s_${i}`)}
                onDoubleClick={(e) => autoFitColumnWidth(e, `s_${i}`)}
                title="Seret tepi kolom untuk ubah lebar"
              />
            </th>
          );
        })}
        <th
          data-col-width-key="r"
          style={{ width: `${wR}px` }}
          className="resizable-col bg-[#334155] text-white font-bold py-1.5 px-1 border-r border-slate-700 text-center"
          title="Rata-rata Sumatif"
        >
          R
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "r")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "r")}
          />
        </th>
        <th
          data-col-width-key="nilai"
          style={{ width: `${wNilai}px` }}
          className="resizable-col bg-[#065f46] text-white font-semibold py-1.5 px-1 border-r border-emerald-900 text-center"
        >
          NILAI
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "nilai")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "nilai")}
          />
        </th>
        <th
          data-col-width-key="pred"
          style={{ width: `${wPred}px` }}
          className="resizable-col bg-[#065f46] text-white font-semibold py-1.5 px-1 border-r border-emerald-900 text-center"
        >
          PRED
          <div
            className="col-resizer no-print"
            onMouseDown={(e) => startColumnResize(e, "pred")}
            onDoubleClick={(e) => autoFitColumnWidth(e, "pred")}
          />
        </th>
      </tr>
    </>
  );

  return (
    <>
      <div
        id="floatingHeaderDock"
        ref={floatingDockRef}
        className={`no-print ${floatingVisible ? "is-visible" : ""}`}
        style={{ top: `${floatingTop}px` }}
      >
        <div
          id="floatingHeaderInner"
          className="max-w-[1600px] mx-auto px-3 md:px-4"
          style={{ zoom: zoom / 100 }}
        >
          <div className="bg-white border-x border-b border-slate-300 shadow-md overflow-hidden">
            <div
              id="floatingHeaderViewport"
              ref={floatingViewportRef}
              onScroll={() => {
                if (mainScrollRef.current && floatingViewportRef.current) {
                  mainScrollRef.current.scrollLeft = floatingViewportRef.current.scrollLeft;
                }
              }}
              className="overflow-hidden"
            >
              <table id="floatingGradesTable" ref={floatingTableRef} className="border-collapse text-xs table-fixed w-full">
                <thead id="floatingGradesTableHead" ref={floatingHeadRef}>
                  {renderHeaderRows()}
                </thead>
              </table>
            </div>
          </div>
        </div>
      </div>

      <section className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="px-3 md:px-4 py-2.5 border-b border-slate-200 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 text-[13px] min-w-0 w-full lg:w-auto lg:flex-1">
            <span className="font-bold text-slate-900 whitespace-nowrap shrink-0">
              Daftar Nilai Kelas <span className="text-emerald-700">{classId}</span>
            </span>
            <span aria-hidden="true" className="text-slate-300 shrink-0 hidden sm:inline">·</span>
            <span className="text-xs text-slate-600 truncate hidden sm:inline">
              Seret tepi header untuk ubah lebar · Blok &amp; Ctrl+V ala Excel · Ctrl+Z Undo
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={onAddSumatifColumn}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Kolom Sumatif</span>
            </button>
            <button
              type="button"
              onClick={onAddNewStudentRow}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.75} />
              <span>Tambah Siswa</span>
            </button>
            <button
              type="button"
              onClick={onFillSampleData}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Isi data nilai simulasi untuk pengujian"
            >
              <FlaskConical className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.75} />
              <span>Simulasi Nilai</span>
            </button>
            <button
              type="button"
              onClick={onOpenDistributionModal}
              className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-slate-600" strokeWidth={1.75} />
              <span>Distribusi</span>
            </button>
            <button
              type="button"
              onClick={onResetCurrentClassData}
              className="bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              title="Kosongkan seluruh nilai siswa pada kelas aktif"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Reset Kelas</span>
            </button>
            {onSetZoom && (
              <button
                type="button"
                onClick={handleToggleFitScreen}
                className={`border text-xs font-semibold px-2.5 py-1.5 rounded-md inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  zoom < 95
                    ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                    : "bg-white hover:bg-slate-50 text-slate-800 border-slate-300"
                }`}
                title="Sesuaikan ukuran tabel agar pas di layar atau kembalikan ke 100% (juga bisa cubit 2 jari di HP)"
              >
                {zoom < 95 ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={2} />
                    <span className="font-num">100% ({zoom}%)</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-emerald-700" strokeWidth={2} />
                    <span>Pas Layar</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div
          id="mainTableScroll"
          ref={mainScrollRef}
          onScroll={() => {
            if (floatingViewportRef.current && mainScrollRef.current) {
              floatingViewportRef.current.scrollLeft = mainScrollRef.current.scrollLeft;
            }
          }}
          className="table-scroll overflow-x-auto touch-pan-x touch-pan-y"
        >
          <table
            id="mainGradesTable"
            ref={mainTableRef}
            className="w-full border-collapse text-xs table-fixed"
            style={{ width: "100%", minWidth: `${totalMinTableWidth}px` }}
          >
            <thead id="mainGradesTableHead" ref={mainHeadRef}>
              {renderHeaderRows()}
            </thead>
            <tbody id="gradesTableBody" ref={mainBodyRef} className="divide-y divide-slate-200">
              {rows.map((r, rIdx) => {
                const st = r.student;
                const rowBg = rIdx % 2 === 1 ? "bg-slate-50/70" : "bg-white";
                const stickyBg = rIdx % 2 === 1 ? "bg-slate-50" : "bg-white";
                const sasCol = sumatifCount;
                const smtLaluCol = sumatifCount + 1;
                const sasRaw = r.rawRec.sas;
                const sasEff = r.effSas;
                const sasKatrolled = sasEff !== null && sasRaw !== null && Number(sasEff) !== Number(sasRaw);
                const naColorCls = r.naRdm !== null && r.naRdm < kktp ? "text-rose-600" : "text-emerald-800";

                let ketNode: React.ReactNode = <span className="text-slate-400 font-num">-</span>;
                if (
                  r.naRdm !== null &&
                  r.rawRec.smtLalu !== null &&
                  r.rawRec.smtLalu !== undefined &&
                  !Number.isNaN(Number(r.rawRec.smtLalu))
                ) {
                  const diff = r.naRdm - Number(r.rawRec.smtLalu);
                  if (diff > 0) {
                    ketNode = <span className="text-emerald-700 font-semibold font-num text-xs">Naik +{diff}</span>;
                  } else if (diff < 0) {
                    ketNode = <span className="text-rose-600 font-semibold font-num text-xs">Turun {diff}</span>;
                  } else {
                    ketNode = <span className="text-slate-600 font-medium font-num text-xs">Tetap 0</span>;
                  }
                }

                const cellSelectionClasses = (c: number) => {
                  const inSel = bounds && rIdx >= bounds.r1 && rIdx <= bounds.r2 && c >= bounds.c1 && c <= bounds.c2;
                  const isAnchor = bounds && rIdx === selection.anchorR && c === selection.anchorC;
                  const inFill =
                    fillBounds &&
                    rIdx >= fillBounds.r1 &&
                    rIdx <= fillBounds.r2 &&
                    c >= fillBounds.c1 &&
                    c <= fillBounds.c2 &&
                    !inSel;
                  const isFillCorner = Boolean(bounds && rIdx === bounds.r2 && c === bounds.c2);
                  return {
                    cls: `${inSel ? "is-selected" : ""} ${isAnchor ? "is-anchor" : ""} ${inFill ? "is-fill-preview" : ""}`.trim(),
                    isFillCorner,
                  };
                };

                const sasSel = cellSelectionClasses(sasCol);
                const smtSel = cellSelectionClasses(smtLaluCol);

                return (
                  <tr key={st.id} className={`${rowBg} hover:bg-emerald-50/35 transition-colors`}>
                    <td className={`sticky-no ${stickyBg} py-1 px-1 border-r border-slate-200 text-center text-slate-600 font-semibold font-num ${numFontCls}`}>
                      {rIdx + 1}
                    </td>
                    <td className={`sticky-name ${stickyBg} py-1 px-2 border-r border-slate-200`}>
                      <NameCellInput
                        value={st.name}
                        onCommit={(val) => onStudentNameChange(st.id, val)}
                        className={`w-full font-semibold text-slate-900 ${
                          isCompact ? "text-xs" : "text-[13px]"
                        } bg-transparent border border-transparent hover:border-slate-300 focus:border-emerald-600 focus:bg-white rounded px-1 py-0.5 outline-none truncate`}
                      />
                    </td>

                    {Array.from({ length: sumatifCount }, (_, c) => {
                      const effVal = r.effSumRow[c];
                      const rawVal = r.rawRec.s ? r.rawRec.s[c] : null;
                      const isKatrolled = effVal !== null && rawVal !== null && Number(effVal) !== Number(rawVal);
                      const colorCls = effVal !== null && effVal < kktp ? "text-rose-600" : "text-slate-900";
                      const selMeta = cellSelectionClasses(c);
                      return (
                        <td
                          key={c}
                          data-row={rIdx}
                          data-col={c}
                          className={`excel-cell p-0.5 border-r border-slate-200 text-center ${selMeta.cls}`}
                        >
                          <ScoreCellInput
                            value={effVal}
                            row={rIdx}
                            col={c}
                            step={0.1}
                            isPastingRef={isPastingRef}
                            title={isKatrolled ? `Nilai asli: ${rawVal} → Dikatrol: ${effVal}` : "Klik & seret untuk memblok"}
                            onMouseDown={(e) => handleCellMouseDown(e, rIdx, c)}
                            onMouseEnter={() => handleCellMouseEnter(rIdx, c)}
                            onCommit={(raw) => onScoreChange(st.id, "s", c, raw)}
                            className={`w-full text-center font-semibold font-num ${numFontCls} py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-emerald-600 focus:bg-white outline-none bg-transparent ${colorCls}`}
                          />
                          {selMeta.isFillCorner && (
                            <div
                              className="excel-fill-handle no-print"
                              title="Tarik ke bawah atau ke samping untuk mengisi sel otomatis"
                              onMouseDown={startExcelFill}
                            />
                          )}
                        </td>
                      );
                    })}

                    <td className={`py-1 px-1 border-r border-slate-200 text-center font-bold font-num text-slate-800 bg-slate-100/70 ${numFontCls}`}>
                      {r.avgSum !== null ? r.avgSum : "-"}
                    </td>

                    <td
                      data-row={rIdx}
                      data-col={sasCol}
                      className={`excel-cell p-0.5 border-r border-slate-200 text-center bg-slate-50/70 ${sasSel.cls}`}
                    >
                      <ScoreCellInput
                        value={sasEff}
                        row={rIdx}
                        col={sasCol}
                        step={1}
                        isPastingRef={isPastingRef}
                        title={sasKatrolled ? `SAS asli: ${sasRaw} → Dikatrol: ${sasEff}` : ""}
                        onMouseDown={(e) => handleCellMouseDown(e, rIdx, sasCol)}
                        onMouseEnter={() => handleCellMouseEnter(rIdx, sasCol)}
                        onCommit={(raw) => onScoreChange(st.id, "sas", 0, raw)}
                        className={`w-full text-center font-bold font-num ${numFontCls} py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-emerald-600 focus:bg-white outline-none bg-transparent text-slate-900`}
                      />
                      {sasSel.isFillCorner && (
                        <div
                          className="excel-fill-handle no-print"
                          title="Tarik ke bawah atau ke samping untuk mengisi sel otomatis"
                          onMouseDown={startExcelFill}
                        />
                      )}
                    </td>

                    <td className={`py-1 px-1 border-r border-slate-200 text-center font-semibold font-num text-slate-800 ${numFontCls}`}>
                      {r.naAwal !== null ? r.naAwal : "-"}
                    </td>
                    <td
                      className={`py-1 px-1 border-r border-slate-200 text-center font-bold font-num ${naColorCls} bg-emerald-50/45 ${
                        isCompact ? "text-[13px]" : "text-sm"
                      }`}
                    >
                      {r.naRdm !== null ? r.naRdm : "-"}
                    </td>
                    <td className="py-1 px-1 border-r border-slate-200 text-center bg-emerald-50/45">
                      <span className={`inline-block px-1.5 py-0.5 rounded border text-[11px] font-bold ${r.predInfo.badgeCls}`}>
                        {r.predInfo.label}
                      </span>
                    </td>

                    <td
                      data-row={rIdx}
                      data-col={smtLaluCol}
                      className={`excel-cell p-0.5 border-r border-slate-200 text-center ${smtSel.cls}`}
                    >
                      <ScoreCellInput
                        value={r.rawRec.smtLalu}
                        row={rIdx}
                        col={smtLaluCol}
                        step={1}
                        isPastingRef={isPastingRef}
                        onMouseDown={(e) => handleCellMouseDown(e, rIdx, smtLaluCol)}
                        onMouseEnter={() => handleCellMouseEnter(rIdx, smtLaluCol)}
                        onCommit={(raw) => onScoreChange(st.id, "smtLalu", 0, raw)}
                        className={`w-full text-center font-semibold font-num ${numFontCls} text-slate-900 py-0.5 rounded border border-transparent hover:border-slate-300 focus:border-emerald-600 focus:bg-white outline-none bg-transparent`}
                      />
                      {smtSel.isFillCorner && (
                        <div
                          className="excel-fill-handle no-print"
                          title="Tarik ke bawah atau ke samping untuk mengisi sel otomatis"
                          onMouseDown={startExcelFill}
                        />
                      )}
                    </td>

                    <td className="py-1 px-1.5 border-r border-slate-200 text-center whitespace-nowrap">{ketNode}</td>
                    <td className="py-1 px-1 text-center no-print">
                      <button
                        type="button"
                        onClick={() => onRemoveStudentRow(st.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded inline-flex items-center justify-center transition-colors"
                        title="Hapus siswa"
                        aria-label={`Hapus ${st.name}`}
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot id="gradesTableFoot">
              <tr className={`bg-slate-100 border-t-2 border-slate-300 font-bold text-slate-800 font-num ${numFontCls}`}>
                <td colSpan={2} className="sticky-no bg-slate-100 py-2 px-3 border-r border-slate-300 text-right font-sans uppercase truncate">
                  Rata-Rata ({classId})
                </td>
                {Array.from({ length: sumatifCount }, (_, c) => (
                  <td key={c} className={`py-2 px-0.5 border-r border-slate-300 text-center font-bold text-slate-800 ${numFontCls}`}>
                    {calcColMean(rows.map((r) => r.effSumRow[c]))}
                  </td>
                ))}
                <td className="py-2 px-1 border-r border-slate-300 text-center bg-slate-200/70 text-slate-900">
                  {calcColMean(rows.map((r) => r.avgSum))}
                </td>
                <td className="py-2 px-1 border-r border-slate-300 text-center bg-slate-200/50 text-slate-900">
                  {calcColMean(rows.map((r) => r.effSas))}
                </td>
                <td className="py-2 px-1 border-r border-slate-300 text-center">
                  {calcColMean(rows.map((r) => r.naAwal))}
                </td>
                <td className="py-2 px-1 border-r border-slate-300 text-center bg-emerald-100/70 text-emerald-900">
                  {calcColMean(rows.map((r) => r.naRdm))}
                </td>
                <td className="py-2 px-1 border-r border-slate-300 text-center bg-emerald-100/70 text-slate-400">-</td>
                <td className="py-2 px-1 border-r border-slate-300 text-center">
                  {calcColMean(rows.map((r) => r.rawRec.smtLalu))}
                </td>
                <td className="py-2 px-1 border-r border-slate-300 text-center text-slate-400">-</td>
                <td className="py-2 px-1 text-center no-print text-slate-400">-</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </>
  );
};
