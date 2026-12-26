"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { FiCheck, FiLink } from "react-icons/fi";
import Button from "./Button";
import IconButton from "./IconButton";

interface CopyActionProps {
  label: string;
  fieldLabel: string;
  target: string;
  getText: () => string;
  icon?: boolean;
  write?: (text: string) => Promise<void>;
}

type Result = { kind: "copied" } | { kind: "manual"; text: string };

function writeClipboard(text: string) {
  return navigator.clipboard.writeText(text);
}

// Keep the trigger mounted across target changes, but discard its old clipboard result.
export default function CopyAction({
  label, fieldLabel, target, getText, icon, write = writeClipboard,
}: CopyActionProps) {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<symbol | null>(null);

  useLayoutEffect(() => {
    setResult(null);
    setBusy(false);
    return () => { pending.current = null; };
  }, [target]);

  useLayoutEffect(() => {
    if (result?.kind === "manual" && button.current === document.activeElement) {
      input.current?.focus({ preventScroll: true });
    }
    if (result?.kind !== "copied") return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    const text = getText();
    const attempt = Symbol();
    pending.current = attempt;
    setBusy(true);
    setResult(null);
    try {
      await write(text);
      if (attempt === pending.current) setResult({ kind: "copied" });
    } catch {
      if (attempt === pending.current) setResult({ kind: "manual", text });
    } finally {
      if (attempt === pending.current) setBusy(false);
    }
  }

  const copied = result?.kind === "copied";
  const props = { ref: button, busy, onClick: copy };
  return (
    <>
      {icon ? (
        <IconButton {...props} label={label} title={label}>
          {copied ? <FiCheck aria-hidden="true" /> : <FiLink aria-hidden="true" />}
        </IconButton>
      ) : <Button {...props}>{label}</Button>}
      <span role="status">{copied && "Copied"}</span>
      {result?.kind === "manual" && (
        <input className="ui-field" ref={input} aria-label={fieldLabel} readOnly value={result.text}
          onFocus={event => event.currentTarget.select()} />
      )}
    </>
  );
}
