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
    description: "Exploring GPU inference performance through custom CUDA kernels and memory optimization.",
    tags: ["CUDA", "C++", "GPU"],
  },
  {
    title: "Discord Music Bot",
    icon: "music",
    description: "A cloud-hosted Discord music bot built with Node.js and deployed on AWS.",
    tags: ["Node.js", "AWS", "API"],
  },
  {
    title: "ReRAM Computing-in-Memory",
    icon: "layers",
    description: "Research into computing-in-memory architectures for efficient data processing.",
    tags: ["Computer Architecture", "Research"],
  },
  {
    title: "mangoz34.com",
    icon: "globe",
    description: "I built a globe so you can pick a city and see what I photographed there.",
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
  { title: "Backend & Distributed Systems", description: "Building reliable services and exploring how systems communicate." },
  { title: "Cloud Infrastructure & DevOps", description: "Deployment, automation, and the infrastructure behind software." },
  { title: "High Performance Computing", description: "Understanding performance through parallelism and memory behavior." },
  { title: "Computer Architecture", description: "Exploring the relationship between hardware and software." },
];

export const toolGroups = [
  { title: "Languages", tools: ["Python", "C++", "TypeScript", "Java"] },
  { title: "Infrastructure", tools: ["Docker", "Kubernetes", "AWS", "Azure", "Linux"] },
  { title: "Development", tools: ["React", "Next.js", "Node.js", "Git", "CUDA"] },
];
