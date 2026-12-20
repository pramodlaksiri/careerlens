import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, CheckSquare, BarChart3, Palette, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { CAREER_ROLES } from '../lib/careerData';

const iconMap: Record<string, React.ComponentType<any>> = {
  Code2, CheckSquare, BarChart3, Palette,
};

const colorMap: Record<string, { bg: string; text: string; border: string; badge: string; bar: string }> = {
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
  green: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200', badge: 'bg-green-100 text-green-700', bar: 'bg-green-500' },
  teal: { bg: 'bg-teal-50', text: 'text-teal-600', border: 'border-teal-200', badge: 'bg-teal-100 text-teal-700', bar: 'bg-teal-500' },
  pink: { bg: 'bg-lime-50', text: 'text-lime-700', border: 'border-lime-200', badge: 'bg-lime-100 text-lime-700', bar: 'bg-lime-500' },
};

export function CareerLibraryPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const navigate = useNavigate();

  return (
    <div>
      <PageHeader
        title="Career Library"
        subtitle="Explore IT career paths and their required skills. Select a role to analyze your skill gap."
      />

      <div className="grid md:grid-cols-2 gap-5">
        {CAREER_ROLES.map((role) => {
          const Icon = iconMap[role.icon];
          const colors = colorMap[role.color];
          const isSelected = selected === role.id;

          return (
            <div
              key={role.id}
              className={`card p-5 cursor-pointer transition-all border-2 ${
                isSelected ? `${colors.border} shadow-md` : 'border-transparent hover:shadow-md'
              }`}
              onClick={() => setSelected(isSelected ? null : role.id)}
            >
              <div className="flex items-start gap-4 mb-4">
                <div className={`w-10 h-10 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-5 h-5 ${colors.text}`} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{role.title}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">{role.description}</p>
                </div>
              </div>

              {/* Required Skills */}
              <div className="space-y-2">
                {role.required_skills.map((skill, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-gray-700">{skill.name}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((l) => (
                        <div
                          key={l}
                          className={`w-4 h-1.5 rounded-sm ${
                            l <= skill.required_level ? colors.bar : 'bg-gray-200'
                          }`}
                        />
                      ))}
                      <span className="text-xs text-gray-400 ml-1">{skill.required_level}/5</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Analyze Button */}
              <button
                className={`mt-4 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                  colors.bg
                } ${colors.text} hover:opacity-80`}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/gap-report?role=${role.id}`);
                }}
              >
                Analyze My Gap for This Role <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
