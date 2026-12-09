'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

/**
 * Static-export-friendly root entrypoint for GitHub Pages (`/<repo>/` -> `/<repo>/en/`).
 */
export default function IndexRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/en');
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0E1117] px-4 text-center text-slate-200">
      <meta httpEquiv="refresh" content="0; url=./en/" />
      <p className="font-mono text-xs text-slate-400">Entering Tan Yubin 3D Hardware-Web Studio…</p>
      <Link
        href="/en"
        className="mt-3 rounded-full bg-sky-400/15 px-4 py-1.5 font-mono text-xs text-sky-300 ring-1 ring-sky-400/30 hover:bg-sky-400/25"
      >
        Continue to English Studio (/en) →
      </Link>
    </main>
  );
}
