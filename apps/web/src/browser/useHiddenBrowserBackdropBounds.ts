import { useSyncExternalStore } from "react";

import { observeResize } from "~/lib/observeResize";

import type { BrowserSurfaceRect } from "./browserSurfaceStore";
import {
  type HostedBrowserWebviewSize,
  resolveOpaqueBackdropRect,
} from "./hostedBrowserWebviewStyle";

const listeners = new Set<() => void>();
let cleanupObservers: (() => void) | null = null;
let cachedEnabledRect: BrowserSurfaceRect = { x: 0, y: 0, width: 0, height: 0 };
let cachedDisabledRect: BrowserSurfaceRect = { x: 0, y: 0, width: 0, height: 0 };

function readSidebarInsetElement(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return (
    document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]:not([inert])') ??
    document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]')
  );
}

function notifyListeners() {
  for (const listener of listeners) listener();
}

function startObservers(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }
  let initialized = false;
  let stopResize: (() => void) | null = null;
  let observedInset: HTMLElement | null = null;
  let observedGap: Element | null = null;

  const syncObservedElements = (): boolean => {
    const nextInset = readSidebarInsetElement();
    const nextGap = document.querySelector('[data-slot="sidebar-gap"]');
    if (initialized && nextInset === observedInset && nextGap === observedGap) {
      return false;
    }
    initialized = true;
    stopResize?.();
    observedInset = nextInset;
    observedGap = nextGap;
    const elements: Element[] = [];
    if (nextInset) elements.push(nextInset);
    if (nextGap) elements.push(nextGap);
    stopResize = elements.length > 0 ? observeResize(elements, notifyListeners) : null;
    return true;
  };

  syncObservedElements();
  const mutationObserver = new MutationObserver(() => {
    if (syncObservedElements()) notifyListeners();
  });
  if (document.body) {
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["inert", "data-slot"],
    });
  }
  window.addEventListener("resize", notifyListeners);

  return () => {
    stopResize?.();
    mutationObserver.disconnect();
    window.removeEventListener("resize", notifyListeners);
  };
}

function subscribeEnabled(listener: () => void): () => void {
  listeners.add(listener);
  cleanupObservers ??= startObservers();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && cleanupObservers !== null) {
      cleanupObservers();
      cleanupObservers = null;
    }
  };
}

const noopSubscribe = () => () => {};

function updateCachedRect(
  current: BrowserSurfaceRect,
  next: BrowserSurfaceRect,
): BrowserSurfaceRect {
  if (
    current.x === next.x &&
    current.y === next.y &&
    current.width === next.width &&
    current.height === next.height
  ) {
    return current;
  }
  return next;
}

/**
 * Bounds of the app's opaque main content region (`[data-slot="sidebar-inset"]`), so hidden
 * capture-active webviews paint behind opaque UI instead of bleeding through translucent sidebars.
 */
export function useHiddenBrowserBackdropBounds(
  windowSize: HostedBrowserWebviewSize,
  enabled: boolean,
): BrowserSurfaceRect {
  return useSyncExternalStore(enabled ? subscribeEnabled : noopSubscribe, () => {
    if (!enabled) {
      cachedDisabledRect = updateCachedRect(cachedDisabledRect, {
        x: 0,
        y: 0,
        width: windowSize.width,
        height: windowSize.height,
      });
      return cachedDisabledRect;
    }
    cachedEnabledRect = updateCachedRect(
      cachedEnabledRect,
      resolveOpaqueBackdropRect(
        readSidebarInsetElement()?.getBoundingClientRect() ?? null,
        windowSize,
      ),
    );
    return cachedEnabledRect;
  });
}
