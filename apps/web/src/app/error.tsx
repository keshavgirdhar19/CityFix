'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@cityfix/ui';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 space-y-4">
      <h2 className="text-3xl font-black text-rose-600">Something went wrong</h2>
      <p className="text-xs text-slate-500 max-w-md">{error.message || 'An unexpected error occurred.'}</p>
      <div className="flex gap-3">
        <Button variant="primary" size="sm" onClick={() => reset()}>
          Try Again
        </Button>
        <Link href="/" className="px-3 py-1.5 rounded-lg border text-xs font-semibold">
          Return Home
        </Link>
      </div>
    </div>
  );
}
