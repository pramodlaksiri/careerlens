import { ALL_SKILLS } from './careerData';
import type { ImageAttachment } from '../utils/cvFileParser';
import { retrieveRelevantCVChunks } from '../utils/cvFileParser';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

export async function callGemini(prompt: string, attachments: ImageAttachment[] = []) {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key is not configured.');
  }

  const models = ['gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
  let lastError = 'Gemini API request failed.';

  const parts: any[] = [{ text: prompt }];
  for (const att of attachments) {
    parts.push({
      inlineData: {
        mimeType: att.mimeType,
        data: att.data,
      },
    });
  }

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned);
    }

    const errText = await response.text();
    lastError = `Gemini API error (${response.status}): ${errText}`;
    // If API key itself is invalid/unauthorized, no need to retry other models
    if (response.status === 401 || response.status === 403) {
      break;
    }
  }

  throw new Error(lastError);
}

export async function directAnalyzeJob(text: string) {
  const prompt = `You are an expert IT recruitment analyst. Analyze this job description and extract the required technical skills.

Job Description:
${text}

Return ONLY valid JSON in this exact format, no markdown, no explanation:
{
  "job_role": "Job title or role name",
  "required_skills": [
    { "name": "Skill name", "required_level": 3 }
  ]
}

Rules:
- required_level is 1 to 5 (1=beginner, 3=intermediate, 4=advanced, 5=expert)
- Include 5 to 10 key technical skills
- Clean and normalize names (e.g. "Git & GitHub", "REST APIs", "SQL & Databases", "Java", "React")`;

  return callGemini(prompt);
}

export async function directAnalyzeCV(text: string, attachments: ImageAttachment[] = []) {
  const taxonomyNames = ALL_SKILLS.map((s) => s.name).join(', ');
  const { chunks, totalChunks } = text.trim()
    ? retrieveRelevantCVChunks(text)
    : { chunks: [], totalChunks: 0 };

  const contextBlock =
    chunks.length > 0
      ? `Retrieved CV / Project Evidence Chunks (${chunks.length} of ${totalChunks}):\n` +
        chunks.map((c, idx) => `[Chunk ${idx + 1}] ${c}`).join('\n\n')
      : 'The student uploaded a CV image or scanned PDF. Read all visible text, skills, projects, tools, and experience from the attached image(s).';

  const prompt = `You are an expert IT skill analyzer using a grounded Retrieval-Augmented approach.
Analyze ONLY the provided CV evidence (text chunks and/or attached CV image) and map the demonstrated technical skills to our CareerLens skill taxonomy where applicable.

CareerLens Skill Taxonomy (prefer these exact names when matching):
${taxonomyNames}

${contextBlock}

Return ONLY valid JSON in this exact format, no markdown, no explanation:
{
  "extracted_text": "Clean summary of the key technical sections read from the CV/image (2-5 sentences)",
  "skills": [
    {
      "name": "Skill name",
      "evidence": "Cite the exact project, section, or chunk proving this skill",
      "suggested_level": 3
    }
  ]
}

Rules:
- suggested_level is 1 to 5 based ONLY on observed practical depth (1=mentioned, 2=basic/coursework, 3=used in a project, 4=advanced/multiple projects, 5=production mastery)
- Only include genuine technical skills with direct evidence in the CV/image — never invent skills
- Return 4 to 10 skills`;

  return callGemini(prompt, attachments);
}

export async function directGenerateRoadmap(role: string, gaps: any[], studyHours: number) {
  const gapsList = gaps.map((g: any) => `- ${g.name} (gap: ${g.gap || 2} levels)`).join('\n');
  const weeks = Math.max(4, Math.ceil((gaps.length || 4) / 2));

  const prompt = `You are an expert IT career mentor. Create a practical ${weeks}-week personalized learning roadmap for a student aiming to become a ${role}.
Study time: ${studyHours} hours per week.
Gaps to cover:
${gapsList}

Return ONLY valid JSON in this exact format, no markdown, no explanation:
{
  "tasks": [
    {
      "week": 1,
      "title": "Short actionable task title",
      "description": "Specific project or hands-on practice instruction"
    }
  ]
}

Rules:
- 2 tasks per week across ${weeks} weeks
- Highest gap skills first
- Actionable, real-world tasks`;

  return callGemini(prompt);
}
