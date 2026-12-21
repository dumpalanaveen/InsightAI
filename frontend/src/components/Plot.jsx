import { lazy, Suspense } from "react";

// The CommonJS package may expose a nested default through Vite's dev optimizer.
const Plotly = lazy(async () => {
  const module = await import("react-plotly.js");
  return { default: module.default.default ?? module.default };
});

export default function Plot(props) {
  return (
    <Suspense fallback={<p role="status">Loading chart…</p>}>
      <Plotly {...props} />
    </Suspense>
  );
}
