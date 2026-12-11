import type { User } from "firebase/auth";
import {
  AlertTriangle,
  FileSpreadsheet,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Users,
  X,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx-js-style";
import {
  addAdminRecord,
  deleteTeacherUsage,
  fetchAdmins,
  fetchAllTeacherUsages,
  PRIMARY_ADMIN_EMAIL,
  removeAdminRecord,
  type AdminRecordItem,
  type TeacherUsageRecord,
} from "../services/cloudSync";

interface AdminModalProps {
  open: boolean;
  currentUser: User | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

type AdminTab = "teachers" | "admins";

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "-";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "-";
  const diffMs = Date.now() - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 2) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Kemarin";
  if (diffDays < 30) return `${diffDays} hari lalu`;
  return `${Math.floor(diffDays / 30)} bln lalu`;
}

function formatDateTimeId(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  currentUser,
  onClose,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>("teachers");
  const [usages, setUsages] = useState<TeacherUsageRecord[]>([]);
  const [admins, setAdmins] = useState<AdminRecordItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("__ALL__");
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [confirmRemoveAdminUid, setConfirmRemoveAdminUid] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const [newAdminUid, setNewAdminUid] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [addingAdmin, setAddingAdmin] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [usageList, adminList] = await Promise.all([
        fetchAllTeacherUsages(200),
        fetchAdmins(),
      ]);
      setUsages(usageList);
      setAdmins(adminList);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes("permission-denied") || raw.includes("Missing or insufficient permissions")) {
        setErrorMsg(
          "Akses ditolak oleh aturan Firestore. Pastikan akun admin sudah terverifikasi email dan aturan keamanan terbaru sudah terpasang.",
        );
      } else {
        setErrorMsg("Gagal memuat data pengguna dari Cloud. Periksa koneksi internet Anda.");
      }
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (open && currentUser) {
      setConfirmDeleteUid(null);
      setConfirmRemoveAdminUid(null);
      void loadAdminData();
    }
  }, [open, currentUser, loadAdminData]);

  const adminUidSet = useMemo(() => {
    const s = new Set<string>();
    admins.forEach((a) => s.add(a.uid));
    return s;
  }, [admins]);

  const uniqueSchools = useMemo(() => {
    const map = new Map<string, string>();
    usages.forEach((u) => {
      const trimmed = (u.schoolName || "").trim();
      if (!trimmed || trimmed.toLowerCase() === "belum diisi") return;
      const key = trimmed.toLowerCase();
      if (!map.has(key)) map.set(key, trimmed);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "id"));
  }, [usages]);

  const stats = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    let active7d = 0;
    let totalStudents = 0;
    usages.forEach((u) => {
      totalStudents += u.studentCount || 0;
      if (u.lastActiveAt) {
        const ts = new Date(u.lastActiveAt).getTime();
        if (!Number.isNaN(ts) && now - ts <= sevenDaysMs) active7d += 1;
      }
    });
    return {
      totalTeachers: usages.length,
      totalSchools: uniqueSchools.length,
      active7d,
      totalStudents,
    };
  }, [uniqueSchools.length, usages]);

  const filteredUsages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usages.filter((u) => {
      if (
        schoolFilter !== "__ALL__" &&
        (u.schoolName || "").trim().toLowerCase() !== schoolFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.schoolName.toLowerCase().includes(q) ||
        u.teacherNames.toLowerCase().includes(q) ||
        u.appHost.toLowerCase().includes(q) ||
        u.academicYear.toLowerCase().includes(q)
      );
    });
  }, [schoolFilter, searchQuery, usages]);

  const handlePromoteToAdmin = async (teacher: TeacherUsageRecord) => {
    if (!currentUser) return;
    setBusyUid(teacher.uid);
    try {
      await addAdminRecord(currentUser.uid, {
        uid: teacher.uid,
        email: teacher.email,
        displayName: teacher.displayName,
      });
      onToast(`${teacher.displayName} berhasil ditambahkan sebagai Co-Admin.`);
      await loadAdminData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal menambahkan Co-Admin.");
    } finally {
      setBusyUid(null);
    }
  };

  const handleAddManualAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setAddingAdmin(true);
    try {
      await addAdminRecord(currentUser.uid, {
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      setNewAdminUid("");
      setNewAdminEmail("");
      setNewAdminName("");
      onToast("Co-Admin baru berhasil ditambahkan.");
      await loadAdminData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal menambahkan Co-Admin.");
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    if (confirmRemoveAdminUid !== uid) {
      setConfirmRemoveAdminUid(uid);
      return;
    }
    setBusyUid(uid);
    try {
      await removeAdminRecord(uid);
      setConfirmRemoveAdminUid(null);
      onToast("Akses Co-Admin berhasil dicabut.");
      await loadAdminData();
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal mencabut akses Co-Admin.");
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUsageLog = async (uid: string) => {
    if (confirmDeleteUid !== uid) {
      setConfirmDeleteUid(uid);
      return;
    }
    setBusyUid(uid);
    try {
      await deleteTeacherUsage(uid);
      setConfirmDeleteUid(null);
      setUsages((prev) => prev.filter((item) => item.uid !== uid));
      onToast("Catatan aktivitas guru berhasil dihapus dari daftar.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal menghapus catatan aktivitas.");
    } finally {
      setBusyUid(null);
    }
  };

  const handleExportExcelUsage = () => {
    if (filteredUsages.length === 0) {
      onToast("Tidak ada data pengguna untuk diekspor.");
      return;
    }
    const rows = filteredUsages.map((u, idx) => ({
      No: idx + 1,
      "Nama Akun": u.displayName,
      Email: u.email,
      "Nama Guru di RDM": u.teacherNames,
      "Sekolah / Madrasah": u.schoolName,
      "Tahun Pelajaran": u.academicYear,
      Semester: u.semester,
      "Jml Mapel": u.subjectCount,
      "Jml Kelas": u.classCount,
      "Jml Siswa": u.studentCount,
      "Arsip Smt": u.archiveCount,
      "Domain Akses": u.appHost,
      "Pertama Gabung": formatDateTimeId(u.createdAt),
      "Terakhir Aktif": formatDateTimeId(u.lastActiveAt),
      "UID Akun": u.uid,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [
      { wch: 5 },
      { wch: 24 },
      { wch: 28 },
      { wch: 26 },
      { wch: 32 },
      { wch: 15 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 26 },
      { wch: 20 },
      { wch: 20 },
      { wch: 28 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pengguna RDM");
    const today = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `Rekap_Pengguna_RDM_${today}.xlsx`);
    onToast(`Berhasil mengekspor ${filteredUsages.length} data pengguna ke Excel.`);
  };

  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-5 no-print"
    >
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-[13px] text-slate-800">
        {/* Header */}
        <div className="bg-[#0b1915] border-b border-emerald-900/60 text-white px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md bg-amber-500/20 border border-amber-400/35 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-amber-300" strokeWidth={1.85} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-[15px] font-bold truncate">
                Menu Admin — Pantau Pengguna &amp; Sekolah
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                Ringkasan pemakaian aplikasi lintas sekolah tanpa membuka isi nilai siswa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 p-1.5 rounded-md shrink-0 transition-colors"
            title="Tutup"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* KPI Strip + Tabs (Single-level hairline strip) */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5 space-y-3 shrink-0">
          <div className="grid grid-cols-2 md:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="px-4 py-2.5">
              <div className="text-xs font-medium text-slate-600">Total Guru Cloud</div>
              <div className="text-xl font-bold font-num text-slate-900 mt-0.5">{stats.totalTeachers}</div>
            </div>
            <div className="px-4 py-2.5">
              <div className="text-xs font-medium text-slate-600">Sekolah / Madrasah</div>
              <div className="text-xl font-bold font-num text-emerald-700 mt-0.5">{stats.totalSchools}</div>
            </div>
            <div className="px-4 py-2.5">
              <div className="text-xs font-medium text-slate-600">Aktif 7 Hari Terakhir</div>
              <div className="text-xl font-bold font-num text-slate-900 mt-0.5">{stats.active7d}</div>
            </div>
            <div className="px-4 py-2.5">
              <div className="text-xs font-medium text-slate-600">Total Siswa Dikelola</div>
              <div className="text-xl font-bold font-num text-slate-900 mt-0.5">
                {stats.totalStudents.toLocaleString("id-ID")}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 border border-slate-200 gap-0.5">
              <button
                type="button"
                onClick={() => setActiveTab("teachers")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === "teachers"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                <Users className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Daftar Guru &amp; Sekolah ({usages.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("admins")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === "admins"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                <Shield className="w-3.5 h-3.5" strokeWidth={1.85} />
                <span>Kelola Admin ({admins.length + 1})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadAdminData()}
              disabled={loading}
              className="bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-800 border border-slate-300 font-semibold text-xs px-3 py-1.5 rounded-md inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.85} />
              <span>{loading ? "Memuat..." : "Segarkan Data"}</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-lg p-3.5 font-medium text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" strokeWidth={2} />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === "teachers" && (
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama guru, email, sekolah, atau domain..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-[13px] border border-slate-300 rounded-md focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
                <select
                  value={schoolFilter}
                  onChange={(e) => setSchoolFilter(e.target.value)}
                  className="px-3 py-2 text-[13px] border border-slate-300 rounded-md bg-white max-w-[260px] focus:outline-none focus:border-emerald-600"
                >
                  <option value="__ALL__">Semua Sekolah ({uniqueSchools.length})</option>
                  {uniqueSchools.map((sch) => (
                    <option key={sch} value={sch}>
                      {sch}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExportExcelUsage}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs px-3.5 py-2 rounded-md inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.85} />
                  <span>Ekspor Excel</span>
                </button>
              </div>

              {/* Teacher Usage List */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-slate-800 text-xs border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Guru / Akun Google</th>
                        <th className="py-2.5 px-3 font-semibold">Sekolah / Madrasah</th>
                        <th className="py-2.5 px-3 font-semibold">TP &amp; Smt</th>
                        <th className="py-2.5 px-3 font-semibold">Statistik Data</th>
                        <th className="py-2.5 px-3 font-semibold">Aktivitas Terakhir</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-xs">
                      {loading && usages.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-600 font-medium">
                            Memuat daftar pengguna dari server...
                          </td>
                        </tr>
                      ) : filteredUsages.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-600 font-medium">
                            Belum ada guru yang cocok dengan filter atau belum ada guru yang login Google.
                          </td>
                        </tr>
                      ) : (
                        filteredUsages.map((item) => {
                          const isPrimary =
                            item.email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
                          const isCoAdmin = adminUidSet.has(item.uid);
                          const isSelf = currentUser?.uid === item.uid;
                          const showTeacherNames =
                            item.teacherNames &&
                            item.teacherNames !== "-" &&
                            item.teacherNames.toLowerCase() !== item.displayName.toLowerCase();

                          return (
                            <tr key={item.uid} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 px-3 align-top">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-slate-900 text-[13px]">
                                    {item.displayName}
                                  </span>
                                  {isPrimary && (
                                    <span className="text-[11px] font-semibold text-amber-800">
                                      · Admin Utama
                                    </span>
                                  )}
                                  {!isPrimary && isCoAdmin && (
                                    <span className="text-[11px] font-semibold text-sky-800">
                                      · Co-Admin
                                    </span>
                                  )}
                                  {isSelf && (
                                    <span className="text-[11px] font-semibold text-emerald-700">
                                      · Anda
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-700 mt-0.5">{item.email || item.uid}</div>
                                {showTeacherNames && (
                                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                                    Nama di RDM: {item.teacherNames}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 align-top">
                                <div className="font-semibold text-slate-900">
                                  {item.schoolName || "Belum diisi"}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5 inline-flex items-center gap-1">
                                  <Globe className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                                  <span>{item.appHost}</span>
                                </div>
                              </td>
                              <td className="py-3 px-3 align-top whitespace-nowrap">
                                <div className="font-semibold font-num text-slate-900">
                                  {item.academicYear}
                                </div>
                                <div className="text-xs text-slate-600">
                                  Smt {item.semester}
                                </div>
                              </td>
                              <td className="py-3 px-3 align-top">
                                <div className="font-num text-xs text-slate-700">
                                  <strong className="font-semibold text-slate-900">{item.subjectCount}</strong> mapel ·{" "}
                                  <strong className="font-semibold text-slate-900">{item.classCount}</strong> kelas ·{" "}
                                  <strong className="font-semibold text-emerald-800">{item.studentCount}</strong> siswa
                                  {item.archiveCount > 0 && (
                                    <> · <span>{item.archiveCount} arsip</span></>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-3 align-top whitespace-nowrap">
                                <div className="font-semibold text-slate-900">
                                  {formatRelativeTime(item.lastActiveAt)}
                                </div>
                                <div className="text-[11px] font-num text-slate-500 mt-0.5">
                                  {formatDateTimeId(item.lastActiveAt)}
                                </div>
                              </td>
                              <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {!isPrimary && !isCoAdmin && (
                                    <button
                                      type="button"
                                      disabled={busyUid === item.uid}
                                      onClick={() => void handlePromoteToAdmin(item)}
                                      className="bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold px-2.5 py-1 rounded-md text-xs transition-colors"
                                      title="Jadikan guru ini sebagai Co-Admin"
                                    >
                                      + Admin
                                    </button>
                                  )}
                                  {!isSelf && (
                                    <button
                                      type="button"
                                      disabled={busyUid === item.uid}
                                      onClick={() => void handleDeleteUsageLog(item.uid)}
                                      className={`font-semibold px-2.5 py-1 rounded-md text-xs border transition-colors ${
                                        confirmDeleteUid === item.uid
                                          ? "bg-rose-700 text-white border-rose-700"
                                          : "bg-white hover:bg-rose-50 text-rose-700 border-rose-200"
                                      }`}
                                      title="Hapus catatan aktivitas ini (tidak menghapus nilai milik guru)"
                                    >
                                      {confirmDeleteUid === item.uid ? "Yakin Hapus?" : "Hapus Log"}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "admins" && (
            <div className="space-y-4">
              {/* Primary Admin */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-amber-800">
                    Admin Utama (Permanen)
                  </div>
                  <div className="text-[15px] font-bold text-slate-900 mt-0.5">
                    {PRIMARY_ADMIN_EMAIL}
                  </div>
                  <p className="text-xs text-slate-700 mt-0.5">
                    Pemilik aplikasi memiliki akses permanen dan dapat menambahkan atau mencabut Co-Admin kapan saja.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-amber-900 font-semibold text-xs">
                  <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                  <span>Akses Penuh</span>
                </span>
              </div>

              {/* Co-Admins List */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 font-bold text-slate-900 text-xs">
                  Daftar Co-Admin Tambahan ({admins.length})
                </div>
                {admins.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-600">
                    Belum ada Co-Admin tambahan. Klik tombol <strong className="font-semibold">+ Admin</strong> di tab Daftar Guru atau tambahkan manual di bawah.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {admins.map((adm) => (
                      <div
                        key={adm.uid}
                        className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white"
                      >
                        <div>
                          <div className="font-bold text-slate-900 text-[13px]">{adm.displayName}</div>
                          <div className="text-xs text-slate-700">
                            {adm.email} · <span className="font-num text-[11px] text-slate-500">UID: {adm.uid}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Ditambahkan: {formatDateTimeId(adm.createdAt)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyUid === adm.uid}
                          onClick={() => void handleRemoveAdmin(adm.uid)}
                          className={`font-semibold px-3 py-1.5 rounded-md border text-xs transition-colors ${
                            confirmRemoveAdminUid === adm.uid
                              ? "bg-rose-700 text-white border-rose-700"
                              : "bg-white hover:bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {confirmRemoveAdminUid === adm.uid ? "Konfirmasi Cabut?" : "Cabut Akses"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Manual Add Form */}
              <form
                onSubmit={(e) => void handleAddManualAdmin(e)}
                className="bg-slate-50/70 border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="font-bold text-slate-900 text-[13px]">
                  Tambah Co-Admin Secara Manual (via UID Firebase)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="UID Firebase pengguna"
                    className="px-3 py-2 text-[13px] border border-slate-300 rounded-md bg-white outline-none focus:border-emerald-600"
                  />
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Email Google pengguna"
                    className="px-3 py-2 text-[13px] border border-slate-300 rounded-md bg-white outline-none focus:border-emerald-600"
                  />
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="Nama tampilan (opsional)"
                    className="px-3 py-2 text-[13px] border border-slate-300 rounded-md bg-white outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={addingAdmin}
                    className="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-semibold text-xs px-4 py-2 rounded-md inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>{addingAdmin ? "Menyimpan..." : "Tambah Co-Admin"}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 font-num">
            Menampilkan {filteredUsages.length} dari {usages.length} catatan guru terdaftar
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-4 py-1.5 rounded-md transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
