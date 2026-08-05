import { useEffect, useRef, useState } from "react";
import Plot from "react-plotly.js";
import ReactMarkdown from "react-markdown";
import {
  Bot, Check, ChevronDown, FileText, MessageSquarePlus, MoreHorizontal,
  Paperclip, Pencil, Plus, Send, Sparkles, Trash2, X,
} from "lucide-react";
import Layout from "../components/Layout";
import { chatAPI, datasetAPI } from "../api/client";

const AGENT_LABELS = {
  data_agent: "Data", rag_agent: "Documents", visualization_agent: "Chart",
  recommendation_agent: "Recommendations", report_agent: "Report",
};

const STARTERS = [
  "What are the key trends in this dataset?",
  "Show me the top categories",
  "What should I focus on next?",
];

export default function Chat() {
  const [datasets, setDatasets] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [datasetId, setDatasetId] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    const response = await chatAPI.conversations();
    setConversations(response.data);
    return response.data;
  };

  useEffect(() => {
    datasetAPI.list().then((response) => setDatasets(response.data));
    loadConversations().catch(() => setError("Unable to load your saved conversations."));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const selectConversation = async (conversation) => {
    setError("");
    setConversationId(conversation.id);
    setDatasetId(conversation.dataset_id || "");
    try {
      const response = await chatAPI.messages(conversation.id);
      setMessages(response.data);
    } catch (err) {
      setMessages([]);
      setError(err.response?.data?.detail || "Unable to load this conversation.");
    }
  };

  const startNewConversation = () => {
    setConversationId(null);
    setDatasetId("");
    setMessages([]);
    setInput("");
    setError("");
  };

  const persistNewConversation = async () => {
    const response = await chatAPI.createConversation({ dataset_id: datasetId || null });
    setConversationId(response.data.id);
    await loadConversations();
    return response.data.id;
  };

  const sendMessage = async (event) => {
    event?.preventDefault();
    const content = input.trim();
    if (!content || sending) return;

    setError("");
    setInput("");
    setSending(true);
    setMessages((current) => [...current, {
      id: `local-${Date.now()}`, role: "user", content, created_at: new Date().toISOString(),
    }]);

    try {
      const activeId = conversationId || await persistNewConversation();
      const response = await chatAPI.send({
        conversation_id: activeId,
        dataset_id: datasetId || null,
        message: content,
      });
      setConversationId(response.data.conversation_id);
      setMessages((current) => [...current, {
        ...response.data.reply,
        agents: response.data.agents_invoked,
      }]);
      await loadConversations();
    } catch (err) {
      setMessages((current) => [...current, {
        id: `error-${Date.now()}`, role: "assistant",
        content: err.response?.data?.detail || "I couldn't complete that request. Please try again.",
      }]);
    } finally {
      setSending(false);
    }
  };

  const renameConversation = async (conversation) => {
    const title = editingTitle.trim();
    if (!title) return;
    try {
      await chatAPI.renameConversation(conversation.id, title);
      await loadConversations();
      setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to rename the conversation.");
    }
  };

  const deleteConversation = async (conversation) => {
    if (!window.confirm(`Delete "${conversation.title}"?`)) return;
    try {
      await chatAPI.deleteConversation(conversation.id);
      if (conversation.id === conversationId) startNewConversation();
      await loadConversations();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete the conversation.");
    }
  };

  return (
    <Layout variant="dark">
      <div className="-mx-4 -my-6 flex min-h-[calc(100vh-40px)] md:-mx-8 md:-my-5">
        <aside className="hidden w-64 shrink-0 border-r border-white/10 bg-[#0a1431] p-4 lg:block">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Conversations</h2>
            <span className="text-[10px] text-slate-500">{conversations.length} saved</span>
          </div>
          <button onClick={startNewConversation} className="btn-primary mt-5 w-full py-2 text-xs"><Plus size={15} />New Chat</button>
          <p className="mt-5 text-[10px] font-medium uppercase tracking-wide text-slate-500">Saved chats</p>
          <div className="mt-2 space-y-1 overflow-y-auto">
            {conversations.length ? conversations.map((conversation) => (
              <div key={conversation.id} className={`group rounded-lg ${conversationId === conversation.id ? "bg-gradient-to-r from-[#3543a0] to-[#25216a]" : "hover:bg-white/5"}`}>
                {editingId === conversation.id ? (
                  <form onSubmit={(event) => { event.preventDefault(); renameConversation(conversation); }} className="flex items-center gap-1 p-1.5">
                    <input autoFocus value={editingTitle} onChange={(event) => setEditingTitle(event.target.value)} className="min-w-0 flex-1 rounded bg-white/10 px-2 py-1 text-xs text-white outline-none" />
                    <button className="text-emerald-300" title="Save title"><Check size={14} /></button>
                    <button type="button" className="text-slate-400" onClick={() => setEditingId(null)} title="Cancel rename"><X size={14} /></button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1 p-1.5">
                    <button onClick={() => selectConversation(conversation)} className="min-w-0 flex-1 px-1.5 py-1 text-left"><span className="block truncate text-xs font-medium text-slate-200">{conversation.title}</span><span className="mt-1 block text-[10px] text-slate-500">{conversation.dataset_id ? "Dataset chat" : "General chat"}</span></button>
                    <div className="hidden items-center gap-1 pr-1 group-hover:flex"><button className="text-slate-400 hover:text-white" title="Rename conversation" onClick={() => { setEditingId(conversation.id); setEditingTitle(conversation.title); }}><Pencil size={13} /></button><button className="text-slate-400 hover:text-rose-300" title="Delete conversation" onClick={() => deleteConversation(conversation)}><Trash2 size={13} /></button></div>
                  </div>
                )}
              </div>
            )) : <p className="px-2 py-3 text-xs text-slate-500">Start a chat to save it here.</p>}
          </div>
        </aside>
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex min-h-[72px] items-center justify-between border-b border-white/10 px-5 md:px-7">
            <div><h1 className="text-base font-bold text-white">{conversationId ? conversations.find((item) => item.id === conversationId)?.title || "AI Chat" : "New Chat"}</h1><p className="mt-0.5 text-[10px] text-slate-400">Multi-agent AI analyst</p></div>
            <div className="flex items-center gap-2"><select value={datasetId} disabled={Boolean(conversationId)} onChange={(event) => setDatasetId(event.target.value)} className="dark-input w-44 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"><option value="">All uploaded documents</option>{datasets.map((dataset) => <option key={dataset.id} value={dataset.id}>{dataset.filename}</option>)}</select>{conversationId && <span className="hidden text-[10px] text-slate-500 xl:inline">Dataset is fixed for this thread</span>}</div>
          </header>
          <div className="flex-1 overflow-y-auto px-4 py-5 md:px-8"><div className="mx-auto max-w-4xl space-y-5">
            {messages.length === 0 && <EmptyState onStarter={setInput} />}
            {messages.map((message) => <ChatBubble key={message.id} message={message} />)}
            {sending && <div className="flex items-center gap-2 text-xs text-slate-400"><Bot size={16} className="text-violet-300" />Analyzing your request...</div>}
            {error && <p className="rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}
            <div ref={bottomRef} />
          </div></div>
          <div className="border-t border-white/10 px-4 py-3 md:px-8"><div className="mx-auto max-w-4xl">
            <div className="mb-2 flex flex-wrap gap-2">{STARTERS.map((prompt) => <button key={prompt} onClick={() => setInput(prompt)} className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-300 hover:bg-white/10">{prompt}</button>)}</div>
            <form onSubmit={sendMessage} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121d3e] px-3 py-2"><button type="button" className="text-slate-400 hover:text-white" title="Attachments are managed on the Documents page"><Paperclip size={17} /></button><input value={input} onChange={(event) => setInput(event.target.value)} disabled={sending} className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" placeholder="Ask anything about your data..."/><button type="submit" disabled={sending || !input.trim()} className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#7453ff] to-[#9150ef] text-white disabled:opacity-50" title="Send message"><Send size={15} /></button></form>
          </div></div>
        </section>
      </div>
    </Layout>
  );
}

function EmptyState({ onStarter }) {
  return <div className="pt-24 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/20 text-violet-300"><Sparkles size={23} /></span><h2 className="mt-4 text-lg font-bold text-white">Ready to analyze</h2><p className="mt-1 text-sm text-slate-400">Start a new thread about a dataset or your indexed documents.</p><div className="mx-auto mt-5 flex max-w-lg flex-wrap justify-center gap-2">{STARTERS.map((prompt) => <button key={prompt} onClick={() => onStarter(prompt)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10">{prompt}</button>)}</div></div>;
}

function ChatBubble({ message }) {
  const isUser = message.role === "user";
  let chart = null;
  try { chart = message.chart_json ? JSON.parse(message.chart_json) : null; } catch { chart = null; }
  const agents = message.agents || message.agent_used?.split(",").filter(Boolean) || [];
  return <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
    {!isUser && <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-600"><Bot size={16} /></span>}
    <div className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${isUser ? "bg-gradient-to-r from-[#5e36ec] to-[#7238f6] text-white" : "border border-white/10 bg-[#111d3d] text-slate-200"}`}>
      {!isUser && agents.length > 0 && <div className="mb-2 flex flex-wrap gap-1">{agents.map((agent) => <span key={agent} className="rounded bg-violet-400/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-violet-200">{AGENT_LABELS[agent] || agent}</span>)}</div>}
      <div className="prose prose-invert prose-sm max-w-none text-inherit"><ReactMarkdown>{message.content}</ReactMarkdown></div>
      {chart && <div className="mt-3 overflow-hidden rounded-lg bg-white p-2"><Plot data={chart.data} layout={{ ...chart.layout, autosize: true, height: 280, paper_bgcolor: "#fff", plot_bgcolor: "#fff" }} config={{ displayModeBar: false, responsive: true }} style={{ width: "100%" }} /></div>}
    </div>
    {isUser && <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange-200 text-xs font-bold text-slate-800">U</span>}
  </div>;
}
