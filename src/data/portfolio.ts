export interface ExperienceItem {
  company: string;
  role: string;
  date: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  tags: string[];
  href?: string;
}

export interface EducationItem {
  school: string;
  program: string;
}

export const projects: ProjectItem[] = [
  {
    title: "CUDA Optimization",
    description: "Exploring GPU acceleration for deep learning inference.",
    tags: ["CUDA", "C++", "GPU"],
  },
  {
    title: "Discord Music Bot",
    description: "A cloud-hosted music bot for Discord.",
    tags: ["Node.js", "AWS", "API"],
  },
];

export const experience: ExperienceItem[] = [
  { company: "TSMC", role: "Software Development Engineer Intern", date: "2026" },
  { company: "Micron Technology", role: "Industry Capstone", date: "2026" },
  { company: "CAST Lab", role: "Research Assistant", date: "2022–2024" },
];

export const education: EducationItem[] = [
  {
    school: "University of Washington",
    program: "Electrical & Computer Engineering",
  },
  {
    school: "National Central University",
    program: "Computer Science",
  },
];
