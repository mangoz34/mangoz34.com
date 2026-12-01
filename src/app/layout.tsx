import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "../components/layout/ThemeToggle";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
export const metadata: Metadata = {
  title: { default: "Jerry Chung | mangoz34", template: "%s | Jerry Chung" },
  description: "A personal space for coding, photography, and curiosity.",
};
const themeScript = "try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:themeScript}} /></head>
    <body className={geist.variable + " " + mono.variable}>
      <a className="skip" href="#content">Skip to content</a>
      <header className="shell header"><Link className="brand" href="/">mangoz34<span>.</span></Link>
        <nav aria-label="Main navigation"><Link href="/coding">Coding</Link><Link href="/photography">Photography</Link><Link href="/about">About</Link><ThemeToggle /></nav>
      </header>
      <main id="content" className="shell">{children}</main>
      <footer className="shell footer"><span>© {new Date().getFullYear()} Jerry Chung</span><div className="links"><a href="https://github.com/mangoz34">GitHub</a><a href="https://www.linkedin.com/in/jchung34/">LinkedIn</a><a href="mailto:jerryh.chung@outlook.com">Email</a></div></footer>
    </body></html>;
}
