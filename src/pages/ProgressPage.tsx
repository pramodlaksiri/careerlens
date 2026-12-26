import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  Circle,
  BarChart3,
  Map,
  CheckSquare,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CAREER_ROLES } from '../lib/careerData';

interface RoadmapSummary {
  id: string;
  title: string;
  career_role_id: string | null;
  created_at: string;
}

interface TaskItem {
  id: string;
  roadmap_id: string;
  week: number;
  title: string;
  description: string;
  is_completed: boolean;
}

interface ReportSummary {
  id: string;
  career_role_id: string | null;
  job_description_id: string | null;
  readiness_score: number;
  created_at: string;
  job_descriptions?: { job_role: string } | null;
}

export function ProgressPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [roadmaps, setRoadmaps] = useState<RoadmapSummary[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [reports, setReports] = useState<ReportSummary[]>([]);

  useEffect(() => {
    async function loadProgress() {
      if (!user) return;
      const [rmRes, taskRes, repRes] = await Promise.all([
        supabase
          .from('learning_roadmaps')
          .select('id, title, career_role_id, created_at')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('roadmap_tasks')
          .select('id, roadmap_id, week, title, description, is_completed')
          .eq('student_id', user.id)
          .order('week', { ascending: true }),
        supabase
          .from('skill_gap_reports')
          .select('id, career_role_id, job_description_id, readiness_score, created_at, job_descriptions(job_role)')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
      ]);

      setRoadmaps((rmRes.data as RoadmapSummary[]) || []);
      setTasks((taskRes.data as TaskItem[]) || []);
      setReports((repRes.data as unknown as ReportSummary[]) || []);
      setLoading(false);
    }

    loadProgress();
  }, [user?.id]);

  const toggleTask = async (task: TaskItem) => {
    const next = !task.is_completed;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, is_completed: next } : t)));
    await supabase.from('roadmap_tasks').update({ is_completed: next }).eq('id', task.id);
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const completionPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;
  const latestScore = reports[0]?.readiness_score ?? null;

  const getReportLabel = (r: ReportSummary) => {
    if (r.job_descriptions?.job_role) return r.job_descriptions.job_role;
    const role = CAREER_ROLES.find((c) => c.id === r.career_role_id);
    return role?.title || 'Saved Analysis';
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="My Progress"
        subtitle="Track your completed learning roadmap tasks and skill readiness history."
      />

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card p-4">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center mb-3">
            <CheckSquare className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {completedCount}/{tasks.length}
          </p>
          <p className="text-xs text-gray-500">Tasks Completed ({completionPct}%)</p>
        </div>

        <div className="card p-4">
          <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center mb-3">
            <Map className="w-5 h-5 text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{roadmaps.length}</p>
          <p className="text-xs text-gray-500">Active Learning Roadmaps</p>
        </div>

        <div className="card p-4">
          <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center mb-3">
            <BarChart3 className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {latestScore !== null ? `${latestScore}%` : '—'}
          </p>
          <p className="text-xs text-gray-500">Latest Readiness Score</p>
        </div>
      </div>

      {/* Overall Progress Bar */}
      {tasks.length > 0 && (
        <div className="card p-5 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-800">Overall Roadmap Completion</span>
            <span className="text-sm font-bold text-emerald-600">{completionPct}%</span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-3 bg-emerald-600 rounded-full transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Roadmap Checklists */}
      <div className="space-y-6 mb-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Roadmap Tasks</h2>
          <Link to="/roadmap" className="text-sm text-emerald-600 font-medium hover:underline flex items-center gap-1">
            Open Roadmap <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {roadmaps.length === 0 ? (
          <div className="card p-8 text-center text-gray-500">
            <Map className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm mb-4">You haven't generated a learning roadmap yet.</p>
            <Link to="/roadmap" className="btn-primary inline-block text-sm">
              Generate Roadmap →
            </Link>
          </div>
        ) : (
          roadmaps.map((rm) => {
            const rmTasks = tasks.filter((t) => t.roadmap_id === rm.id);
            const rmDone = rmTasks.filter((t) => t.is_completed).length;

            return (
              <div key={rm.id} className="card overflow-hidden">
                <div className="bg-emerald-600 px-5 py-3 flex items-center justify-between text-white">
                  <h3 className="font-semibold text-sm">{rm.title || 'Learning Roadmap'}</h3>
                  <span className="text-xs text-emerald-100">
                    {rmDone} / {rmTasks.length} done
                  </span>
                </div>
                <div className="divide-y divide-gray-100">
                  {rmTasks.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleTask(task)}
                      className={`flex items-start gap-3 px-5 py-3.5 cursor-pointer hover:bg-gray-50 transition-colors ${
                        task.is_completed ? 'bg-green-50/40' : ''
                      }`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {task.is_completed ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <Circle className="w-5 h-5 text-gray-300" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                            Week {task.week}
                          </span>
                          <p
                            className={`text-sm font-medium ${
                              task.is_completed ? 'line-through text-gray-400' : 'text-gray-900'
                            }`}
                          >
                            {task.title}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{task.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Saved Gap Reports History */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Saved Skill Gap Reports</h2>
          <Link to="/gap-report" className="text-sm text-emerald-600 font-medium hover:underline flex items-center gap-1">
            New Analysis <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {reports.length === 0 ? (
          <div className="card p-6 text-center text-gray-500 text-sm">
            No saved skill gap reports yet. Save a report from Skill Gap Report to track improvement over time.
          </div>
        ) : (
          <div className="card divide-y divide-gray-100">
            {reports.map((rep) => (
              <div key={rep.id} className="px-5 py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{getReportLabel(rep)}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3 h-3" />
                    {new Date(rep.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold px-2.5 py-1 rounded-full ${
                      rep.readiness_score >= 70
                        ? 'bg-green-100 text-green-700'
                        : rep.readiness_score >= 45
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {rep.readiness_score}% Ready
                  </span>
                  <Link
                    to={
                      rep.job_description_id
                        ? `/gap-report?job=${rep.job_description_id}`
                        : `/gap-report?role=${rep.career_role_id || CAREER_ROLES[0].id}`
                    }
                    className="text-xs text-emerald-600 hover:underline font-medium"
                  >
                    View →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
