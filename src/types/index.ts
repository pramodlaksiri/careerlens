export interface Student {
  id: string;
  email: string;
  name: string;
  degree: string;
  year: number;
  university: string;
  created_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
}

export interface StudentSkill {
  id: string;
  student_id: string;
  skill_id: string;
  level: number; // 1-5
  skill?: Skill;
}

export interface Project {
  id: string;
  student_id: string;
  title: string;
  description: string;
  tech_used: string[];
  created_at: string;
}

export interface CareerRole {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
}

export interface RoleSkill {
  id: string;
  role_id: string;
  skill_id: string;
  required_level: number; // 1-5
  skill?: Skill;
}

export interface JobDescription {
  id: string;
  student_id: string;
  raw_text: string;
  job_role: string;
  extracted_skills: ExtractedSkill[];
  created_at: string;
}

export interface ExtractedSkill {
  name: string;
  required_level: number;
  confirmed: boolean;
}

export interface SkillGapItem {
  skill_name: string;
  student_level: number;
  required_level: number;
  gap: number;
  priority: 'high' | 'moderate' | 'low' | 'met';
}

export interface SkillGapReport {
  id: string;
  student_id: string;
  career_role_id?: string;
  job_description_id?: string;
  readiness_score: number;
  gaps: SkillGapItem[];
  created_at: string;
}

export interface RoadmapTask {
  id: string;
  roadmap_id: string;
  week: number;
  title: string;
  description: string;
  is_completed: boolean;
}

export interface LearningRoadmap {
  id: string;
  student_id: string;
  report_id: string;
  title: string;
  tasks: RoadmapTask[];
  created_at: string;
}
