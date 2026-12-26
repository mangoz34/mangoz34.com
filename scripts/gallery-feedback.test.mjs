import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { transpileTsx } from "./tsx-harness.mjs";

const actionButtonMod = transpileTsx("src/components/ui/actionButton.ts");
const buttonMod = transpileTsx("src/components/ui/Button.tsx", {
  "./actionButton": actionButtonMod,
});
const iconButtonMod = transpileTsx("src/components/ui/IconButton.tsx", {
  "./actionButton": actionButtonMod,
});
const emptyStateMod = transpileTsx("src/components/ui/EmptyState.tsx");
const feedbackMod = transpileTsx("src/components/photography/GalleryFeedback.tsx", {
  "../ui/Button": buttonMod,
});

const Button = buttonMod.default;
const IconButton = iconButtonMod.default;
const EmptyState = emptyStateMod.default;
const GalleryFeedback = feedbackMod.default;
const {
  resolveGalleryFeedback,
  PHOTOGRAPHY_FEEDBACK_MESSAGES,
  OSHIKATSU_FEEDBACK_MESSAGES,
} = feedbackMod;

function renderForwardRefElement(component, props, ref = null) {
  return component.render(props, ref);
}

test("Button renders native safe defaults, forwards ref, allows aria-disabled='false', and blocks busy/inactive clicks", () => {
  const idleHtml = renderToStaticMarkup(
    React.createElement(Button, { onClick: () => {} }, "Retry gallery"),
  );
  assert.match(idleHtml, /^<button type="button" class="ui-button">Retry gallery<\/button>$/);

  const busyHtml = renderToStaticMarkup(
    React.createElement(Button, { busy: true, onClick: () => {} }, "Retry gallery"),
  );
  assert.match(busyHtml, /type="button"/);
  assert.match(busyHtml, /aria-disabled="true"/);
  assert.doesNotMatch(busyHtml, /\sdisabled(?:=|\s|>)/);

  // Ref forwarding and active states (idle + aria-disabled="false" + aria-disabled={false})
  const buttonRef = { current: null };
  let clicks = 0;
  let prevented = 0;
  const fakeEvent = { preventDefault: () => { prevented++; } };

  const idleEl = renderForwardRefElement(Button, { onClick: () => { clicks++; } }, buttonRef);
  assert.equal(idleEl.type, "button");
  assert.equal(idleEl.props.ref ?? idleEl.ref, buttonRef);
  idleEl.props.onClick(fakeEvent);
  assert.equal(clicks, 1);
  assert.equal(prevented, 0);

  for (const activeProps of [{ "aria-disabled": "false" }, { "aria-disabled": false }]) {
    const el = renderForwardRefElement(Button, { ...activeProps, onClick: () => { clicks++; } });
    el.props.onClick(fakeEvent);
  }
  assert.equal(clicks, 3, "aria-disabled='false' must keep Button active");
  assert.equal(prevented, 0);

  for (const inactiveProps of [
    { busy: true },
    { disabled: true },
    { "aria-disabled": true },
    { "aria-disabled": "true" },
  ]) {
    const el = renderForwardRefElement(Button, { ...inactiveProps, onClick: () => { clicks++; } });
    el.props.onClick(fakeEvent);
  }
  assert.equal(clicks, 3, "inactive Button states must block duplicate activation");
  assert.equal(prevented, 4);
});

test("IconButton requires an accessible label, forwards ref, allows aria-disabled='false', and blocks busy/inactive clicks", () => {
  const navHtml = renderToStaticMarkup(
    React.createElement(
      IconButton,
      { className: "lightbox-nav lightbox-prev", label: "Previous photograph", onClick: () => {} },
      React.createElement("span", { "aria-hidden": "true" }, "<"),
    ),
  );
  assert.match(navHtml, /type="button"/);
  assert.match(navHtml, /aria-label="Previous photograph"/);
  assert.match(navHtml, /class="ui-icon-button lightbox-nav lightbox-prev"/);

  const busyHtml = renderToStaticMarkup(
    React.createElement(IconButton, { label: "Copy link", busy: true }, "link"),
  );
  assert.match(busyHtml, /aria-disabled="true"/);
  assert.doesNotMatch(busyHtml, /\sdisabled(?:=|\s|>)/);

  const iconRef = { current: null };
  let clicks = 0;
  let prevented = 0;
  const fakeEvent = { preventDefault: () => { prevented++; } };
  const idleEl = renderForwardRefElement(
    IconButton,
    { label: "Close photograph viewer", onClick: () => { clicks++; } },
    iconRef,
  );
  assert.equal(idleEl.type, "button");
  assert.equal(idleEl.props.ref ?? idleEl.ref, iconRef);
  idleEl.props.onClick(fakeEvent);
  assert.equal(clicks, 1);

  for (const activeProps of [{ "aria-disabled": "false" }, { "aria-disabled": false }]) {
    const el = renderForwardRefElement(IconButton, {
      label: "Close photograph viewer",
      ...activeProps,
      onClick: () => { clicks++; },
    });
    el.props.onClick(fakeEvent);
  }
  assert.equal(clicks, 3, "aria-disabled='false' must keep IconButton active");
  assert.equal(prevented, 0);

  for (const inactiveProps of [
    { busy: true },
    { disabled: true },
    { "aria-disabled": true },
    { "aria-disabled": "true" },
  ]) {
    const el = renderForwardRefElement(IconButton, {
      label: "Close photograph viewer",
      ...inactiveProps,
      onClick: () => { clicks++; },
    });
    el.props.onClick(fakeEvent);
  }
  assert.equal(clicks, 3, "inactive IconButton states must block duplicate activation");
  assert.equal(prevented, 4);
});

test("GalleryFeedback resolves loading, city resolution, error, retrying, and recovered states for Photography and Oshikatsu", () => {
  assert.deepEqual(
    resolveGalleryFeedback({
      status: "loading",
      hasRetried: false,
      hasVisiblePhotos: false,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    }),
    { retrying: false, showRetry: false, message: "Loading photographs…" },
  );

  assert.deepEqual(
    resolveGalleryFeedback({
      status: "ready",
      hasRetried: false,
      hasVisiblePhotos: false,
      waitingForPlace: true,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    }),
    { retrying: false, showRetry: false, message: "Finding photographs for this location…" },
  );

  assert.deepEqual(
    resolveGalleryFeedback({
      status: "error",
      hasRetried: false,
      hasVisiblePhotos: true,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    }),
    {
      retrying: false,
      showRetry: true,
      message: "Couldn’t load more photographs. The available photos are still shown below.",
    },
  );

  assert.deepEqual(
    resolveGalleryFeedback({
      status: "loading",
      hasRetried: true,
      hasVisiblePhotos: false,
      messages: OSHIKATSU_FEEDBACK_MESSAGES,
    }),
    { retrying: true, showRetry: true, message: "Retrying concert photos…" },
  );

  assert.deepEqual(
    resolveGalleryFeedback({
      status: "ready",
      hasRetried: true,
      hasVisiblePhotos: true,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    }),
    { retrying: false, showRetry: false, message: "" },
  );

  // Live region stays mounted even when recovered/empty
  const readyHtml = renderToStaticMarkup(
    React.createElement(GalleryFeedback, {
      status: "ready",
      hasRetried: false,
      hasVisiblePhotos: true,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
      onRetry: () => {},
    }),
  );
  assert.match(readyHtml, /<div class="gallery-feedback"><span role="status" class="muted"><\/span><\/div>/);

  // Retrying keeps the retry button mounted and focusable with aria-disabled="true"
  const retryingHtml = renderToStaticMarkup(
    React.createElement(GalleryFeedback, {
      status: "loading",
      hasRetried: true,
      hasVisiblePhotos: false,
      messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
      onRetry: () => {},
    }),
  );
  assert.match(retryingHtml, /Retrying photo gallery…/);
  assert.match(retryingHtml, /<button[^>]*aria-disabled="true"[^>]*class="ui-button"[^>]*>Retry gallery<\/button>/);

  // Clicking retry in error state calls onRetry; clicking while retrying is blocked by Button
  let retryCalls = 0;
  const errorTree = GalleryFeedback({
    status: "error",
    hasRetried: false,
    hasVisiblePhotos: false,
    messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    onRetry: () => { retryCalls++; },
  });
  const errorBtn = renderForwardRefElement(Button, errorTree.props.children[1].props);
  errorBtn.props.onClick({ preventDefault() {} });
  assert.equal(retryCalls, 1);

  const retryingTree = GalleryFeedback({
    status: "loading",
    hasRetried: true,
    hasVisiblePhotos: false,
    messages: PHOTOGRAPHY_FEEDBACK_MESSAGES,
    onRetry: () => { retryCalls++; },
  });
  const retryingBtn = renderForwardRefElement(Button, retryingTree.props.children[1].props);
  let blocked = false;
  retryingBtn.props.onClick({ preventDefault() { blocked = true; } });
  assert.equal(retryCalls, 1);
  assert.equal(blocked, true);
});

test("EmptyState renders confirmed empty copy and preserves distinct unavailable deep-link notice", () => {
  const emptyHtml = renderToStaticMarkup(
    React.createElement(EmptyState, {
      icon: React.createElement("span", null, "cam"),
      title: "No photos yet.",
    }),
  );
  assert.match(emptyHtml, /<div class="gallery-empty">/);
  assert.match(emptyHtml, /<div class="gallery-empty-frame" aria-hidden="true">/);
  assert.match(emptyHtml, /<p class="gallery-empty-title">No photos yet\.<\/p>/);

  const unavailableHtml = renderToStaticMarkup(
    React.createElement(
      EmptyState,
      { icon: React.createElement("span", null, "cam") },
      React.createElement("p", { role: "status" }, "Photo unavailable."),
    ),
  );
  assert.match(unavailableHtml, /<p role="status">Photo unavailable\.<\/p>/);
  assert.doesNotMatch(unavailableHtml, /No photos yet\./);
});

test("copy actions share a single status and keep native icon and text triggers", () => {
  const CopyAction = transpileTsx("src/components/ui/CopyAction.tsx", {
    "./Button": buttonMod, "./IconButton": iconButtonMod,
  }).default;
  for (const icon of [true, false]) {
    const html = renderToStaticMarkup(React.createElement(CopyAction, {
      label: "Copy link", fieldLabel: "Link", target: "abc", icon,
      getText: () => { throw new Error("URL resolved before activation"); },
    }));
    assert.equal(html.match(/role="status"/g)?.length, 1);
    assert.match(html, icon ? /aria-label="Copy link"/ : />Copy link<\/button>/);
    assert.doesNotMatch(html, /<input|Copied/);
  }
});
