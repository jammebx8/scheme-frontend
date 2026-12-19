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

function splitPoints(text?: string): string[] {
  if (!text) return [];
  return text
    .replace(/\s+(?=\((?:[ivxlcdm]+|[a-z])\)\s+)/gi, "\n")
    .replace(/(?<=[.:\-])\s+(?=\d{1,2}[.)]\s+)/g, "\n")
    .split(/\n+/)
    .map((l) => l.replace(/^[•\-*]\s*/, "").trim())
    .filter(Boolean);
}

function buildFallbackAnswer(
  question: string,
  scheme: SchemeContext,
  user?: UserProfileContext | null
): string {
  const q = question.toLowerCase();
  const name = scheme.scheme_name || "this scheme";

  if (q.includes("eligib") || q.includes("qualify") || q.includes("can i") || q.includes("am i")) {
    const pts = splitPoints(scheme.eligibility_simple || scheme.eligibility);
    const lines: string[] = [];
    if (scheme.eligibility_reason) {
      lines.push(`**Profile Assessment for ${user?.full_name?.split(" ")[0] || "you"}:** ${scheme.eligibility_reason}`);
    } else if (user?.state) {
      lines.push(`Here is how **${name}** applies to your profile (${[user.district, user.state].filter(Boolean).join(", ")}):`);
    } else {
      lines.push(`Here are the key eligibility requirements for **${name}**:`);
    }
    if (pts.length) {
      lines.push(...pts.slice(0, 8).map((p) => `• ${p}`));
    } else if (scheme.eligibility) {
      lines.push(scheme.eligibility);
    }
    return lines.join("\n");
  }

  if (q.includes("document") || q.includes("paper") || q.includes("certificate") || q.includes("proof")) {
    const pts = splitPoints(scheme.documents_simple || scheme.documents);
    if (!pts.length) {
      return `**Documents for ${name}:**\nNo specific documents are listed in the official summary. Typically, carry your **Aadhaar Card**, **Residence/Domicile proof**, **Income/Caste certificate (if applicable)**, and **Bank Passbook** when inquiring at your local CSC or department office.`;
    }
    return `**Documents required for ${name}:**\n` + pts.map((p) => `• ${p}`).join("\n");
  }

  if (q.includes("benefit") || q.includes("amount") || q.includes("money") || q.includes("get") || q.includes("fellowship") || q.includes("honorarium")) {
    const pts = splitPoints(scheme.benefits_simple || scheme.benefits);
    const intro = `**Benefits under ${name}:**\n`;
    if (pts.length) {
      return intro + pts.map((p) => `• ${p}`).join("\n");
    }
    return intro + (scheme.benefits || "Please check the official scheme overview above.");
  }

  if (q.includes("how") || q.includes("apply") || q.includes("step") || q.includes("process") || q.includes("prepare")) {
    const docs = splitPoints(scheme.documents_simple || scheme.documents).slice(0, 5);
    const parts = [
      `**How to prepare for ${name}:**`,
      `• **Verify eligibility:** Check if you meet the criteria under ${scheme.level || "Government"} guidelines.`,
      docs.length
        ? `• **Gather documents:** Keep ready ${docs.join(", ")}.`
        : `• **Gather documents:** Keep your Aadhaar Card, bank details, and identity/residence proof ready.`,
      `• **Bookmark & Track:** Save this scheme in your **Bookmarks** tab to track your readiness.`,
      `• **Visit CSC / Department Office:** You can take these documents to your nearest Common Service Centre (CSC) or relevant ${scheme.level || "state/central"} office for assistance.`,
    ];
    return parts.join("\n");
  }

  // General overview / custom question match against sections
  const summaryText = scheme.summary || scheme.details || "";
  const benefitPts = splitPoints(scheme.benefits_simple || scheme.benefits).slice(0, 4);
  const eligPts = splitPoints(scheme.eligibility_simple || scheme.eligibility).slice(0, 3);

  const responseParts = [
    `Hi! I'm **Disha**. Here is a clear breakdown of **${name}** (${scheme.level} · ${scheme.scheme_category}):`,
    "",
    `**Overview:** ${summaryText}`,
  ];
  if (benefitPts.length) {
    responseParts.push("", "**Key Benefits:**", ...benefitPts.map((b) => `• ${b}`));
  }
  if (eligPts.length) {
    responseParts.push("", "**Who Can Benefit:**", ...eligPts.map((e) => `• ${e}`));
  }
  responseParts.push("", "Feel free to ask me specifically about **eligibility**, **benefits**, **required documents**, or **how to prepare**!");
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
      history?: { role: "user" | "assistant"; content: string }[];
      token?: string | null;
    };

    if (!question || !scheme) {
      return NextResponse.json({ error: "Missing question or scheme context" }, { status: 400 });
    }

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
          body: JSON.stringify({ question, history }),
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
              ...history.slice(-8),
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

    // 3. Context-grounded deterministic fallback (never fails)
    const answer = buildFallbackAnswer(question, scheme, userProfile);
    return NextResponse.json({ answer, source: "context-assistant" });
  } catch {
    return NextResponse.json({ error: "Failed to process question" }, { status: 500 });
  }
}
