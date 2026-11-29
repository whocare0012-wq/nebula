import type { BrowserSurfaceRect } from "./browserSurfaceStore";

export interface HostedBrowserWebviewSize {
  readonly width: number;
  readonly height: number;
}

export interface HostedBrowserWebviewWrapperStyle {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly zIndex: number;
  readonly pointerEvents: "auto" | "none";
  readonly borderRadius?: number;
  readonly visibility?: "hidden" | "visible";
}

const HIDDEN_BROWSER_WEBVIEW_OFFSET = -100_000;

export function resolveOpaqueBackdropRect(
  insetRect: Pick<DOMRectReadOnly, "x" | "y" | "right" | "bottom"> | null,
  windowSize: HostedBrowserWebviewSize,
): BrowserSurfaceRect {
  if (insetRect !== null) {
    // Inset subpixel edges inward so fractional DPI scaling never leaks a seam into the sidebar.
    const x = Math.max(0, Math.ceil(insetRect.x));
    const y = Math.max(0, Math.ceil(insetRect.y));
    const right = Math.floor(insetRect.right);
    const bottom = Math.floor(insetRect.bottom);
    if (right > x && bottom > y) {
      return {
        x,
        y,
        width: right - x,
        height: bottom - y,
      };
    }
  }
  return {
    x: 0,
    y: 0,
    width: windowSize.width,
    height: windowSize.height,
  };
}

export function resolveHostedBrowserWebviewWrapperStyle(input: {
  readonly active: boolean;
  readonly renderingActive: boolean;
  readonly keepPaintableWhenInactive?: boolean;
  readonly cornerRadius?: number;
  readonly zIndex?: number;
  readonly rect: BrowserSurfaceRect | null;
  readonly hiddenSize: HostedBrowserWebviewSize;
  readonly hiddenBounds?: BrowserSurfaceRect;
}): HostedBrowserWebviewWrapperStyle {
  const {
    active,
    cornerRadius = 0,
    hiddenBounds,
    hiddenSize,
    keepPaintableWhenInactive = false,
    rect,
    renderingActive,
    zIndex = 30,
  } = input;
  if (active && rect) {
    return {
      left: rect.x,
      top: rect.y,
      width: rect.width,
      height: rect.height,
      zIndex,
      pointerEvents: "auto",
      ...(cornerRadius > 0 ? { borderRadius: cornerRadius } : {}),
    };
  }

  if (renderingActive) {
    // Electron stops compositing offscreen guests; keep capture-active guests inside an opaque
    // viewport region behind the app so translucent Mica/glass sidebars never show them.
    return {
      left: hiddenBounds?.x ?? 0,
      top: hiddenBounds?.y ?? 0,
      width:
        hiddenBounds && hiddenBounds.width > 0
          ? Math.min(hiddenSize.width, hiddenBounds.width)
          : hiddenSize.width,
      height:
        hiddenBounds && hiddenBounds.height > 0
          ? Math.min(hiddenSize.height, hiddenBounds.height)
          : hiddenSize.height,
      zIndex: -1,
      pointerEvents: "none",
      visibility: "visible",
    };
  }

  return {
    left: HIDDEN_BROWSER_WEBVIEW_OFFSET,
    top: HIDDEN_BROWSER_WEBVIEW_OFFSET,
    width: hiddenSize.width,
    height: hiddenSize.height,
    zIndex: -1,
    pointerEvents: "none",
    visibility: keepPaintableWhenInactive ? "visible" : "hidden",
  };
}
