import { Component, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type What = "chart" | "dashboard" | "map";

/**
 * Says that a chart, dashboard or map could not load, with a button that reloads the page. A tab left open across a
 * deploy asks for code the site no longer has, and a reload fetches the new page and its code. With `onRetry` the
 * button tries again in place instead, for a part that comes from another host, such as a map from the CDN.
 */
export function LoadFailed({ what = "chart", className, onRetry }: { what?: What; className?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className={cn("grid h-full w-full place-items-center p-6 text-center", className)}>
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-muted">This {what} couldn’t load.</p>
        <button type="button" className="dash-control" onClick={onRetry ?? (() => window.location.reload())}>
          {onRetry ? "Try again" : "Reload"}
        </button>
      </div>
    </div>
  );
}

/**
 * Catches what a chart island throws while it renders, such as a lazy chunk or a FusionCharts module that failed to
 * load, and shows `LoadFailed` in its place rather than an empty island.
 */
export class ErrorBoundary extends Component<{ what?: What; className?: string; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** Tells the parent, such as a chart frame that names its chart as an image, to stand aside for the notice. */
  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? <LoadFailed what={this.props.what} className={this.props.className} /> : this.props.children;
  }
}
