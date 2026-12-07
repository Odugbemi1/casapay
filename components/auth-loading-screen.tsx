"use client";

import { useEffect, useState } from "react";
import { usePiAuth } from "@/contexts/pi-auth-context";

// If sign-in is legitimately slow (a slow connection, a stalled network call)
// this gives the Pioneer a way out after a reasonable wait instead of an
// indefinite spinner that is easy to mistake for a frozen blank screen.
const STALL_MS = 12000;

export function AuthLoadingScreen() {
  const { authMessage, hasError, reinitialize } = usePiAuth();
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    setStalled(false);
    if (hasError) return;
    const timer = setTimeout(() => setStalled(true), STALL_MS);
    return () => clearTimeout(timer);
  }, [authMessage, hasError]);

  const showRetry = hasError || stalled;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md w-full px-6 text-center space-y-6">
        <div className="flex justify-center">
          {hasError ? (
            <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
              <svg
                className="w-10 h-10 text-destructive"
                fill="none"
                strokeWidth="2"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>
          ) : (
            <div className="relative">
              <div className="w-20 h-20 rounded-full border-4 border-primary/20" />
              <div className="absolute inset-0 w-20 h-20 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">
            {hasError
              ? "Authentication Failed"
              : stalled
                ? "Taking longer than expected"
                : "Pi Network Authentication"}
          </h2>
          <p
            className={`text-sm ${
              hasError ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            {hasError
              ? authMessage
              : stalled
                ? "This is taking longer than usual. You can keep waiting or try again."
                : authMessage}
          </p>
        </div>

        {showRetry && (
          <button
            onClick={reinitialize}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
          >
            Retry Authentication
          </button>
        )}
      </div>
    </div>
  );
}
