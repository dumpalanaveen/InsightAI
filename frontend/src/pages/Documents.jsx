import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import FileDropzone from "../components/FileDropzone";
import { documentAPI } from "../api/client";

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadDocs = () => documentAPI.list().then((res) => setDocuments(res.data));

  useEffect(() => {
    loadDocs();
  }, []);

  const handleFile = async (file) => {
    setError("");
    setUploading(true);
    try {
      await documentAPI.upload(file);
      loadDocs();
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await documentAPI.delete(id);
    loadDocs();
  };

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-900">Documents</h1>
      <p className="text-slate-500 mt-1">
        Upload PDFs to index them for Retrieval-Augmented Generation (RAG). The AI chat will use these to
        ground its answers.
      </p>

      <div className="mt-6">
        <FileDropzone
          onFile={handleFile}
          uploading={uploading}
          label="Drag & drop a PDF here, or click to browse"
          accept={{ "application/pdf": [".pdf"] }}
        />
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="card mt-8">
        <h2 className="font-semibold text-slate-800 mb-3">Indexed documents</h2>
        {documents.length === 0 && <p className="text-sm text-slate-400">No documents uploaded yet.</p>}
        <ul className="divide-y divide-slate-100">
          {documents.map((d) => (
            <li key={d.id} className="py-3 flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-800">{d.filename}</p>
                <p className="text-xs text-slate-400">{d.num_chunks} chunks indexed in ChromaDB</p>
              </div>
              <button
                onClick={() => handleDelete(d.id)}
                className="text-xs px-2 py-1 text-red-500 hover:bg-red-50 rounded-lg"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Layout>
  );
}
