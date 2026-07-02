import Link from 'next/link';
import { FileText, ShieldCheck, BadgeCheck } from 'lucide-react';

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

export function Footer() {
  return (
    <footer className="border-t-[4px] border-black bg-white shadow-[0_-4px_0px_#000]">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
          {/* Brand */}
          <div className="flex items-center gap-1.5">
            <span
              className="flex items-center gap-1 text-xl font-black tracking-tight text-black"
              style={{ fontFamily: headingFont }}
            >
              Pocket
              <span className="border-[2px] border-black bg-[#2196F3] px-1.5 leading-none text-white shadow-[2px_2px_0px_#000]">
                PRD
              </span>
            </span>
            <FileText className="h-5 w-5 text-black" />
          </div>

          {/* Nav */}
          <nav className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/"
              className="border-[2px] border-black bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              Create
            </Link>
            <Link
              href="/gate"
              className="flex items-center gap-1 border-[2px] border-black bg-[#FFEB3B] px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Gate
            </Link>
            <Link
              href="/verify"
              className="flex items-center gap-1 border-[2px] border-black bg-[#2196F3] px-3 py-1.5 text-xs font-bold tracking-wide text-white uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Verify
            </Link>
          </nav>
        </div>

        <div className="mt-6 border-t-[2px] border-black/10 pt-4 text-center">
          <p className="text-xs font-semibold tracking-wider text-gray-600 uppercase">
            Powered by Google Gemini • Built for modern product teams
          </p>
        </div>
      </div>
    </footer>
  );
}
