import Layout from "../components/Layout";
import { useWorkspace } from "../components/useWorkspace";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RecentActivity, date } from "../components/WorkspaceParts";
export default function Dashboard() {
  const {
    busy,
    error,
    search,
    setSearch,
    datasets,
    documents,
    reports,
    threads,
    chunks,
  } = useWorkspace("datasets documents reports threads");

  const [question, setQuestion] = useState("");
  const navigate = useNavigate();
  function ask(e, text) {
    e.preventDefault();
    navigate("/chat?new=1", { state: { question: text } });
  }
  const recent = [...datasets, ...documents, ...reports]
    .sort(
      (a, b) =>
        new Date(b.uploaded_at || b.created_at) -
        new Date(a.uploaded_at || a.created_at),
    )
    .filter((d) =>
      (d.filename || d.title).toLowerCase().includes(search.toLowerCase()),
    )
    .slice(0, 8)
    .map((d) => ({
      id: d.id,
      route: d.title
        ? "/reports"
        : d.file_type
          ? "/files?type=datasets"
          : "/files?type=documents",
      cells: [
        d.filename || d.title,
        d.title ? "Report" : d.file_type ? "Dataset" : "Document",
        d.title
          ? "PDF"
          : d.file_type
            ? d.rows + " rows"
            : d.num_chunks + " chunks",
        d.title ? "Compiled" : d.file_type ? "Profiled" : "Indexed",
        date(d.uploaded_at || d.created_at),
      ],
    }));

  return (
    <Layout busy={busy} error={error}>
      <main className="max-w-6xl mx-auto px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-brand-900">
              Overview
            </h1>
            <p className="font-body text-body-md text-slate-600">
              Your files, conversations and reports at a glance.
            </p>
          </div>
          <div className="flex items-center gap-gutter-md">
            <div className="relative flex items-center w-64">
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-slate-600 text-[18px] absolute left-3 pointer-events-none"
              >
                search
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search workspace"
                className="w-full pl-9 pr-3 py-2 rounded bg-white border border-slate-300 text-brand-900 font-body text-body-md placeholder:text-slate-600 focus:outline-none focus:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500"
                placeholder="Search workspace..."
                type="search"
              />
            </div>
          </div>
        </div>

        <section
          aria-label="Workspace metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch"
        >
          <article className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col justify-between gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-slate-600">
                Datasets
              </span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-brand-500 text-[20px]"
              >
                table_chart
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-slate-900 tabular-nums">
                {datasets.length}
              </p>
              <p className="font-body text-body-sm text-success tabular-nums">
                Uploaded files
              </p>
            </div>
          </article>
          <article className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col justify-between gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-slate-600">
                Indexed PDFs
              </span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-brand-500 text-[20px]"
              >
                description
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-slate-900 tabular-nums">
                {documents.length}
              </p>
              <p className="font-body text-body-sm text-slate-600 tabular-nums">
                {chunks} Indexed chunks
              </p>
            </div>
          </article>
          <article className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col justify-between gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-slate-600">
                Analyst Sessions
              </span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-brand-500 text-[20px]"
              >
                forum
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-slate-900 tabular-nums">
                {threads.length}
              </p>
              <p className="font-body text-body-sm text-slate-600">
                Saved conversations
              </p>
            </div>
          </article>
          <article className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col justify-between gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-slate-600">
                PDF Reports
              </span>
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-brand-500 text-[20px]"
              >
                summarize
              </span>
            </div>
            <div>
              <p className="font-headline text-headline-lg text-slate-900 tabular-nums">
                {reports.length}
              </p>
              <p className="font-body text-body-sm text-slate-600 tabular-nums">
                Generated reports
              </p>
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-7 bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-brand-500">
                AI Analyst
              </span>
              <h2 className="font-headline text-headline-sm text-slate-900">
                Ask across your datasets and PDFs
              </h2>
              <p className="font-body text-body-md text-slate-600">
                Start with a suggested question or write your own.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <a
                onClick={(e) =>
                  ask(e, "What are the major trends in my dataset?")
                }
                className="p-3 rounded bg-slate-50 border border-slate-200 hover:border-brand-500 transition-colors duration-state-change"
                href="/chat"
              >
                <p className="font-label text-label-md text-slate-900">
                  “What are the major trends in my dataset?”
                </p>
                <p className="font-body text-body-sm text-slate-600 mt-1">
                  Explore trends
                </p>
              </a>
              <a
                onClick={(e) =>
                  ask(e, "Which factors affect sales performance?")
                }
                className="p-3 rounded bg-slate-50 border border-slate-200 hover:border-brand-500 transition-colors duration-state-change"
                href="/chat"
              >
                <p className="font-label text-label-md text-slate-900">
                  “Which factors affect sales performance?”
                </p>
                <p className="font-body text-body-sm text-slate-600 mt-1">
                  Compare sales drivers
                </p>
              </a>
            </div>
            <div className="flex items-center gap-gutter-sm pt-gutter-xs">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask(e, question)}
                aria-label="Ask AI Analyst"
                className="flex-1 px-3 py-2.5 rounded bg-slate-50 border border-slate-200 text-slate-900 font-body text-body-md placeholder:text-slate-600 focus:outline-none focus:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500"
                placeholder="Ask a question about your datasets or documents…"
                type="text"
              />
              <a
                onClick={(e) => ask(e, question)}
                className="inline-flex items-center justify-center px-gutter-md py-2.5 rounded bg-brand-500 text-white font-label text-label-lg hover:bg-brand-600 transition-colors duration-state-change"
                href="/chat"
              >
                Ask
              </a>
            </div>
          </div>
          <div className="lg:col-span-5 bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-slate-900">
                Insights and activity
              </h2>
              <a
                className="font-label text-label-md text-brand-500 hover:underline"
                href="/analytics"
              >
                View all
              </a>
            </div>
            <RecentActivity datasets={datasets} threads={threads} />
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-brand-900">
              Recent Datasets, Documents &amp; Reports
            </h2>
            <a
              className="font-label text-label-md text-brand-500 hover:underline"
              href="/files"
            >
              Manage files
            </a>
          </div>
          <div className="bg-white text-slate-900 rounded-lg surface overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th
                    className="px-gutter-md py-3 font-label text-label-md text-slate-600"
                    scope="col"
                  >
                    Name
                  </th>
                  <th
                    className="px-gutter-md py-3 font-label text-label-md text-slate-600"
                    scope="col"
                  >
                    Type
                  </th>
                  <th
                    className="px-gutter-md py-3 font-label text-label-md text-slate-600"
                    scope="col"
                  >
                    Scale
                  </th>
                  <th
                    className="px-gutter-md py-3 font-label text-label-md text-slate-600"
                    scope="col"
                  >
                    Status
                  </th>
                  <th
                    className="px-gutter-md py-3 font-label text-label-md text-slate-600"
                    scope="col"
                  >
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {recent.map((row) => (
                  <tr key={row.id}>
                    {row.cells.map((cell, i) => (
                      <td className="px-gutter-md py-3" key={i}>
                        <a href={row.route}>{cell}</a>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {!recent.length && (
              <p className="p-4">
                No matching files. Upload a dataset or document to get started.
              </p>
            )}
          </div>
        </section>
      </main>
    </Layout>
  );
}
function Empty({ text }) { return <p className="mt-8 text-center text-xs text-slate-400">{text}</p>; }
