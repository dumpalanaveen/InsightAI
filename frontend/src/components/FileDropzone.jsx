import { useCallback, useState } from "react";
import { FileUp } from "lucide-react";
import { useDropzone } from "react-dropzone";

export default function FileDropzone({ onFile, accept, label, uploading }) {
  const [fileName, setFileName] = useState(null);
  const onDrop = useCallback((files) => { if (files[0]) { setFileName(files[0].name); onFile(files[0]); } }, [onFile]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept, multiple: false });
  return <div {...getRootProps()} className={`rounded-xl border-2 border-dashed px-5 py-8 text-center transition ${isDragActive ? "border-violet-500 bg-violet-50" : "border-[#dce1f1] bg-white hover:border-violet-400 hover:bg-violet-50/30"}`}>
    <input {...getInputProps()} /><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-violet-100 text-violet-600"><FileUp size={21} /></span>
    <p className="mt-3 text-sm font-semibold text-slate-700">{uploading ? "Uploading and processing..." : fileName || label || "Drop a file here or browse"}</p>
    {!uploading && <p className="mt-1 text-xs text-slate-400">Maximum file size: 25 MB</p>}
  </div>;
}
