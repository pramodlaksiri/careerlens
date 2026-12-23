interface SkillRule {
  name: string;
  pattern: RegExp;
}

const SKILL_RULES: SkillRule[] = [
  { name: 'Java', pattern: /\bjava\b(?!script)/i },
  { name: 'Python', pattern: /\bpython\b/i },
  { name: 'JavaScript', pattern: /\b(javascript|js|ecmascript)\b/i },
  { name: 'TypeScript', pattern: /\b(typescript|ts)\b/i },
  { name: 'C / C++', pattern: /(?:^|[\s,/(])(c\+\+|cpp|c\/c\+\+)(?=$|[\s,)/.;:])/i },
  { name: 'C# / .NET', pattern: /(?:^|[\s,/(])(c#|c\s*sharp|\.net|asp\.net)(?=$|[\s,)/.;:])/i },
  { name: 'PHP', pattern: /\b(php|laravel)\b/i },
  { name: 'Flutter / Dart', pattern: /\b(flutter|dart)\b/i },
  { name: 'Kotlin / Android', pattern: /\b(kotlin|android)\b/i },
  { name: 'HTML & CSS', pattern: /\b(html|html5|css|css3|scss|sass)\b/i },
  { name: 'React', pattern: /\b(react|react\.js|reactjs|next\.js|nextjs)\b/i },
  { name: 'Angular', pattern: /\bangular\b/i },
  { name: 'Vue.js', pattern: /\b(vue|vue\.js|vuejs)\b/i },
  { name: 'Tailwind CSS', pattern: /\btailwind(\s*css)?\b/i },
  { name: 'Node.js', pattern: /\b(node|node\.js|nodejs|express|express\.js)\b/i },
  { name: 'Spring Boot', pattern: /\b(spring\s*boot|spring\s*framework|hibernate)\b/i },
  { name: 'Django / FastAPI', pattern: /\b(django|flask|fastapi)\b/i },
  { name: 'REST APIs', pattern: /\b(rest|restful|rest\s*api|api\s*development|apis)\b/i },
  { name: 'GraphQL', pattern: /\bgraphql\b/i },
  { name: 'SQL & Databases', pattern: /\b(sql|rdbms|database|databases|jdbc)\b/i },
  { name: 'MySQL', pattern: /\bmysql\b/i },
  { name: 'PostgreSQL', pattern: /\b(postgres|postgresql)\b/i },
  { name: 'MongoDB', pattern: /\b(mongodb|mongo|nosql)\b/i },
  { name: 'Firebase / Supabase', pattern: /\b(firebase|supabase)\b/i },
  { name: 'Git & GitHub', pattern: /\b(git|github|gitlab|bitbucket|version\s*control)\b/i },
  { name: 'Docker', pattern: /\b(docker|containers?|kubernetes|k8s)\b/i },
  { name: 'Cloud (AWS / Azure / GCP)', pattern: /\b(aws|amazon\s*web\s*services|azure|gcp|google\s*cloud)\b/i },
  { name: 'Linux / CLI', pattern: /\b(linux|unix|bash|shell\s*scripting)\b/i },
  { name: 'CI/CD', pattern: /\b(ci\/cd|github\s*actions|jenkins)\b/i },
  { name: 'API Testing (Postman)', pattern: /\b(postman|swagger|openapi|api\s*testing)\b/i },
  { name: 'Unit Testing', pattern: /\b(unit\s*test(ing)?|junit|jest|vitest|pytest|mockito|tdd)\b/i },
  { name: 'Manual Testing', pattern: /\b(manual\s*test(ing)?|test\s*cases?|regression\s*testing|qa\s*testing)\b/i },
  { name: 'Selenium / Playwright', pattern: /\b(selenium|playwright|cypress|automation\s*testing)\b/i },
  { name: 'Bug Tracking (Jira)', pattern: /\b(jira|bugzilla|trello|bug\s*tracking)\b/i },
  { name: 'Figma', pattern: /\bfigma\b/i },
  { name: 'UI Design Principles', pattern: /\b(ui\s*design|ux\s*design|ui\/ux|design\s*systems?|typography)\b/i },
  { name: 'Wireframing & Prototyping', pattern: /\b(wirefram(e|ing)|prototyp(e|ing)|mockups?)\b/i },
  { name: 'User Research', pattern: /\b(user\s*research|usability\s*testing|personas|user\s*flows?)\b/i },
  { name: 'Adobe XD / Sketch', pattern: /\b(adobe\s*xd|photoshop|illustrator|sketch)\b/i },
  { name: 'Python (Pandas/NumPy)', pattern: /\b(pandas|numpy|scikit-learn|matplotlib|jupyter)\b/i },
  { name: 'Data Visualization', pattern: /\b(data\s*visualization|charts|dashboards|matplotlib|seaborn)\b/i },
  { name: 'Power BI / Tableau', pattern: /\b(power\s*bi|tableau|looker)\b/i },
  { name: 'Excel / Google Sheets', pattern: /\b(excel|google\s*sheets|spreadsheets?)\b/i },
  { name: 'Statistics', pattern: /\b(statistics|statistical|probability|regression)\b/i },
  { name: 'Machine Learning', pattern: /\b(machine\s*learning|deep\s*learning|nlp|tensorflow|pytorch)\b/i },
  { name: 'Data Structures & Algorithms', pattern: /\b(data\s*structures|algorithms|oop|object[- ]oriented)\b/i },
  { name: 'Problem Solving', pattern: /\b(problem[- ]solving|analytical\s*skills|critical\s*thinking)\b/i },
  { name: 'Communication Skills', pattern: /\b(communication|teamwork|presentation|collaboration)\b/i },
  { name: 'Agile / Scrum', pattern: /\b(agile|scrum|kanban)\b/i },
];

const ROLE_PATTERNS: { title: string; pattern: RegExp }[] = [
  { title: 'QA / Quality Assurance Engineer', pattern: /\b(qa\s*engineer|quality\s*assurance|software\s*tester|test\s*engineer)\b/i },
  { title: 'Data Analyst', pattern: /\b(data\s*analyst|business\s*intelligence\s*analyst|bi\s*analyst)\b/i },
  { title: 'Data Scientist / ML Engineer', pattern: /\b(data\s*scientist|machine\s*learning\s*engineer|ai\s*engineer)\b/i },
  { title: 'UI/UX Designer', pattern: /\b(ui\/ux|ux\/ui|ui\s*designer|ux\s*designer|product\s*designer)\b/i },
  { title: 'Frontend Developer', pattern: /\b(frontend|front-end)\s*(developer|engineer)\b/i },
  { title: 'Backend Developer', pattern: /\b(backend|back-end)\s*(developer|engineer)\b/i },
  { title: 'Full Stack Developer', pattern: /\b(full\s*stack|full-stack)\s*(developer|engineer)\b/i },
  { title: 'DevOps / Cloud Engineer', pattern: /\b(devops|cloud\s*engineer|site\s*reliability|sre)\b/i },
  { title: 'Mobile App Developer', pattern: /\b(mobile\s*(app\s*)?developer|flutter\s*developer|android\s*developer|ios\s*developer)\b/i },
  { title: 'Cybersecurity Analyst', pattern: /\b(cyber\s*security|security\s*analyst|penetration\s*tester)\b/i },
  { title: 'Business Analyst', pattern: /\b(business\s*analyst)\b/i },
  { title: 'Software Engineer', pattern: /\b(software\s*engineer|software\s*developer|web\s*developer|programmer)\b/i },
];

function detectJobRole(text: string): string {
  const firstLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  for (const role of ROLE_PATTERNS) {
    if (role.pattern.test(text)) {
      // Preserve seniority prefix if present on first line
      const first = firstLines[0] || '';
      if (first.length <= 65 && role.pattern.test(first)) {
        return first.replace(/^[-•*#\s]+/, '');
      }
      if (/\b(intern|trainee)\b/i.test(text)) return `${role.title} Intern`;
      if (/\b(junior|associate|entry[- ]level)\b/i.test(text)) return `Junior ${role.title}`;
      if (/\b(senior|lead)\b/i.test(text)) return `Senior ${role.title}`;
      return role.title;
    }
  }

  const candidate = firstLines[0] || '';
  if (candidate.length >= 3 && candidate.length <= 60) {
    return candidate.replace(/^[-•*#\s]+/, '');
  }
  return 'IT Role';
}

function estimateRequiredLevel(text: string, skillMatchIndex: number): number {
  const windowStart = Math.max(0, skillMatchIndex - 45);
  const windowEnd = Math.min(text.length, skillMatchIndex + 65);
  const snippet = text.slice(windowStart, windowEnd).toLowerCase();

  if (/\b(expert|mastery|5\+\s*years|4\+\s*years|lead|architect)\b/.test(snippet)) return 5;
  if (/\b(strong|solid|proficiency|proficient|advanced|3\+\s*years|2\+\s*years|experience\s+with)\b/.test(snippet)) return 4;
  if (/\b(basic|familiarity|familiar|beginner|nice\s*to\s*have|plus|bonus|exposure)\b/.test(snippet)) return 2;
  if (/\b(intern|trainee|junior|entry)\b/i.test(text)) return 2;
  return 3;
}

export function localAnalyzeJob(text: string) {
  const job_role = detectJobRole(text);
  const required_skills: { name: string; required_level: number }[] = [];

  for (const rule of SKILL_RULES) {
    const match = rule.pattern.exec(text);
    if (match) {
      required_skills.push({
        name: rule.name,
        required_level: estimateRequiredLevel(text, match.index),
      });
    }
  }

  return {
    job_role,
    required_skills: required_skills.slice(0, 12),
  };
}

export function localAnalyzeCV(text: string) {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const skills: { name: string; evidence: string; suggested_level: number }[] = [];

  for (const rule of SKILL_RULES) {
    const matchingSentences = sentences.filter((s) => rule.pattern.test(s));
    if (matchingSentences.length > 0) {
      const evidenceLine = matchingSentences[0];
      const lower = matchingSentences.join(' ').toLowerCase();
      let level = 2;
      if (/\b(architected|designed|optimized|deployed|production|lead|advanced)\b/.test(lower) || matchingSentences.length >= 3) {
        level = 4;
      } else if (/\b(developed|built|implemented|created|integrated|managed|project)\b/.test(lower) || matchingSentences.length === 2) {
        level = 3;
      }
      skills.push({
        name: rule.name,
        evidence: evidenceLine.length > 120 ? `${evidenceLine.slice(0, 117)}...` : evidenceLine,
        suggested_level: level,
      });
    }
  }

  return { skills: skills.slice(0, 12) };
}

export function localGenerateRoadmap(
  roleTitle: string,
  gaps: { name: string; gap: number }[],
  studyHours: number
) {
  const targetGaps =
    gaps.length > 0
      ? gaps
      : [
          { name: `${roleTitle} Core Fundamentals`, gap: 3 },
          { name: 'Git & GitHub', gap: 2 },
          { name: 'Portfolio Mini-Project', gap: 2 },
          { name: 'Interview & Practical Prep', gap: 2 },
        ];

  const tasks: { week: number; title: string; description: string }[] = [];
  const totalWeeks = Math.max(4, Math.min(6, Math.ceil(targetGaps.length / 2)));

  for (let week = 1; week <= totalWeeks; week++) {
    const skillA = targetGaps[(week - 1) * 2 % targetGaps.length];
    const skillB = targetGaps[((week - 1) * 2 + 1) % targetGaps.length];

    tasks.push({
      week,
      title: `Learn ${skillA.name} Fundamentals`,
      description: `Spend ~${Math.ceil(studyHours * 0.5)} hrs studying ${skillA.name} concepts and complete hands-on exercises tailored for a ${roleTitle}.`,
    });
    tasks.push({
      week,
      title:
        skillB.name !== skillA.name
          ? `Practice ${skillB.name} with a Mini Task`
          : `Build a ${roleTitle} Mini-Project (${skillA.name})`,
      description:
        skillB.name !== skillA.name
          ? `Apply ${skillB.name} in a practical exercise and push your work to GitHub as portfolio evidence.`
          : `Build a small practical project combining ${skillA.name} for your ${roleTitle} portfolio.`,
    });
  }

  return { tasks };
}
