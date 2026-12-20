import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Map, Loader2, CheckCircle, Circle, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { directGenerateRoadmap } from '../lib/gemini';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CAREER_ROLES } from '../lib/careerData';

interface RoadmapTask {
  id?: string;
  week: number;
  title: string;
  description: string;
  is_completed: boolean;
}

const DEMO_ROADMAP: RoadmapTask[] = [
  { week: 1, title: 'Git & GitHub Fundamentals', description: 'Learn repositories, branches, commits and pull requests. Upload an existing project to GitHub. Practice daily commits.', is_completed: false },
  { week: 1, title: 'Set up development environment', description: 'Install VS Code, Java JDK, Maven. Create a simple Hello World Spring Boot project.', is_completed: false },
  { week: 2, title: 'REST API Development with Spring Boot', description: 'Learn HTTP methods (GET, POST, PUT, DELETE). Build CRUD endpoints for a Student API. Test all endpoints with Postman.', is_completed: false },
  { week: 2, title: 'API Security Basics', description: 'Add basic authentication to your API. Understand what JWT tokens are and how they work.', is_completed: false },
  { week: 3, title: 'Unit Testing with JUnit', description: 'Write JUnit tests for your API service layer. Learn Mockito for mocking dependencies. Aim for 70%+ code coverage.', is_completed: false },
  { week: 3, title: 'Integration Testing', description: 'Write integration tests for your REST endpoints using MockMvc. Test success and failure scenarios.', is_completed: false },
  { week: 4, title: 'React Frontend Basics', description: 'Learn React components, useState, useEffect hooks. Build a simple UI that calls your Spring Boot API.', is_completed: false },
  { week: 4, title: 'Full-Stack Project', description: 'Connect React frontend to Spring Boot backend. Push everything to GitHub. Add this as a full-stack project on your CV.', is_completed: false },
];

export function RoadmapPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const roleId = searchParams.get('role') || CAREER_ROLES[0].id;
  const [generating, setGenerating] = useState(false);
  const [tasks, setTasks] = useState<RoadmapTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studyHours, setStudyHours] = useState(10);
  const [selectedRoleId, setSelectedRoleId] = useState(roleId);

  const role = CAREER_ROLES.find((r) => r.id === selectedRoleId) || CAREER_ROLES[0];
  const weeks = [...new Set(tasks.map((t) => t.week))].sort((a, b) => a - b);
  const completedCount = tasks.filter((t) => t.is_completed).length;

  useEffect(() => {
    async function loadExisting() {
      if (!user) return;
      setLoading(true);
      const { data } = await supabase
        .from('learning_roadmaps')
        .select('id')
        .eq('student_id', user.id)
        .eq('career_role_id', selectedRoleId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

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
  }, [user, selectedRoleId]);

  const generateRoadmap = async () => {
    if (!user) return;
    setGenerating(true);
    setError('');

    const { data: studentSkills } = await supabase
      .from('student_skills').select('skill_name, level').eq('student_id', user.id);
    const skillMap: Record<string, number> = {};
    (studentSkills || []).forEach((s: any) => { skillMap[s.skill_name] = s.level; });

    const gaps = role.required_skills
      .map((req) => ({ name: req.name, gap: req.required_level - (skillMap[req.name] || 0) }))
      .filter((g) => g.gap > 0)
      .sort((a, b) => b.gap - a.gap);

    let generatedTasks: Omit<RoadmapTask, 'id'>[] = [];
    try {
      const geminiResult = await directGenerateRoadmap(role.title, gaps, studyHours);
      if (geminiResult && geminiResult.tasks) {
        generatedTasks = geminiResult.tasks;
      } else {
        throw new Error('No tasks returned');
      }
    } catch (aiErr: any) {
      console.warn('Direct Gemini call fallback, trying edge function:', aiErr);
      try {
        const { data, error: fnError } = await supabase.functions.invoke('generate-roadmap', {
          body: { role: role.title, gaps, study_hours_per_week: studyHours },
        });
        if (fnError) throw fnError;
        generatedTasks = data.tasks || [];
      } catch (err: any) {
        console.warn('Using demo roadmap:', err.message);
        setError('Showing a demo roadmap — configure Gemini API to get a live personalized plan.');
        generatedTasks = DEMO_ROADMAP;
      }
    }

    // Delete old roadmaps for this role and save new one
    const { data: existing } = await supabase.from('learning_roadmaps')
      .select('id').eq('student_id', user.id).eq('career_role_id', selectedRoleId);
    if (existing && existing.length > 0) {
      await supabase.from('learning_roadmaps').delete().eq('student_id', user.id).eq('career_role_id', selectedRoleId);
    }

    const { data: roadmap } = await supabase.from('learning_roadmaps').insert({
      student_id: user.id,
      career_role_id: selectedRoleId,
      title: `${role.title} Roadmap`,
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
        subtitle={`Personalized AI learning plan for becoming a ${role.title}`}
      />

      {/* Controls */}
      <div className="card p-5 mb-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="label">Target Role</label>
            <select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)} className="input w-auto">
              {CAREER_ROLES.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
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
