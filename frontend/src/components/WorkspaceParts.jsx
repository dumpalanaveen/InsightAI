import { useState, useEffect } from "react";
import { reportAPI, analyticsAPI } from "../api/client";
import Plot from "./Plot";
import ReactMarkdown from "react-markdown";

export const date = (value) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function Delete({ onClick }) {
  return (
    <button
      aria-label="Delete"
      title="Delete"
      className="material-symbols-outlined text-[18px] hover:text-red-700"
      onClick={onClick}
    >
      delete
    </button>
  );
}
export function DatasetSelect({
  datasets,
  datasetId,
  setDatasetId,
  general,
  emptyLabel,
  id,
}) {
  return (
    <select
      aria-label="Dataset"
      id={id}
      value={datasetId}
      onChange={(e) => setDatasetId(e.target.value)}
    >
      {(emptyLabel || general || !datasets.length) && (
        <option value="">
          {emptyLabel || (general ? "General analysis" : "Upload a dataset first")}
        </option>
      )}
      {datasets.map((d) => (
        <option key={d.id} value={d.id}>
          {d.filename}
        </option>
      ))}
    </select>
  );
}
export function Preview({ data }) {
  if (!data) return null;
  const columns = Object.keys(data.preview[0] || {});
  return (
    <>
      <h2 className="font-headline text-headline-md break-all">
        Preview: {data.dataset.filename}
      </h2>
      <div className="panel overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((k) => (
                <th className="p-3" key={k}>
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.preview.map((row, i) => (
              <tr className="border-t" key={i}>
                {columns.map((k) => (
                  <td key={k} className="p-3 font-mono text-mono-sm">
                    {String(row[k] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
export function RecentActivity({ datasets, threads }) {
  const [pairs, setPairs] = useState([]);
  const id = datasets[0]?.id;
  useEffect(() => {
    let current = true;
    if (id)
      analyticsAPI
        .dashboard(id)
        .then((r) => {
          if (current) setPairs(r.data.correlations.slice(0, 3));
        })
        .catch(() => setPairs([]));
    return () => {
      current = false;
    };
  }, [id]);
  return (
    <div className="grid gap-3">
      {pairs.length ? (
        pairs.map((p, i) => (
          <p className="rounded bg-slate-50 p-3" key={i}>
            {p.col_a} · {p.col_b} <b className="float-right">{p.correlation}</b>
          </p>
        ))
      ) : (
        <a href="/analytics">Explore charts and correlations →</a>
      )}
      {threads.slice(0, 2).map((t) => (
        <a
          className="text-body-md border-t pt-3"
          href={"/chat?thread=" + t.id}
          key={t.id}
        >
          {t.title}
        </a>
      ))}
    </div>
  );
}
export function ReportPreview({ report }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => {
    let current = true,
      src;
    if (report)
      reportAPI
        .download(report.id)
        .then((r) => {
          if (current) {
            src = URL.createObjectURL(r.data);
            setUrl(src);
          }
        })
        .catch(() => setError(true));
    return () => {
      current = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [report?.id]);
  return (
    <div className="mt-5 border-t pt-5">
      <p className="text-label-md uppercase text-brand-500">
        Report preview
      </p>
      {error && <p>Preview unavailable.</p>}
      {url && (
        <object
          className="mt-3 block w-full h-[max(640px,85vh)]"
          aria-label={report.title}
          type="application/pdf"
          data={`${url}#navpanes=0&view=FitH`}
        >
          <a href={url}>Open PDF</a>
        </object>
      )}
    </div>
  );
}
export function Charts({ datasetId }) {
  const [data, setData] = useState(null),
    [insights, setInsights] = useState(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    analyticsAPI
      .dashboard(datasetId)
      .then((r) => {
        if (current) setData(r.data);
      })
      .catch(() => setError("Could not load charts."));
    return () => {
      current = false;
    };
  }, [datasetId]);
  async function generate() {
    setLoading(true);
    setError("");
    try {
      setInsights((await analyticsAPI.insights(datasetId)).data);
    } catch {
      setError("Could not generate insights.");
    } finally {
      setLoading(false);
    }
  }
  if (!data) return <p>{error || "Loading charts…"}</p>;
  const [first, ...rest] = data.charts;
  function chart(c, i) {
    const fig = JSON.parse(c.chart_json);
    return (
      <article key={i} className="panel min-w-0">
        <h2 className="font-headline text-headline-sm">{c.title}</h2>
        <Plot
          data={fig.data}
          layout={{
            ...fig.layout,
            width: undefined,
            title: undefined,
            autosize: true,
            height: fig.data[0]?.type === "heatmap" ? 440 : 340,
            legend: { orientation: "h", y: -0.12 },
          }}
          useResizeHandler
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%" }}
        />
      </article>
    );
  }
  return (
    <>
      <section className="grid lg:grid-cols-[7fr_5fr] gap-gutter-lg">
        {first ? (
          chart(first, 0)
        ) : (
          <div className="panel">No charts available.</div>
        )}
        <article className="panel">
          <h2 className="font-headline text-headline-sm">
            Key Statistical Correlations
          </h2>
          <p className="text-body-sm mb-5">Pearson r</p>
          {data.correlations.length === 0 && "No strong correlations detected."}
          {data.correlations.slice(0, 6).map((p, i) => (
            <div className="my-4 text-body-md" key={i}>
              {p.col_a} · {p.col_b}
              <b className="float-right">{p.correlation}</b>
              <div className="h-2 mt-2 rounded bg-brand-50">
                <div
                  className="h-full rounded bg-brand-500"
                  style={{ width: Math.abs(p.correlation) * 100 + "%" }}
                />
              </div>
            </div>
          ))}
        </article>
      </section>
      <section className="grid lg:grid-cols-2 gap-gutter-lg">
        {rest.map(chart)}
        <article className="panel col-span-full min-w-0 break-words">
          <h2 className="font-headline text-headline-sm">Recommendations</h2>
          <button disabled={loading} className="action my-4" onClick={generate}>
            {loading ? "Analyzing…" : "Generate insights"}
          </button>
          {error}
          {insights && (
            <>
              <ReactMarkdown>{insights.summary}</ReactMarkdown>
              <ReactMarkdown>{insights.recommendations}</ReactMarkdown>
            </>
          )}
        </article>
      </section>
    </>
  );
}
