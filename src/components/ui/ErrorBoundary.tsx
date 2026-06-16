"use client";

import { Component, type ReactNode } from "react";
import Link from "next/link";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("[ErrorBoundary]", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="min-h-screen bg-surface flex items-center justify-center px-4">
            <div className="text-center max-w-md">
              <p className="text-content-1 font-medium mb-2">
                Something went wrong
              </p>
              <p className="text-sm text-content-3 mb-6">
                Try refreshing the page or return home.
              </p>
              <Link
                href="/"
                className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-accent text-accent-text text-sm font-medium"
              >
                Go home
              </Link>
            </div>
          </div>
        )
      );
    }

    return this.props.children;
  }
}
