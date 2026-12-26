import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CAREER_ROLES } from '../lib/careerData';
import { calculateReadinessScore, findStudentSkillLevel } from '../utils/gapCalculator';

interface SavedJobDescription {
  id: string;
  job_role: string;
  extracted_skills: { name: string; required_level: number }[];
  created_at: string;
}

interface SkillGapItem {
  skill_name: string;
  student_level: number;
  required_level: number;
  gap: number;
  priority: 'high' | 'moderate' | 'low' | 'met';
}

const PRIORITY_LABELS = {
  high:     { badge: 'badge-high',     text: 'High Priority' },
  moderate: { badge: 'badge-moderate', text: 'Moderate' },
  low:      { badge: 'badge-low',      text: 'Small Gap' },
  met:      { badge: 'badge-met',      text: 'Requirement Met' },
};

function ReadinessGauge({ score }: { score: number }) {
  const color = score >= 70 ? '#22c55e' : score >= 45 ? '#f59e0b' : '#ef4444';
  const label = score >= 70 ? 'Good' : score >= 45 ? 'Fair' : 'Needs Work';
  const circumference = 2 * Math.PI * 40;
  return (
    <div className="text-center">
      <div className="relative inline-flex items-center justify-center">
        <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
          <circle
            cx="50" cy="50" r="40" fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={`${circumference * score / 100} ${circumference * (1 - score / 100)}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-2xl font-bold" style={{ color }}>{score}%</p>
          <p className="text-xs text-gray-500">{label}</p>
        </div>
      </div>
      <p className="text-sm text-gray-600 mt-2">Skill Readiness Score</p>
      <p className="text-xs text-gray-400">Indicative score only</p>
    </div>
  );
}

export function SkillGapReportPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const jobParam = searchParams.get('job');

  const initialTarget = jobParam
    ? `job:${jobParam}`
    : `role:${roleParam || CAREER_ROLES[0].id}`;

  const [selectedTarget, setSelectedTarget] = useState(initialTarget);
  const [savedJobs, setSavedJobs] = useState<SavedJobDescription[]>([]);
  const [gaps, setGaps] = useState<SkillGapItem[]>([]);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  const isCustomJob = selectedTarget.startsWith('job:');
  const targetId = selectedTarget.replace(/^(role|job):/, '');
  const selectedRoleObj = !isCustomJob
    ? CAREER_ROLES.find((r) => r.id === targetId) || CAREER_ROLES[0]
    : null;
  const selectedJobObj = isCustomJob
    ? savedJobs.find((j) => j.id === targetId) || null
    : null;

  const targetTitle = selectedJobObj?.job_role || selectedRoleObj?.title || 'Software Engineer';

  useEffect(() => {
    let active = true;
    async function loadAndAnalyze() {
      if (!user) return;
      setLoading(true);
      setSaved(false);

      const [{ data: studentSkills }, { data: jobsData }] = await Promise.all([
        supabase.from('student_skills').select('skill_name, level').eq('student_id', user.id),
        supabase
          .from('job_descriptions')
          .select('id, job_role, extracted_skills, created_at')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;

      const jobsList = (jobsData as SavedJobDescription[]) || [];
      setSavedJobs(jobsList);

      const skillMap: Record<string, number> = {};
      (studentSkills || []).forEach((s: any) => {
        skillMap[s.skill_name] = s.level;
      });

      let requiredSkills: { name: string; required_level: number }[] = [];
      if (selectedTarget.startsWith('job:')) {
        const jId = selectedTarget.slice(4);
        const foundJob = jobsList.find((j) => j.id === jId);
        requiredSkills = foundJob?.extracted_skills || [];
      } else {
        const rId = selectedTarget.slice(5);
        const foundRole = CAREER_ROLES.find((r) => r.id === rId) || CAREER_ROLES[0];
        requiredSkills = foundRole.required_skills;
      }

      const gapItems: SkillGapItem[] = requiredSkills.map((req) => {
        const studentLevel = findStudentSkillLevel(skillMap, req.name);
        const gap = req.required_level - studentLevel;
        const priority: SkillGapItem['priority'] =
          gap <= 0 ? 'met' : gap === 1 ? 'low' : gap === 2 ? 'moderate' : 'high';
        return {
          skill_name: req.name,
          student_level: studentLevel,
          required_level: req.required_level,
          gap,
          priority,
        };
      });

      setGaps(gapItems);
      setScore(calculateReadinessScore(gapItems));
      setLoading(false);
    }

    loadAndAnalyze();
    return () => {
      active = false;
    };
  }, [user?.id, selectedTarget]);

  const saveReport = async () => {
    if (!user) return;
    await supabase.from('skill_gap_reports').insert({
      student_id: user.id,
      career_role_id: isCustomJob ? null : targetId,
      job_description_id: isCustomJob ? targetId : null,
      readiness_score: score,
      results: gaps,
    });
    setSaved(true);
  };

  const chartData = gaps.map((g) => ({
    name: g.skill_name.length > 14 ? g.skill_name.slice(0, 12) + '..' : g.skill_name,
    'Your Level': g.student_level,
    'Required': g.required_level,
  }));

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  return (
    <div>
      <PageHeader
        title="Skill Gap Report"
        subtitle="Compare your current skills against your target career requirements."
        action={
          <div className="flex gap-2">
            <select value={selectedTarget} onChange={(e) => setSelectedTarget(e.target.value)} className="input w-auto text-sm">
              <optgroup label="Career Library Roles">
                {CAREER_ROLES.map((r) => <option key={r.id} value={`role:${r.id}`}>{r.title}</option>)}
              </optgroup>
              {savedJobs.length > 0 && (
                <optgroup label="My Saved Job Descriptions">
                  {savedJobs.map((j) => (
                    <option key={j.id} value={`job:${j.id}`}>
                      {j.job_role || 'Saved Job'}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button onClick={saveReport} disabled={saved} className="btn-primary">
              {saved ? 'Saved ✓' : 'Save Report'}
            </button>
          </div>
        }
      />

      {gaps.length === 0 ? (
        <div className="card p-10 text-center text-gray-500">
          <p className="mb-4">No skills found in your profile yet.</p>
          <Link to="/profile" className="btn-primary">Go to Profile →</Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score row */}
          <div className="grid md:grid-cols-3 gap-5">
            <div className="card p-5 flex items-center justify-center">
              <ReadinessGauge score={score} />
            </div>
            <div className="md:col-span-2 card p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Gap Summary — {targetTitle}</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['high','moderate','low','met'] as const).map((p) => {
                  const count = gaps.filter((g) => g.priority === p).length;
                  const colors = { high:'text-red-600 bg-red-50', moderate:'text-yellow-600 bg-yellow-50', low:'text-blue-600 bg-blue-50', met:'text-green-600 bg-green-50' };
                  return (
                    <div key={p} className={`rounded-xl p-3 text-center ${colors[p].split(' ')[1]}`}>
                      <p className={`text-2xl font-bold ${colors[p].split(' ')[0]}`}>{count}</p>
                      <p className="text-xs text-gray-600">{PRIORITY_LABELS[p].text}</p>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 p-3 bg-emerald-50 rounded-lg">
                <p className="text-xs text-emerald-700">
                  <strong>Note:</strong> This score is indicative and based on predefined criteria.
                  Actual job readiness depends on many additional factors. Use this as a guide only.
                </p>
              </div>
            </div>
          </div>

          {/* Bar Chart */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Skills Comparison Chart</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 5]} ticks={[0,1,2,3,4,5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Your Level" fill="#10b981" radius={[4,4,0,0]} />
                <Bar dataKey="Required" fill="#d1d5db" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Gap Table */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">Detailed Skill Gap Table</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left text-xs font-semibold text-gray-500 px-5 py-3">Skill</th>
                    <th className="text-center text-xs font-semibold text-gray-500 px-4 py-3">Your Level</th>
                    <th className="text-center text-xs font-semibold text-gray-500 px-4 py-3">Required</th>
                    <th className="text-center text-xs font-semibold text-gray-500 px-4 py-3">Gap</th>
                    <th className="text-left text-xs font-semibold text-gray-500 px-4 py-3">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {gaps.map((g, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-5 py-3 text-sm font-medium text-gray-900">{g.skill_name}</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-0.5 mb-0.5">
                          {[1,2,3,4,5].map((l) => <div key={l} className={`w-4 h-1.5 rounded-sm ${l <= g.student_level ? 'bg-emerald-500' : 'bg-gray-200'}`} />)}
                        </div>
                        <span className="text-xs text-gray-400">{g.student_level}/5</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-0.5 mb-0.5">
                          {[1,2,3,4,5].map((l) => <div key={l} className={`w-4 h-1.5 rounded-sm ${l <= g.required_level ? 'bg-gray-400' : 'bg-gray-200'}`} />)}
                        </div>
                        <span className="text-xs text-gray-400">{g.required_level}/5</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`font-bold text-sm ${g.gap > 0 ? 'text-red-500' : 'text-green-500'}`}>
                          {g.gap > 0 ? `+${g.gap}` : '✓'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={PRIORITY_LABELS[g.priority].badge}>{PRIORITY_LABELS[g.priority].text}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* CTA */}
          <div className="card p-5 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white">
            <h3 className="font-semibold mb-1">Ready to close these gaps?</h3>
            <p className="text-emerald-100 text-sm mb-4">Get a personalized AI-generated learning roadmap to fill these skill gaps.</p>
            <Link
              to={isCustomJob ? `/roadmap?job=${targetId}` : `/roadmap?role=${targetId}`}
              className="inline-flex items-center gap-2 bg-white text-emerald-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-50 transition-colors"
            >
              Generate My Roadmap →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
