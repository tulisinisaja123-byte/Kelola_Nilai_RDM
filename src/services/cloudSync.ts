import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { seedInitialScoresIfEmpty } from "../data/initialState";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { RdmAppState } from "../types/rdm";

export const PRIMARY_ADMIN_EMAIL = "tulisinisaja123@gmail.com";

export interface TeacherUsageRecord {
  uid: string;
  displayName: string;
  email: string;
  schoolName: string;
  teacherNames: string;
  academicYear: string;
  semester: string;
  subjectCount: number;
  classCount: number;
  studentCount: number;
  archiveCount: number;
  appHost: string;
  createdAt: string | null;
  lastActiveAt: string | null;
}

export interface AdminRecordItem {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
  createdAt: string | null;
}

export interface WorkbookCloudPayload {
  ownerId: string;
  schoolName: string;
  academicYear: string;
  semester: string;
  titimangsa: string;
  principalName: string;
  principalNip: string;
  principalNipLabel?: string;
  activeSubjectId: string;
  activeClassId: string;
  classes: RdmAppState["classes"];
  subjects: RdmAppState["subjects"];
  classStudents: RdmAppState["classStudents"];
  colWidths: Record<string, number>;
  semesterArchives?: RdmAppState["semesterArchives"];
}

function sanitizeForFirestore<T>(val: T): T {
  if (val === undefined) {
    return null as unknown as T;
  }
  if (val === null || typeof val !== "object") {
    return val;
  }
  if (Array.isArray(val)) {
    return val.map((item) => (item === undefined ? null : sanitizeForFirestore(item))) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = sanitizeForFirestore(v);
    }
  }
  return out as T;
}

function clampString(val: unknown, maxLen: number): string {
  return String(val ?? "").slice(0, maxLen);
}

export function buildValidatedWorkbookFields(
  state: RdmAppState,
  uid: string,
): WorkbookCloudPayload {
  const classes = Array.isArray(state.classes) ? state.classes.slice(0, 60) : [];
  const subjects = Array.isArray(state.subjects) ? state.subjects.slice(0, 40) : [];

  const rawClassStudents = state.classStudents || {};
  const classStudents: RdmAppState["classStudents"] = {};
  Object.keys(rawClassStudents)
    .slice(0, 60)
    .forEach((clsId) => {
      classStudents[clsId] = sanitizeForFirestore(rawClassStudents[clsId] || []);
    });

  const rawColWidths = state.colWidths || {};
  const colWidths: Record<string, number> = {};
  Object.keys(rawColWidths)
    .slice(0, 50)
    .forEach((k) => {
      const n = Number(rawColWidths[k]);
      if (!Number.isNaN(n)) colWidths[k] = n;
    });

  const rawArchives = state.semesterArchives || {};
  const semesterArchives: NonNullable<RdmAppState["semesterArchives"]> = {};
  Object.entries(rawArchives)
    .slice(0, 20)
    .forEach(([arcId, arc]) => {
      if (!arc || typeof arc !== "object" || !arc.data) return;
      const cleanData = sanitizeForFirestore({ ...arc.data });
      delete cleanData.semesterArchives;
      semesterArchives[arcId] = {
        id: clampString(arc.id || arcId, 80),
        name: clampString(arc.name || arcId, 160),
        academicYear: clampString(arc.academicYear || "", 32),
        semester: clampString(arc.semester || "Genap", 32),
        updatedAt: clampString(arc.updatedAt || new Date().toISOString(), 64),
        data: cleanData,
      };
    });

  return sanitizeForFirestore({
    ownerId: uid,
    schoolName: clampString(state.schoolName, 160),
    academicYear: clampString(state.academicYear, 32),
    semester: clampString(state.semester || "Genap", 32),
    titimangsa: clampString(state.titimangsa, 120),
    principalName: clampString(state.principalName, 120),
    principalNip: clampString(state.principalNip, 64),
    ...(typeof state.principalNipLabel === "string"
      ? { principalNipLabel: clampString(state.principalNipLabel, 64) }
      : {}),
    activeSubjectId: clampString(state.activeSubjectId, 100),
    activeClassId: clampString(state.activeClassId, 64),
    classes,
    subjects,
    classStudents,
    colWidths,
    semesterArchives,
  });
}

export function workbookDocToRdmState(data: Record<string, unknown>): RdmAppState {
  const state: RdmAppState = {
    schoolName: typeof data.schoolName === "string" ? data.schoolName : "MAS Muhammadiyah Cikaramas",
    academicYear: typeof data.academicYear === "string" ? data.academicYear : "2025/2026",
    semester: typeof data.semester === "string" && data.semester ? data.semester : "Genap",
    titimangsa: String(data.titimangsa || ""),
    principalName: String(data.principalName || ""),
    principalNip: String(data.principalNip || ""),
    ...(typeof data.principalNipLabel === "string"
      ? { principalNipLabel: data.principalNipLabel }
      : {}),
    activeSubjectId: String(data.activeSubjectId || "fisika"),
    activeClassId: String(data.activeClassId || "X-1"),
    classes: Array.isArray(data.classes) ? (data.classes as RdmAppState["classes"]) : [],
    subjects: Array.isArray(data.subjects) ? (data.subjects as RdmAppState["subjects"]) : [],
    classStudents:
      data.classStudents && typeof data.classStudents === "object"
        ? (data.classStudents as RdmAppState["classStudents"])
        : {},
    colWidths:
      data.colWidths && typeof data.colWidths === "object"
        ? (data.colWidths as Record<string, number>)
        : {},
    semesterArchives:
      data.semesterArchives && typeof data.semesterArchives === "object"
        ? (data.semesterArchives as RdmAppState["semesterArchives"])
        : undefined,
  };
  seedInitialScoresIfEmpty(state);
  return state;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);
  const displayName = clampString(
    user.displayName || user.email?.split("@")[0] || "Guru RDM",
    120,
  );
  const email = clampString(user.email || "", 180);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
    return;
  }

  const prev = snap.data();
  if (prev.displayName !== displayName || prev.email !== email) {
    try {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }
}

export async function loadOrCreateCloudWorkbook(
  user: User,
  localState: RdmAppState,
): Promise<{ state: RdmAppState; createdNew: boolean }> {
  await ensureUserProfile(user);

  const wbPath = `users/${user.uid}/workbooks/default`;
  const wbRef = doc(db, "users", user.uid, "workbooks", "default");

  let snap;
  try {
    snap = await getDoc(wbRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, wbPath);
  }

  if (snap.exists()) {
    return {
      state: workbookDocToRdmState(snap.data() as Record<string, unknown>),
      createdNew: false,
    };
  }

  const fields = buildValidatedWorkbookFields(localState, user.uid);
  try {
    await setDoc(wbRef, {
      ...fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, wbPath);
  }
  return { state: localState, createdNew: true };
}

export async function saveCloudWorkbook(user: User, state: RdmAppState): Promise<void> {
  const wbPath = `users/${user.uid}/workbooks/default`;
  const wbRef = doc(db, "users", user.uid, "workbooks", "default");
  const fields = buildValidatedWorkbookFields(state, user.uid);
  const { ownerId: _ignoredOwner, ...mutableFields } = fields;

  let existingSnap;
  try {
    existingSnap = await getDoc(wbRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, wbPath);
  }

  if (!existingSnap.exists()) {
    await ensureUserProfile(user);
    try {
      await setDoc(wbRef, {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (createErr) {
      handleFirestoreError(createErr, OperationType.CREATE, wbPath);
    }
  }

  try {
    await updateDoc(wbRef, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, wbPath);
  }
}

export function subscribeCloudWorkbook(
  user: User,
  onRemoteState: (remoteState: RdmAppState, fromCache: boolean) => void,
  onErrorCallback?: (err: unknown) => void,
): Unsubscribe {
  const wbPath = `users/${user.uid}/workbooks/default`;
  const wbRef = doc(db, "users", user.uid, "workbooks", "default");

  return onSnapshot(
    wbRef,
    (snapshot) => {
      if (!snapshot.exists() || snapshot.metadata.hasPendingWrites) return;
      const remoteState = workbookDocToRdmState(snapshot.data() as Record<string, unknown>);
      onRemoteState(remoteState, snapshot.metadata.fromCache);
    },
    (err) => {
      if (onErrorCallback) onErrorCallback(err);
      handleFirestoreError(err, OperationType.GET, wbPath);
    },
  );
}

function timestampToIso(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === "string") return val;
  return null;
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if ((user.email || "").trim().toLowerCase() === PRIMARY_ADMIN_EMAIL) {
    return true;
  }
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists();
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (code === "permission-denied") return false;
    handleFirestoreError(err, OperationType.GET, adminPath);
  }
}

export function buildTeacherUsageSummary(user: User, state: RdmAppState) {
  const displayName = clampString(
    user.displayName || user.email?.split("@")[0] || "Guru RDM",
    120,
  );
  const email = clampString(user.email || "", 180);
  const schoolName = clampString(state.schoolName || "Belum diisi", 160);

  const uniqueTeacherNames = Array.from(
    new Set(
      (state.subjects || [])
        .map((s) => (s.teacherName || "").trim())
        .filter((name) => name.length > 0 && name !== "Nama Guru Mapel"),
    ),
  );
  const teacherNames = clampString(
    uniqueTeacherNames.length > 0 ? uniqueTeacherNames.join(", ") : displayName,
    240,
  );

  const academicYear = clampString(state.academicYear || "2025/2026", 32);
  const semester = clampString(state.semester || "Genap", 32);

  const classIdSet = new Set<string>();
  (state.classes || []).forEach((c) => {
    if (c?.id) classIdSet.add(c.id);
  });
  Object.keys(state.classStudents || {}).forEach((clsId) => {
    if (clsId) classIdSet.add(clsId);
  });

  let totalStudents = 0;
  Object.values(state.classStudents || {}).forEach((list) => {
    if (Array.isArray(list)) totalStudents += list.length;
  });

  const subjectCount = Math.min(100, Math.max(0, Math.round(state.subjects?.length || 0)));
  const classCount = Math.min(100, Math.max(0, classIdSet.size));
  const studentCount = Math.min(5000, Math.max(0, totalStudents));
  const archiveCount = Math.min(
    100,
    Math.max(0, Object.keys(state.semesterArchives || {}).length),
  );
  const appHost = clampString(
    typeof window !== "undefined" ? window.location.hostname || "localhost" : "web",
    120,
  );

  return {
    uid: user.uid,
    displayName,
    email,
    schoolName,
    teacherNames,
    academicYear,
    semester,
    subjectCount,
    classCount,
    studentCount,
    archiveCount,
    appHost,
  };
}

export async function upsertTeacherUsage(user: User, state: RdmAppState): Promise<void> {
  if (!user.emailVerified) return;
  const usagePath = `teacherUsages/${user.uid}`;
  const usageRef = doc(db, "teacherUsages", user.uid);
  const payload = buildTeacherUsageSummary(user, state);
  const { uid: _ignoredUid, ...mutableFields } = payload;

  let snap;
  try {
    snap = await getDoc(usageRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, usagePath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(usageRef, {
        ...payload,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, usagePath);
    }
    return;
  }

  try {
    await updateDoc(usageRef, {
      ...mutableFields,
      lastActiveAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, usagePath);
  }
}

export async function fetchAllTeacherUsages(maxItems = 200): Promise<TeacherUsageRecord[]> {
  const path = "teacherUsages";
  try {
    const q = query(
      collection(db, "teacherUsages"),
      orderBy("lastActiveAt", "desc"),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || "-"),
        email: String(data.email || ""),
        schoolName: String(data.schoolName || "Belum diisi"),
        teacherNames: String(data.teacherNames || "-"),
        academicYear: String(data.academicYear || "-"),
        semester: String(data.semester || "-"),
        subjectCount: Number(data.subjectCount || 0),
        classCount: Number(data.classCount || 0),
        studentCount: Number(data.studentCount || 0),
        archiveCount: Number(data.archiveCount || 0),
        appHost: String(data.appHost || "-"),
        createdAt: timestampToIso(data.createdAt),
        lastActiveAt: timestampToIso(data.lastActiveAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteTeacherUsage(uid: string): Promise<void> {
  const usagePath = `teacherUsages/${uid}`;
  try {
    await deleteDoc(doc(db, "teacherUsages", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, usagePath);
  }
}

export async function fetchAdmins(): Promise<AdminRecordItem[]> {
  const path = "admins";
  try {
    const q = query(collection(db, "admins"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: String(data.uid || d.id),
        email: String(data.email || ""),
        displayName: String(data.displayName || "Admin"),
        addedBy: String(data.addedBy || ""),
        createdAt: timestampToIso(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addAdminRecord(
  addedByUid: string,
  target: { uid: string; email: string; displayName: string },
): Promise<void> {
  const cleanUid = clampString(target.uid.trim(), 128);
  const cleanEmail = clampString(target.email.trim(), 180);
  const cleanName = clampString(
    target.displayName.trim() || cleanEmail.split("@")[0] || "Admin RDM",
    120,
  );
  if (!cleanUid || !/^[a-zA-Z0-9_-]+$/.test(cleanUid)) {
    throw new Error("UID pengguna tidak valid (hanya huruf, angka, garis bawah, atau tanda hubung).");
  }
  if (!cleanEmail) {
    throw new Error("Email admin tidak boleh kosong.");
  }

  const adminPath = `admins/${cleanUid}`;
  const adminRef = doc(db, "admins", cleanUid);

  let existingSnap;
  try {
    existingSnap = await getDoc(adminRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, adminPath);
  }

  if (existingSnap.exists()) {
    throw new Error("Pengguna tersebut sudah terdaftar sebagai Admin.");
  }

  try {
    await setDoc(adminRef, {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, adminPath);
  }
}

export async function removeAdminRecord(uid: string): Promise<void> {
  const adminPath = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, "admins", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, adminPath);
  }
}

