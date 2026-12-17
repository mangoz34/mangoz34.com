"use client";
import { useEffect, useState } from "react";
import SegmentedControl from "../ui/SegmentedControl";
import { FiSun, FiMonitor, FiMoon } from "react-icons/fi";
type Theme = "system" | "light" | "dark";
const options = [
  { value: "light", label: "Light", Icon: FiSun },
  { value: "system", label: "System", Icon: FiMonitor },
  { value: "dark", label: "Dark", Icon: FiMoon },
] as const;

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    const saved = document.documentElement.dataset.theme;
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);
  function change(value: Theme) {
    setTheme(value);
    if (value === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = value;
    try { localStorage.setItem("theme", value); } catch {}
  }
  return (
    <SegmentedControl
      className="theme-switch"
      label="Color theme"
      data-selection={theme}
      value={theme}
      onChange={change}
      indicator={<span className="theme-thumb" aria-hidden="true" />}
      options={options.map(({ value, label, Icon }) => ({
        value,
        label: label + " theme",
        title: label,
        content: <Icon aria-hidden="true" size={16} />,
      }))}
    />
  );
}
