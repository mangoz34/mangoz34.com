import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transpileTsx } from "./tsx-harness.mjs";

const stub = () => null;
const Viewer = transpileTsx("src/components/photography/PhotoLightbox.tsx", {
  "./CopyLink": stub, "./FullPhoto": stub, "./ModeSwitch": stub,
  "../ui/IconButton": stub, "next/image": stub,
}).default;
const photos = ["one", "two", "three"].map(id => ({
  id, width: 400, height: 300, title: id, alt: id, caption: "Sample print",
}));

// Capture real event handlers during React rendering, keeping native dialog
// focus and history checks in the browser suite.
function renderViewer(overrides = {}) {
  let dialog;
  const steps = [];
  function Capture() {
    dialog = Viewer({ photos, activeIndex: 0, onStep: step => steps.push(step), ...overrides });
    return dialog;
  }
  const html = renderToStaticMarkup(React.createElement(Capture));
  const stage = React.Children.toArray(dialog.props.children.props.children)
    .find(child => child.props.className === "lightbox-stage");
  return { dialog: dialog.props, stage: stage.props, steps, html };
}

test("only an uninterrupted, unzoomed swipe on the print or stage changes the photo", t => {
  class Target {
    constructor(tag) { this.tag = tag; }
    closest(selector) { return selector.split(", ").includes(this.tag) ? this : null; }
  }
  globalThis.Element = Target;
  globalThis.window = { visualViewport: { scale: 1 } };
  t.after(() => { delete globalThis.Element; delete globalThis.window; });
  const { stage, dialog, steps } = renderViewer();
  const start = { identifier: 1, clientX: 160, clientY: 120 };
  function swipe(tag, dx = -80, dy = 0, interrupt, identifier = 1) {
    const event = { target: new Target(tag), touches: [start] };
    dialog.onTouchStartCapture(event);
    stage.onTouchStart(event);
    interrupt?.();
    stage.onTouchEnd({ touches: [], changedTouches: [{
      identifier, clientX: start.clientX + dx, clientY: start.clientY + dy,
    }] });
  }
  swipe("figcaption");
  swipe("button");
  swipe("img", -47);
  swipe("img", -80, 90);
  swipe("img", -80, 0, () => stage.onTouchCancel());
  swipe("img", -80, 0, () => dialog.onTouchStartCapture({ touches: [start, { identifier: 2 }] }));
  swipe("img", -80, 0, undefined, 2);
  window.visualViewport.scale = 2;
  swipe("img");
  assert.deepEqual(steps, []);
  window.visualViewport.scale = 1;
  swipe("img");
  swipe("div", 48);
  assert.deepEqual(steps, [1, -1]);
});

test("viewer arrows leave display controls, text selection, IME and modified shortcuts alone", t => {
  globalThis.HTMLInputElement = class {};
  t.after(() => { delete globalThis.HTMLInputElement; });
  const { dialog, steps } = renderViewer();
  const key = { key: "ArrowRight", nativeEvent: {}, preventDefault: assert.fail };
  for (const override of [{ defaultPrevented: true }, { ctrlKey: true }, { shiftKey: true },
    { altKey: true }, { metaKey: true }, { nativeEvent: { isComposing: true } },
    { target: new HTMLInputElement() }]) {
    dialog.onKeyDown({ ...key, ...override });
  }
  dialog.onKeyDown({ ...key, preventDefault() {} });
  dialog.onKeyDown({ ...key, key: "ArrowLeft", preventDefault() {} });
  assert.deepEqual(steps, [1, -1]);
});

test("the dialog describes its position in filtered or shuffled sets exactly once", () => {
  const { dialog, html } = renderViewer({ activeIndex: 1, shuffled: true });
  assert.ok(dialog["aria-describedby"]);
  assert.ok(html.includes('id="' + dialog["aria-describedby"] + '"'));
  assert.match(html, /Shuffle\. Photograph 2 of 3/);
  assert.match(html, /class="lightbox-counter" aria-hidden="true"/);
  const single = renderViewer({ photos: photos.slice(0, 1) });
  assert.equal(single.dialog["aria-describedby"], undefined);
  assert.doesNotMatch(single.html, /Photograph 1 of 1/);
});
