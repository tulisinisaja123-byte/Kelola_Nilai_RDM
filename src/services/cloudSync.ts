import type { User } from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { seedInitialScoresIfEmpty } from "../data/initialState";
import { db, handleFirestoreError, OperationType } from "../firebase";
import type { RdmAppState } from "../types/rdm";

export interface WorkbookCloudPayload {
  ownerId: string;
  schoolName: string;
  academicYear: string;
  semester: string;
  titimangsa: string;
  principalName: string;
  principalNip: string;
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
    schoolName: String(data.schoolName || "MAS Muhammadiyah Cikaramas"),
    academicYear: String(data.academicYear || "2025/2026"),
    semester: String(data.semester || "Genap"),
    titimangsa: String(data.titimangsa || ""),
    principalName: String(data.principalName || ""),
    principalNip: String(data.principalNip || ""),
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
