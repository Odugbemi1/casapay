"use client";

import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Catches any unexpected rendering crash below it so CasaPay never shows a
// blank area with no way out — the Pioneer always gets a clear message and a
// way to try again instead of a dead screen.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[v0] CasaPay render error:", error);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    if (typeof window !== "undefined") window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
          <p className="text-xl font-bold tracking-tight">
            Casa<span className="text-primary">Pay</span>
          </p>
          <div className="space-y-1">
            <p className="text-base font-semibold">Something went wrong</p>
            <p className="text-sm text-muted-foreground">
              CasaPay ran into a problem loading this screen. Your payment history and balance
              are safe — please try again.
            </p>
          </div>
          <button
            onClick={this.handleRetry}
            className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
