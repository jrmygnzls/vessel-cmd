const ALLOWED_ORIGIN = "https://jrmygnzls.github.io";
const MODEL = "gemini-3.8-flash";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (origin !== ALLOWED_ORIGIN) {
      return Response.json({ error: "Origin not allowed." }, { status: 403, headers });
    }
    if (request.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405, headers });
    }
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: "Gemini API key is not configured on the Worker." }, { status: 500, headers });
    }

    try {
      const body = await request.json();
      const source = typeof body.text === "string" ? body.text.trim() : "";
      const styles = {
        professional: "professional, clear, and operationally appropriate",
        concise: "concise, direct, and easy to understand",
        natural: "natural, fluent, and readable",
        formal: "formal, objective, and suitable for an operational incident report"
      };
      const style = styles[body.style] || styles.professional;

      if (!source) return Response.json({ error: "Text is required." }, { status: 400, headers });
      if (source.length > 5000) return Response.json({ error: "Text must be 5,000 characters or fewer." }, { status: 413, headers });

      const prompt = [
        "Rewrite the text below as a paraphrase.",
        "Preserve its original meaning, factual details, names, dates, measurements, vessel identifiers, coordinates, risk assessments, and uncertainty.",
        "Do not invent facts, add conclusions, or remove operationally important details.",
        "Do not change numeric values or units.",
        "Use this writing style: " + style + ".",
        "Return only the rewritten text, with no preamble or explanation.",
        "",
        "TEXT TO PARAPHRASE:",
        source
      ].join("\n");

      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 1200 }
        })
      });

      const result = await upstream.json();
      if (!upstream.ok) {
        const message = result?.error?.message || "Gemini request failed.";
        return Response.json({ error: message }, { status: upstream.status, headers });
      }

      const text = (result.candidates || [])
        .flatMap(candidate => candidate.content?.parts || [])
        .map(part => part.text || "")
        .join("\n")
        .trim();

      if (!text) return Response.json({ error: "Gemini returned no text. Please try again." }, { status: 502, headers });
      return Response.json({ text }, { headers });
    } catch (error) {
      return Response.json({ error: "Request could not be processed. " + (error?.message || "") }, { status: 400, headers });
    }
  }
};
