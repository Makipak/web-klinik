'use client';

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Tag,
  ImageOff,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";

/* ==================================================================
   BlogKlinik — Admin CRUD untuk artikel blog + kategori.
   Frontend: React + TypeScript + Tailwind.
   Backend  : NestJS REST API (base URL diatur lewat API_BASE di bawah).

   ============================================================
   CATATAN UNTUK BACKEND (NestJS) — baca ini dulu sebelum bikin endpoint
   ============================================================

   1) BASE URL
      Semua request dari frontend diawali "/api" (lihat const API_BASE).
      Kalau backend jalan di domain/port lain, kasih tahu frontend-nya
      biar URL/proxy disesuaikan (atau backend yang di-proxy ke /api).

   2) ENDPOINT YANG HARUS ADA

      -- Kategori --
      GET    /blog-categories
        -> response: BlogCategory[]  (array biasa, TANPA pagination)

      POST   /blog-categories
        body    : { name: string, slug: string }
        response: BlogCategory (kategori yang baru dibuat, termasuk id)

      PATCH  /blog-categories/:id
        body    : { name: string, slug: string }
        response: BlogCategory (kategori setelah diubah)

      DELETE /blog-categories/:id
        response: 204 No Content (boleh tanpa body)
        Catatan: frontend TIDAK mengecek relasi ke artikel sebelum
        hapus kategori. Kalau backend mau melarang hapus kategori yang
        masih dipakai artikel, balikin 400 + { message } dan frontend
        akan menampilkan pesan itu ke user lewat toast error.

      -- Artikel --
      GET    /blog-posts?page=1&limit=10&categoryId=xxx&search=abc
        - page, limit  : selalu dikirim frontend (angka, mulai dari 1)
        - categoryId   : dikirim HANYA kalau user filter kategori tertentu
        - search       : dikirim HANYA kalau user mengetik di kolom cari,
                          dicocokkan ke judul artikel (case-insensitive)
        -> response WAJIB berbentuk objek (bukan array polos):
           {
             data: BlogPost[],   // artikel utk halaman ini saja
             total: number,      // total artikel yg cocok filter (semua halaman)
             page: number,
             limit: number
           }
        Ini dipakai frontend untuk pagination (tombol Sebelumnya/Berikutnya
        dan teks "Menampilkan X-Y dari Z artikel").

      GET    /blog-posts/:id
        -> response: BlogPost

      POST   /blog-posts
        body    : PostPayload (lihat type di bawah)
        response: BlogPost (artikel yang baru dibuat, termasuk id,
                  createdAt, updatedAt)

      PATCH  /blog-posts/:id
        body    : PostPayload
        response: BlogPost (artikel setelah diubah, updatedAt ter-update)

      DELETE /blog-posts/:id
        response: 204 No Content

   3) BENTUK DATA — HARUS PERSIS NAMA FIELD-NYA (camelCase)
      Lihat definisi type BlogCategory, BlogPost, PostPayload, dan
      PaginatedPosts di bawah. categoryId, thumbnailUrl, createdAt,
      updatedAt semuanya camelCase, bukan snake_case.

      status HANYA boleh bernilai "draft" atau "published" (string kecil
      semua). Kalau backend simpan sebagai enum/boolean di database,
      tetap serialize ke frontend sebagai salah satu dari 2 string ini.

   4) FORMAT TANGGAL
      createdAt / updatedAt harus ISO 8601 string, contoh:
      "2026-07-07T10:00:00.000Z". Frontend parse pakai `new Date(iso)`.

   5) ERROR HANDLING
      Kalau request gagal, balikin body JSON:
        { "message": "Penjelasan errornya di sini" }
      dengan HTTP status yang sesuai (400 validasi, 404 tidak ketemu,
      409 konflik, 500 error server). Frontend membaca `body.message`
      dan menampilkannya langsung ke user lewat toast.

   6) HAL LAIN YANG PERLU DIDISKUSIKAN SEBELUM MULAI CODING
      - Apakah endpoint ini butuh auth (JWT/session) khusus admin?
        Kalau ya, frontend perlu tambahan header Authorization —
        beri tahu supaya helper apiRequest() di bawah disesuaikan.
      - thumbnailUrl saat ini cuma string URL gambar (bukan upload file
        asli). Kalau mau terima upload file, perlu endpoint terpisah
        (multipart/form-data) dan frontend perlu diubah jadi <input
        type="file">.
      - CORS: aktifkan app.enableCors() di NestJS kalau backend & 
        frontend beda origin/port saat development.

   ============================================================
   DESIGN TOKENS (untuk konsistensi UI, tidak relevan untuk backend)
   Palette: ink #0B1F2E  slate #5C6B7A  paper #FFFFFF  mist #F3F8FB
            brand #1868DB  brand-ink #0F4EA8  teal #0E9C93  honey #F4C542
   Type: Headings "Plus Jakarta Sans" 700/800   Body "Inter" 400/500/600
================================================================== */

const API_BASE = "/api";

const FONT_IMPORT = `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap');
`;

// ---------------------------------------------------------------------------
// Types — bentuk data yang dipertukarkan dengan backend NestJS.
// Field names harus persis sama (camelCase) dengan yang backend kirim/terima.
// ---------------------------------------------------------------------------

// GET /blog-categories -> BlogCategory[]
// POST/PATCH /blog-categories -> BlogCategory
type BlogCategory = {
  id: string;
  name: string;
  slug: string;
  postCount?: number; // opsional: jumlah artikel di kategori ini, boleh dikosongkan
};

type BlogStatus = "draft" | "published"; // HARUS persis 2 string ini

// GET /blog-posts/:id, dan tiap item di dalam PaginatedPosts.data -> BlogPost
type BlogPost = {
  id: string;
  title: string;
  slug: string;
  categoryId: string; // foreign key ke BlogCategory.id
  excerpt: string;
  content: string;
  thumbnailUrl?: string; // URL gambar, opsional
  status: BlogStatus;
  createdAt: string; // ISO 8601, contoh "2026-07-07T10:00:00.000Z"
  updatedAt: string; // ISO 8601
};

// Body yang dikirim frontend saat POST/PATCH /blog-posts
type PostPayload = {
  title: string;
  slug: string;
  categoryId: string;
  excerpt: string;
  content: string;
  thumbnailUrl?: string;
  status: BlogStatus;
};

// Bentuk response WAJIB dari GET /blog-posts (bukan array polos!)
type PaginatedPosts = {
  data: BlogPost[]; // artikel di halaman ini saja (sepanjang `limit`)
  total: number; // total artikel yang cocok filter, dari SEMUA halaman
  page: number;
  limit: number;
};

type ViewMode = "list" | "editor";

const PAGE_SIZE = 10; // jumlah artikel per halaman yang diminta ke backend

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

// Helper fetch generik. Backend HARUS balikin JSON { message } saat error
// (status bukan 2xx), supaya pesan errornya bisa ditampilkan ke user.
// DELETE yang sukses boleh balikin 204 tanpa body sama sekali.
async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `Gagal memproses permintaan (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ---------------------------------------------------------------------------
// Small UI atoms
// ---------------------------------------------------------------------------

function StatusBadge({ status }: { status: BlogStatus }) {
  const isPublished = status === "published";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isPublished ? "bg-[#EAF7F1] text-[#0E9C93]" : "bg-[#F3F8FB] text-[#8A9AAA]"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isPublished ? "bg-[#0E9C93]" : "bg-[#B7C2CC]"}`} />
      {isPublished ? "Terbit" : "Draf"}
    </span>
  );
}

function Toast({ message, tone = "success" }: { message: string; tone?: "success" | "error" }) {
  return (
    <div
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg px-5 py-3 text-sm font-semibold text-white shadow-lg ${
        tone === "success" ? "bg-[#0E9C93]" : "bg-[#C0392B]"
      }`}
    >
      {message}
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  loading,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0B1F2E]/40 px-6">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FDECEC] text-[#C0392B]">
            <AlertTriangle size={18} />
          </span>
          <h3 className="font-[Plus_Jakarta_Sans] text-base font-bold text-[#0B1F2E]">{title}</h3>
        </div>
        <p className="mb-6 text-sm leading-relaxed text-[#5C6B7A]">{description}</p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#E4EBF1] px-4 py-2 text-sm font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="flex items-center gap-2 rounded-lg bg-[#C0392B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A3301F] disabled:opacity-50"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Category manager (inline panel)
// ---------------------------------------------------------------------------

function CategoryManager({
  categories,
  onCreate,
  onRename,
  onDelete,
  busy,
}: {
  categories: BlogCategory[];
  onCreate: (name: string) => Promise<void>;
  onRename: (id: string, name: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  busy: boolean;
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [pendingDelete, setPendingDelete] = useState<BlogCategory | null>(null);

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    await onCreate(trimmed);
    setNewName("");
  };

  const startEdit = (cat: BlogCategory) => {
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  const submitEdit = async () => {
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (!trimmed) return;
    await onRename(editingId, trimmed);
    setEditingId(null);
  };

  return (
    <div className="rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <Tag size={17} className="text-[#1868DB]" />
        <h2 className="font-[Plus_Jakarta_Sans] text-base font-bold text-[#0B1F2E]">Kategori</h2>
      </div>

      <div className="mb-4 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          placeholder="Nama kategori baru"
          className="flex-1 rounded-lg border border-[#E4EBF1] px-3 py-2 text-sm outline-none focus:border-[#1868DB]"
        />
        <button
          type="button"
          onClick={handleCreate}
          disabled={busy || !newName.trim()}
          className="flex items-center gap-1.5 rounded-lg bg-[#1868DB] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0F4EA8] disabled:opacity-40"
        >
          <Plus size={15} />
          Tambah
        </button>
      </div>

      {categories.length === 0 ? (
        <p className="rounded-lg bg-[#F3F8FB] px-4 py-3 text-sm text-[#8A9AAA]">
          Belum ada kategori. Tambahkan kategori pertama di atas.
        </p>
      ) : (
        <ul className="space-y-2">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-[#E4EBF1] px-3 py-2"
            >
              {editingId === cat.id ? (
                <input
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitEdit()}
                  autoFocus
                  className="flex-1 rounded-md border border-[#1868DB] px-2 py-1 text-sm outline-none"
                />
              ) : (
                <div>
                  <p className="text-sm font-semibold text-[#0B1F2E]">{cat.name}</p>
                  <p className="text-xs text-[#8A9AAA]">
                    {cat.postCount ?? 0} artikel
                  </p>
                </div>
              )}

              <div className="flex shrink-0 items-center gap-1">
                {editingId === cat.id ? (
                  <>
                    <button
                      type="button"
                      onClick={submitEdit}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-[#1868DB] hover:bg-[#EAF2FE]"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md px-2 py-1 text-xs font-semibold text-[#8A9AAA] hover:bg-[#F3F8FB]"
                    >
                      Batal
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="grid h-7 w-7 place-items-center rounded-md text-[#5C6B7A] hover:bg-[#F3F8FB]"
                      aria-label={`Ubah ${cat.name}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(cat)}
                      className="grid h-7 w-7 place-items-center rounded-md text-[#C0392B] hover:bg-[#FDECEC]"
                      aria-label={`Hapus ${cat.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pendingDelete && (
        <ConfirmDialog
          title={`Hapus kategori "${pendingDelete.name}"?`}
          description="Artikel yang memakai kategori ini tidak akan terhapus, tapi perlu dipindahkan ke kategori lain secara manual."
          confirmLabel="Hapus kategori"
          loading={busy}
          onCancel={() => setPendingDelete(null)}
          onConfirm={async () => {
            await onDelete(pendingDelete.id);
            setPendingDelete(null);
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Post editor (create / edit)
// ---------------------------------------------------------------------------

function PostEditor({
  initial,
  categories,
  saving,
  onCancel,
  onSave,
}: {
  initial: BlogPost | null;
  categories: BlogCategory[];
  saving: boolean;
  onCancel: () => void;
  onSave: (payload: PostPayload) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnailUrl ?? "");
  const [status, setStatus] = useState<BlogStatus>(initial?.status ?? "draft");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  const isValid = title.trim() && slug.trim() && categoryId && content.trim();

  const handleSave = async () => {
    if (!isValid) {
      setError("Judul, slug, kategori, dan isi artikel wajib diisi.");
      return;
    }
    setError(null);
    await onSave({
      title: title.trim(),
      slug: slug.trim(),
      categoryId,
      excerpt: excerpt.trim(),
      content,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      status,
    });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <button
        type="button"
        onClick={onCancel}
        className="mb-6 flex items-center gap-2 text-sm font-semibold text-[#5C6B7A] hover:text-[#0B1F2E]"
      >
        <ArrowLeft size={16} />
        Kembali ke daftar artikel
      </button>

      <h1 className="mb-6 font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E]">
        {initial ? "Ubah Artikel" : "Tulis Artikel Baru"}
      </h1>

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg bg-[#FDECEC] px-4 py-3 text-sm font-semibold text-[#C0392B]">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      <div className="space-y-5 rounded-2xl border border-[#E4EBF1] bg-white p-6 shadow-sm">
        <div>
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
            Judul <span className="text-[#C0392B]">*</span>
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul artikel"
            className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
            Slug <span className="text-[#C0392B]">*</span>
          </label>
          <input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            placeholder="judul-artikel"
            className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm font-mono text-[#5C6B7A] outline-none focus:border-[#1868DB]"
          />
          <p className="mt-1.5 text-xs text-[#8A9AAA]">Dipakai untuk URL, otomatis dari judul kecuali diubah manual.</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
              Kategori <span className="text-[#C0392B]">*</span>
            </label>
            <div className="relative">
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full appearance-none rounded-lg border border-[#E4EBF1] bg-white px-4 py-3 text-sm outline-none focus:border-[#1868DB]"
              >
                {categories.length === 0 && <option value="">Belum ada kategori</option>}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Status</label>
            <div className="flex gap-2 rounded-lg bg-[#F3F8FB] p-1.5">
              {(["draft", "published"] as BlogStatus[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`flex-1 rounded-md py-2 text-sm font-semibold transition-colors ${
                    status === s ? "bg-white text-[#0B1F2E] shadow-sm" : "text-[#8A9AAA]"
                  }`}
                >
                  {s === "draft" ? "Draf" : "Terbit"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">Ringkasan</label>
          <textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Ringkasan singkat yang tampil di daftar artikel"
            rows={2}
            className="w-full resize-none rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">URL Gambar Sampul</label>
          <input
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm outline-none focus:border-[#1868DB]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-[#0B1F2E]">
            Isi Artikel <span className="text-[#C0392B]">*</span>
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tulis isi artikel di sini..."
            rows={12}
            className="w-full resize-y rounded-lg border border-[#E4EBF1] px-4 py-3 text-sm leading-relaxed outline-none focus:border-[#1868DB]"
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#E4EBF1] px-5 py-3 text-sm font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB]"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="flex items-center gap-2 rounded-lg bg-[#1868DB] px-6 py-3 text-sm font-bold text-white hover:bg-[#0F4EA8] disabled:opacity-50"
        >
          {saving && <Loader2 size={15} className="animate-spin" />}
          {initial ? "Simpan Perubahan" : "Publikasikan"}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function BlogKlinik() {
  const [view, setView] = useState<ViewMode>("list");
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);

  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [pendingDeletePost, setPendingDeletePost] = useState<BlogPost | null>(null);
  const [deletingPost, setDeletingPost] = useState(false);
  const [showCategoryPanel, setShowCategoryPanel] = useState(false);

  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const notify = (message: string, tone: "success" | "error" = "success") => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 2600);
  };

  // Ambil daftar artikel (dengan pagination+filter di server) dan kategori.
  // GET /blog-posts?page=&limit=&categoryId=&search= -> { data, total, page, limit }
  // GET /blog-categories -> BlogCategory[]
  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (activeCategoryId !== "all") params.set("categoryId", activeCategoryId);
      if (search.trim()) params.set("search", search.trim());

      const [postsRes, categoriesRes] = await Promise.all([
        apiRequest<PaginatedPosts>(`/blog-posts?${params.toString()}`),
        apiRequest<BlogCategory[]>("/blog-categories"),
      ]);
      setPosts(postsRes.data);
      setTotalPosts(postsRes.total);
      setCategories(categoriesRes);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat data blog.");
    } finally {
      setLoading(false);
    }
  }, [page, activeCategoryId, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Reset ke halaman 1 setiap kali filter kategori atau pencarian berubah
  useEffect(() => {
    setPage(1);
  }, [activeCategoryId, search]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  // ---- Category CRUD ----
  // POST /blog-categories, PATCH /blog-categories/:id, DELETE /blog-categories/:id
  const handleCreateCategory = async (name: string) => {
    setCategoryBusy(true);
    try {
      const created = await apiRequest<BlogCategory>("/blog-categories", {
        method: "POST",
        body: JSON.stringify({ name, slug: slugify(name) }),
      });
      setCategories((prev) => [...prev, created]);
      notify("Kategori ditambahkan");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menambah kategori", "error");
    } finally {
      setCategoryBusy(false);
    }
  };

  const handleRenameCategory = async (id: string, name: string) => {
    setCategoryBusy(true);
    try {
      const updated = await apiRequest<BlogCategory>(`/blog-categories/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ name, slug: slugify(name) }),
      });
      setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
      notify("Kategori diperbarui");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengubah kategori", "error");
    } finally {
      setCategoryBusy(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setCategoryBusy(true);
    try {
      await apiRequest(`/blog-categories/${id}`, { method: "DELETE" });
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (activeCategoryId === id) setActiveCategoryId("all");
      notify("Kategori dihapus");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus kategori", "error");
    } finally {
      setCategoryBusy(false);
    }
  };

  // ---- Post CRUD ----
  // POST /blog-posts, PATCH /blog-posts/:id, DELETE /blog-posts/:id
  const openCreatePost = () => {
    setEditingPost(null);
    setView("editor");
  };

  const openEditPost = (post: BlogPost) => {
    setEditingPost(post);
    setView("editor");
  };

  const handleSavePost = async (payload: PostPayload) => {
    setSavingPost(true);
    try {
      if (editingPost) {
        const updated = await apiRequest<BlogPost>(`/blog-posts/${editingPost.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setPosts((prev) => prev.map((p) => (p.id === editingPost.id ? updated : p)));
        notify("Artikel diperbarui");
      } else {
        const created = await apiRequest<BlogPost>("/blog-posts", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setPosts((prev) => [created, ...prev]);
        notify("Artikel dipublikasikan");
      }
      setView("list");
      setEditingPost(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan artikel", "error");
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async () => {
    if (!pendingDeletePost) return;
    setDeletingPost(true);
    try {
      await apiRequest(`/blog-posts/${pendingDeletePost.id}`, { method: "DELETE" });
      setPosts((prev) => prev.filter((p) => p.id !== pendingDeletePost.id));
      notify("Artikel dihapus");
      setPendingDeletePost(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus artikel", "error");
    } finally {
      setDeletingPost(false);
    }
  };

  // ---------------------------------------------------------------------
  // Render: editor view
  // ---------------------------------------------------------------------
  if (view === "editor") {
    return (
      <div className="min-h-screen bg-[#F3F8FB] px-6 py-12 font-[Inter] text-[#33424F]">
        <style dangerouslySetInnerHTML={{ __html: FONT_IMPORT }} />
        <PostEditor
          initial={editingPost}
          categories={categories}
          saving={savingPost}
          onCancel={() => {
            setView("list");
            setEditingPost(null);
          }}
          onSave={handleSavePost}
        />
        {toast && <Toast message={toast.message} tone={toast.tone} />}
      </div>
    );
  }

  // ---------------------------------------------------------------------
  // Render: list view
  // ---------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-white font-[Inter] text-[#33424F]">
      <style dangerouslySetInnerHTML={{ __html: FONT_IMPORT }} />

      <section className="border-b border-[#E4EBF1] bg-[#F3F8FB] px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-1 text-sm font-bold uppercase tracking-wide text-[#0E9C93]">Admin</p>
            <h1 className="font-[Plus_Jakarta_Sans] text-2xl font-extrabold text-[#0B1F2E] md:text-3xl">
              Kelola Blog Klinik Pintar
            </h1>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowCategoryPanel((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-[#1868DB] px-4 py-2.5 text-sm font-bold text-[#1868DB] hover:bg-[#EAF2FE]"
            >
              <Tag size={16} />
              Kelola Kategori
            </button>
            <button
              type="button"
              onClick={openCreatePost}
              className="flex items-center gap-2 rounded-lg bg-[#1868DB] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F4EA8]"
            >
              <Plus size={16} />
              Tulis Artikel
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-8">
        {showCategoryPanel && (
          <div className="mb-8">
            <CategoryManager
              categories={categories}
              onCreate={handleCreateCategory}
              onRename={handleRenameCategory}
              onDelete={handleDeleteCategory}
              busy={categoryBusy}
            />
          </div>
        )}

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A9AAA]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul artikel..."
              className="w-full rounded-lg border border-[#E4EBF1] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#1868DB]"
            />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              activeCategoryId === "all"
                ? "border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]"
                : "border-[#E4EBF1] text-[#5C6B7A] hover:bg-[#F3F8FB]"
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveCategoryId(cat.id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                activeCategoryId === cat.id
                  ? "border-[#1868DB] bg-[#EAF2FE] text-[#1868DB]"
                  : "border-[#E4EBF1] text-[#5C6B7A] hover:bg-[#F3F8FB]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Content states */}
        {loading && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E4EBF1] py-16 text-sm text-[#8A9AAA]">
            <Loader2 size={16} className="animate-spin" />
            Memuat artikel...
          </div>
        )}

        {!loading && loadError && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#FDECEC] bg-[#FFF7F7] py-16 text-center">
            <AlertTriangle size={20} className="text-[#C0392B]" />
            <p className="text-sm font-semibold text-[#C0392B]">{loadError}</p>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg border border-[#C0392B] px-4 py-2 text-sm font-semibold text-[#C0392B] hover:bg-[#FDECEC]"
            >
              Coba lagi
            </button>
          </div>
        )}

        {!loading && !loadError && posts.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E4EBF1] py-16 text-center">
            <p className="font-[Plus_Jakarta_Sans] font-bold text-[#0B1F2E]">Belum ada artikel</p>
            <p className="text-sm text-[#8A9AAA]">
              {search || activeCategoryId !== "all"
                ? "Tidak ada artikel yang cocok dengan filter ini."
                : "Mulai tulis artikel pertama untuk blog klinik."}
            </p>
          </div>
        )}

        {!loading && !loadError && posts.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-[#E4EBF1]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F3F8FB] text-xs font-bold uppercase tracking-wide text-[#8A9AAA]">
                <tr>
                  <th className="px-5 py-3">Artikel</th>
                  <th className="px-5 py-3">Kategori</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Diperbarui</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4EBF1]">
                {posts.map((post) => (
                  <tr key={post.id} className="align-middle hover:bg-[#F9FBFD]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#F3F8FB]">
                          {post.thumbnailUrl ? (
                            <img src={post.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ImageOff size={16} className="text-[#B7C2CC]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0B1F2E]">{post.title}</p>
                          <p className="truncate text-xs text-[#8A9AAA]">/{post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#5C6B7A]">
                      {categoryNameById.get(post.categoryId) ?? "—"}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="px-5 py-4 text-[#8A9AAA]">{formatDate(post.updatedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditPost(post)}
                          className="grid h-8 w-8 place-items-center rounded-md text-[#5C6B7A] hover:bg-[#EAF2FE] hover:text-[#1868DB]"
                          aria-label={`Ubah ${post.title}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeletePost(post)}
                          className="grid h-8 w-8 place-items-center rounded-md text-[#5C6B7A] hover:bg-[#FDECEC] hover:text-[#C0392B]"
                          aria-label={`Hapus ${post.title}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !loadError && posts.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#5C6B7A]">
            <p>
              Menampilkan {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, totalPosts)} dari{" "}
              {totalPosts} artikel
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E4EBF1] px-3 py-1.5 font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="px-2 font-semibold text-[#0B1F2E]">
                Hal {page} / {Math.max(1, Math.ceil(totalPosts / PAGE_SIZE))}
              </span>
              <button
                type="button"
                disabled={page * PAGE_SIZE >= totalPosts}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-[#E4EBF1] px-3 py-1.5 font-semibold text-[#5C6B7A] hover:bg-[#F3F8FB] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </section>

      {pendingDeletePost && (
        <ConfirmDialog
          title={`Hapus artikel "${pendingDeletePost.title}"?`}
          description="Artikel yang dihapus tidak bisa dikembalikan."
          confirmLabel="Hapus artikel"
          loading={deletingPost}
          onCancel={() => setPendingDeletePost(null)}
          onConfirm={handleDeletePost}
        />
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </div>
  );
}