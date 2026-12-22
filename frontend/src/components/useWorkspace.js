import { useEffect, useState } from "react";
import { datasetAPI, documentAPI, reportAPI, chatAPI } from "../api/client";

const apis = {
  datasets: datasetAPI,
  documents: documentAPI,
  reports: reportAPI,
  threads: { list: chatAPI.conversations },
};
export function useWorkspace(keys, { autoSelectDataset = true } = {}) {
  const [lists, setLists] = useState({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [id, select] = useState("");
  const [datasetId, setDatasetId] = useState(
    new URLSearchParams(location.search).get("dataset") || "",
  );
  const { datasets = [], documents = [], reports = [], threads = [] } = lists;
  const primary = keys.split(" ")[0];
  const filtered = (lists[primary] || []).filter((d) =>
    (d.filename || d.title).toLowerCase().includes(search.toLowerCase()),
  );
  const selected = filtered.find((d) => d.id === id) || filtered[0];
  const chunks = documents.reduce((sum, d) => sum + d.num_chunks, 0);
  const selection = { datasets, datasetId, setDatasetId };
  function fail(err) {
    setError(
      String(err.response?.data?.detail || err.message || "Please try again."),
    );
  }
  async function run(fn) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }
  async function refresh(key) {
    const { data } = await apis[key].list();
    setLists((old) => ({ ...old, [key]: data }));
  }
  useEffect(() => {
    let current = true;
    Promise.all(
      keys.split(" ").map(async (key) => [key, (await apis[key].list()).data]),
    )
      .then((entries) => {
        if (!current) return;
        const data = Object.fromEntries(entries);
        setLists(data);
        if (data.datasets && !data.datasets.some((d) => d.id === datasetId))
          setDatasetId(
            autoSelectDataset && primary !== "threads" ? data.datasets[0]?.id || "" : "",
          );
      })
      .catch(fail)
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [keys, autoSelectDataset]);
  function remove(item) {
    if (confirm("Delete " + (item.title || item.filename) + "?"))
      run(async () => {
        await apis[primary].delete(item.id);
        await refresh(primary);
      });
  }
  return {
    busy,
    error,
    run,
    fail,
    refresh,
    search,
    setSearch,
    selected,
    select,
    filtered,
    remove,
    datasets,
    documents,
    reports,
    threads,
    chunks,
    selection,
    datasetId,
  };
}
