import { useEffect, useRef, useState } from "react";
import { FiCheck, FiLink } from "react-icons/fi";
import { photoLink } from "./galleryNavigation";
import IconButton from "../ui/IconButton";

export default function CopyLink({ id }: { id: string }) {
  const [result, setResult] = useState("");
  const request = useRef(0);
  useEffect(() => {
    setResult("");
    request.current++;
  }, [id]);
  useEffect(() => {
    if (result !== "Copied") return;
    const timer = setTimeout(() => setResult(""), 1800);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    const attempt = ++request.current;
    const link = photoLink(window.location.href, id);
    try {
      await navigator.clipboard.writeText(link);
      if (attempt === request.current) setResult("Copied");
    } catch {
      if (attempt === request.current) setResult(link);
    }
  }

  return (
    <div className="photo-share">
      <IconButton onClick={copy} label="Copy link" title="Copy link">
        {result === "Copied" ? <FiCheck aria-hidden="true" /> : <FiLink aria-hidden="true" />}
      </IconButton>
      <span role="status">{result === "Copied" && "Copied"}</span>
      {result && result !== "Copied" && (
        <input readOnly aria-label="Photo link" value={result} autoFocus onFocus={e => e.target.select()} />
      )}
    </div>
  );
}
