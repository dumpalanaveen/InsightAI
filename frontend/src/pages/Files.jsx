import { useRef, useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import { Icon } from "../components/Brand";
import { Preview, date } from "../components/WorkspaceParts";
import { useWorkspace } from "../components/useWorkspace";
import { datasetAPI, documentAPI } from "../api/client";

const filters = { all: "All files", datasets: "Datasets", documents: "PDFs" };
const services = { datasets: datasetAPI, documents: documentAPI };

function DatasetPreview({ id }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    datasetAPI
      .preview(id)
      .then(({ data }) => {
        if (active) setPreview(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (error)
    return (
      <p role="alert">Could not load the preview. Close it and try again.</p>
    );
  return preview ? (
    <Preview data={preview} />
  ) : (
    <p role="status">Loading preview…</p>
  );
}

export default function Files() {
  const { datasets, documents, search, setSearch, busy, error, run, refresh } =
    useWorkspace("datasets documents");
  const [params, setParams] = useSearchParams();
  const type = params.get("type");
  const filter = Object.hasOwn(filters, type) ? type : "all";
  const [previewId, setPreviewId] = useState("");
  const picker = useRef(null);
  const all = [
    ...datasets.map((d) => ({ ...d, kind: "datasets" })),
    ...documents.map((d) => ({ ...d, kind: "documents" })),
  ].sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));
  const visible = all.filter(
    (f) =>
      (filter === "all" || filter === f.kind) &&
      f.filename.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const counts = {
    all: all.length,
    datasets: datasets.length,
    documents: documents.length,
  };
  function upload(files) {
    if (!files.length) return;
    const file = files[0],
      multiple = files.length > 1;
    run(async () => {
      if (multiple) throw Error("Upload one file at a time.");
      const ext = file.name.split(".").pop().toLowerCase();
      if (!["pdf", "csv", "xlsx", "xls"].includes(ext))
        throw Error("Choose a CSV, Excel or PDF file.");
      const kind = ext === "pdf" ? "documents" : "datasets";
      const { data } = await services[kind].upload(file);
      setSearch("");
      setPreviewId(kind === "datasets" ? data.id : "");
      if (filter !== "all" && filter !== kind) setParams({ type: kind });
      await refresh(kind);
    });
  }
  function remove(file) {
    if (!confirm("Delete " + file.filename + "?")) return;
    run(async () => {
      await services[file.kind].delete(file.id);
      await refresh(file.kind);
    });
  }
  return (
    <Layout busy={busy} error={error}>
      <main
        className="flex flex-col"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
      >
        <div className="library-heading">
          <div>
            <h1>Files</h1>
            <p>Manage datasets and PDF documents in one place.</p>
          </div>
          <input
            aria-label="Search files"
            type="search"
            placeholder="Search files…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <section className="panel upload-row">
          <div>
            <Icon name="upload_file" />
            <div>
              <h2>Upload a file</h2>
              <p>
                Drop a CSV, Excel workbook or PDF here. Upload one file at a
                time.
              </p>
            </div>
          </div>
          <input
            hidden
            type="file"
            accept=".pdf,.csv,.xlsx,.xls"
            ref={picker}
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
          <button
            className="action"
            disabled={busy}
            onClick={() => picker.current.click()}
          >
            <Icon name="upload" />
            Choose file
          </button>
        </section>
        <section className="surface library">
          <nav aria-label="File type">
            {Object.entries(filters).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={key === filter}
                onClick={() => setParams(key === "all" ? {} : { type: key })}
              >
                {label} <span>{counts[key]}</span>
              </button>
            ))}
          </nav>
          {!visible.length ? (
            <p className="p-6">
              {busy
                ? "Loading files…"
                : search
                  ? "No files match your search."
                  : "No files here yet. Choose a file to get started."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>File name</th>
                    <th>Contents</th>
                    <th>Uploaded</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((file) => {
                    const pdf = file.kind === "documents";
                    const query = pdf
                      ? "document=" + encodeURIComponent(file.filename)
                      : "dataset=" + encodeURIComponent(file.id);
                    const expanded = !pdf && file.id === previewId;
                    return (
                      <tr key={file.kind + file.id}>
                        <td>
                          <Icon name={pdf ? "picture_as_pdf" : "table_chart"} />
                          {file.filename}
                        </td>
                        <td>
                          {pdf
                            ? file.num_chunks.toLocaleString() +
                              " indexed passages"
                            : file.rows.toLocaleString() +
                              " rows · " +
                              file.columns +
                              " columns"}
                        </td>
                        <td>{date(file.uploaded_at)}</td>
                        <td>
                          <div className="row-tools">
                            {!pdf && (
                              <button
                                aria-expanded={expanded}
                                onClick={() =>
                                  setPreviewId(expanded ? "" : file.id)
                                }
                              >
                                {expanded ? "Close preview" : "Preview"}
                              </button>
                            )}
                            <Link to={"/chat?" + query}>Ask analyst</Link>
                            {!pdf && (
                              <Link to={"/analytics?" + query}>Profile</Link>
                            )}
                            <button
                              disabled={busy}
                              onClick={() => remove(file)}
                              aria-label={"Delete " + file.filename}
                            >
                              <Icon name="delete" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {visible.some((f) => f.kind === "datasets" && f.id === previewId) && (
          <DatasetPreview key={previewId} id={previewId} />
        )}
      </main>
    </Layout>
  );
}
