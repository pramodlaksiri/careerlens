import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Map, Loader2, CheckCircle, Circle, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { directGenerateRoadmap } from '../lib/gemini';
import { localGenerateRoadmap } from '../utils/localAnalyzer';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CAREER_ROLES } from '../lib/careerData';
import { findStudentSkillLevel } from '../utils/gapCalculator';

interface RoadmapTask {
  id?: string;
  week: number;
  title: string;
  description: string;
  is_completed: boolean;
}

interface SavedJobDescription {
  id: string;
  job_role: string;
  extracted_skills: { name: string; required_level: number }[];
}

export function RoadmapPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role');
  const jobParam = searchParams.get('job');
  const initialTarget = jobParam
    ? `job:${jobParam}`
    : `role:${roleParam || CAREER_ROLES[0].id}`;

  const [generating, setGenerating] = useState(false);
  const [tasks, setTasks] = useState<RoadmapTask[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJobDescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studyHours, setStudyHours] = useState(10);
  const [selectedTarget, setSelectedTarget] = useState(initialTarget);

  const isCustomJob = selectedTarget.startsWith('job:');
  const targetId = selectedTarget.replace(/^(role|job):/, '');
  const roleObj = !isCustomJob
    ? CAREER_ROLES.find((r) => r.id === targetId) || CAREER_ROLES[0]
    : null;
  const jobObj = isCustomJob
    ? savedJobs.find((j) => j.id === targetId) || null
    : null;
  const targetTitle = jobObj?.job_role || roleObj?.title || 'Software Engineer';
  const storageKey = isCustomJob ? selectedTarget : targetId;

  const weeks = [...new Set(tasks.map((t) => t.week))].sort((a, b) => a - b);
  const completedCount = tasks.filter((t) => t.is_completed).length;

  useEffect(() => {
    let active = true;
    async function loadExisting() {
      if (!user) return;
      setLoading(true);
      const [{ data }, { data: jobsData }] = await Promise.all([
        supabase
          .from('learning_roadmaps')
          .select('id')
          .eq('student_id', user.id)
          .eq('career_role_id', storageKey)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('job_descriptions')
          .select('id, job_role, extracted_skills')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (!active) return;
      setSavedJobs((jobsData as SavedJobDescription[]) || []);

      if (data?.id) {
        const { data: taskData } = await supabase
          .from('roadmap_tasks').select('*').eq('roadmap_id', data.id).order('week');
        setTasks(taskData || []);
      } else {
        setTasks([]);
      }
      setLoading(false);
    }
    loadExisting();
    return () => {
      active = false;
    };
  }, [user?.id, storageKey]);

  const generateRoadmap = async () => {
    if (!user) return;
    setGenerating(true);
    setError('');

    const { data: studentSkills } = await supabase
      .from('student_skills').select('skill_name, level').eq('student_id', user.id);
    const skillMap: Record<string, number> = {};
    (studentSkills || []).forEach((s: any) => { skillMap[s.skill_name] = s.level; });

    const requiredSkills = isCustomJob
      ? jobObj?.extracted_skills || []
      : roleObj?.required_skills || [];

    const gaps = requiredSkills
      .map((req) => ({ name: req.name, gap: req.required_level - findStudentSkillLevel(skillMap, req.name) }))
      .filter((g) => g.gap > 0)
      .sort((a, b) => b.gap - a.gap);

    let generatedTasks: Omit<RoadmapTask, 'id'>[] = [];
    try {
      const geminiResult = await directGenerateRoadmap(targetTitle, gaps, studyHours);
      if (geminiResult && geminiResult.tasks) {
        generatedTasks = geminiResult.tasks;
      } else {
        throw new Error('No tasks returned');
      }
    } catch (aiErr: any) {
      console.warn('Direct Gemini call fallback, trying edge function:', aiErr);
      try {
        const { data, error: fnError } = await supabase.functions.invoke('generate-roadmap', {
          body: { role: targetTitle, gaps, study_hours_per_week: studyHours },
        });
        if (fnError) throw fnError;
        generatedTasks = data.tasks || [];
      } catch (err: any) {
        console.warn('Using dynamic local roadmap fallback:', err.message);
        setError('Live AI temporarily unavailable — generated roadmap from your actual skill gaps.');
        generatedTasks = localGenerateRoadmap(targetTitle, gaps, studyHours).tasks.map((t) => ({
          ...t,
          is_completed: false,
        }));
      }
    }

    // Delete old roadmaps for this role and save new one
    const { data: existing } = await supabase.from('learning_roadmaps')
      .select('id').eq('student_id', user.id).eq('career_role_id', storageKey);
    if (existing && existing.length > 0) {
      await supabase.from('learning_roadmaps').delete().eq('student_id', user.id).eq('career_role_id', storageKey);
    }

    const { data: roadmap } = await supabase.from('learning_roadmaps').insert({
      student_id: user.id,
      career_role_id: storageKey,
      title: `${targetTitle} Roadmap`,
    }).select().single();

    if (roadmap) {
      const taskRows = generatedTasks.map((t) => ({
        ...t, roadmap_id: roadmap.id, is_completed: false, student_id: user.id,
      }));
      const { data: saved } = await supabase.from('roadmap_tasks').insert(taskRows).select();
      setTasks(saved || generatedTasks.map((t, i) => ({ ...t, id: String(i) })));
    }
    setGenerating(false);
  };

  const toggleTask = async (task: RoadmapTask) => {
    const updated = !task.is_completed;
    if (task.id) {
      await supabase.from('roadmap_tasks').update({ is_completed: updated }).eq('id', task.id);
    }
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, is_completed: updated } : t));
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  return (
    <div>
      <PageHeader
        title="My Learning Roadmap"
        subtitle={`Personalized AI learning plan for becoming a ${targetTitle}`}
      />

      {/* Controls */}
      <div className="card p-5 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label">Target Role</label>
            <select value={selectedTarget} onChange={(e) => setSelectedTarget(e.target.value)} className="input w-auto">
              <optgroup label="Career Library Roles">
                {CAREER_ROLES.map((r) => <option key={r.id} value={`role:${r.id}`}>{r.title}</option>)}
              </optgroup>
              {savedJobs.length > 0 && (
                <optgroup label="My Saved Job Descriptions">
                  {savedJobs.map((j) => <option key={j.id} value={`job:${j.id}`}>{j.job_role}</option>)}
                </optgroup>
              )}
            </select>
          </div>
          <div>
            <label className="label">Study hours / week</label>
            <select value={studyHours} onChange={(e) => setStudyHours(Number(e.target.value))} className="input w-auto">
              {[5,10,15,20].map((h) => <option key={h} value={h}>{h} hours</option>)}
            </select>
          </div>
          <button onClick={generateRoadmap} disabled={generating} className="btn-primary flex items-center gap-2">
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Map className="w-4 h-4" />}
            {tasks.length > 0 ? 'Regenerate Roadmap' : 'Generate AI Roadmap'}
          </button>
        </div>
        {error && (
          <div className="flex items-start gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-3 py-2 rounded-lg mt-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}
      </div>

      {generating && (
        <div className="card p-10 text-center">
          <Loader2 className="w-10 h-10 mx-auto animate-spin text-emerald-600 mb-3" />
          <p className="font-medium text-gray-800">AI is generating your personalized roadmap...</p>
          <p className="text-sm text-gray-500 mt-1">This may take a few seconds</p>
        </div>
      )}

      {!generating && tasks.length === 0 && (
        <div className="card p-10 text-center text-gray-500">
          <Map className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm mb-4">No roadmap yet. Click "Generate AI Roadmap" to get started.</p>
          <p className="text-xs text-gray-400">Make sure your profile has skills filled in for the best results.</p>
        </div>
      )}

      {!generating && tasks.length > 0 && (
        <div className="space-y-6">
          {/* Progress */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Overall Progress</span>
              <span className="text-sm font-semibold text-emerald-600">{completedCount} / {tasks.length} tasks</span>
            </div>
            <div className="h-2.5 bg-gray-200 rounded-full">
              <div
                className="h-2.5 bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%` }}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">Click any task to mark it as done</p>
          </div>

          {/* Weekly tasks */}
          {weeks.map((week) => (
            <div key={week} className="card overflow-hidden">
              <div className="bg-emerald-600 px-5 py-3 flex items-center justify-between">
                <h3 className="font-semibold text-white">Week {week}</h3>
                <span className="text-xs text-emerald-100">
                  {tasks.filter((t) => t.week === week && t.is_completed).length} /
                  {tasks.filter((t) => t.week === week).length} done
                </span>
              </div>
              <div className="divide-y divide-gray-100">
                {tasks.filter((t) => t.week === week).map((task) => (
                  <div
                    key={task.id}
                    onClick={() => toggleTask(task)}
                    className={`flex items-start gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors ${task.is_completed ? 'bg-green-50/40' : ''}`}
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      {task.is_completed
                        ? <CheckCircle className="w-5 h-5 text-green-500" />
                        : <Circle className="w-5 h-5 text-gray-300" />}
                    </div>
                    <div>
                      <p className={`text-sm font-medium ${task.is_completed ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
