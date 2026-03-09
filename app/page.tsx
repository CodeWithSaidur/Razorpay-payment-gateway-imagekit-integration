import Link from "next/link";
import { getAllPdfs } from "@/lib/pdfStore";
import PdfSmallCard from "@/app/components/PdfSmallCard";

type HomePageProps = {
  searchParams?: Promise<{
    q?: string;
  }>;
};

export default async function Home({ searchParams }: HomePageProps) {
  const allPdfs = getAllPdfs();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const query =
    typeof resolvedSearchParams?.q === "string"
      ? resolvedSearchParams.q.trim()
      : "";
  const normalizedQuery = query.toLowerCase();
  const pdfs = normalizedQuery
    ? allPdfs.filter((pdf) => {
        const title = pdf.title.toLowerCase();
        const description = (pdf.description ?? "").toLowerCase();
        return title.includes(normalizedQuery) || description.includes(normalizedQuery);
      })
    : allPdfs;

  return (
    <main className="min-h-screen bg-zinc-50 py-10">
      <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4">
        <header className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
              PDF Store
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              Browse free PDFs or pay once to unlock paid downloads.
            </p>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-800 shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50"
          >
            Admin dashboard
          </Link>
        </header>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900">Available PDFs</h2>

          <form action="/" method="GET" className="mt-4 flex gap-2">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="Search PDFs..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500"
            />
            <button
              type="submit"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
            >
              Search
            </button>
          </form>

          {query && (
            <p className="mt-2 text-xs text-zinc-600">
              Showing results for &quot;{query}&quot;.{" "}
              <Link href="/" className="font-medium text-zinc-800 underline">
                Clear
              </Link>
            </p>
          )}

          {pdfs.length === 0 ? (
            query ? (
              <p className="mt-4 text-sm text-zinc-500">
                No PDFs found for &quot;{query}&quot;.
              </p>
            ) : (
              <p className="mt-4 text-sm text-zinc-500">
                No PDFs are available yet. Once the admin uploads some, they will
                appear here.
              </p>
            )
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pdfs.map((pdf) => (
                <li key={pdf.id} className="flex justify-center">
                  <PdfSmallCard pdf={pdf} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
