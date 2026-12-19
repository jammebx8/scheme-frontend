"use client";

import { useState, useRef, useEffect } from "react";
import { Scheme, UserProfile, schemes as schemesApi } from "@/lib/api";
import SchemeMarkdown from "./SchemeMarkdown";
import { Send, Sparkles, Loader2, MessageCircleQuestion, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  scheme: Scheme;
  user?: UserProfile | null;
}

const SUGGESTIONS = [
  "Am I eligible for this scheme?",
  "Explain the benefits simply",
  "What documents do I need?",
  "How should I prepare to apply?",
];

export default function DishaExplainer({ scheme, user }: Props) {
  const firstName = user?.full_name?.split(" ")[0] || "there";
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Namaste ${firstName}! I'm **Disha**, your AI Scheme Explainer. I've read all details of **${scheme.scheme_name}** — ask me anything about eligibility, benefits, required documents, or next steps!`,
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, thinking]);

  const sendQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || thinking) return;

    const nextHistory: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextHistory);
    setInput("");
    setThinking(true);

    try {
      const res = await schemesApi.askDisha({
        slug: scheme.slug,
        scheme,
        userProfile: user,
        question: trimmed,
        history: nextHistory.slice(-8),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: res.answer }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Sorry, I had trouble reaching the server right now. Please try asking again in a moment!",
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        role: "assistant",
        content: `Namaste ${firstName}! I'm **Disha**. Ask me anything about **${scheme.scheme_name}** — eligibility, benefits, documents, or step-by-step guidance.`,
      },
    ]);
  };

  return (
    <section className="rounded-2xl border border-secondary/25 bg-surface-container-lowest shadow-card overflow-hidden mb-5">
      {/* Header matching dashboard navy-to-emerald gradient */}
      <div className="bg-gradient-to-r from-slate-950 via-[#001428] to-emerald-950 px-5 py-4 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/girlinchair.png"
              alt="Disha — AI Scheme Explainer"
              className="w-12 h-12 rounded-full object-cover border-2 border-emerald-400/70 shadow-md"
            />
            <span
              className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#001428]"
              title="Disha is online"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-base text-white truncate">
                Disha
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-semibold">
                <Sparkles size={10} /> AI Scheme Explainer
              </span>
            </div>
            <p className="text-xs text-white/65 truncate mt-0.5">
              Full context loaded for {scheme.scheme_name}
            </p>
          </div>
        </div>

        <button
          onClick={resetChat}
          type="button"
          title="Reset conversation"
          className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/80 hover:text-white transition shrink-0"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* Chat messages */}
      <div className="p-4 sm:p-5 bg-surface-container-low/40 max-h-[380px] overflow-y-auto space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={cn(
              "flex items-start gap-3",
              msg.role === "user" ? "flex-row-reverse" : "flex-row"
            )}
          >
            {msg.role === "assistant" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/girlinchair.png"
                alt="Disha"
                className="w-8 h-8 rounded-full object-cover border border-secondary/30 shrink-0 mt-0.5"
              />
            )}
            <div
              className={cn(
                "rounded-2xl px-4 py-3 max-w-[85%] text-[13px]",
                msg.role === "user"
                  ? "bg-primary text-white rounded-tr-sm shadow-sm"
                  : "bg-white border border-outline-variant/40 text-on-surface rounded-tl-sm shadow-sm"
              )}
            >
              {msg.role === "user" ? (
                <p className="leading-relaxed">{msg.content}</p>
              ) : (
                <SchemeMarkdown text={msg.content} className="text-[13px]" />
              )}
            </div>
          </div>
        ))}

        {thinking && (
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/girlinchair.png"
              alt="Disha"
              className="w-8 h-8 rounded-full object-cover border border-secondary/30 shrink-0"
            />
            <div className="bg-white border border-outline-variant/40 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center gap-2 text-xs text-on-surface-variant">
              <Loader2 size={14} className="animate-spin text-secondary" />
              Disha is reading the scheme guidelines…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompt pills */}
      <div className="px-4 sm:px-5 py-2.5 bg-white border-t border-surface-container flex items-center gap-2 overflow-x-auto scrollbar-hide">
        <MessageCircleQuestion size={14} className="text-secondary shrink-0" />
        {SUGGESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={thinking}
            onClick={() => sendQuestion(q)}
            className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-secondary/10 text-on-surface hover:text-secondary border border-outline-variant/40 hover:border-secondary/40 transition disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="p-3 sm:p-4 bg-white border-t border-surface-container flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Disha anything about this scheme…"
          className="form-input flex-1 py-2.5"
          disabled={thinking}
        />
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="btn-secondary px-4 py-2.5 text-sm shrink-0"
        >
          <Send size={15} />
          <span className="hidden sm:inline">Ask Disha</span>
        </button>
      </form>
    </section>
  );
}
