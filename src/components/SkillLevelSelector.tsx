interface Props {
  level: number;
  onChange: (level: number) => void;
  disabled?: boolean;
}

const levels = [
  { value: 1, label: 'Beginner', color: 'bg-red-400' },
  { value: 2, label: 'Basic', color: 'bg-orange-400' },
  { value: 3, label: 'Intermediate', color: 'bg-yellow-400' },
  { value: 4, label: 'Advanced', color: 'bg-blue-400' },
  { value: 5, label: 'Expert', color: 'bg-green-500' },
];

export function SkillLevelSelector({ level, onChange, disabled }: Props) {
  return (
    <div className="flex gap-1 items-center">
      {levels.map((l) => (
        <button
          key={l.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(l.value)}
          title={l.label}
          className={`w-6 h-6 rounded-sm transition-all ${
            level >= l.value
              ? l.color
              : 'bg-gray-200'
          } ${!disabled ? 'hover:opacity-80 cursor-pointer' : 'cursor-default'}`}
        />
      ))}
      <span className="text-xs text-gray-500 ml-1">
        {level > 0 ? levels[level - 1]?.label : 'Not set'}
      </span>
    </div>
  );
}
