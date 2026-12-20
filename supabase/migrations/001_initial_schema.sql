-- CareerLens Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =====================
-- STUDENTS TABLE
-- =====================
create table if not exists students (
  id uuid references auth.users on delete cascade primary key,
  name text,
  degree text default 'BICT',
  year integer default 1,
  university text,
  created_at timestamptz default now()
);
alter table students enable row level security;
create policy "Users manage own profile" on students
  for all using (auth.uid() = id);

-- =====================
-- STUDENT SKILLS TABLE
-- (uses skill_name string directly — no foreign key needed for simplicity)
-- =====================
create table if not exists student_skills (
  id uuid default uuid_generate_v4() primary key,
  student_id uuid references auth.users on delete cascade not null,
  skill_name text not null,
  level integer check (level between 1 and 5) not null,
  created_at timestamptz default now(),
  unique (student_id, skill_name)
);
alter table student_skills enable row level security;
create policy "Users manage own skills" on student_skills
  for all using (auth.uid() = student_id);

-- =====================
-- PROJECTS TABLE
-- =====================
create table if not exists projects (
  id uuid default uuid_generate_v4() primary key,
  student_id uuid references auth.users on delete cascade not null,
  title text not null,
  description text,
  tech_used text[],
  created_at timestamptz default now()
);
alter table projects enable row level security;
create policy "Users manage own projects" on projects
  for all using (auth.uid() = student_id);

-- =====================
-- JOB DESCRIPTIONS TABLE
-- =====================
create table if not exists job_descriptions (
  id uuid default uuid_generate_v4() primary key,
  student_id uuid references auth.users on delete cascade not null,
  raw_text text,
  job_role text,
  extracted_skills jsonb default '[]',
  created_at timestamptz default now()
);
alter table job_descriptions enable row level security;
create policy "Users manage own job descriptions" on job_descriptions
  for all using (auth.uid() = student_id);

-- =====================
-- SKILL GAP REPORTS TABLE
-- =====================
create table if not exists skill_gap_reports (
  id uuid default uuid_generate_v4() primary key,
  student_id uuid references auth.users on delete cascade not null,
  career_role_id text,
  job_description_id uuid references job_descriptions(id) on delete set null,
  readiness_score integer default 0,
  results jsonb default '[]',
  created_at timestamptz default now()
);
alter table skill_gap_reports enable row level security;
create policy "Users manage own reports" on skill_gap_reports
  for all using (auth.uid() = student_id);

-- =====================
-- LEARNING ROADMAPS TABLE
-- =====================
create table if not exists learning_roadmaps (
  id uuid default uuid_generate_v4() primary key,
  student_id uuid references auth.users on delete cascade not null,
  career_role_id text,
  report_id uuid references skill_gap_reports(id) on delete set null,
  title text,
  created_at timestamptz default now()
);
alter table learning_roadmaps enable row level security;
create policy "Users manage own roadmaps" on learning_roadmaps
  for all using (auth.uid() = student_id);

-- =====================
-- ROADMAP TASKS TABLE
-- =====================
create table if not exists roadmap_tasks (
  id uuid default uuid_generate_v4() primary key,
  roadmap_id uuid references learning_roadmaps(id) on delete cascade not null,
  student_id uuid references auth.users on delete cascade not null,
  week integer not null,
  title text not null,
  description text,
  is_completed boolean default false,
  created_at timestamptz default now()
);
alter table roadmap_tasks enable row level security;
create policy "Users manage own tasks" on roadmap_tasks
  for all using (auth.uid() = student_id);
