import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Loader2, CheckCircle, Edit3, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { directAnalyzeJob } from '../lib/gemini';
import { localAnalyzeJob } from '../utils/localAnalyzer';

interface ExtractedSkill {
  name: string;
  required_level: number;
}

const SAMPLE_JD = `Junior Software Engineer

We are looking for a passionate Junior Software Engineer to join our team.

Required Skills:
- Java or Python (intermediate level)
- React.js (basic knowledge)
- REST API development
- SQL databases (MySQL or PostgreSQL)
- Git and GitHub
- Unit testing (JUnit or similar)
- Problem-solving skills
- Agile/Scrum methodology`;

export function JobAnalyzerPage() {
  const { user } = useAuth();
  const [jdText, setJdText] = useState('');
  const [jobRole, setJobRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<ExtractedSkill[] | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [savedJobId, setSavedJobId] = useState<string | null>(null);

  const analyzeJD = async () => {
    if (!jdText.trim()) return;
    setLoading(true);
    setError('');
    setExtracted(null);
    setSaved(false);

    try {
      // 1. Try direct Gemini API first with user's key
      const geminiResult = await directAnalyzeJob(jdText);
      if (geminiResult && geminiResult.required_skills) {
        setJobRole(geminiResult.job_role || 'Software Engineer');
        setExtracted(geminiResult.required_skills);
        return;
      }
      throw new Error('No skills returned');
    } catch (aiErr: any) {
      console.warn('Direct Gemini call fallback, trying edge function:', aiErr);
      try {
        const { data, error: fnError } = await supabase.functions.invoke('analyze-job', {
          body: { text: jdText },
        });
        if (fnError) throw fnError;
        setJobRole(data.job_role || 'Software Engineer');
        setExtracted(data.required_skills || []);
      } catch (err: any) {
        console.warn('Using smart local JD analyzer fallback:', err.message);
        const localResult = localAnalyzeJob(jdText);
        setJobRole(localResult.job_role);
        setExtracted(localResult.required_skills);
        if (localResult.required_skills.length === 0) {
          setError('No standard IT skills were detected in this text. Try pasting the full job requirements section.');
        } else {
          setError('Live AI temporarily unavailable — extracted dynamically using built-in skill parser.');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const updateLevel = (index: number, level: number) => {
    if (!extracted) return;
    const updated = [...extracted];
    updated[index] = { ...updated[index], required_level: level };
    setExtracted(updated);
  };

  const saveAnalysis = async () => {
    if (!user || !extracted) return;
    const { data, error: dbError } = await supabase
      .from('job_descriptions')
      .insert({
        student_id: user.id,
        raw_text: jdText,
        job_role: jobRole,
        extracted_skills: extracted,
      })
      .select('id')
      .single();

    if (dbError) {
      setError(`Could not save analysis: ${dbError.message}`);
    } else {
      setSavedJobId(data?.id || null);
      setSaved(true);
    }
  };

  return (
    <div>
      <PageHeader
        title="Job Description Analyzer"
        subtitle="Paste any job description and AI will extract the required skills for you."
      />

      <div className="grid md:grid-cols-2 gap-6">
        {/* Input Panel */}
        <div className="space-y-4">
          <div className="card p-5">
            <label className="label">Job Description</label>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="input resize-none h-72 font-mono text-xs"
              placeholder="Paste job description here..."
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={analyzeJD}
                disabled={loading || !jdText.trim()}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                {loading ? 'Analyzing...' : 'Analyze with AI'}
              </button>
              <button
                onClick={() => setJdText(SAMPLE_JD)}
                className="btn-secondary text-sm"
              >
                Use Sample JD
              </button>
            </div>
          </div>

          {/* Info box */}
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-emerald-800 mb-2">How it works</h3>
            <ul className="text-xs text-emerald-700 space-y-1">
              <li>1. Paste a real job description from LinkedIn, Indeed, etc.</li>
              <li>2. AI extracts all required skills automatically</li>
              <li>3. Review and adjust the extracted skill levels</li>
              <li>4. Save and go to Skill Gap Report to compare with your profile</li>
            </ul>
          </div>
        </div>

        {/* Results Panel */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-1">Extracted Skills</h2>

          {error && (
            <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-3 py-2 rounded-lg mb-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {!extracted && !loading && (
            <div className="text-center py-16 text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Paste a job description and click Analyze</p>
            </div>
          )}

          {loading && (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-emerald-600 mb-3" />
              <p className="text-sm text-gray-500">AI is analyzing the job description...</p>
            </div>
          )}

          {extracted && !loading && (
            <>
              <p className="text-sm text-gray-500 mb-4">
                Found <span className="font-semibold text-gray-800">{extracted.length} skills</span> for
                role: <span className="font-semibold text-emerald-600">{jobRole}</span>
              </p>
              <div className="space-y-3">
                {extracted.map((skill, i) => (
                  <div key={i} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                    <span className="text-sm text-gray-800 font-medium">{skill.name}</span>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((l) => (
                          <button
                            key={l}
                            onClick={() => updateLevel(i, l)}
                            className={`w-5 h-5 rounded-sm transition-colors ${
                              l <= skill.required_level ? 'bg-emerald-500' : 'bg-gray-200'
                            } hover:opacity-80`}
                            title={`Level ${l}`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-gray-400 w-6">{skill.required_level}/5</span>
                      <Edit3 className="w-3.5 h-3.5 text-gray-300" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={saveAnalysis}
                  disabled={saved}
                  className="btn-primary flex items-center gap-2"
                >
                  {saved ? <CheckCircle className="w-4 h-4" /> : null}
                  {saved ? 'Saved!' : 'Save Analysis'}
                </button>
                {saved && (
                  <Link
                    to={savedJobId ? `/gap-report?job=${savedJobId}` : '/gap-report'}
                    className="btn-secondary"
                  >
                    View Gap Report →
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
