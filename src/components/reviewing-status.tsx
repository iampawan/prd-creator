'use client';

import { useEffect, useState } from 'react';
import { ScanSearch } from 'lucide-react';

const MESSAGES = [
  'Reading the PRD end to end...',
  'Checking each Definition-of-Ready criterion...',
  'Hunting for vague or placeholder wording...',
  'Probing edge cases and failure modes...',
  'Checking cross-platform and back-compat gaps...',
  'Separating PM decisions from engineering defaults...',
  'Drafting suggested answers for each gap...',
  'Scoring readiness and compiling the report...'
];

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

export function ReviewingStatus() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((v) => (v + 1) % MESSAGES.length);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mt-8 border-[4px] border-black bg-[#FFEB3B] p-6 shadow-[6px_6px_0px_#000]">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center border-[3px] border-black bg-white shadow-[3px_3px_0px_#000]">
          <ScanSearch className="h-6 w-6 animate-pulse text-black" />
        </div>
        <div>
          <p
            className="text-lg font-black tracking-wide text-black uppercase"
            style={{ fontFamily: headingFont }}
          >
            Running the gate
          </p>
          <p
            key={index}
            className="animate-fade-in text-sm font-medium text-black"
          >
            {MESSAGES[index]}
          </p>
        </div>
      </div>
      {/* progress shimmer */}
      <div className="mt-4 h-2 w-full overflow-hidden border-[2px] border-black bg-white">
        <div className="h-full w-1/3 animate-[loading_1.4s_ease-in-out_infinite] bg-[#4CAF50]" />
      </div>
      <style>{`
        @keyframes loading {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(320%); }
        }
      `}</style>
    </div>
  );
}
