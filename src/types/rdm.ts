export type KatrolMode = "none" | "linear" | "floor" | "boost";

export interface ColumnKatrolConfig {
  mode: KatrolMode;
  min?: number;
  max?: number;
  boost?: number;
}

export interface ClassSetting {
  kktp: number;
  bobotSumatif: number;
  bobotSas: number;
  katrolMode: KatrolMode;
  katrolMin: number;
  katrolMax: number;
  noDropSmtLalu: boolean;
  colKatrol: Record<string, ColumnKatrolConfig>;
  tps: string[];
}

export interface Student {
  id: string;
  name: string;
}

export interface ClassRef {
  id: string;
  name: string;
}

export interface StudentScoreRecord {
  s: Array<number | null>;
  sas: number | null;
  smtLalu: number | null;
}

export interface SubjectData {
  id: string;
  name: string;
  teacherName: string;
  teacherNip?: string;
  teacherNipLabel?: string;
  classes?: ClassRef[];
  classSettings: Record<string, ClassSetting>;
  scoresByClass: Record<string, Record<string, StudentScoreRecord>>;
}

export interface SemesterArchiveItem {
  id: string;
  name: string;
  academicYear: string;
  semester: string;
  updatedAt: string;
  data: RdmAppState;
}

export interface RdmAppState {
  schoolName: string;
  academicYear: string;
  semester: string;
  titimangsa: string;
  principalName: string;
  principalNip: string;
  principalNipLabel?: string;
  activeSubjectId: string;
  activeClassId: string;
  colWidths: Record<string, number>;
  classes: ClassRef[];
  classStudents: Record<string, Student[]>;
  subjects: SubjectData[];
  semesterArchives?: Record<string, SemesterArchiveItem>;
}

export interface IntervalBounds {
  k: number;
  cbMin: number;
  cbMax: number;
  bMin: number;
  bMax: number;
  sbMin: number;
}

export interface PredikatInfo {
  label: string;
  desc: string;
  badgeCls: string;
}

export interface ComputedStudentRow {
  student: Student;
  rawRec: StudentScoreRecord;
  effSumRow: Array<number | null>;
  effSas: number | null;
  avgSum: number | null;
  naAwal: number | null;
  naRdm: number | null;
  predInfo: PredikatInfo;
}

export interface AiGeneratedTpItem {
  id: number;
  lingkup: string;
  kbc: string;
  tp: string;
  checked: boolean;
}

export interface CustomDialogOptions {
  title: string;
  message: string;
  showInput?: boolean;
  classOptions?: Array<{ id: string; name: string; checked: boolean }> | null;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
}

export interface StudentPromotionConfig {
  carryOverStudents: boolean;
  carryOverSmtLalu?: boolean;
  mode: "same" | "promote";
  classMapping: Record<string, string>;
  studentOverrides?: Record<string, string>;
}

