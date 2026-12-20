// Predefined career roles and their required skills
// This is the "Career Library" - seeded data

export const CAREER_ROLES = [
  {
    id: 'software-engineer',
    title: 'Software Engineer',
    description: 'Design, develop, and maintain software applications and systems.',
    icon: 'Code2',
    color: 'emerald',
    required_skills: [
      { name: 'Java / Python', required_level: 4 },
      { name: 'SQL & Databases', required_level: 4 },
      { name: 'Git & GitHub', required_level: 4 },
      { name: 'REST APIs', required_level: 4 },
      { name: 'Data Structures & Algorithms', required_level: 3 },
      { name: 'Unit Testing', required_level: 3 },
      { name: 'React / Angular', required_level: 3 },
      { name: 'Problem Solving', required_level: 4 },
    ],
  },
  {
    id: 'qa-engineer',
    title: 'QA Engineer',
    description: 'Ensure software quality through manual and automated testing strategies.',
    icon: 'CheckSquare',
    color: 'green',
    required_skills: [
      { name: 'Manual Testing', required_level: 4 },
      { name: 'Test Case Writing', required_level: 4 },
      { name: 'Selenium / Playwright', required_level: 3 },
      { name: 'SQL & Databases', required_level: 3 },
      { name: 'Bug Tracking (Jira)', required_level: 3 },
      { name: 'API Testing (Postman)', required_level: 3 },
      { name: 'Git & GitHub', required_level: 3 },
      { name: 'Agile / Scrum', required_level: 3 },
    ],
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    description: 'Analyze data to extract insights and support data-driven decision making.',
    icon: 'BarChart3',
    color: 'teal',
    required_skills: [
      { name: 'Python (Pandas/NumPy)', required_level: 4 },
      { name: 'SQL & Databases', required_level: 4 },
      { name: 'Data Visualization', required_level: 4 },
      { name: 'Excel / Google Sheets', required_level: 3 },
      { name: 'Statistics', required_level: 3 },
      { name: 'Power BI / Tableau', required_level: 3 },
      { name: 'Machine Learning Basics', required_level: 2 },
      { name: 'Communication Skills', required_level: 4 },
    ],
  },
  {
    id: 'uiux-designer',
    title: 'UI/UX Designer',
    description: 'Create user-centered designs for digital products with great user experience.',
    icon: 'Palette',
    color: 'pink',
    required_skills: [
      { name: 'Figma', required_level: 4 },
      { name: 'UI Design Principles', required_level: 4 },
      { name: 'User Research', required_level: 3 },
      { name: 'Wireframing & Prototyping', required_level: 4 },
      { name: 'HTML & CSS Basics', required_level: 3 },
      { name: 'Adobe XD / Sketch', required_level: 3 },
      { name: 'Usability Testing', required_level: 3 },
      { name: 'Color Theory & Typography', required_level: 3 },
    ],
  },
];

export const ALL_SKILLS = [
  // Programming Languages
  { name: 'Java', category: 'Programming' },
  { name: 'Python', category: 'Programming' },
  { name: 'JavaScript', category: 'Programming' },
  { name: 'TypeScript', category: 'Programming' },
  { name: 'C / C++', category: 'Programming' },
  { name: 'PHP', category: 'Programming' },
  // Frontend
  { name: 'HTML & CSS', category: 'Frontend' },
  { name: 'React', category: 'Frontend' },
  { name: 'Angular', category: 'Frontend' },
  { name: 'Vue.js', category: 'Frontend' },
  { name: 'Tailwind CSS', category: 'Frontend' },
  // Backend
  { name: 'Node.js', category: 'Backend' },
  { name: 'Spring Boot', category: 'Backend' },
  { name: 'REST APIs', category: 'Backend' },
  { name: 'GraphQL', category: 'Backend' },
  // Database
  { name: 'SQL & Databases', category: 'Database' },
  { name: 'MySQL', category: 'Database' },
  { name: 'PostgreSQL', category: 'Database' },
  { name: 'MongoDB', category: 'Database' },
  // Tools
  { name: 'Git & GitHub', category: 'Tools' },
  { name: 'Docker', category: 'Tools' },
  { name: 'Linux / CLI', category: 'Tools' },
  { name: 'Postman', category: 'Tools' },
  // Testing
  { name: 'Unit Testing', category: 'Testing' },
  { name: 'Manual Testing', category: 'Testing' },
  { name: 'Selenium', category: 'Testing' },
  // Design
  { name: 'Figma', category: 'Design' },
  { name: 'UI Design Principles', category: 'Design' },
  // Data
  { name: 'Data Analysis', category: 'Data' },
  { name: 'Machine Learning Basics', category: 'Data' },
  { name: 'Statistics', category: 'Data' },
  // Soft Skills
  { name: 'Problem Solving', category: 'Soft Skills' },
  { name: 'Communication Skills', category: 'Soft Skills' },
  { name: 'Agile / Scrum', category: 'Soft Skills' },
];
