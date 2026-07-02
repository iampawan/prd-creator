import Link from 'next/link';
import {
  FileText,
  ShieldCheck,
  BadgeCheck,
  Sparkles,
  BookOpen
} from 'lucide-react';

interface HeaderProps {
  onSettingsClick: () => void;
  currentModel?: string;
  modelDisplayName?: string;
  onSavedDraftsClick?: () => void;
}

export function Header({ onSettingsClick, onSavedDraftsClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b-[4px] border-black bg-white shadow-[0_4px_0px_#000]">
      <div className="container mx-auto px-4 py-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Brand */}
          <div className="order-1 flex shrink-0 items-center gap-3">
            <h1
              className="flex items-center gap-1 text-2xl font-black tracking-tight text-black md:text-3xl"
              style={{
                fontFamily:
                  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif"
              }}
            >
              Pocket
              <span className="border-[2px] border-black bg-[#2196F3] px-1.5 leading-none text-white shadow-[2px_2px_0px_#000]">
                PRD
              </span>
              <FileText className="ml-1 inline h-6 w-6 text-black" />
            </h1>
            <p className="hidden text-sm font-medium text-gray-700 xl:block">
              Draft it. Gate it. Ship it.
            </p>
          </div>

          {/* Primary Nav - in flow; centered on large, own row on small */}
          <nav className="order-3 flex w-full flex-wrap items-center gap-2 lg:order-2 lg:mx-auto lg:w-auto">
            <Link
              href="/"
              className="flex items-center gap-1.5 border-[2px] border-black bg-[#FFEB3B] px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Create
            </Link>
            <Link
              href="/gate"
              className="flex items-center gap-1.5 border-[2px] border-black bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              PRD Gate
            </Link>
            <Link
              href="/verify"
              className="flex items-center gap-1.5 border-[2px] border-black bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Verify
            </Link>
            <Link
              href="/guide"
              className="flex items-center gap-1.5 border-[2px] border-black bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Playbook
            </Link>
          </nav>

          {/* Action Buttons */}
          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-3 lg:ml-0">
            {onSavedDraftsClick && (
              <button
                onClick={onSavedDraftsClick}
                className="border-[2px] border-black bg-[#FFEB3B] p-2 text-black shadow-[2px_2px_0px_#000] transition-all duration-150 hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000]"
                aria-label="Saved PRDs"
                title="Saved PRDs"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
                  />
                </svg>
              </button>
            )}
            <button
              onClick={onSettingsClick}
              className="border-[2px] border-black bg-white p-2 text-black shadow-[2px_2px_0px_#000] transition-all duration-150 hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000]"
              aria-label="Settings"
              title="Settings"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
