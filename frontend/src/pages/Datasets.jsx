import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import FileDropzone from "../components/FileDropzone";
import { datasetAPI } from "../api/client";

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  const loadDatasets = () => datasetAPI.list().then((res) => setDatasets(res.data));

  useEffect(() => {
    loadDatasets();
  }, []);

  const handleFile = async (file) => {
    setError("");
    setUploading(true);
    try {
      const res = await datasetAPI.upload(file);
      setPreview(res.data);
      loadDatasets();
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await datasetAPI.delete(id);
    loadDatasets();
    if (preview?.dataset?.id === id) setPreview(null);
  };

  const handleView = async (id) => {
    const res = await datasetAPI.preview(id);
    setPreview(res.data);
  };

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-900">Datasets</h1>
      <p className="text-slate-500 mt-1">Upload CSV or Excel files for AI-powered analysis.</p>

      <div className="mt-6">
        <FileDropzone
          onFile={handleFile}
          uploading={uploading}
          label="Drag & drop a .csv or .xlsx file here, or click to browse"
          accept={{
            "text/csv": [".csv"],
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
            "application/vnd.ms-excel": [".xls"],
          }}
        />
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="card">
          <h2 className="font-semibold text-slate-800 mb-3">Your datasets</h2>
          {datasets.length === 0 && <p className="text-sm text-slate-400">No datasets uploaded yet.</p>}
          <ul className="divide-y divide-slate-100">
            {datasets.map((d) => (
              <li key={d.id} className="py-3 flex items-center justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">{d.filename}</p>
                  <p className="text-xs text-slate-400">
                    {d.rows} rows × {d.columns} cols · {d.file_type.toUpperCase()}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleView(d.id)} className="btn-secondary text-xs px-2 py-1">
                    Preview
                  </button>
                  <button
                    onClick={() => handleDelete(d.id)}
                    className="text-xs px-2 py-1 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card overflow-x-auto">
          <h2 className="font-semibold text-slate-800 mb-3">
            {preview ? `Preview — ${preview.dataset.filename}` : "Select a dataset to preview"}
          </h2>
          {preview && (
            <table className="text-xs w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  {Object.keys(preview.preview[0] || {}).map((col) => (
                    <th key={col} className="text-left p-2 border-b border-slate-200 font-medium text-slate-600">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.preview.slice(0, 8).map((row, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    {Object.values(row).map((val, j) => (
                      <td key={j} className="p-2 text-slate-600 whitespace-nowrap">
                        {String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layout>
  );
}
