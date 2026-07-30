import { useEffect, useState } from "react";
import Plot from "react-plotly.js";
import ReactMarkdown from "react-markdown";
import Layout from "../components/Layout";
import { analyticsAPI, datasetAPI } from "../api/client";

export default function Analytics() {
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [insightsLoading, setInsightsLoading] = useState(false);

  useEffect(() => {
    datasetAPI.list().then((res) => {
      setDatasets(res.data);
      if (res.data.length > 0) setDatasetId(res.data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!datasetId) return;
    setLoading(true);
    setDashboard(null);
    setInsights(null);
    analyticsAPI
      .dashboard(datasetId)
      .then((res) => setDashboard(res.data))
      .finally(() => setLoading(false));
  }, [datasetId]);

  const loadInsights = () => {
    setInsightsLoading(true);
    analyticsAPI
      .insights(datasetId)
      .then((res) => setInsights(res.data))
      .finally(() => setInsightsLoading(false));
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
          <p className="text-slate-500 mt-1 text-sm">Auto-generated charts and AI insights for your dataset.</p>
        </div>
        <select value={datasetId} onChange={(e) => setDatasetId(e.target.value)} className="input-field w-64">
          {datasets.length === 0 && <option value="">No datasets uploaded</option>}
          {datasets.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename}
            </option>
          ))}
        </select>
      </div>

      {loading && <p className="text-slate-400">Generating charts…</p>}

      {dashboard && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {dashboard.charts.map((c, i) => {
              const fig = JSON.parse(c.chart_json);
              return (
                <div key={i} className="card">
                  <h3 className="font-medium text-slate-700 mb-2">{c.title}</h3>
                  <Plot
                    data={fig.data}
                    layout={{ ...fig.layout, autosize: true, height: 320 }}
                    config={{ displayModeBar: false, responsive: true }}
                    style={{ width: "100%" }}
                  />
                </div>
              );
            })}
          </div>

          <div className="card mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-800">AI-generated insights & recommendations</h2>
              <button onClick={loadInsights} disabled={insightsLoading} className="btn-primary text-sm">
                {insightsLoading ? "Analyzing..." : insights ? "Regenerate" : "Generate insights"}
              </button>
            </div>
            {insights && (
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown>{insights.summary}</ReactMarkdown>
                <ReactMarkdown>{insights.recommendations}</ReactMarkdown>
              </div>
            )}
            {!insights && !insightsLoading && (
              <p className="text-sm text-slate-400">Click "Generate insights" for an AI executive summary.</p>
            )}
          </div>
        </>
      )}
    </Layout>
  );
}
