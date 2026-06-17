"use client";

import { Component, type ReactNode } from "react";
import Link from "next/link";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  resetKey?: string;
}

function isNextNavigationError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: string }).digest;
  return typeof digest === "string" && digest.startsWith("NEXT_");
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, resetKey: props.resetKey };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    if (isNextNavigationError(error)) {
      return { hasError: false };
    }
    return { hasError: true };
  }

  static getDerivedStateFromProps(
    props: Props,
    state: State
  ): Partial<State> | null {
    if (props.resetKey !== state.resetKey) {
      return { hasError: false, resetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch(error: Error) {
    if (isNextNavigationError(error)) {
      return;
    }
    console.error("[ErrorBoundary]", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="min-h-[50vh] bg-surface flex items-center justify-center px-4">
            <div className="text-center max-w-md">
              <p className="text-content-1 font-medium mb-2">
                Something went wrong
              </p>
              <p className="text-sm text-content-3 mb-6">
                Try refreshing the page or return home.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => this.setState({ hasError: false })}
                  className="inline-flex items-center justify-center h-10 px-5 rounded-lg border border-line text-sm text-content-1"
                >
                  Try again
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-accent text-accent-text text-sm font-medium"
                >
                  Go home
                </Link>
              </div>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
