import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transpileTsx } from "./tsx-harness.mjs";

const segmentedMod = transpileTsx("src/components/ui/SegmentedControl.tsx");
const modeSwitchMod = transpileTsx("src/components/photography/ModeSwitch.tsx", {
  "../ui/SegmentedControl": segmentedMod,
});
const galleryLayoutSwitchMod = transpileTsx(
  "src/components/photography/GalleryLayoutSwitch.tsx",
  { "./ModeSwitch": modeSwitchMod },
);

const SegmentedControl = segmentedMod.default;
const { nextSegmentIndex } = segmentedMod;
const { createModeSwitchDrag, DRAG_THRESHOLD_PX } = modeSwitchMod;
const GalleryLayoutSwitch = galleryLayoutSwitchMod.default;

test("GalleryLayoutSwitch renders both controlled layout choices with accessible semantics", () => {
  const masonryHtml = renderToStaticMarkup(
    React.createElement(GalleryLayoutSwitch, { contact: false, onChange: () => {} }),
  );
  assert.match(masonryHtml, /role="group"/);
  assert.match(masonryHtml, /aria-label="Gallery layout"/);
  assert.match(masonryHtml, /class="mode-switch"/);
  assert.match(masonryHtml, /data-segments="surface"/);
  assert.match(masonryHtml, /class="segment-indicator"/);
  assert.match(masonryHtml, /title="Masonry"[^>]*aria-label="Masonry"[^>]*aria-pressed="true"/);
  assert.match(
    masonryHtml,
    /title="Contact Sheet"[^>]*aria-label="Contact Sheet"[^>]*aria-pressed="false"/,
  );

  const contactHtml = renderToStaticMarkup(
    React.createElement(GalleryLayoutSwitch, { contact: true, onChange: () => {} }),
  );
  assert.match(contactHtml, /data-segments="surface"/);
  assert.match(contactHtml, /title="Masonry"[^>]*aria-label="Masonry"[^>]*aria-pressed="false"/);
  assert.match(
    contactHtml,
    /title="Contact Sheet"[^>]*aria-label="Contact Sheet"[^>]*aria-pressed="true"/,
  );
});

test("GalleryLayoutSwitch wires button clicks through ModeSwitch and SegmentedControl callbacks", () => {
  const calls = [];
  // Capture the real props produced during SSR, including ModeSwitch's value mapping.
  let group;
  const observedMode = transpileTsx("src/components/photography/ModeSwitch.tsx", {
    "../ui/SegmentedControl": {
      __esModule: true,
      default(props) {
        group = SegmentedControl(props);
        return group;
      },
    },
  });
  const Layout = transpileTsx("src/components/photography/GalleryLayoutSwitch.tsx", {
    "./ModeSwitch": observedMode,
  }).default;
  renderToStaticMarkup(React.createElement(Layout, {
    contact: false,
    onChange: (next) => calls.push(next),
  }));

  const buttons = React.Children.toArray(group.props.children).filter(child => child.type === "button");
  assert.equal(buttons.length, 2);
  buttons[1].props.onClick();
  buttons[0].props.onClick();
  assert.deepEqual(calls, [true, false]);

  const pointer = { isPrimary: true, button: 0, pointerId: 7, clientX: 100 };
  const captured = [];
  const original = globalThis.Element;
  const originalStyle = globalThis.getComputedStyle;
  try {
    globalThis.Element = class {};
    globalThis.getComputedStyle = el => ({ direction: el?.dir ?? "ltr" });
    const down = () => group.props.onPointerDown({
      ...pointer, currentTarget: { setPointerCapture: id => captured.push(id) },
    });
    for (const cancel of ["onPointerCancel", "onLostPointerCapture"]) {
      down();
      group.props[cancel](pointer);
      group.props.onPointerUp({ ...pointer, clientX: 140 });
    }
    assert.deepEqual(calls, [true, false]);
    down();
    group.props.onPointerUp({ ...pointer, clientX: 140 });
    assert.deepEqual(calls, [true, false, true]);
    assert.deepEqual(captured, [7, 7, 7]);
    let stopped = 0;
    for (const detail of [0, 1, 1]) {
      group.props.onClickCapture({ detail, stopPropagation() { assert.equal(detail, 1); stopped++; } });
    }
    assert.equal(stopped, 1);
    down();
    group.props.onPointerUp({ ...pointer, currentTarget: { dir: "rtl" }, clientX: 60 });
    assert.equal(calls.at(-1), true, "drag left selects the second RTL option");
    down();
    group.props.onPointerUp({ ...pointer, currentTarget: { dir: "rtl" }, clientX: 140 });
    assert.equal(calls.at(-1), false, "drag right selects the first RTL option");
  } finally {
    if (originalStyle === undefined) delete globalThis.getComputedStyle;
    else globalThis.getComputedStyle = originalStyle;
    if (original === undefined) delete globalThis.Element;
    else globalThis.Element = original;
  }
});

test("SegmentedControl keyboard navigation supports arrows, Home, End, clamping, RTL, and modifiers", () => {
  assert.equal(nextSegmentIndex(0, "ArrowRight", 2), 1);
  assert.equal(nextSegmentIndex(1, "ArrowRight", 2), 1);
  assert.equal(nextSegmentIndex(1, "ArrowLeft", 2), 0);
  assert.equal(nextSegmentIndex(0, "ArrowLeft", 2), 0);
  assert.equal(nextSegmentIndex(1, "Home", 3), 0);
  assert.equal(nextSegmentIndex(0, "End", 3), 2);
  assert.equal(nextSegmentIndex(0, "Enter", 2), null);
  assert.equal(nextSegmentIndex(0, "Tab", 2), null);
  assert.equal(nextSegmentIndex(-1, "ArrowRight", 2), null);

  // RTL reverses horizontal arrows
  assert.equal(nextSegmentIndex(0, "ArrowLeft", 2, true), 1);
  assert.equal(nextSegmentIndex(1, "ArrowRight", 2, true), 0);

  // Exercise the actual SegmentedControl onKeyDown handler
  class FakeButton {
    constructor(label) {
      this.label = label;
      this.focused = false;
    }
    focus() {
      this.focused = true;
    }
  }
  const prevButton = globalThis.HTMLButtonElement;
  const prevGetComputedStyle = globalThis.getComputedStyle;
  globalThis.HTMLButtonElement = FakeButton;
  globalThis.getComputedStyle = () => ({ direction: "ltr" });

  try {
    const selected = [];
    const el = SegmentedControl({
      label: "Gallery layout",
      value: "first",
      options: [
        { value: "first", label: "Masonry", content: null },
        { value: "second", label: "Contact Sheet", content: null },
      ],
      onChange: (value) => selected.push(value),
    });
    const b0 = new FakeButton("Masonry");
    const b1 = new FakeButton("Contact Sheet");
    const group = { querySelectorAll: () => [b0, b1] };

    let prevented = false;
    el.props.onKeyDown({
      key: "ArrowRight",
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      target: b0,
      currentTarget: group,
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(prevented, true);
    assert.deepEqual(selected, ["second"]);
    assert.equal(b1.focused, true);

    // Modifier keys must be ignored
    prevented = false;
    el.props.onKeyDown({
      key: "Home",
      altKey: false,
      ctrlKey: true,
      metaKey: false,
      shiftKey: false,
      target: b1,
      currentTarget: group,
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(prevented, false);
    assert.deepEqual(selected, ["second"]);
  } finally {
    globalThis.HTMLButtonElement = prevButton;
    globalThis.getComputedStyle = prevGetComputedStyle;
  }
});

test("ModeSwitch drag controller handles threshold, direction, cancel, lost capture, and click suppression", () => {
  const drag = createModeSwitchDrag();
  const changes = [];
  const onChange = (next) => changes.push(next);

  // Non-primary or non-left pointer is ignored
  assert.equal(drag.pointerDown({ isPrimary: false, button: 0, pointerId: 1, clientX: 100 }), false);
  assert.equal(drag.pointerDown({ isPrimary: true, button: 2, pointerId: 1, clientX: 100 }), false);

  // Drag right beyond threshold (> 16px) switches to second and suppresses mouse click only
  assert.equal(drag.pointerDown({ isPrimary: true, button: 0, pointerId: 1, clientX: 100 }), true);
  assert.equal(
    drag.pointerUp({ pointerId: 1, clientX: 100 + DRAG_THRESHOLD_PX + 1 }, onChange),
    true,
  );
  assert.deepEqual(changes, [true]);
  assert.equal(drag.shouldSuppressClick(0), false, "keyboard click (detail=0) must not be suppressed");
  assert.equal(drag.shouldSuppressClick(1), true, "trailing pointer click must be suppressed once");
  assert.equal(drag.shouldSuppressClick(1), false, "suppression resets after consuming one click");

  // Drag left beyond threshold switches back to first
  assert.equal(drag.pointerDown({ isPrimary: true, button: 0, pointerId: 2, clientX: 120 }), true);
  assert.equal(
    drag.pointerUp({ pointerId: 2, clientX: 120 - DRAG_THRESHOLD_PX - 4 }, onChange),
    true,
  );
  assert.deepEqual(changes, [true, false]);
  assert.equal(drag.shouldSuppressClick(1), true);

  // Movement at or below threshold does not fire drag onChange or suppress click
  assert.equal(drag.pointerDown({ isPrimary: true, button: 0, pointerId: 3, clientX: 100 }), true);
  assert.equal(
    drag.pointerUp({ pointerId: 3, clientX: 100 + DRAG_THRESHOLD_PX }, onChange),
    false,
  );
  assert.deepEqual(changes, [true, false]);
  assert.equal(drag.shouldSuppressClick(1), false);

  // pointerCancel / lostPointerCapture clears active pointer so subsequent pointerUp is ignored
  assert.equal(drag.pointerDown({ isPrimary: true, button: 0, pointerId: 4, clientX: 100 }), true);
  drag.cancel(99); // unrelated pointerId does not cancel active pointer
  drag.cancel(4);
  assert.equal(drag.pointerUp({ pointerId: 4, clientX: 180 }, onChange), false);
  assert.deepEqual(changes, [true, false]);
  assert.equal(drag.shouldSuppressClick(1), false);
});

test("icon variants own their indicator and plain text choices keep their own layout", () => {
  const render = variant => renderToStaticMarkup(React.createElement(SegmentedControl, {
    variant, label: "Example", value: "b", onChange() {},
    options: ["a", "b", "c"].map(value => ({ value, label: value, content: value })),
  }));
  for (const variant of ["surface", "overlay", "theme"]) {
    const html = render(variant);
    assert.ok(html.includes(`data-segments="${variant}"`));
    assert.match(html, /class="segment-indicator"[^>]*translateX\(calc\(100%/);
    assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  }
  assert.doesNotMatch(render(undefined), /segment-indicator|data-segments/);
});
