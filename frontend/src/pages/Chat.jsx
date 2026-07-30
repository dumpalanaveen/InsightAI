import { useEffect, useRef, useState } from "react";
import Plot from "react-plotly.js";
import ReactMarkdown from "react-markdown";
import Layout from "../components/Layout";
import { chatAPI, datasetAPI } from "../api/client";

const AGENT_LABELS = {
  data_agent: "Data Agent",
  rag_agent: "RAG Agent",
  visualization_agent: "Visualization Agent",
  recommendation_agent: "Recommendation Agent",
  report_agent: "Report Agent",
};

export default function Chat() {
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState("");
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    datasetAPI.list().then((res) => setDatasets(res.data));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const userMsg = { id: `local-${Date.now()}`, role: "user", content: input, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await chatAPI.send({
        conversation_id: conversationId,
        dataset_id: datasetId || null,
        message: userMsg.content,
      });
      setConversationId(res.data.conversation_id);
      setMessages((prev) => [...prev, { ...res.data.reply, agents: res.data.agents_invoked }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content: err.response?.data?.detail || "Something went wrong. Please try again.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Chat</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Ask questions about your data or documents — a multi-agent system will route your question.
          </p>
        </div>
        <select
          value={datasetId}
          onChange={(e) => setDatasetId(e.target.value)}
          className="input-field w-64"
        >
          <option value="">No dataset context</option>
          {datasets.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename}
            </option>
          ))}
        </select>
      </div>

      <div className="card flex flex-col h-[65vh]">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 text-sm mt-20">
              Try: "What are the key trends in this dataset?" or "Summarize the uploaded PDF."
            </div>
          )}
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} />
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="flex gap-2 pt-4 border-t border-slate-100 mt-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI data analyst..."
            className="input-field flex-1"
            disabled={sending}
          />
          <button type="submit" disabled={sending} className="btn-primary">
            {sending ? "Thinking..." : "Send"}
          </button>
        </form>
      </div>
    </Layout>
  );
}

function ChatBubble({ message }) {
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
      <div className={`max-w-[80%] ${isUser ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-800"} rounded-2xl px-4 py-3`}>
        {!isUser && message.agents?.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {message.agents.map((a) => (
              <span key={a} className="text-[10px] uppercase tracking-wide bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full">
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
              layout={{ ...chart.layout, autosize: true, width: undefined, height: 320 }}
              config={{ displayModeBar: false, responsive: true }}
              style={{ width: "100%" }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
