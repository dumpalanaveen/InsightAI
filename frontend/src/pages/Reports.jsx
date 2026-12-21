import Layout from "../components/Layout";
import { useWorkspace } from "../components/useWorkspace";
import { reportAPI } from "../api/client";
import {
  DatasetSelect,
  Delete,
  ReportPreview,
  date,
} from "../components/WorkspaceParts";
export default function Reports() {
  const {
    busy,
    error,
    run,
    refresh,
    search,
    setSearch,
    selected,
    select,
    filtered,
    remove,
    reports,
    selection,
    datasetId,
  } = useWorkspace("reports datasets");

  function generate() {
    run(async () => {
      const r = await reportAPI.generate(datasetId);
      setSearch("");
      select(r.data.id);
      await refresh("reports");
    });
  }
  function download(r) {
    run(async () => {
      const response = await reportAPI.download(r.id);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data);
      link.download = r.title + ".pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  }

  return (
    <Layout busy={busy} error={error}>
      <main className="max-w-6xl mx-auto px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-brand-900">
              Reports
            </h1>
            <p className="font-body text-body-md text-slate-600">
              Generate, manage, and download analytical PDF reports.
            </p>
          </div>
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
              aria-label="Search reports"
              className="w-full pl-9 pr-3 py-2 rounded bg-white border border-slate-300 text-brand-900 font-body text-body-md placeholder:text-slate-600 focus:outline-none focus:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500"
              placeholder="Search reports..."
              type="search"
            />
          </div>
        </div>

        <section className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col md:flex-row items-start md:items-end justify-between gap-gutter-md">
          <div className="flex-1 w-full flex flex-col gap-1.5">
            <label
              className="font-label text-label-md text-slate-900"
              htmlFor="report-title-input"
            >
              Dataset for the report
            </label>
            <DatasetSelect {...selection} id="report-title-input" />
            {!busy && !datasetId && (
              <a className="text-brand-500" href="/files?type=datasets">
                Upload a dataset →
              </a>
            )}
          </div>
          <button
            disabled={busy || !datasetId}
            onClick={generate}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-brand-500 text-white font-label text-label-lg hover:bg-brand-600 transition-colors duration-state-change shrink-0"
            type="button"
          >
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px]"
            >
              picture_as_pdf
            </span>
            <span>Generate PDF Report</span>
          </button>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-brand-900">
              Generated Reports ({reports.length})
            </h2>
            {filtered.map((r) => (
              <article
                key={r.id}
                className={
                  "panel border-2 " +
                  (selected?.id === r.id
                    ? "border-brand-500"
                    : "border-transparent")
                }
              >
                <button
                  className="text-title-md text-left break-all"
                  onClick={() => select(r.id)}
                >
                  {r.title}
                </button>
                <p className="text-body-sm my-2">{date(r.created_at)}</p>
                <div className="flex flex-wrap gap-4 items-center">
                  <button className="action" onClick={() => download(r)}>
                    Download PDF
                  </button>
                  <a href="/chat">Ask AI Analyst</a>
                  <Delete onClick={() => remove(r)} />
                </div>
              </article>
            ))}
            {!filtered.length && (
              <p>
                {search
                  ? "No matching reports."
                  : "You haven’t generated any reports yet."}
              </p>
            )}
          </div>

          <ReportPreview key={selected?.id} report={selected} />
        </section>
      </main>
    </Layout>
  );
}
