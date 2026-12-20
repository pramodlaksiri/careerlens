import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" } });
  }

  const { text } = await req.json();

  const prompt = `You are an expert IT skill analyzer. Read this CV or project description and identify the technical skills demonstrated.

Text:
${text}

Return ONLY valid JSON, no markdown:
{
  "skills": [
    {
      "name": "Skill name",
      "evidence": "One sentence explaining where this skill was found",
      "suggested_level": 2
    }
  ]
}

Rules:
- suggested_level is 1-5 based on how much evidence you see (1=mentioned once, 3=used in a project, 5=clearly advanced usage)
- Only include skills with actual evidence — not just keywords
- Normalize names (e.g. "SQL & Databases", "Git & GitHub", "HTML & CSS")
- 5-12 skills maximum`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 1024 },
      }),
    }
  );

  const data = await response.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  const cleaned = raw.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);

  return new Response(JSON.stringify(parsed), {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
});
