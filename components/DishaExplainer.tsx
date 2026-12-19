"use client";

import { useState, useRef, useEffect } from "react";
import { Scheme, UserProfile, schemes as schemesApi } from "@/lib/api";
import SchemeMarkdown from "./SchemeMarkdown";
import { Send, Sparkles, Loader2, MessageCircleQuestion, RotateCcw, X } from "lucide-react";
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
  const [open, setOpen] = useState(false);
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
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, thinking, open]);

  // Reset ephemeral chat context when navigating to a different scheme
  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: `Namaste ${firstName}! I'm **Disha**, your AI Scheme Explainer. I've read all details of **${scheme.scheme_name}** — ask me anything about eligibility, benefits, required documents, or next steps!`,
      },
    ]);
  }, [scheme.slug, scheme.scheme_name, firstName]);

  const sendQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || thinking) return;

    const priorHistory = messages.slice(-16);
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
        history: priorHistory,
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
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 print:hidden">
      {/* Collapsed floating launcher pill */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Disha AI Scheme Explainer"
          className="group flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-gradient-to-r from-slate-950 via-[#001428] to-emerald-950 text-white shadow-2xl border border-emerald-400/30 hover:scale-[1.03] active:scale-[0.98] transition-all"
        >
          <div className="relative shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/girlinchair.png"
              alt="Disha — AI Scheme Explainer"
              className="w-11 h-11 rounded-full object-cover border-2 border-emerald-400/80"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#001428]" />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm text-white leading-none">
                Ask Disha
              </span>
              <Sparkles size={12} className="text-emerald-300" />
            </div>
            <p className="text-[11px] text-white/70 mt-0.5 leading-none">
              AI Scheme Explainer
            </p>
          </div>
        </button>
      )}

      {/* Expanded side pop-up drawer */}
      {open && (
        <section
          aria-label="Disha AI Scheme Explainer"
          className="w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[78vh] rounded-2xl border border-outline-variant/50 bg-surface-container-lowest shadow-2xl flex flex-col overflow-hidden animate-slide-up"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-950 via-[#001428] to-emerald-950 px-4 py-3.5 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/girlinchair.png"
                  alt="Disha — AI Scheme Explainer"
                  className="w-10 h-10 rounded-full object-cover border-2 border-emerald-400/70"
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#001428]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display font-bold text-sm text-white truncate">
                    Disha
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-semibold">
                    <Sparkles size={9} /> AI Explainer
                  </span>
                </div>
                <p className="text-[11px] text-white/65 truncate mt-0.5">
                  {scheme.scheme_name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={resetChat}
                type="button"
                title="Reset conversation"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition"
              >
                <RotateCcw size={14} />
              </button>
              <button
                onClick={() => setOpen(false)}
                type="button"
                title="Close Disha"
                aria-label="Close Disha"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Chat messages */}
          <div className="flex-1 p-4 bg-surface-container-low/40 overflow-y-auto space-y-3.5">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-start gap-2.5",
                  msg.role === "user" ? "flex-row-reverse" : "flex-row"
                )}
              >
                {msg.role === "assistant" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src="/girlinchair.png"
                    alt="Disha"
                    className="w-7 h-7 rounded-full object-cover border border-secondary/30 shrink-0 mt-0.5"
                  />
                )}
                <div
                  className={cn(
                    "rounded-2xl px-3.5 py-2.5 max-w-[85%] text-[12.5px]",
                    msg.role === "user"
                      ? "bg-primary text-white rounded-tr-sm shadow-sm"
                      : "bg-white border border-outline-variant/40 text-on-surface rounded-tl-sm shadow-sm"
                  )}
                >
                  {msg.role === "user" ? (
                    <p className="leading-relaxed">{msg.content}</p>
                  ) : (
                    <SchemeMarkdown text={msg.content} className="text-[12.5px]" />
                  )}
                </div>
              </div>
            ))}

            {thinking && (
              <div className="flex items-start gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/girlinchair.png"
                  alt="Disha"
                  className="w-7 h-7 rounded-full object-cover border border-secondary/30 shrink-0"
                />
                <div className="bg-white border border-outline-variant/40 rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-sm flex items-center gap-2 text-xs text-on-surface-variant">
                  <Loader2 size={13} className="animate-spin text-secondary" />
                  Disha is reading the scheme guidelines…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompt pills */}
          <div className="px-3.5 py-2 bg-white border-t border-surface-container flex items-center gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
            <MessageCircleQuestion size={13} className="text-secondary shrink-0" />
            {SUGGESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={thinking}
                onClick={() => sendQuestion(q)}
                className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-secondary/10 text-on-surface hover:text-secondary border border-outline-variant/40 hover:border-secondary/40 transition disabled:opacity-50"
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
            className="p-3 bg-white border-t border-surface-container flex items-center gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Disha about this scheme…"
              className="form-input flex-1 py-2 text-xs"
              disabled={thinking}
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              className="btn-secondary px-3.5 py-2 text-xs shrink-0"
              aria-label="Send question to Disha"
            >
              <Send size={14} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
