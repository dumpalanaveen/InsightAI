import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";

export default function FileDropzone({ onFile, accept, label, uploading }) {
  const [fileName, setFileName] = useState(null);

  const onDrop = useCallback(
    (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        setFileName(acceptedFiles[0].name);
        onFile(acceptedFiles[0]);
      }
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept, multiple: false });

  return (
    <div
      {...getRootProps()}
      className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
        isDragActive ? "border-brand-500 bg-brand-50" : "border-slate-300 hover:border-brand-400"
      }`}
    >
      <input {...getInputProps()} />
      <div className="text-3xl mb-2">📁</div>
      {uploading ? (
        <p className="text-brand-600 font-medium">Uploading & processing…</p>
      ) : fileName ? (
        <p className="text-slate-700 font-medium">{fileName}</p>
      ) : (
        <p className="text-slate-500">
          {label || "Drag & drop a file here, or click to browse"}
        </p>
      )}
    </div>
  );
}
