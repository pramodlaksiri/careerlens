import type { SkillGapItem, StudentSkill, RoleSkill, ExtractedSkill } from '../types';

export function calculateGapPriority(gap: number): 'high' | 'moderate' | 'low' | 'met' {
  if (gap <= 0) return 'met';
  if (gap === 1) return 'low';
  if (gap === 2) return 'moderate';
  return 'high';
}

export function calculateSkillGaps(
  studentSkills: StudentSkill[],
  requiredSkills: (RoleSkill | ExtractedSkill & { skill?: { name: string } })[],
  skillMap: Record<string, string> // skill_id -> skill_name
): SkillGapItem[] {
  const studentSkillMap: Record<string, number> = {};
  studentSkills.forEach((ss) => {
    studentSkillMap[ss.skill_id] = ss.level;
  });

  const gaps: SkillGapItem[] = [];

  requiredSkills.forEach((req: any) => {
    const skillName = req.skill?.name || req.name || skillMap[req.skill_id] || 'Unknown';
    const studentLevel = req.skill_id ? (studentSkillMap[req.skill_id] || 0) : 0;
    const requiredLevel = req.required_level;
    const gap = requiredLevel - studentLevel;

    gaps.push({
      skill_name: skillName,
      student_level: studentLevel,
      required_level: requiredLevel,
      gap,
      priority: calculateGapPriority(gap),
    });
  });

  return gaps.sort((a, b) => b.gap - a.gap);
}

export function calculateReadinessScore(gaps: SkillGapItem[]): number {
  if (gaps.length === 0) return 0;

  let totalRequired = 0;
  let totalAchieved = 0;

  gaps.forEach((g) => {
    totalRequired += g.required_level;
    totalAchieved += Math.min(g.student_level, g.required_level);
  });

  return Math.round((totalAchieved / totalRequired) * 100);
}

export function findStudentSkillLevel(
  studentSkillMap: Record<string, number>,
  requiredSkillName: string
): number {
  if (studentSkillMap[requiredSkillName] !== undefined) {
    return studentSkillMap[requiredSkillName];
  }

  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/\.js\b/g, '')
      .replace(/[^a-z0-9+/&\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const target = normalize(requiredSkillName);

  // Split composite names like "Java / Python" or "SQL & Databases" into parts
  const targetParts = target
    .split(/[/&,]|\band\b/)
    .map((p) => p.trim())
    .filter((p) => p.length > 1);

  let bestLevel = 0;

  for (const [studentSkill, level] of Object.entries(studentSkillMap)) {
    const normStudent = normalize(studentSkill);
    if (normStudent === target) {
      return level;
    }

    const studentParts = normStudent
      .split(/[/&,]|\band\b/)
      .map((p) => p.trim())
      .filter((p) => p.length > 1);

    const hasMatch =
      targetParts.some((tp) => studentParts.includes(tp) || normStudent === tp) ||
      studentParts.some((sp) => target === sp) ||
      (target.includes('sql') && normStudent.includes('sql')) ||
      (target.includes('git') && normStudent.includes('git')) ||
      (target.includes('react') && normStudent.includes('react')) ||
      (target.includes('html') && normStudent.includes('html')) ||
      (target.includes('css') && normStudent.includes('css')) ||
      (target.includes('python') && normStudent.includes('python')) ||
      (target.includes('rest api') && normStudent.includes('rest api')) ||
      (target.includes('test') && normStudent.includes('test') && target === normStudent);

    if (hasMatch && level > bestLevel) {
      bestLevel = level;
    }
  }

  return bestLevel;
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'high': return '#ef4444';
    case 'moderate': return '#f59e0b';
    case 'low': return '#3b82f6';
    case 'met': return '#22c55e';
    default: return '#6b7280';
  }
}

export function getLevelLabel(level: number): string {
  switch (level) {
    case 0: return 'None';
    case 1: return 'Beginner';
    case 2: return 'Basic';
    case 3: return 'Intermediate';
    case 4: return 'Advanced';
    case 5: return 'Expert';
    default: return 'Unknown';
  }
}
