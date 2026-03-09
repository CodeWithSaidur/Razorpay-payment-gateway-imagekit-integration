'use client';

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type PdfItem = {
  id: string;
  title: string;
  description?: string;
  price: number;
  originalName: string;
  createdAt: string;
};

type Mode = "create" | "edit";

export default function AdminPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [pdfs, setPdfs] = useState<PdfItem[]>([]);
  const [loadingPdfs, setLoadingPdfs] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [mode, setMode] = useState<Mode>("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/admin/me", { method: "GET" });
        if (res.ok) {
          setAuthenticated(true);
          await loadPdfs();
        } else {
          setAuthenticated(false);
        }
      } catch {
        setAuthenticated(false);
      } finally {
        setLoadingAuth(false);
      }
    };
    checkAuth();
  }, []);

  const loadPdfs = async () => {
    setLoadingPdfs(true);
    setPdfError(null);
    try {
      const res = await fetch("/api/pdfs");
      if (!res.ok) {
        throw new Error("Failed to load PDFs");
      }
      const data: PdfItem[] = await res.json();
      setPdfs(data);
    } catch (err) {
      setPdfError((err as Error).message);
    } finally {
      setLoadingPdfs(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoadingAuth(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Login failed");
      }
      setAuthenticated(true);
      setUsername("");
      setPassword("");
      await loadPdfs();
    } catch (err) {
      setAuthError((err as Error).message);
      setAuthenticated(false);
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setPdfs([]);
  };

  const resetForm = () => {
    setMode("create");
    setEditingId(null);
    setTitle("");
    setDescription("");
    setPrice("");
    setFile(null);
  };

  const startEdit = (item: PdfItem) => {
    setMode("edit");
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description ?? "");
    setPrice(item.price ? String(item.price) : "");
    setFile(null);
  };

  const handleSubmitPdf = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setPdfError("Title is required");
      return;
    }
    if (mode === "create" && !file) {
      setPdfError("PDF file is required when creating");
      return;
    }
    setSaving(true);
    setPdfError(null);

    try {
      const formData = new FormData();
      formData.append("title", title);
      if (description.trim()) formData.append("description", description);
      if (price.trim()) formData.append("price", price);
      if (file) formData.append("file", file);

      const endpoint =
        mode === "edit" && editingId
          ? `/api/pdfs/${encodeURIComponent(editingId)}`
          : "/api/pdfs";
      const method = mode === "edit" ? "PUT" : "POST";

      const res = await fetch(endpoint, { method, body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Failed to save PDF");
      }

      resetForm();
      await loadPdfs();
    } catch (err) {
      setPdfError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this PDF?")) return;
    setPdfError(null);
    try {
      const res = await fetch(`/api/pdfs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Failed to delete PDF");
      }
      if (editingId === id) {
        resetForm();
      }
      await loadPdfs();
    } catch (err) {
      setPdfError((err as Error).message);
    }
  };

  if (loadingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50">
        <p className="text-sm text-zinc-600">Checking admin session...</p>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-zinc-900">Admin login</h1>
          <p className="mt-1 text-xs text-zinc-500">
            Only admins can upload or manage PDFs.
          </p>
          <form className="mt-4 space-y-3" onSubmit={handleLogin}>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Username
              </label>
              <input
                type="text"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 caret-zinc-900 outline-none ring-0 transition placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-zinc-700">
                Password
              </label>
              <input
                type="password"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 caret-zinc-900 outline-none ring-0 transition placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {authError && (
              <p className="text-xs text-red-600">{authError}</p>
            )}
            <button
              type="submit"
              disabled={loadingAuth}
              className="flex w-full items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingAuth ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-50 py-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4">
        <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">
              Admin dashboard
            </h1>
            <p className="mt-1 text-xs text-zinc-500">
              Upload, edit and delete PDFs. Users can download without login.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm hover:bg-zinc-50"
            >
              Back to store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              Logout
            </button>
          </div>
        </header>

        <section className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <form
            onSubmit={handleSubmitPdf}
            className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                {mode === "create" ? "Upload new PDF" : "Edit PDF"}
              </h2>
              {mode === "edit" && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-medium text-zinc-500 hover:text-zinc-700"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Title
                </label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 caret-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Description
                </label>
                <textarea
                  className="min-h-[72px] w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 caret-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Price (INR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 caret-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-700">
                  {mode === "create"
                    ? "PDF file"
                    : "PDF file (optional to replace)"}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-full file:border file:border-zinc-300 file:bg-zinc-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-zinc-700 hover:file:bg-zinc-100"
                  onChange={(e) => {
                    const files = e.target.files;
                    setFile(files && files[0] ? files[0] : null);
                  }}
                />
                {mode === "edit" && (
                  <p className="text-[11px] text-zinc-500">
                    Leave empty to keep the current file.
                  </p>
                )}
              </div>
            </div>

            {pdfError && (
              <p className="mt-3 text-xs text-red-600">{pdfError}</p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? mode === "create"
                  ? "Uploading..."
                  : "Saving..."
                : mode === "create"
                  ? "Upload PDF"
                  : "Save changes"}
            </button>
          </form>

          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-900">
                Existing PDFs
              </h2>
              <button
                type="button"
                onClick={loadPdfs}
                disabled={loadingPdfs}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingPdfs ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {loadingPdfs ? (
              <p className="mt-4 text-xs text-zinc-500">Loading PDFs...</p>
            ) : pdfs.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-500">
                No PDFs uploaded yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {pdfs.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-zinc-900">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-[11px] text-zinc-600 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <p className="text-[11px] text-zinc-500">
                        {item.price && item.price > 0
                          ? `INR ${item.price.toFixed(2)}`
                          : "Free"}{" "}
                        | {item.originalName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`/api/pdfs/${item.id}/download`}
                        className="rounded-full bg-zinc-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-zinc-800"
                      >
                        Download
                      </a>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-[11px] font-medium text-zinc-800 hover:bg-zinc-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}

