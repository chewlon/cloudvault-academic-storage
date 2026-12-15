"use client";

import {
  AlertCircle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Download,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Layers3,
  LoaderCircle,
  LogOut,
  Search,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";

type Bucket = { id: string; name: string; description: string };
type FolderRow = { id: string; bucket_id: string; path: string; created_at: string };
type FileRow = {
  id: string;
  bucket_id: string;
  folder_path: string;
  file_name: string;
  object_path: string;
  file_size: number;
  mime_type: string;
  created_at: string;
};

type Notice = { type: "success" | "error" | "info"; text: string };

const FILE_LIMIT = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "docx", "xlsx", "jpg", "jpeg", "png"];
const BUCKET_ICONS: Record<string, string> = {
  "bucket-akademik": "AK",
  "bucket-dosen": "DS",
  "bucket-materi": "MT",
  "bucket-administrasi": "AD",
  "bucket-arsip": "AR",
};

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function cleanFileName(name: string) {
  return name.normalize("NFKC").replace(/[^\p{L}\p{N}._() -]/gu, "_").replace(/\s+/g, "_");
}

function getExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export default function HomePage() {
  const supabase = useMemo(() => getSupabase(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [buckets, setBuckets] = useState<Bucket[]>([]);
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null);
  const [allFolders, setAllFolders] = useState<FolderRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currentPath, setCurrentPath] = useState("");
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<FileRow[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [dragging, setDragging] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const activeBucket = buckets.find((bucket) => bucket.id === selectedBucket) ?? null;
  const immediateFolders = allFolders
    .filter((folder) => {
      const prefix = currentPath ? `${currentPath}/` : "";
      if (!folder.path.startsWith(prefix)) return false;
      const remainder = folder.path.slice(prefix.length);
      return remainder.length > 0 && !remainder.includes("/");
    })
    .sort((a, b) => a.path.localeCompare(b.path));

  const bucketForFile = useCallback(
    (bucketId: string) => buckets.find((bucket) => bucket.id === bucketId)?.name ?? bucketId,
    [buckets],
  );

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthReady(true);
    });

    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      setBuckets([]);
      setSelectedBucket(null);
      return;
    }

    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from("buckets").select("id,name,description").order("name");
      if (cancelled) return;
      if (error) {
        setNotice({ type: "error", text: `Gagal membaca daftar bucket: ${error.message}. Pastikan SQL Supabase sudah dijalankan.` });
        return;
      }
      const rows = (data ?? []) as Bucket[];
      setBuckets(rows);
      setSelectedBucket((current) => current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? null);
    })();

    return () => {
      cancelled = true;
    };
  }, [supabase, user]);

  const refreshCurrentFolder = useCallback(async () => {
    if (!supabase || !selectedBucket || !user) return;
    setLoading(true);
    const [folderResponse, fileResponse] = await Promise.all([
      supabase.from("folders").select("id,bucket_id,path,created_at").eq("bucket_id", selectedBucket),
      supabase.from("files").select("id,bucket_id,folder_path,file_name,object_path,file_size,mime_type,created_at")
        .eq("bucket_id", selectedBucket).eq("folder_path", currentPath).order("created_at", { ascending: false }),
    ]);
    if (folderResponse.error || fileResponse.error) {
      setNotice({ type: "error", text: folderResponse.error?.message ?? fileResponse.error?.message ?? "Gagal memuat isi folder." });
    } else {
      setAllFolders((folderResponse.data ?? []) as FolderRow[]);
      setFiles((fileResponse.data ?? []) as FileRow[]);
    }
    setLoading(false);
  }, [supabase, selectedBucket, currentPath, user]);

  useEffect(() => {
    void refreshCurrentFolder();
  }, [refreshCurrentFolder]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (!email.trim() || password.length < 8) {
      setNotice({ type: "error", text: "Masukkan email dan password minimal 8 karakter." });
      return;
    }
    setAuthBusy(true);
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
      if (error) setNotice({ type: "error", text: error.message });
      else if (!data.session) setNotice({ type: "success", text: "Akun dibuat. Periksa email untuk verifikasi, lalu masuk." });
      else setNotice({ type: "success", text: "Akun berhasil dibuat. Selamat datang di CloudVault." });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setNotice({ type: "error", text: error.message });
      else setNotice({ type: "success", text: "Berhasil masuk ke CloudVault." });
    }
    setAuthBusy(false);
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSearchTerm("");
    setQuery("");
    setCurrentPath("");
    setNotice({ type: "info", text: "Kamu sudah keluar dari CloudVault." });
  }

  async function createFolder() {
    if (!supabase || !selectedBucket) return;
    const name = window.prompt("Masukkan nama folder baru:");
    if (!name) return;
    const trimmed = name.trim();
    if (!trimmed || trimmed.includes("/") || trimmed === "." || trimmed === "..") {
      setNotice({ type: "error", text: "Nama folder tidak valid. Jangan gunakan karakter /." });
      return;
    }
    const path = currentPath ? `${currentPath}/${trimmed}` : trimmed;
    setBusy(true);
    const { error } = await supabase.from("folders").insert({ bucket_id: selectedBucket, path });
    if (error) setNotice({ type: "error", text: error.code === "23505" ? "Folder dengan nama tersebut sudah ada." : error.message });
    else {
      setNotice({ type: "success", text: `Folder ${trimmed} berhasil dibuat.` });
      await refreshCurrentFolder();
    }
    setBusy(false);
  }

  async function removeFolder(folder: FolderRow) {
    if (!supabase || !selectedBucket) return;
    const prefix = `${folder.path}/`;
    const hasChildFolder = allFolders.some((item) => item.path.startsWith(prefix));
    const { count, error: countError } = await supabase.from("files").select("id", { count: "exact", head: true })
      .eq("bucket_id", selectedBucket).or(`folder_path.eq.${folder.path},folder_path.like.${folder.path}/%`);
    if (countError) {
      setNotice({ type: "error", text: countError.message });
      return;
    }
    if (hasChildFolder || (count ?? 0) > 0) {
      setNotice({ type: "error", text: "Folder belum kosong. Hapus file dan subfolder di dalamnya terlebih dahulu." });
      return;
    }
    if (!window.confirm(`Hapus folder ${folder.path}?`)) return;
    const { error } = await supabase.from("folders").delete().eq("id", folder.id);
    if (error) setNotice({ type: "error", text: error.message });
    else {
      setNotice({ type: "success", text: "Folder berhasil dihapus." });
      await refreshCurrentFolder();
    }
  }

  async function uploadFiles(selected: FileList | File[] | null) {
    if (!supabase || !selectedBucket || !selected || selected.length === 0) return;
    const items = Array.from(selected);
    setBusy(true);
    let uploaded = 0;
    for (const file of items) {
      const extension = getExtension(file.name);
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        setNotice({ type: "error", text: `${file.name}: format tidak didukung. Gunakan PDF, DOCX, XLSX, JPG, atau PNG.` });
        continue;
      }
      if (file.size > FILE_LIMIT) {
        setNotice({ type: "error", text: `${file.name}: ukuran melebihi batas 15 MB.` });
        continue;
      }
      const objectName = `${crypto.randomUUID()}-${cleanFileName(file.name)}`;
      const objectPath = currentPath ? `${currentPath}/${objectName}` : objectName;
      const { error: uploadError } = await supabase.storage.from(selectedBucket).upload(objectPath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "application/octet-stream",
      });
      if (uploadError) {
        setNotice({ type: "error", text: `Upload ${file.name} gagal: ${uploadError.message}` });
        continue;
      }
      const { error: insertError } = await supabase.from("files").insert({
        bucket_id: selectedBucket,
        folder_path: currentPath,
        file_name: file.name,
        object_path: objectPath,
        file_size: file.size,
        mime_type: file.type || "application/octet-stream",
      });
      if (insertError) {
        await supabase.storage.from(selectedBucket).remove([objectPath]);
        setNotice({ type: "error", text: `File tersimpan tetapi metadata gagal: ${insertError.message}` });
        continue;
      }
      uploaded += 1;
    }
    if (uploaded > 0) setNotice({ type: "success", text: `${uploaded} file berhasil diunggah.` });
    await refreshCurrentFolder();
    setBusy(false);
  }

  async function downloadFile(file: FileRow) {
    if (!supabase) return;
    const { data, error } = await supabase.storage.from(file.bucket_id).createSignedUrl(file.object_path, 60);
    if (error || !data?.signedUrl) {
      setNotice({ type: "error", text: error?.message ?? "Gagal membuat tautan unduhan." });
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function deleteFile(file: FileRow) {
    if (!supabase || !window.confirm(`Hapus file ${file.file_name}?`)) return;
    setBusy(true);
    const { error: storageError } = await supabase.storage.from(file.bucket_id).remove([file.object_path]);
    if (storageError) {
      setNotice({ type: "error", text: storageError.message });
      setBusy(false);
      return;
    }
    const { error } = await supabase.from("files").delete().eq("id", file.id);
    if (error) setNotice({ type: "error", text: error.message });
    else setNotice({ type: "success", text: "File berhasil dihapus." });
    if (searchTerm) await runSearch(searchTerm);
    await refreshCurrentFolder();
    setBusy(false);
  }

  async function runSearch(term = query) {
    if (!supabase || !term.trim()) {
      setSearchTerm("");
      setSearchResults([]);
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.from("files")
      .select("id,bucket_id,folder_path,file_name,object_path,file_size,mime_type,created_at")
      .ilike("file_name", `%${term.trim()}%`).order("created_at", { ascending: false }).limit(100);
    if (error) setNotice({ type: "error", text: error.message });
    else {
      setSearchTerm(term.trim());
      setSearchResults((data ?? []) as FileRow[]);
    }
    setBusy(false);
  }

  function goToBucket(bucketId: string) {
    setSelectedBucket(bucketId);
    setCurrentPath("");
    setSearchTerm("");
    setQuery("");
    setMobileSidebarOpen(false);
  }

  function goUp() {
    const pieces = currentPath.split("/").filter(Boolean);
    pieces.pop();
    setCurrentPath(pieces.join("/"));
  }

  const totalFileCount = files.length;
  const totalBucketCount = buckets.length;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return <ConfigMissing />;
  }

  if (!authReady) {
    return <div className="screen-center"><LoaderCircle className="spin" size={28} /><span>Menyiapkan CloudVault...</span></div>;
  }

  if (!user) {
    return (
      <main className="auth-shell">
        <div className="auth-art">
          <div className="auth-brand"><span className="brand-symbol"><Cloud size={22} /></span><span>CloudVault</span></div>
          <div className="auth-copy">
            <span className="eyebrow">ACADEMIC CLOUD STORAGE</span>
            <h1>Semua dokumen akademik, dalam satu ruang.</h1>
            <p>Simpan, kelompokkan, cari, dan kelola dokumen perkuliahan melalui penyimpanan cloud yang terstruktur.</p>
          </div>
          <div className="auth-art-bottom"><ShieldCheck size={16} /> Akses file memerlukan akun terdaftar</div>
        </div>
        <div className="auth-panel">
          <div className="auth-mobile-brand"><span className="brand-symbol"><Cloud size={21} /></span> CloudVault</div>
          <div className="auth-form-wrap">
            <span className="eyebrow">SELAMAT DATANG</span>
            <h2>{authMode === "login" ? "Masuk ke akun" : "Buat akun baru"}</h2>
            <p className="muted">{authMode === "login" ? "Masuk untuk mengakses ruang penyimpanan akademik." : "Daftarkan akun untuk mulai menggunakan CloudVault."}</p>
            <form className="auth-form" onSubmit={handleAuth}>
              <label>Email</label>
              <input type="email" autoComplete="email" placeholder="nama@email.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <label>Password</label>
              <input type="password" autoComplete={authMode === "login" ? "current-password" : "new-password"} placeholder="Minimal 8 karakter" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
              <button className="button button-primary button-wide" disabled={authBusy} type="submit">
                {authBusy ? <LoaderCircle className="spin" size={18} /> : null}
                {authMode === "login" ? "Masuk" : "Daftar akun"}
              </button>
            </form>
            <div className="auth-switch">
              {authMode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
              <button type="button" onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>
                {authMode === "login" ? "Daftar sekarang" : "Masuk"}
              </button>
            </div>
            <div className="auth-note"><LockIcon /> File hanya dapat diakses setelah pengguna masuk.</div>
            {notice ? <NoticeBar notice={notice} onClose={() => setNotice(null)} /> : null}
          </div>
          <span className="auth-copyright">© 2026 CloudVault Academic Storage</span>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileSidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-symbol"><Cloud size={22} /></span>
          <div><strong>CloudVault</strong><small>ACADEMIC STORAGE</small></div>
          <button className="icon-button sidebar-close" onClick={() => setMobileSidebarOpen(false)} aria-label="Tutup menu"><X size={18} /></button>
        </div>
        <div className="sidebar-section-label">WORKSPACE</div>
        <div className="nav-item nav-active"><Layers3 size={17} /><span>Semua Penyimpanan</span></div>
        <div className="sidebar-section-heading"><span>BUCKETS</span><span className="count-pill">{buckets.length}</span></div>
        <div className="bucket-nav">
          {buckets.map((bucket) => (
            <button key={bucket.id} className={`bucket-nav-item ${selectedBucket === bucket.id ? "bucket-nav-active" : ""}`} onClick={() => goToBucket(bucket.id)}>
              <span className="bucket-mini-icon">{BUCKET_ICONS[bucket.id] ?? "BK"}</span>
              <span className="bucket-nav-text"><strong>{bucket.name}</strong><small>{bucket.description}</small></span>
              {selectedBucket === bucket.id ? <ChevronRight size={16} /> : null}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="storage-tip"><div className="storage-tip-icon"><HardDrive size={17} /></div><div><strong>Cloud storage</strong><p>File tersimpan di Supabase Storage.</p></div></div>
          <div className="user-row"><div className="avatar">{(user.email?.[0] ?? "U").toUpperCase()}</div><div className="user-info"><strong>{user.email}</strong><small>Pengguna terautentikasi</small></div><button className="icon-button logout-button" onClick={handleSignOut} title="Keluar"><LogOut size={17} /></button></div>
        </div>
      </aside>

      {mobileSidebarOpen ? <button className="sidebar-backdrop" aria-label="Tutup menu" onClick={() => setMobileSidebarOpen(false)} /> : null}

      <section className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileSidebarOpen(true)} aria-label="Buka menu"><Layers3 size={19} /></button>
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeBucket?.name ?? "Storage"}</strong></div>
          <div className="topbar-right"><span className="secure-label"><ShieldCheck size={15} /> Secure workspace</span><div className="avatar avatar-small">{(user.email?.[0] ?? "U").toUpperCase()}</div></div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <span className="eyebrow">ACADEMIC FILE MANAGEMENT</span>
              <h1>Ruang penyimpanan</h1>
              <p>Kelola dokumen akademik dengan struktur bucket dan folder yang rapi.</p>
            </div>
            <div className="heading-actions">
              <button className="button button-secondary" onClick={createFolder} disabled={!selectedBucket || busy}><FolderPlus size={17} /> Folder baru</button>
              <button className="button button-primary" onClick={() => fileInputRef.current?.click()} disabled={!selectedBucket || busy}><UploadCloud size={17} /> Upload file</button>
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" multiple hidden onChange={(event) => { void uploadFiles(event.target.files); event.target.value = ""; }} />
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-card"><div className="stat-icon stat-teal"><Layers3 size={19} /></div><div><span>Total bucket</span><strong>{totalBucketCount.toString().padStart(2, "0")}</strong></div><small>Bucket akademik</small></div>
            <div className="stat-card"><div className="stat-icon stat-gold"><Folder size={19} /></div><div><span>Folder aktif</span><strong>{immediateFolders.length.toString().padStart(2, "0")}</strong></div><small>{activeBucket?.name ?? "Pilih bucket"}</small></div>
            <div className="stat-card"><div className="stat-icon stat-blue"><FileText size={19} /></div><div><span>File di folder ini</span><strong>{totalFileCount.toString().padStart(2, "0")}</strong></div><small>Dokumen tersimpan</small></div>
          </div>

          <form className="search-bar" onSubmit={(event) => { event.preventDefault(); void runSearch(); }}>
            <Search size={19} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama file di seluruh bucket..." aria-label="Cari nama file" />
            {query ? <button className="clear-search" type="button" onClick={() => { setQuery(""); setSearchTerm(""); setSearchResults([]); }} aria-label="Hapus pencarian"><X size={16} /></button> : null}
            <button className="search-submit" type="submit" disabled={busy}>Cari file</button>
          </form>

          {searchTerm ? (
            <div className="section-card">
              <div className="section-title-row"><div><span className="eyebrow">HASIL PENCARIAN</span><h2>Hasil untuk “{searchTerm}”</h2><p>{searchResults.length} file ditemukan, maksimal 100 hasil.</p></div><button className="button button-secondary button-small" onClick={() => { setSearchTerm(""); setQuery(""); setSearchResults([]); }}>Tutup pencarian</button></div>
              <FileTable files={searchResults} bucketForFile={bucketForFile} onDownload={downloadFile} onDelete={deleteFile} busy={busy} showBucket />
            </div>
          ) : (
            <div className="section-card">
              <div className="section-title-row">
                <div><span className="eyebrow">BROWSE STORAGE</span><h2>{activeBucket?.name ?? "Pilih bucket"}</h2><p>{activeBucket?.description ?? "Pilih bucket dari menu sebelah kiri."}</p></div>
                {activeBucket ? <span className="private-tag"><ShieldCheck size={14} /> Private bucket</span> : null}
              </div>
              {activeBucket ? (
                <>
                  <div className="folder-toolbar">
                    <div className="breadcrumbs-folder">
                      <button onClick={() => setCurrentPath("")} className={currentPath ? "" : "crumb-current"}>{activeBucket.name}</button>
                      {currentPath.split("/").filter(Boolean).map((part, index, pieces) => (
                        <span className="crumb-part" key={`${part}-${index}`}><ChevronRight size={13} /><button className={index === pieces.length - 1 ? "crumb-current" : ""} onClick={() => setCurrentPath(pieces.slice(0, index + 1).join("/"))}>{part}</button></span>
                      ))}
                    </div>
                    {currentPath ? <button className="button button-ghost button-small" onClick={goUp}><ArrowLeft size={15} /> Kembali</button> : null}
                  </div>
                  {loading ? <div className="loading-row"><LoaderCircle className="spin" size={20} /> Memuat isi penyimpanan...</div> : (
                    <>
                      {immediateFolders.length > 0 ? <div className="folder-grid">{immediateFolders.map((folder) => <div className="folder-card" key={folder.id}><button className="folder-open" onClick={() => setCurrentPath(folder.path)}><span className="folder-card-icon"><Folder size={22} /></span><span className="folder-card-text"><strong>{folder.path.split("/").pop()}</strong><small>Folder</small></span><ChevronRight size={16} /></button><button className="folder-delete" onClick={() => void removeFolder(folder)} title="Hapus folder kosong"><Trash2 size={14} /></button></div>)}</div> : null}
                      <div className="file-section-heading"><div><h3>File dalam folder</h3><p>{files.length} dokumen</p></div><button className="button button-ghost button-small" onClick={() => void refreshCurrentFolder()}><Archive size={15} /> Refresh</button></div>
                      <div className={`drop-zone ${dragging ? "drop-zone-active" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); void uploadFiles(event.dataTransfer.files); }}>
                        <div className="drop-icon"><UploadCloud size={22} /></div><div><strong>Tarik dan lepas file ke sini</strong><span>atau <button onClick={() => fileInputRef.current?.click()} type="button">pilih dari perangkat</button></span></div><small>PDF, DOCX, XLSX, JPG, PNG · Maksimal 15 MB per file</small>
                      </div>
                      {files.length > 0 ? <FileTable files={files} bucketForFile={bucketForFile} onDownload={downloadFile} onDelete={deleteFile} busy={busy} /> : <div className="empty-state"><div className="empty-icon"><FileText size={24} /></div><strong>Belum ada file di folder ini</strong><p>Unggah dokumen pertama atau buka folder lain.</p></div>}
                    </>
                  )}
                </>
              ) : <div className="empty-state"><strong>Bucket belum tersedia</strong><p>Jalankan file SQL pada folder supabase untuk membuat lima bucket awal.</p></div>}
            </div>
          )}
          <footer className="footer"><span>© 2026 CloudVault Academic Storage</span><span>Next.js · Vercel · Supabase</span></footer>
        </div>
      </section>
      {notice ? <div className="notice-wrap"><NoticeBar notice={notice} onClose={() => setNotice(null)} /></div> : null}
      {busy ? <div className="busy-indicator"><LoaderCircle size={15} className="spin" /> Memproses...</div> : null}
    </main>
  );
}

function ConfigMissing() {
  return (
    <main className="config-screen">
      <div className="config-card">
        <span className="brand-symbol"><Cloud size={22} /></span>
        <span className="eyebrow">KONFIGURASI DIPERLUKAN</span>
        <h1>Hubungkan CloudVault ke Supabase</h1>
        <p>Tambahkan dua environment variable berikut di Vercel Project Settings → Environment Variables, lalu deploy ulang.</p>
        <code>NEXT_PUBLIC_SUPABASE_URL</code>
        <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>
        <p className="muted">Petunjuk lengkap tersedia di README.txt dalam paket source code.</p>
      </div>
    </main>
  );
}

function FileTable({ files, bucketForFile, onDownload, onDelete, busy, showBucket = false }: {
  files: FileRow[];
  bucketForFile: (bucketId: string) => string;
  onDownload: (file: FileRow) => void;
  onDelete: (file: FileRow) => void;
  busy: boolean;
  showBucket?: boolean;
}) {
  if (files.length === 0) return <div className="empty-state compact-empty"><div className="empty-icon"><Search size={22} /></div><strong>Tidak ada file yang cocok</strong><p>Coba kata kunci lain atau periksa ejaan nama file.</p></div>;
  return (
    <div className="table-scroll">
      <table className="file-table">
        <thead><tr><th>Nama file</th>{showBucket ? <th>Bucket</th> : null}<th>Ukuran</th><th>Tanggal</th><th className="actions-heading">Aksi</th></tr></thead>
        <tbody>{files.map((file) => (
          <tr key={file.id}>
            <td><div className="file-name-cell"><span className="file-type-icon"><FileText size={17} /></span><span><strong>{file.file_name}</strong><small>{file.folder_path || "Folder utama"}</small></span></div></td>
            {showBucket ? <td><span className="bucket-label">{bucketForFile(file.bucket_id)}</span></td> : null}
            <td className="muted-cell">{formatBytes(Number(file.file_size))}</td>
            <td className="muted-cell">{formatDate(file.created_at)}</td>
            <td><div className="table-actions"><button className="icon-button action-download" onClick={() => onDownload(file)} disabled={busy} title="Download"><Download size={16} /></button><button className="icon-button action-delete" onClick={() => void onDelete(file)} disabled={busy} title="Hapus"><Trash2 size={16} /></button></div></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function NoticeBar({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const Icon = notice.type === "success" ? CheckCircle2 : notice.type === "error" ? AlertCircle : ShieldCheck;
  return <div className={`notice notice-${notice.type}`}><Icon size={17} /><span>{notice.text}</span><button onClick={onClose} aria-label="Tutup notifikasi"><X size={15} /></button></div>;
}

function LockIcon() {
  return <ShieldCheck size={15} />;
}
