import Link from 'next/link';
import {
  Sparkles,
  ShieldCheck,
  BadgeCheck,
  PenLine,
  Gauge,
  ArrowDown,
  BookOpen
} from 'lucide-react';

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

const steps = [
  {
    icon: PenLine,
    tag: '01',
    title: 'Draft with AI',
    body: 'Describe the idea. Gemini turns it into a structured, professional PRD.',
    bg: 'bg-[#FFEB3B]'
  },
  {
    icon: Gauge,
    tag: '02',
    title: 'Score readiness',
    body: 'Grade it against your Definition of Ready - content quality, not filled-in boxes.',
    bg: 'bg-[#2196F3]',
    light: true
  },
  {
    icon: ShieldCheck,
    tag: '03',
    title: 'Clear the gate',
    body: 'Mint a tamper-proof pass engineering verifies before grooming.',
    bg: 'bg-[#4CAF50]',
    light: true
  }
];

export function HomeHero() {
  return (
    <section className="animate-fade-in mb-10">
      <div className="relative overflow-hidden border-[4px] border-black bg-white p-8 shadow-[8px_8px_0px_#000] md:p-12">
        {/* decorative chips */}
        <div className="pointer-events-none absolute -top-6 -right-6 hidden h-28 w-28 rotate-12 border-[4px] border-black bg-[#E91E63] md:block" />
        <div className="pointer-events-none absolute -bottom-8 right-24 hidden h-16 w-16 -rotate-6 border-[4px] border-black bg-[#FFEB3B] md:block" />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 border-[3px] border-black bg-[#FFEB3B] px-3 py-1 text-xs font-black tracking-widest text-black uppercase shadow-[3px_3px_0px_#000]">
            <Sparkles className="h-3.5 w-3.5" />
            PocketPRD · Draft it. Gate it. Ship it.
          </span>

          <h1
            className="mt-5 text-5xl leading-[0.95] font-black tracking-tight text-black uppercase md:text-7xl"
            style={{ fontFamily: headingFont }}
          >
            Turn a rough idea into a PRD engineering{' '}
            <span className="bg-[#2196F3] px-2 text-white">can build</span>.
          </h1>

          <p className="mt-6 max-w-2xl text-lg font-medium text-gray-700 md:text-xl">
            Draft it, then run it through the gate - an AI Definition-of-Ready
            check that flags vague requirements before they cost engineering a
            sprint of back-and-forth.
          </p>

          {/* CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#create"
              className="flex items-center gap-2 border-[3px] border-black bg-[#4CAF50] px-6 py-3 font-black tracking-wide text-white uppercase shadow-[5px_5px_0px_#000] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[3px_3px_0px_#000]"
            >
              <Sparkles className="h-5 w-5" />
              Start a PRD
              <ArrowDown className="h-4 w-4" />
            </a>
            <Link
              href="/gate"
              className="flex items-center gap-2 border-[3px] border-black bg-[#FFEB3B] px-6 py-3 font-black tracking-wide text-black uppercase shadow-[5px_5px_0px_#000] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[3px_3px_0px_#000]"
            >
              <ShieldCheck className="h-5 w-5" />
              Gate a PRD
            </Link>
            <Link
              href="/verify"
              className="flex items-center gap-2 border-[3px] border-black bg-white px-6 py-3 font-black tracking-wide text-black uppercase shadow-[5px_5px_0px_#000] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[3px_3px_0px_#000]"
            >
              <BadgeCheck className="h-5 w-5" />
              Verify a pass
            </Link>
            <Link
              href="/guide"
              className="flex items-center gap-2 border-[3px] border-black bg-white px-6 py-3 font-black tracking-wide text-black uppercase shadow-[5px_5px_0px_#000] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[7px_7px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[3px_3px_0px_#000]"
            >
              <BookOpen className="h-5 w-5" />
              Playbook
            </Link>
          </div>
        </div>
      </div>

      {/* Three-step story */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {steps.map((step, i) => {
          const Icon = step.icon;
          return (
            <div
              key={step.tag}
              className="animate-slide-up border-[3px] border-black bg-white p-5 shadow-[5px_5px_0px_#000] transition-transform hover:translate-x-[-2px] hover:translate-y-[-2px]"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-11 w-11 items-center justify-center border-[3px] border-black ${step.bg} shadow-[3px_3px_0px_#000]`}
                >
                  <Icon
                    className={`h-6 w-6 ${step.light ? 'text-white' : 'text-black'}`}
                  />
                </div>
                <span
                  className="text-3xl font-black text-black/15"
                  style={{ fontFamily: headingFont }}
                >
                  {step.tag}
                </span>
              </div>
              <h3
                className="mt-3 text-xl font-black tracking-wide text-black uppercase"
                style={{ fontFamily: headingFont }}
              >
                {step.title}
              </h3>
              <p className="mt-1 text-sm font-medium text-gray-700">
                {step.body}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
