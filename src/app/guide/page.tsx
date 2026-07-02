'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Check,
  X,
  ShieldCheck,
  PlayCircle
} from 'lucide-react';
import { DEFAULT_RUBRIC } from '@/lib/rubric';
import { STRONG_PRD_SAMPLE, WEAK_PRD_SAMPLE } from '@/lib/sample-prds';

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

const PREFILL_KEY = 'prd_gate_prefill';

export default function GuidePage() {
  const router = useRouter();

  const runInGate = (prd: string) => {
    localStorage.setItem(PREFILL_KEY, prd);
    router.push('/gate');
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <header className="border-b-[4px] border-black bg-white">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 border-[3px] border-black bg-white px-3 py-2 text-sm font-bold uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <h1
            className="flex items-center gap-2 text-2xl font-black tracking-wide text-black uppercase"
            style={{ fontFamily: headingFont }}
          >
            <BookOpen className="h-7 w-7 text-[#E91E63]" />
            PRD Playbook
          </h1>
          <Link
            href="/gate"
            className="border-[3px] border-black bg-[#FFEB3B] px-3 py-2 text-sm font-bold text-black uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
          >
            Open the Gate
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-5xl px-4 py-8">
        <p className="mb-8 text-lg font-medium text-gray-700">
          What separates a PRD engineering can build from one that triggers a
          week of back-and-forth? For each thing the gate checks, here&apos;s
          what <span className="font-bold text-[#4CAF50]">good</span> looks like
          versus <span className="font-bold text-[#F44336]">weak</span> - then
          run the two sample PRDs through the gate and watch the scores.
        </p>

        {/* Live samples */}
        <section className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="border-[4px] border-black bg-white p-5 shadow-[6px_6px_0px_#000]">
            <div className="flex items-center gap-2">
              <span className="border-[2px] border-black bg-[#4CAF50] px-2 py-0.5 text-xs font-black text-white uppercase">
                Strong
              </span>
              <h3
                className="text-xl font-black tracking-wide text-black uppercase"
                style={{ fontFamily: headingFont }}
              >
                Clears the gate
              </h3>
            </div>
            <p className="mt-2 text-sm font-medium text-gray-700">
              Specific, testable, every state and edge case named. This is the
              bar.
            </p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-bold text-[#2196F3] uppercase">
                Preview
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto border-[2px] border-black bg-[#F5F5F5] p-3 text-xs whitespace-pre-wrap">
                {STRONG_PRD_SAMPLE}
              </pre>
            </details>
            <button
              onClick={() => runInGate(STRONG_PRD_SAMPLE)}
              className="mt-4 flex items-center gap-2 border-[3px] border-black bg-[#4CAF50] px-4 py-2 text-sm font-bold text-white uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
            >
              <PlayCircle className="h-4 w-4" />
              Run through the gate
            </button>
          </div>

          <div className="border-[4px] border-black bg-white p-5 shadow-[6px_6px_0px_#000]">
            <div className="flex items-center gap-2">
              <span className="border-[2px] border-black bg-[#F44336] px-2 py-0.5 text-xs font-black text-white uppercase">
                Weak
              </span>
              <h3
                className="text-xl font-black tracking-wide text-black uppercase"
                style={{ fontFamily: headingFont }}
              >
                Gets sent back
              </h3>
            </div>
            <p className="mt-2 text-sm font-medium text-gray-700">
              Vague, no states, no metrics, &quot;design later.&quot; The kind
              that costs a sprint.
            </p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-bold text-[#2196F3] uppercase">
                Preview
              </summary>
              <pre className="mt-2 max-h-72 overflow-auto border-[2px] border-black bg-[#F5F5F5] p-3 text-xs whitespace-pre-wrap">
                {WEAK_PRD_SAMPLE}
              </pre>
            </details>
            <button
              onClick={() => runInGate(WEAK_PRD_SAMPLE)}
              className="mt-4 flex items-center gap-2 border-[3px] border-black bg-white px-4 py-2 text-sm font-bold text-black uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
            >
              <PlayCircle className="h-4 w-4" />
              Run through the gate
            </button>
          </div>
        </section>

        {/* Good vs bad per criterion */}
        <h2
          className="mb-4 flex items-center gap-2 text-2xl font-black tracking-wide text-black uppercase"
          style={{ fontFamily: headingFont }}
        >
          <ShieldCheck className="h-6 w-6 text-[#4CAF50]" />
          What good looks like, criterion by criterion
        </h2>
        <div className="space-y-4">
          {DEFAULT_RUBRIC.map((c) => (
            <div
              key={c.id}
              className="border-[3px] border-black bg-white p-5 shadow-[4px_4px_0px_#000]"
            >
              <h3 className="text-lg font-black tracking-wide text-black uppercase">
                {c.label}
              </h3>
              <p className="mt-1 text-sm font-medium text-gray-700">
                {c.description}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border-[2px] border-black bg-[#E8F5E9] p-3">
                  <p className="flex items-center gap-1 text-xs font-black text-[#2E7D32] uppercase">
                    <Check className="h-4 w-4" />
                    Good
                  </p>
                  <p className="mt-1 text-sm text-black">{c.goodExample}</p>
                </div>
                <div className="border-[2px] border-black bg-[#FFEBEE] p-3">
                  <p className="flex items-center gap-1 text-xs font-black text-[#C62828] uppercase">
                    <X className="h-4 w-4" />
                    Weak
                  </p>
                  <p className="mt-1 text-sm text-black">{c.badExample}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
