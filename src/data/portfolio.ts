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
  map?: string;
  icon?: "cpu" | "music" | "layers" | "globe";
}

export interface EducationItem {
  school: string;
  program: string;
}

export const projects: ProjectItem[] = [
  {
    title: "ResNet-18 CUDA Optimization",
    icon: "cpu",
    description: "Custom CUDA kernels and memory optimizations for ResNet-18 inference.",
    tags: ["CUDA", "C++", "GPU"],
  },
  {
    title: "Discord Music Bot",
    icon: "music",
    description: "A Discord bot for playing music, written in Node.js and hosted on AWS.",
    tags: ["Node.js", "AWS", "API"],
  },
  {
    title: "ReRAM Computing-in-Memory",
    icon: "layers",
    description: "Research on how ReRAM can perform calculations where the data is stored.",
    tags: ["Computer Architecture", "Research"],
  },
  {
    title: "mangoz34.com",
    icon: "globe",
    description: "I made two globes for this site. One shows where I took photos and the other shows where I flew.",
    map: "/photography/#photo-map",
    tags: ["Next.js", "TypeScript", "React"],
    href: "https://github.com/mangoz34/mangoz34.com",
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

export const technicalInterests = [
  "Backends and distributed systems",
  "Cloud infrastructure and DevOps",
  "High-performance computing",
  "Computer architecture",
];

export const toolGroups = [
  { title: "Languages", tools: ["Python", "C++", "TypeScript", "Java"] },
  { title: "Infrastructure", tools: ["Docker", "Kubernetes", "AWS", "Azure", "Linux"] },
  { title: "Development", tools: ["React", "Next.js", "Node.js", "Git", "CUDA"] },
];
