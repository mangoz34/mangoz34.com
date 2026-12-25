"use client";

import type { RefObject } from "react";
import Button from "../ui/Button";

export interface GalleryFeedbackMessages {
  loading: string;
  retrying: string;
  errorEmpty: string;
  errorPartial: string;
  resolvingPlace?: string;
}

export interface GalleryFeedbackStateInput {
  status: "loading" | "ready" | "error";
  hasRetried: boolean;
  hasVisiblePhotos: boolean;
  waitingForPlace?: boolean;
  messages: GalleryFeedbackMessages;
}

export interface GalleryFeedbackState {
  retrying: boolean;
  showRetry: boolean;
  message: string;
}

export const PHOTOGRAPHY_FEEDBACK_MESSAGES: GalleryFeedbackMessages = {
  loading: "Loading photographs…",
  retrying: "Retrying photo gallery…",
  errorEmpty: "Couldn’t load the photo gallery.",
  errorPartial: "Couldn’t load more photographs. The available photos are still shown below.",
  resolvingPlace: "Finding photographs for this location…",
};

export const OSHIKATSU_FEEDBACK_MESSAGES: GalleryFeedbackMessages = {
  loading: "Loading concert photos…",
  retrying: "Retrying concert photos…",
  errorEmpty: "Couldn’t load concert photos.",
  errorPartial: "Couldn’t load more concert photos. The available photos are still shown below.",
};

export function resolveGalleryFeedback({
  status,
  hasRetried,
  hasVisiblePhotos,
  waitingForPlace = false,
  messages,
}: GalleryFeedbackStateInput): GalleryFeedbackState {
  const loading = status === "loading";
  const retrying = loading && hasRetried;
  const showRetry = status === "error" || retrying;
  const message = retrying
    ? messages.retrying
    : status === "error"
      ? hasVisiblePhotos
        ? messages.errorPartial
        : messages.errorEmpty
      : waitingForPlace && messages.resolvingPlace
        ? messages.resolvingPlace
        : loading && !hasVisiblePhotos
          ? messages.loading
          : "";
  return { retrying, showRetry, message };
}

export interface GalleryFeedbackProps extends GalleryFeedbackStateInput {
  onRetry: () => void;
  retryRef?: RefObject<HTMLButtonElement | null>;
  retryLabel?: string;
}

/** Shared gallery live-region status and focusable retry action across Photography and Oshikatsu. */
export default function GalleryFeedback({
  status,
  hasRetried,
  hasVisiblePhotos,
  waitingForPlace = false,
  messages,
  onRetry,
  retryRef,
  retryLabel = "Retry gallery",
}: GalleryFeedbackProps) {
  const { retrying, showRetry, message } = resolveGalleryFeedback({
    status,
    hasRetried,
    hasVisiblePhotos,
    waitingForPlace,
    messages,
  });

  return (
    <div className="gallery-feedback">
      <span role="status" className="muted">
        {message}
      </span>
      {showRetry && (
        <Button ref={retryRef} busy={retrying} onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
