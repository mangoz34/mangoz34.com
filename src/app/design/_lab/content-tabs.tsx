"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import styles from "../preview.module.css";

type Tab = { id: string; label: string; content: ReactNode; disabled?: boolean };

interface Props {
  label: string;
  tabs: readonly Tab[];
}

/** Local candidate: manual-activation tabs for panels, not filtering. */
export default function ContentTabs({ label, tabs }: Props) {
  const instance = useId();
  const first = tabs.find(tab => !tab.disabled)?.id;
  const [selection, setSelection] = useState(first);
  const [roving, setRoving] = useState(first);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const selected = tabs.some(tab => tab.id === selection && !tab.disabled) ? selection : first;
  const tabbable = tabs.some(tab => tab.id === roving && !tab.disabled) ? roving : selected;

  function move(event: KeyboardEvent<HTMLButtonElement>, id: string) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const enabled = tabs.filter(tab => !tab.disabled);
    const index = enabled.findIndex(tab => tab.id === id);
    if (index < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    let next: number;
    switch (event.key) {
      case "Home": next = 0; break;
      case "End": next = enabled.length - 1; break;
      case "ArrowLeft": next = index + (rtl ? 1 : -1); break;
      case "ArrowRight": next = index + (rtl ? -1 : 1); break;
      default: return;
    }
    event.preventDefault();
    const target = enabled[(next + enabled.length) % enabled.length].id;
    setRoving(target);
    buttons.current.get(target)?.focus();
  }

  if (!first) return null;
  return (
    <div>
      <div
        className={styles.tabList}
        role="tablist"
        aria-label={label}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setRoving(selected);
        }}
      >
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${instance}-tab-${tab.id}`}
            aria-controls={`${instance}-panel-${tab.id}`}
            aria-selected={tab.id === selected}
            tabIndex={!tab.disabled && tab.id === tabbable ? 0 : -1}
            disabled={tab.disabled}
            ref={(button) => {
              if (button) buttons.current.set(tab.id, button);
              else buttons.current.delete(tab.id);
            }}
            onFocus={() => setRoving(tab.id)}
            onKeyDown={event => move(event, tab.id)}
            onClick={() => {
              setSelection(tab.id);
              setRoving(tab.id);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map(tab => (
        <div
          className={styles.tabPanel}
          key={tab.id}
          id={`${instance}-panel-${tab.id}`}
          aria-labelledby={`${instance}-tab-${tab.id}`}
          role="tabpanel"
          tabIndex={tab.id === selected ? 0 : -1}
          hidden={tab.id !== selected}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
