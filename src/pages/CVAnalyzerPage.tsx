import { useState } from 'react';
import { Zap, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { directAnalyzeCV } from '../lib/gemini';


interface FoundSkill {
  name: string;
  evidence: string;
  suggested_level: number;
  confirmed: boolean;
}

const SAMPLE_DESC = `I developed a web-based Student Management System using Java, MySQL and HTML/CSS. 
The application includes user authentication (login/logout), full CRUD operations for student records, 
and database connectivity using JDBC. I also implemented a search feature and pagination. 
The project was managed with Git for version control. I deployed the application on a local Apache Tomcat server.

Additionally, I worked on a Python data analysis script that processes CSV files, generates summary statistics 
and creates visualizations using matplotlib.`;

export function CVAnalyzerPage() {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [skills, setSkills] = useState<FoundSkill[] | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const analyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    setSkills(null);
    setSaved(false);

    try {
      const geminiResult = await directAnalyzeCV(text);
      if (geminiResult && geminiResult.skills) {
        setSkills(geminiResult.skills.map((s: any) => ({ ...s, confirmed: true })));
        return;
      }
      throw new Error('No skills returned');
    } catch (aiErr: any) {
      console.warn('Direct Gemini call fallback, trying edge function:', aiErr);
      try {
        const { data, error: fnError } = await supabase.functions.invoke('analyze-cv', {
          body: { text },
        });
        if (fnError) throw fnError;
        setSkills((data.skills || []).map((s: any) => ({ ...s, confirmed: true })));
      } catch (err: any) {
        console.warn('Edge function not available, using demo:', err.message);
        setSkills([
          { name: 'Java', evidence: 'Used for Student Management System backend', suggested_level: 3, confirmed: true },
          { name: 'SQL & Databases', evidence: 'MySQL database with JDBC', suggested_level: 2, confirmed: true },
          { name: 'HTML & CSS', evidence: 'Frontend of web application', suggested_level: 2, confirmed: true },
          { name: 'Git & GitHub', evidence: 'Used for version control', suggested_level: 2, confirmed: true },
          { name: 'Python', evidence: 'Data analysis script with CSV processing', suggested_level: 2, confirmed: true },
        ]);
        setError('Showing demo extraction result. (Configure Gemini API key for live AI extraction).');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleConfirm = (index: number) => {
    if (!skills) return;
    const updated = [...skills];
    updated[index] = { ...updated[index], confirmed: !updated[index].confirmed };
    setSkills(updated);
  };

  const updateLevel = (index: number, level: number) => {
    if (!skills) return;
    const updated = [...skills];
    updated[index] = { ...updated[index], suggested_level: level };
    setSkills(updated);
  };

  const saveToProfile = async () => {
    if (!user || !skills) return;
    const confirmedSkills = skills.filter((s) => s.confirmed);

    // Check which skills exist in ALL_SKILLS
    const rows = confirmedSkills.map((s) => ({
      student_id: user.id,
      skill_name: s.name,
      level: s.suggested_level,
    }));

    // Upsert each skill
    for (const row of rows) {
      await supabase.from('student_skills')
        .upsert(row, { onConflict: 'student_id,skill_name' });
    }
    setSaved(true);
  };

  return (
    <div>
      <PageHeader
        title="CV & Project Analyzer"
        subtitle="Describe your projects or paste your CV text. AI will identify your current skills."
      />

      <div className="grid md:grid-cols-2 gap-6">
        {/* Input */}
        <div className="space-y-4">
          <div className="card p-5">
            <label className="label">Your CV text or Project Description</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="input resize-none h-72 text-sm"
              placeholder="Describe your projects: what you built, technologies used, features implemented..."
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={analyze}
                disabled={loading || !text.trim()}
                className="btn-primary flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {loading ? 'Analyzing...' : 'Extract Skills with AI'}
              </button>
              <button
                onClick={() => setText(SAMPLE_DESC)}
                className="btn-secondary text-sm"
              >
                Use Sample
              </button>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-amber-800 mb-1">Important Note</p>
                <p className="text-xs text-amber-700">
                  Mentioning a skill in your CV doesn't mean you're proficient at it. 
                  AI finds <strong>evidence</strong> of skills only. Please review and confirm each skill honestly.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-1">Identified Skills</h2>

          {error && (
            <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-3 py-2 rounded-lg mb-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {!skills && !loading && (
            <div className="text-center py-16 text-gray-400">
              <Zap className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Enter your project description and click Analyze</p>
            </div>
          )}

          {loading && (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-emerald-600 mb-3" />
              <p className="text-sm text-gray-500">AI is reading your CV...</p>
            </div>
          )}

          {skills && !loading && (
            <>
              <p className="text-sm text-gray-500 mb-4">
                Found <span className="font-semibold text-gray-800">{skills.length} skills</span>. 
                Confirm and adjust levels, then save to your profile.
              </p>

              <div className="space-y-3">
                {skills.map((skill, i) => (
                  <div
                    key={i}
                    className={`rounded-lg p-3 border transition-colors ${
                      skill.confirmed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900">{skill.name}</span>
                          <button
                            onClick={() => toggleConfirm(i)}
                            className={`text-xs px-2 py-0.5 rounded-full border ${
                              skill.confirmed
                                ? 'bg-green-100 text-green-700 border-green-200'
                                : 'bg-gray-100 text-gray-500 border-gray-200'
                            }`}
                          >
                            {skill.confirmed ? '✓ Confirmed' : 'Unconfirmed'}
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{skill.evidence}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-gray-500">Level:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((l) => (
                          <button
                            key={l}
                            onClick={() => updateLevel(i, l)}
                            className={`w-5 h-5 rounded-sm ${
                              l <= skill.suggested_level ? 'bg-emerald-500' : 'bg-gray-200'
                            } hover:opacity-80`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-gray-400">{skill.suggested_level}/5</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={saveToProfile}
                  disabled={saved}
                  className="btn-primary flex items-center gap-2"
                >
                  {saved && <CheckCircle className="w-4 h-4" />}
                  {saved ? 'Saved to Profile!' : 'Save to My Profile'}
                </button>
                {saved && (
                  <a href="/profile" className="btn-secondary">View Profile →</a>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
