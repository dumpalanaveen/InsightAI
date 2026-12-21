import Layout from "../components/Layout";
import { useWorkspace } from "../components/useWorkspace";
import ChatBubble from "../components/ChatBubble";
import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { chatAPI } from "../api/client";
import { DatasetSelect } from "../components/WorkspaceParts";
export default function Chat() {
  const { busy, error, run, refresh, datasets, threads, selection, datasetId } =
    useWorkspace("threads datasets");

  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const documentName = params.get("document");
  const [question, setQuestion] = useState(
    location.state?.question ||
      (documentName ? "In " + documentName + ", " : ""),
  );
  const [messages, setMessages] = useState([]);
  const [conversation, setConversation] = useState(null);
  const bottom = useRef(null);
  const { user } = useAuth();
  const memoryKey = (id) => "insightai:" + user.id + ":" + (id || "general");
  function open(id) {
    setMessages([]);
    setConversation(null);
    if (id)
      run(async () => {
        const r = await chatAPI.messages(id);
        setConversation(id);
        setMessages(r.data);
      });
  }
  const initialized = useRef(false);
  useEffect(() => {
    if (busy || initialized.current) return;
    initialized.current = true;
    const thread = threads.find((t) => t.id === params.get("thread"));
    if (thread) selection.setDatasetId(thread.dataset_id || "");
    const saved = localStorage.getItem(memoryKey(datasetId));
    if (!params.has("new") && !documentName)
      open(thread?.id || threads.find((t) => t.id === saved)?.id);
  }, [busy]);
  const choose = {
    ...selection,
    setDatasetId: (id) => {
      if (busy) return;
      selection.setDatasetId(id);
      open(localStorage.getItem(memoryKey(id)));
    },
  };
  function send() {
    if (!question.trim() || busy) return;
    run(async () => {
      const message = question.trim();
      const { data } = await chatAPI.send({
        conversation_id: conversation,
        dataset_id: datasetId || null,
        message,
      });
      setConversation(data.conversation_id);
      localStorage.setItem(memoryKey(datasetId), data.conversation_id);
      setMessages((old) => [
        ...old,
        { role: "user", id: "local" + Date.now(), content: message },
        { ...data.reply, agents: data.agents_invoked },
      ]);
      setQuestion("");
      requestAnimationFrame(() =>
        bottom.current?.scrollIntoView({ block: "end" }),
      );
      await refresh("threads");
    });
  }

  return (
    <Layout busy={busy} error={error}>
      <main className="max-w-6xl mx-auto px-gutter-xl py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-brand-900">
              AI Analyst
            </h1>
            <p className="font-body text-body-md text-slate-600">
              Ask questions, create charts and explore your documents.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <DatasetSelect {...choose} general />
            <a href="/files?type=documents" className="text-body-md">
              {documentName || "Documents"}
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <section className="lg:col-span-8 flex flex-col gap-gutter-md">
            {!messages.length && !busy && (
              <div className="panel welcome">
                <h2>What would you like to know?</h2>
                <p>
                  Select a dataset or ask about an indexed document. Try one of
                  these questions to get started.
                </p>
                {[
                  "What are the main trends in my data?",
                  "Show me a chart of the top categories.",
                  "Summarize my latest document.",
                ].map((prompt) => (
                  <button key={prompt} onClick={() => setQuestion(prompt)}>
                    {prompt} <span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            )}
            {messages.map((message) => (
              <ChatBubble key={message.id} message={message} />
            ))}
            <div className="bg-white text-slate-900 rounded-lg p-gutter-sm surface flex items-center gap-gutter-sm">
              <input
                disabled={busy}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !e.nativeEvent.isComposing && send()
                }
                aria-label="Message AI Analyst"
                className="flex-1 border-0 bg-transparent text-slate-900 font-body text-body-md placeholder:text-slate-600 focus:ring-0"
                placeholder="Ask a question about your data…"
                type="text"
              />
              <button
                disabled={busy || !question.trim()}
                onClick={send}
                className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded bg-brand-500 text-white font-label text-label-lg hover:bg-brand-600 transition-colors duration-state-change"
                type="button"
              >
                <span>Send</span>
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[18px]"
                >
                  send
                </span>
              </button>
            </div>
            <div ref={bottom} />
          </section>

          <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
            <div className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-slate-900">
                Current session
              </h2>
              <p className="text-body-md">
                {messages.length} messages ·{" "}
                {datasets.find((d) => d.id === datasetId)?.filename ||
                  "General analysis"}
              </p>
            </div>
            <div className="bg-white text-slate-900 rounded-lg p-gutter-lg surface flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-slate-900">
                Recent conversations
              </h2>
              {!threads.length && (
                <p className="text-sm text-slate-500">
                  Your saved conversations will appear here.
                </p>
              )}
              {threads.map((t) => (
                <a
                  key={t.id}
                  className="block text-body-md p-2 rounded hover:bg-brand-50"
                  href={"/chat?thread=" + t.id}
                >
                  {t.title}
                </a>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </Layout>
  );
}
