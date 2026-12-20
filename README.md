# CareerLens – Academic-to-Industry Skill Gap Analyzer

> ICT Expo 5.0 Project | AI-Powered Career Readiness Platform for University Students

CareerLens helps IT students identify the gap between their current skills and industry job requirements, with personalized AI-generated learning roadmaps.

---

## 🚀 Features

| Feature | Description |
|---|---|
| **CV & Project Analyzer** | AI extracts skills from your project descriptions / CV text |
| **Job Description Analyzer** | Paste any job listing — AI extracts required skills instantly |
| **Skill Gap Dashboard** | Visual bar chart + gap table comparing your skills vs job requirements |
| **Personalized Roadmap** | AI generates a week-by-week learning plan based on your gaps |
| **Progress Tracker** | Mark tasks as done and track your learning journey |

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| UI | Tailwind CSS + Lucide Icons |
| Charts | Recharts |
| Backend / DB | Supabase (PostgreSQL + Auth + Edge Functions) |
| AI | Google Gemini 1.5 Flash API |
| Deployment | Vercel |

---

## ⚙️ Setup Instructions

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/skilltrace.git
cd skilltrace
npm install
```

### 2. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Go to **SQL Editor** → paste contents of `supabase/migrations/001_initial_schema.sql` → Run
3. Go to **Settings → API** → copy your **Project URL** and **Anon Key**

### 3. Set Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

### 4. Configure Gemini AI (for AI features)

1. Get a free API key from [aistudio.google.com](https://aistudio.google.com)
2. In Supabase Dashboard → **Edge Functions → Secrets**, add:
   - Name: `GEMINI_API_KEY`
   - Value: your Gemini API key

### 5. Deploy Edge Functions

```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy analyze-job
supabase functions deploy analyze-cv
supabase functions deploy generate-roadmap
```

### 6. Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 📁 Project Structure

```
src/
├── components/     # Sidebar, AppLayout, shared UI
├── pages/          # One file per page/route
├── lib/            # Supabase client, career data
├── hooks/          # useAuth hook
├── types/          # TypeScript types
└── utils/          # Gap calculator (pure logic, no AI)

supabase/
├── functions/      # Gemini AI edge functions
└── migrations/     # Database schema SQL
```

---

## 🎓 ICT Expo Demo Flow

1. Register as a BICT student
2. Fill in profile: degree, skills, projects
3. Go to **CV Analyzer** → paste project description → AI extracts skills
4. Go to **Job Analyzer** → paste a Junior SE job description → AI extracts requirements
5. Go to **Skill Gap Report** → see visual comparison + readiness score
6. Click **Generate My Roadmap** → get personalized 4-week plan
7. Mark tasks as complete → see progress update

---

## ⚠️ Important Notes

- The **Skill Readiness Score** is an **indicative metric** based on predefined criteria — not a guarantee of job success.
- AI features work without an API key (demo mode shows sample data).
- Skill gap calculations use **pure programming logic** (not AI) for reliability.
