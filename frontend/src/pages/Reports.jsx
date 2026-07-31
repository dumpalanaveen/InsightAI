import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { reportAPI, datasetAPI } from "../api/client";

export default function Reports() {
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState("");
  const [reports, setReports] = useState([]);
  const [generating, setGenerating] = useState(false);

  const loadReports = async () => {
  const res = await reportAPI.list();

  console.log("Reports response:", res.data);

  setReports(res.data);
};

  useEffect(() => {
    datasetAPI.list().then((res) => {
      setDatasets(res.data);

      if (res.data.length > 0) {
        setDatasetId(res.data[0].id);
      }
    });

    loadReports();
  }, []);

  const handleGenerate = async () => {
    if (!datasetId) return;

    setGenerating(true);

    try {
      const res = await reportAPI.generate(datasetId);

console.log("Generate response:", res.data);

await loadReports();
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (reportId, title) => {
  try {
    const response = await reportAPI.download(reportId);

    const url = window.URL.createObjectURL(response.data);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${title}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error(error);
    alert("Failed to download report.");
  }
};

  const handleDelete = async (reportId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this report?"
    );

    if (!confirmed) return;

    try {
      await reportAPI.delete(reportId);

      setReports((prev) =>
        prev.filter((report) => report.id !== reportId)
      );
    } catch (error) {
      console.error(error);
      alert("Failed to delete report.");
    }
  };

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-900">Reports</h1>

      <p className="text-slate-500 mt-1 text-sm">
        Generate a downloadable PDF report combining data insights,
        document findings, and business recommendations.
      </p>

      <div className="card mt-6 flex items-center gap-3">
        <select
          value={datasetId}
          onChange={(e) => setDatasetId(e.target.value)}
          className="input-field flex-1"
        >
          {datasets.length === 0 && (
            <option value="">Upload a dataset first</option>
          )}

          {datasets.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename}
            </option>
          ))}
        </select>

        <button
          onClick={handleGenerate}
          disabled={!datasetId || generating}
          className="btn-primary shrink-0"
        >
          {generating ? "Generating..." : "Generate report"}
        </button>
      </div>

      <div className="card mt-6">
        <h2 className="font-semibold text-slate-800 mb-3">
          Your reports
        </h2>

        {reports.length === 0 ? (
          <p className="text-sm text-slate-400">
            No reports generated yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {reports.map((r) => (
              <li
                key={r.id}
                className="py-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {r.title}
                  </p>

                  <p className="text-xs text-slate-400">
                    {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownload(r.id, r.title)}
                    className="btn-secondary text-sm"
                  >
                    Download PDF
                  </button>

                  <button
                    onClick={() => handleDelete(r.id)}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}