import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, GraduationCap, FolderOpen, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { PageHeader } from '../components/PageHeader';
import { SkillLevelSelector } from '../components/SkillLevelSelector';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ALL_SKILLS } from '../lib/careerData';

const DEGREES = ['BICT', 'BSc Computer Science', 'BSc Software Engineering', 'BEng IT', 'HND IT', 'Other'];
const YEARS = [1, 2, 3, 4];

export function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Profile state
  const [name, setName] = useState('');
  const [degree, setDegree] = useState('BICT');
  const [year, setYear] = useState(2);
  const [university, setUniversity] = useState('');

  // Skills state: { [skillName]: level }
  const [skillLevels, setSkillLevels] = useState<Record<string, number>>({});

  // Projects state
  const [projects, setProjects] = useState<{ title: string; description: string; tech: string }[]>([]);
  const [newProject, setNewProject] = useState({ title: '', description: '', tech: '' });

  const categories = [...new Set(ALL_SKILLS.map((s) => s.category))];

  useEffect(() => {
    async function load() {
      if (!user) return;
      setSaveError('');
      // Load profile
      const { data: profile, error: profileErr } = await supabase
        .from('students')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileErr) {
        setSaveError(`Database error: ${profileErr.message}`);
      } else if (profile) {
        setName(profile.name || '');
        setDegree(profile.degree || 'BICT');
        setYear(profile.year || 2);
        setUniversity(profile.university || '');
      } else {
        setName(user.user_metadata?.name || '');
      }

      // Load skills
      const { data: skills } = await supabase.from('student_skills').select('skill_name, level').eq('student_id', user.id);
      if (skills) {
        const map: Record<string, number> = {};
        skills.forEach((s: any) => { map[s.skill_name] = s.level; });
        setSkillLevels(map);
      }

      // Load projects
      const { data: proj } = await supabase.from('projects').select('*').eq('student_id', user.id);
      if (proj) {
        setProjects(proj.map((p: any) => ({ title: p.title, description: p.description, tech: p.tech_used?.join(', ') || '' })));
      }

      setLoading(false);
    }
    load();
  }, [user?.id]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSaved(false);
    setSaveError('');

    try {
      // Include pending project if user typed one without clicking "Add Project"
      let projectsToSave = projects;
      if (newProject.title.trim()) {
        projectsToSave = [...projects, { ...newProject }];
        setProjects(projectsToSave);
        setNewProject({ title: '', description: '', tech: '' });
      }

      // Upsert profile
      const { error: profileErr } = await supabase
        .from('students')
        .upsert({ id: user.id, name, degree, year, university });
      if (profileErr) throw profileErr;

      // Save skills (delete + insert)
      const { error: delSkillsErr } = await supabase.from('student_skills').delete().eq('student_id', user.id);
      if (delSkillsErr) throw delSkillsErr;

      const skillRows = Object.entries(skillLevels)
        .filter(([, level]) => level > 0)
        .map(([skill_name, level]) => ({ student_id: user.id, skill_name, level }));
      if (skillRows.length > 0) {
        const { error: insSkillsErr } = await supabase.from('student_skills').insert(skillRows);
        if (insSkillsErr) throw insSkillsErr;
      }

      // Save projects (delete + insert)
      const { error: delProjErr } = await supabase.from('projects').delete().eq('student_id', user.id);
      if (delProjErr) throw delProjErr;

      const projRows = projectsToSave.map((p) => ({
        student_id: user.id,
        title: p.title,
        description: p.description,
        tech_used: p.tech.split(',').map((t) => t.trim()).filter(Boolean),
      }));
      if (projRows.length > 0) {
        const { error: insProjErr } = await supabase.from('projects').insert(projRows);
        if (insProjErr) throw insProjErr;
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save profile to database.');
    } finally {
      setSaving(false);
    }
  };

  const addProject = () => {
    if (!newProject.title) return;
    setProjects([...projects, { ...newProject }]);
    setNewProject({ title: '', description: '', tech: '' });
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Add your academic details, skills and projects for accurate skill gap analysis."
        action={
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Profile'}
          </button>
        }
      />

      <div className="space-y-6">
        {saveError && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Could not save profile</p>
              <p className="text-xs mt-0.5">{saveError}</p>
            </div>
          </div>
        )}
        {/* Academic Info */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-gray-900">Academic Information</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Your name" />
            </div>
            <div>
              <label className="label">University</label>
              <input value={university} onChange={(e) => setUniversity(e.target.value)} className="input" placeholder="e.g. University of Moratuwa" />
            </div>
            <div>
              <label className="label">Degree Program</label>
              <select value={degree} onChange={(e) => setDegree(e.target.value)} className="input">
                {DEGREES.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Year of Study</label>
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="input">
                {YEARS.map((y) => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">My Skills</h2>
            <span className="text-xs text-gray-400">Rate yourself 1 (Beginner) to 5 (Expert)</span>
          </div>
          {categories.map((cat) => (
            <div key={cat} className="mb-5">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{cat}</h3>
              <div className="space-y-3">
                {ALL_SKILLS.filter((s) => s.category === cat).map((skill) => (
                  <div key={skill.name} className="flex items-center justify-between py-1">
                    <span className="text-sm text-gray-700 w-40">{skill.name}</span>
                    <SkillLevelSelector
                      level={skillLevels[skill.name] || 0}
                      onChange={(l) => setSkillLevels({ ...skillLevels, [skill.name]: l })}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Projects */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <FolderOpen className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-gray-900">My Projects</h2>
          </div>

          {/* Existing projects */}
          {projects.length > 0 && (
            <div className="space-y-3 mb-4">
              {projects.map((p, i) => (
                <div key={i} className="bg-gray-50 rounded-lg p-3 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-gray-900">{p.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{p.description}</p>
                    {p.tech && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {p.tech.split(',').map((t) => (
                          <span key={t} className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">{t.trim()}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setProjects(projects.filter((_, idx) => idx !== i))}
                    className="text-gray-400 hover:text-red-500 flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add new project */}
          <div className="border border-dashed border-gray-300 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Add a Project</h3>
            <div className="space-y-3">
              <input
                value={newProject.title}
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                className="input"
                placeholder="Project title"
              />
              <textarea
                value={newProject.description}
                onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                className="input resize-none h-20"
                placeholder="Describe what you built, technologies used, features implemented..."
              />
              <input
                value={newProject.tech}
                onChange={(e) => setNewProject({ ...newProject, tech: e.target.value })}
                className="input"
                placeholder="Technologies (e.g. Java, MySQL, HTML)"
              />
              <button onClick={addProject} className="btn-secondary flex items-center gap-2">
                <Plus className="w-4 h-4" /> Add Project
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
