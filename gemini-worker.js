const ALLOWED_ORIGIN = "https://jrmygnzls.github.io";

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403, origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") return json({ error: "Use POST." }, 405, origin);
    if (!env.GEMINI_API_KEY) return json({ error: "Gemini API key is not configured on the Worker." }, 500, origin);

    try {
      const body = await request.json();
      const input = typeof body.text === "string" ? body.text.trim() : "";
      const styles = {
        professional: "professional and clear",
        concise: "concise and direct",
        natural: "natural and readable",
        formal: "formal operational report"
      };
      const style = styles[body.style] || styles.professional;

      if (!input) return json({ error: "Text is required." }, 400, origin);
      if (input.length > 5000) return json({ error: "Text must be 5,000 characters or fewer." }, 400, origin);

      const prompt = [
        "Paraphrase the text below in a " + style + " style.",
        "Preserve the original meaning, factual details, names, dates, vessel identifiers, coordinates, speeds, directions, and risk assessments.",
        "Do not invent, infer, or add facts. Do not change numerical values or units.",
        "Return only the paraphrased text, without a preface or quotation marks.",
        "",
        "TEXT:",
        input
      ].join("\n");

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 1200 }
          })
        }
      );

      const result = await response.json();
      if (!response.ok) {
        const message = result.error && result.error.message ? result.error.message : "Gemini request failed.";
        return json({ error: message }, response.status, origin);
      }

      const output = (result.candidates || [])
        .flatMap(candidate => candidate.content && candidate.content.parts ? candidate.content.parts : [])
        .map(part => part.text || "")
        .join("")
        .trim();

      if (!output) return json({ error: "Gemini did not return paraphrased text. Try again." }, 502, origin);
      return json({ text: output }, 200, origin);
    } catch (error) {
      return json({ error: "Invalid request or upstream response. Please try again." }, 400, origin);
    }
  }
};
