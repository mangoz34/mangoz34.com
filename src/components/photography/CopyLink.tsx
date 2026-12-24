import { useEffect, useState } from "react";
import { FiCheck, FiLink } from "react-icons/fi";
import { photoLink } from "./galleryNavigation";

export default function CopyLink({ id }: { id: string }) {
  const [result, setResult] = useState("");
  useEffect(() => {
    setResult("");
  }, [id]);
  useEffect(() => {
    if (result !== "Copied") return;
    const timer = setTimeout(() => setResult(""), 1800);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    const link = photoLink(window.location.origin, id);
    try {
      await navigator.clipboard.writeText(link);
      setResult("Copied");
    } catch {
      setResult(link);
    }
  }

  return (
    <div className="photo-share">
      <button type="button" onClick={copy} className="lightbox-btn" aria-label="Copy link" title="Copy link">
        {result === "Copied" ? <FiCheck /> : <FiLink />}
      </button>
      <span role="status">{result === "Copied" && "Copied"}</span>
      {result && result !== "Copied" && (
        <input readOnly aria-label="Photo link" value={result} autoFocus onFocus={e => e.target.select()} />
      )}
    </div>
  );
}
