import Plot from "./Plot";
import ReactMarkdown from "react-markdown";
const AGENT_LABELS = {
  data_agent: "Data Agent",
  rag_agent: "RAG Agent",
  visualization_agent: "Visualization Agent",
  recommendation_agent: "Recommendation Agent",
  report_agent: "Report Agent",
};

export default function ChatBubble({ message }) {
  const isUser = message.role === "user";
  let chart = null;
  if (message.chart_json) {
    try {
      chart = JSON.parse(message.chart_json);
    } catch {
      chart = null;
    }
  }

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] ${isUser ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-800"} rounded-2xl px-4 py-3`}
      >
        {!isUser && message.agents?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {message.agents.map((a) => (
              <span
                key={a}
                className="text-[10px] uppercase tracking-wide bg-brand-100 text-brand-700 px-2 py-0.5 rounded"
              >
                {AGENT_LABELS[a] || a}
              </span>
            ))}
          </div>
        )}
        <div className="prose prose-sm max-w-none">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>
        {chart && (
          <div className="mt-3 bg-white rounded-xl p-2">
            <Plot
              data={chart.data}
              layout={{
                ...chart.layout,
                autosize: true,
                width: undefined,
                height: 320,
              }}
              config={{ displayModeBar: false, responsive: true }}
              style={{ width: "100%" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

