import { describe, expect, it } from "vite-plus/test";

import {
  resolveHostedBrowserWebviewWrapperStyle,
  resolveOpaqueBackdropRect,
} from "./hostedBrowserWebviewStyle";

describe("resolveOpaqueBackdropRect", () => {
  it("uses the sidebar-inset bounds and rounds fractional DPI edges inward", () => {
    expect(
      resolveOpaqueBackdropRect(
        { x: 280, y: 0, right: 1840, bottom: 1016 },
        { width: 1840, height: 1016 },
      ),
    ).toEqual({ x: 280, y: 0, width: 1560, height: 1016 });

    expect(
      resolveOpaqueBackdropRect(
        { x: 280.33, y: 0.25, right: 1919.75, bottom: 1079.8 },
        { width: 1920, height: 1080 },
      ),
    ).toEqual({ x: 281, y: 1, width: 1638, height: 1078 });
  });

  it("falls back to window dimensions when no positive-sized inset exists", () => {
    expect(resolveOpaqueBackdropRect(null, { width: 1440, height: 900 })).toEqual({
      x: 0,
      y: 0,
      width: 1440,
      height: 900,
    });
    expect(
      resolveOpaqueBackdropRect({ x: 0, y: 0, right: 0, bottom: 0 }, { width: 0, height: 0 }),
    ).toEqual({ x: 0, y: 0, width: 0, height: 0 });
  });
});

describe("resolveHostedBrowserWebviewWrapperStyle", () => {
  it("parks capture-active background webviews inside hiddenBounds instead of under the sidebar", () => {
    expect(
      resolveHostedBrowserWebviewWrapperStyle({
        active: false,
        renderingActive: true,
        rect: null,
        hiddenSize: { width: 1280, height: 800 },
        hiddenBounds: { x: 280, y: 0, width: 920, height: 900 },
      }),
    ).toEqual({
      left: 280,
      top: 0,
      width: 920,
      height: 800,
      zIndex: -1,
      pointerEvents: "none",
      visibility: "visible",
    });
  });

  it("moves idle inactive webviews far offscreen", () => {
    expect(
      resolveHostedBrowserWebviewWrapperStyle({
        active: false,
        renderingActive: false,
        rect: null,
        hiddenSize: { width: 1280, height: 800 },
        hiddenBounds: { x: 280, y: 0, width: 1560, height: 1016 },
      }),
    ).toEqual({
      left: -100_000,
      top: -100_000,
      width: 1280,
      height: 800,
      zIndex: -1,
      pointerEvents: "none",
      visibility: "hidden",
    });
  });
});
