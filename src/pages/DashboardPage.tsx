import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Map,
  CheckSquare,
  ArrowRight,
  TrendingUp,
  Briefcase,
  FileText,
  Zap,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { LoadingSpinner } from '../components/LoadingSpinner';

interface Stats {
  skillCount: number;
  projectCount: number;
  reportCount: number;
  roadmapCount: number;
  tasksCompleted: number;
  totalTasks: number;
  latestScore: number | null;
}

const quickLinks = [
  { to: '/cv-analyzer', icon: Zap, label: 'Analyze CV / Project', desc: 'Extract skills from your CV or project description', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { to: '/job-analyzer', icon: FileText, label: 'Analyze Job Description', desc: 'Paste a job listing and extract required skills', color: 'text-teal-600', bg: 'bg-teal-50' },
  { to: '/gap-report', icon: BarChart3, label: 'View Skill Gap Report', desc: 'See your skill gaps vs career requirements', color: 'text-green-600', bg: 'bg-green-50' },
  { to: '/roadmap', icon: Map, label: 'My Learning Roadmap', desc: 'See your personalized learning plan', color: 'text-emerald-700', bg: 'bg-emerald-100' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    skillCount: 0, projectCount: 0, reportCount: 0,
    roadmapCount: 0, tasksCompleted: 0, totalTasks: 0, latestScore: null,
  });
  const [loading, setLoading] = useState(true);
  const name = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Student';

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;
      try {
        const [skills, projects, reports, roadmaps, tasks] = await Promise.all([
          supabase.from('student_skills').select('id', { count: 'exact' }).eq('student_id', user.id),
          supabase.from('projects').select('id', { count: 'exact' }).eq('student_id', user.id),
          supabase.from('skill_gap_reports').select('id, readiness_score', { count: 'exact' }).eq('student_id', user.id).order('created_at', { ascending: false }).limit(1),
          supabase.from('learning_roadmaps').select('id', { count: 'exact' }).eq('student_id', user.id),
          supabase.from('roadmap_tasks').select('is_completed').eq('student_id', user.id),
        ]);
        const completed = (tasks.data || []).filter((t: any) => t.is_completed).length;
        setStats({
          skillCount: skills.count || 0,
          projectCount: projects.count || 0,
          reportCount: reports.count || 0,
          roadmapCount: roadmaps.count || 0,
          tasksCompleted: completed,
          totalTasks: (tasks.data || []).length,
          latestScore: reports.data?.[0]?.readiness_score ?? null,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, [user]);

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${name}! 👋`}
        subtitle="Here's an overview of your skill gap analysis progress."
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Skills Added', value: stats.skillCount, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Projects', value: stats.projectCount, icon: Briefcase, color: 'text-teal-600', bg: 'bg-teal-50' },
          { label: 'Gap Reports', value: stats.reportCount, icon: BarChart3, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Tasks Done', value: `${stats.tasksCompleted}/${stats.totalTasks}`, icon: CheckSquare, color: 'text-emerald-700', bg: 'bg-emerald-100' },
        ].map((s, i) => (
          <div key={i} className="card p-4">
            <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
              <s.icon className={`w-4.5 h-4.5 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Readiness Score */}
      {stats.latestScore !== null && (
        <div className="card p-5 mb-8 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm font-medium">Latest Skill Readiness Score</p>
              <p className="text-4xl font-bold mt-1">{stats.latestScore}%</p>
              <p className="text-emerald-100 text-sm mt-1">Based on your most recent gap analysis</p>
            </div>
            <BarChart3 className="w-16 h-16 text-emerald-200" />
          </div>
          <div className="mt-4">
            <div className="h-2 bg-emerald-400 rounded-full">
              <div
                className="h-2 bg-white rounded-full transition-all"
                style={{ width: `${stats.latestScore}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {quickLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="card p-4 flex items-center gap-4 hover:shadow-md transition-shadow group"
          >
            <div className={`w-10 h-10 rounded-lg ${link.bg} flex items-center justify-center flex-shrink-0`}>
              <link.icon className={`w-5 h-5 ${link.color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 text-sm">{link.label}</p>
              <p className="text-xs text-gray-500 truncate">{link.desc}</p>
            </div>
            <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 flex-shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
