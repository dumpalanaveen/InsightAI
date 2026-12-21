import Layout from "../components/Layout";
import { useWorkspace } from "../components/useWorkspace";
import { DatasetSelect, Charts } from "../components/WorkspaceParts";
export default function Analytics() {
  const { busy, error, datasets, selection, datasetId } =
    useWorkspace("datasets");

  return (
    <Layout busy={busy} error={error}>
      <main className="max-w-6xl mx-auto px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-brand-900">
              Analytics
            </h1>
            <p className="font-body text-body-md text-slate-600">
              Interactive visualizations, statistical summaries, and automated
              insights.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm dataset-choice">
            <span>Dataset</span>
            <DatasetSelect {...selection} />
            <span>
              {datasets
                .find((d) => d.id === datasetId)
                ?.rows.toLocaleString() || 0}{" "}
              rows
            </span>
          </div>
        </div>

        {datasetId ? (
          <Charts datasetId={datasetId} key={datasetId} />
        ) : (
          !busy && (
            <section className="panel empty">
              <h2>Choose a dataset to explore</h2>
              <p>
                Upload a CSV or Excel file to see charts, correlations and
                recommendations.
              </p>
              <a className="action" href="/files?type=datasets">
                Go to datasets →
              </a>
            </section>
          )
        )}
      </main>
    </Layout>
  );
}
