import { NextRequest, NextResponse } from "next/server";

interface SchemeContext {
  scheme_name?: string;
  level?: string;
  scheme_category?: string;
  details?: string;
  benefits?: string;
  eligibility?: string;
  documents?: string;
  summary?: string;
  benefits_simple?: string;
  eligibility_simple?: string;
  documents_simple?: string;
  tags?: string[];
  eligible?: boolean;
  eligibility_reason?: string;
}

interface UserProfileContext {
  full_name?: string;
  state?: string;
  district?: string;
  gender?: string;
  annual_income?: number;
  caste_category?: string;
  occupation?: string;
  is_student?: boolean;
  is_farmer?: boolean;
  disability_status?: boolean;
  date_of_birth?: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

type Topic = "eligibility" | "documents" | "benefits" | "howto" | "overview";

function splitPoints(text?: string): string[] {
  if (!text) return [];
  return text
    .replace(/\s*[-–:]\s+(?=\((?:[ivxlcdm]+|[a-z]|1|2)\)\s+)/gi, ":\n")
    .replace(/\s+(?=\((?:[ivxlcdm]+|[a-z])\)\s+)/gi, "\n")
    .replace(/(?<=[.!?;:\-])\s+(?=\d{1,2}[.)]\s+[A-Za-z])/g, "\n")
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean);
}

function detectTopic(text: string): Topic | null {
  const q = text.toLowerCase();
  if (/\b(eligib|qualify|can i|am i|criteria|age limit|income limit|who can)\b/.test(q)) return "eligibility";
  if (/\b(document|paper|certificate|proof|id card|aadhaar|pan)\b/.test(q)) return "documents";
  if (/\b(benefit|amount|money|get|fellowship|honorarium|grant|loan|subsidy|pension|scholarship|allowance)\b/.test(q)) return "benefits";
  if (/\b(how|apply|step|process|prepare|where to|office|csc)\b/.test(q)) return "howto";
  return null;
}

const STOP_WORDS = new Set([
  "what", "about", "this", "that", "scheme", "the", "for", "and", "with", "from",
  "are", "you", "can", "tell", "more", "explain", "please", "mean", "does", "have",
  "how", "when", "where", "who", "which", "will", "there", "their", "they", "into",
  "its", "also", "just", "only", "like", "give", "some", "details", "say", "said",
  "earlier", "previous", "last", "asked", "did", "simpler", "simple", "short",
]);

function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function findMatchingLines(scheme: SchemeContext, keywords: string[]): { section: string; line: string }[] {
  if (!keywords.length) return [];
  const sections: { label: string; text?: string }[] = [
    { label: "Details", text: scheme.details || scheme.summary },
    { label: "Benefits", text: scheme.benefits || scheme.benefits_simple },
    { label: "Eligibility", text: scheme.eligibility || scheme.eligibility_simple },
    { label: "Documents", text: scheme.documents || scheme.documents_simple },
  ];

  const scored: { section: string; line: string; hits: number }[] = [];
  const seen = new Set<string>();

  for (const sec of sections) {
    if (!sec.text) continue;
    const chunks = splitPoints(sec.text).flatMap((p) =>
      p.length > 220 ? p.split(/(?<=\.)\s+/).map((s) => s.trim()).filter(Boolean) : [p]
    );
    for (const chunk of chunks) {
      const lower = chunk.toLowerCase();
      let hits = 0;
      for (const kw of keywords) {
        if (lower.includes(kw)) hits++;
      }
      if (hits > 0 && !seen.has(chunk)) {
        seen.add(chunk);
        scored.push({ section: sec.label, line: chunk, hits });
      }
    }
  }

  return scored
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 6)
    .map(({ section, line }) => ({ section, line }));
}

function buildFallbackAnswer(
  question: string,
  scheme: SchemeContext,
  user?: UserProfileContext | null,
  history: ChatMsg[] = []
): string {
  const q = question.toLowerCase().trim();
  const name = scheme.scheme_name || "this scheme";

  const prevUserMsgs = history.filter((m) => m.role === "user");
  const prevAssistantMsgs = history.filter((m) => m.role === "assistant");
  const lastUserMsg = prevUserMsgs[prevUserMsgs.length - 1]?.content || "";
  const lastAssistantMsg = prevAssistantMsgs[prevAssistantMsgs.length - 1]?.content || "";

  // 1. User asks about the conversation history itself ("what did I ask earlier?", "summarize our chat")
  if (
    /\b(what did i|earlier|previous question|last question|last message|before this|we talked|our chat|recap)\b/.test(q)
  ) {
    if (prevUserMsgs.length === 0) {
      return `This is the start of our conversation about **${name}**! You haven't asked any earlier questions yet — feel free to ask me about eligibility, benefits, or documents.`;
    }
    const recent = prevUserMsgs.slice(-5).map((m, i) => `• **Question ${i + 1}:** "${m.content}"`);
    return [
      `Earlier in this chat about **${name}**, you asked:`,
      ...recent,
      "",
      "Would you like me to clarify or expand on any of those points?",
    ].join("\n");
  }

  // 2. Check if user is asking for simpler/shorter explanation or elaboration of the previous turn
  const isFollowUpSimplify = /\b(simpler|simple|plain|short|shorter|brief|tldr|summarize that|meaning|what does that mean)\b/.test(q);
  const isFollowUpElaborate = /\b(more|elaborate|detail|explain more|tell me more|expand|anything else|else|continue|go on)\b/.test(q);
  const isFollowUpReference =
    /^(and |what about |how about |for |why |so |is it |does it |can i )/.test(q) ||
    /\b(that|it|this|those|them|above|same|point \d|first|second|third)\b/.test(q);

  // Determine active topic (current question -> fallback to previous user/assistant topic!)
  let topic = detectTopic(question);
  if (!topic && (isFollowUpSimplify || isFollowUpElaborate || isFollowUpReference)) {
    topic = detectTopic(lastUserMsg) || detectTopic(lastAssistantMsg);
  }

  // Handle "point 1 / point 2 / first / second" referencing Disha's previous bulleted message
  const pointRef = q.match(/\b(?:point|number|#)\s*(\d)\b|\b(first|second|third|fourth)\b/);
  if (pointRef && lastAssistantMsg) {
    const wordToNum: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4 };
    const idx = pointRef[1] ? parseInt(pointRef[1], 10) : wordToNum[pointRef[2]] || 1;
    const prevBullets = lastAssistantMsg
      .split("\n")
      .filter((l) => l.trim().startsWith("•"))
      .map((l) => l.replace(/^•\s*/, "").trim());
    if (prevBullets[idx - 1]) {
      const targetLine = prevBullets[idx - 1];
      const extraMatches = findMatchingLines(scheme, extractKeywords(targetLine));
      return [
        `Regarding **point ${idx}** from my previous answer (*"${targetLine}"*):`,
        "",
        ...(extraMatches.length
          ? extraMatches.map((m) => `• **${m.section}:** ${m.line}`)
          : [`• ${targetLine}`]),
        "",
        "Let me know if you have another question on this!",
      ].join("\n");
    }
  }

  // 3. Check specific keyword matches across full scheme text (combining current + prior keywords on follow-ups)
  const currentKws = extractKeywords(question);
  const combinedKws =
    isFollowUpReference && lastUserMsg
      ? Array.from(new Set([...currentKws, ...extractKeywords(lastUserMsg)]))
      : currentKws;

  // If user asked a specific factual question (e.g., "what about travel?", "age limit?", "SC/ST?")
  if (currentKws.length > 0 && !isFollowUpSimplify) {
    const hits = findMatchingLines(scheme, combinedKws);
    if (hits.length > 0 && (!topic || isFollowUpReference || currentKws.some((k) => !["eligib", "document", "benefit", "apply"].some((t) => k.startsWith(t))))) {
      const contextPrefix =
        isFollowUpReference && lastUserMsg
          ? `Following up on your previous question (*"${lastUserMsg}"*), here is what **${name}** says about **${currentKws.join(", ")}**:\n`
          : `Here is what **${name}** specifies regarding **${currentKws.join(", ")}**:\n`;
      return (
        contextPrefix +
        hits.map((h) => `• **${h.section}:** ${h.line}`).join("\n")
      );
    }
  }

  // 4. Topic-based structured answers (preserving awareness of prior chat if follow-up)
  const followUpNote =
    (isFollowUpSimplify || isFollowUpElaborate) && lastUserMsg
      ? `*Following up on "${lastUserMsg}":*\n\n`
      : "";

  if (topic === "eligibility") {
    const rawSource = isFollowUpElaborate
      ? scheme.eligibility || scheme.eligibility_simple
      : scheme.eligibility_simple || scheme.eligibility;
    const pts = splitPoints(rawSource);
    const lines: string[] = [];
    if (scheme.eligibility_reason && !/check failed/i.test(scheme.eligibility_reason)) {
      lines.push(`**Profile Assessment for ${user?.full_name?.split(" ")[0] || "you"}:** ${scheme.eligibility_reason}`);
    } else if (user?.state) {
      lines.push(`Here is how **${name}** applies to your profile (${[user.district, user.state].filter(Boolean).join(", ")}):`);
    } else {
      lines.push(`Here are the key eligibility requirements for **${name}**:`);
    }
    const count = isFollowUpSimplify ? 4 : 10;
    if (pts.length) {
      lines.push(...pts.slice(0, count).map((p) => `• ${p}`));
    } else if (scheme.eligibility) {
      lines.push(scheme.eligibility);
    }
    return followUpNote + lines.join("\n");
  }

  if (topic === "documents") {
    const pts = splitPoints(
      isFollowUpElaborate ? scheme.documents || scheme.documents_simple : scheme.documents_simple || scheme.documents
    );
    if (!pts.length) {
      return `${followUpNote}**Documents for ${name}:**\nNo specific documents are listed in the official summary. Typically, carry your **Aadhaar Card**, **Residence/Domicile proof**, **Income/Caste certificate (if applicable)**, and **Bank Passbook** when inquiring at your local CSC or department office.`;
    }
    return `${followUpNote}**Documents required for ${name}:**\n` + pts.map((p) => `• ${p}`).join("\n");
  }

  if (topic === "benefits") {
    const rawSource = isFollowUpElaborate
      ? scheme.benefits || scheme.benefits_simple
      : scheme.benefits_simple || scheme.benefits;
    const pts = splitPoints(rawSource);
    const intro = `${followUpNote}**Benefits under ${name}:**\n`;
    if (pts.length) {
      return intro + pts.slice(0, isFollowUpSimplify ? 4 : 10).map((p) => `• ${p}`).join("\n");
    }
    return intro + (scheme.benefits || "Please check the official scheme overview above.");
  }

  if (topic === "howto") {
    const docs = splitPoints(scheme.documents_simple || scheme.documents).slice(0, 5);
    const parts = [
      `${followUpNote}**How to prepare for ${name}:**`,
      `• **Verify eligibility:** Check if you meet the criteria under ${scheme.level || "Government"} guidelines.`,
      docs.length
        ? `• **Gather documents:** Keep ready ${docs.join(", ")}.`
        : `• **Gather documents:** Keep your Aadhaar Card, bank details, and identity/residence proof ready.`,
      `• **Bookmark & Track:** Save this scheme in your **Bookmarks** tab to track your readiness.`,
      `• **Visit CSC / Department Office:** Take your documents to your nearest Common Service Centre (CSC) or relevant ${scheme.level || "state/central"} office for assistance.`,
    ];
    return parts.join("\n");
  }

  // 5. General / conversational fallback that still acknowledges previous turn if present
  const summaryText = scheme.summary || scheme.details || "";
  const benefitPts = splitPoints(scheme.benefits_simple || scheme.benefits).slice(0, 4);
  const eligPts = splitPoints(scheme.eligibility_simple || scheme.eligibility).slice(0, 3);

  const responseParts: string[] = [];
  if (lastUserMsg) {
    responseParts.push(
      `Keeping our discussion on **${name}** in mind (after your question *"${lastUserMsg}"*):`
    );
  } else {
    responseParts.push(
      `Hi! I'm **Disha**. Here is a clear breakdown of **${name}** (${scheme.level} · ${scheme.scheme_category}):`
    );
  }
  responseParts.push("", `**Overview:** ${summaryText}`);
  if (benefitPts.length) {
    responseParts.push("", "**Key Benefits:**", ...benefitPts.map((b) => `• ${b}`));
  }
  if (eligPts.length) {
    responseParts.push("", "**Who Can Benefit:**", ...eligPts.map((e) => `• ${e}`));
  }
  responseParts.push(
    "",
    "Ask me a specific question about **eligibility**, **benefits**, **documents**, or any detail in this scheme!"
  );
  return responseParts.join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { slug, scheme, userProfile, question, history = [], token } = body as {
      slug: string;
      scheme: SchemeContext;
      userProfile?: UserProfileContext | null;
      question: string;
      history?: ChatMsg[];
      token?: string | null;
    };

    if (!question || !scheme) {
      return NextResponse.json({ error: "Missing question or scheme context" }, { status: 400 });
    }

    // Avoid duplicating the current user question if caller included it at the tail
    const cleanHistory = history.filter(
      (m, idx) =>
        (m.role === "user" || m.role === "assistant") &&
        !(idx === history.length - 1 && m.role === "user" && m.content.trim() === question.trim())
    );

    // 1. Try FastAPI backend Disha endpoint if deployed and token is provided
    const apiBase = process.env.NEXT_PUBLIC_API_URL;
    if (apiBase && slug && token) {
      try {
        const backendRes = await fetch(`${apiBase}/api/v1/schemes/${encodeURIComponent(slug)}/ask`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ question, history: cleanHistory.slice(-16) }),
          signal: AbortSignal.timeout(12000),
        });
        if (backendRes.ok) {
          const data = await backendRes.json();
          if (data?.answer) {
            return NextResponse.json({ answer: data.answer, source: "backend-llm" });
          }
        }
      } catch {
        // Fall through to direct Groq or context synthesizer
      }
    }

    // 2. Try Groq directly if GROQ_API_KEY is available in frontend env
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      try {
        const systemPrompt = [
          "You are Disha, a warm, knowledgeable AI Scheme Explainer for Scheme Sarthi (India).",
          "Maintain full awareness of the ongoing conversation with the user, including their previous questions and your previous replies.",
          "Explain schemes in clear, friendly, practical language so any Indian citizen can understand.",
          "Answer strictly from the provided scheme context and citizen profile. Use bullet points and bold headings where helpful.",
          "",
          `--- SCHEME CONTEXT ---`,
          `Name: ${scheme.scheme_name || ""}`,
          `Level: ${scheme.level || ""}`,
          `Category: ${scheme.scheme_category || ""}`,
          `Summary: ${scheme.summary || ""}`,
          `Details: ${scheme.details || ""}`,
          `Benefits: ${scheme.benefits_simple || scheme.benefits || ""}`,
          `Eligibility: ${scheme.eligibility_simple || scheme.eligibility || ""}`,
          `Documents: ${scheme.documents_simple || scheme.documents || "Not specified"}`,
          "",
          userProfile
            ? `--- CITIZEN PROFILE ---\nState: ${userProfile.state || "Unknown"}, District: ${userProfile.district || "Unknown"}, Gender: ${userProfile.gender || "Unknown"}, Category: ${userProfile.caste_category || "Unknown"}, Income: ${userProfile.annual_income ?? "Unknown"}, Occupation: ${userProfile.occupation || "Unknown"}, Student: ${!!userProfile.is_student}, Farmer: ${!!userProfile.is_farmer}, PwD: ${!!userProfile.disability_status}`
            : "",
        ].join("\n");

        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemPrompt },
              ...cleanHistory.slice(-16),
              { role: "user", content: question },
            ],
            temperature: 0.3,
            max_tokens: 800,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (groqRes.ok) {
          const data = await groqRes.json();
          const answer = data?.choices?.[0]?.message?.content;
          if (answer) {
            return NextResponse.json({ answer, source: "groq-direct" });
          }
        }
      } catch {
        // Fall through to structured context synthesizer
      }
    }

    // 3. Conversation-aware & scheme-grounded fallback
    const answer = buildFallbackAnswer(question, scheme, userProfile, cleanHistory);
    return NextResponse.json({ answer, source: "context-assistant" });
  } catch {
    return NextResponse.json({ error: "Failed to process question" }, { status: 500 });
  }
}
