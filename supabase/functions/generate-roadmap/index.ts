import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" } });
  }

  const { role, gaps, study_hours_per_week } = await req.json();

  const gapsList = gaps.map((g: any) => `- ${g.name} (gap: ${g.gap} levels)`).join("\n");
  const weeks = Math.max(4, Math.ceil(gaps.length / 2));

  const prompt = `You are an expert IT career coach. Create a personalized learning roadmap for a university student.

Target Role: ${role}
Study time available: ${study_hours_per_week} hours per week
Skill gaps to fill (highest priority first):
${gapsList}

Create a ${weeks}-week roadmap. Return ONLY valid JSON, no markdown:
{
  "tasks": [
    {
      "week": 1,
      "title": "Short task title",
      "description": "Specific, actionable description of what to do and practice. Include a mini-project or exercise."
    }
  ]
}

Rules:
- 2 tasks per week
- Start with the highest gap skills first
- Each description must be specific and actionable (what to build/practice)
- Mention free resources when helpful (e.g. "follow the official Spring Boot docs tutorial")
- Week 1 should be achievable for a beginner`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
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
