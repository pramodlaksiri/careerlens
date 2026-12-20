import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" } });
  }

  const { text } = await req.json();

  const prompt = `You are an expert IT recruitment analyst. Analyze this job description and extract the required technical skills.

Job Description:
${text}

Return ONLY valid JSON in this exact format, no markdown, no extra text:
{
  "job_role": "Job title from the description",
  "required_skills": [
    { "name": "Skill name", "required_level": 3 }
  ]
}

Rules:
- required_level is 1-5 (1=beginner, 3=intermediate, 4=advanced, 5=expert)
- Include only technical/professional skills (not generic like "good communication")
- Normalize skill names (e.g. "JavaScript" not "JS", "Git & GitHub" not "version control")
- 5-10 skills maximum`;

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
