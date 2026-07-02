'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BadgeCheck,
  ShieldAlert,
  ShieldX,
  Clock
} from 'lucide-react';
import { VerifyStatus } from '@/lib/gate';
import { scoreToPercent } from '@/lib/review';
import { Button } from '@/components/button';

const headingFont =
  "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif";

interface Snapshot {
  title: string;
  score: number;
  threshold: number;
  issuedAt: string;
  docUrl?: string;
  fingerprint?: string;
  waivers?: { label: string; reason: string }[];
  rubricRecorded?: boolean;
  rubricModified?: boolean;
}

const VERDICT: Record<
  VerifyStatus,
  { label: string; bg: string; blurb: string; Icon: typeof BadgeCheck }
> = {
  PASS: {
    label: 'Valid - cleared for grooming',
    bg: 'bg-[#4CAF50]',
    blurb:
      'This pass is authentic and matches the PRD you pasted. Safe to estimate and groom.',
    Icon: BadgeCheck
  },
  TAMPERED: {
    label: 'Tampered - PRD changed after passing',
    bg: 'bg-[#FF9800]',
    blurb:
      'The signature is authentic but the PRD no longer matches what earned the pass. Ask the PM to re-run the gate on the current version.',
    Icon: ShieldAlert
  },
  EXPIRED: {
    label: 'Expired',
    bg: 'bg-[#FF9800]',
    blurb: 'This pass is too old. Ask the PM to re-run the gate.',
    Icon: Clock
  },
  FAIL: {
    label: 'Invalid pass',
    bg: 'bg-[#F44336]',
    blurb:
      'The code is not a valid gate pass (forged, corrupted, or below threshold). Do not groom.',
    Icon: ShieldX
  }
};

export default function VerifyPage() {
  const [code, setCode] = useState('');
  const [prd, setPrd] = useState('');
  const [status, setStatus] = useState<VerifyStatus | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    setIsVerifying(true);
    setError('');
    setStatus(null);
    setSnapshot(null);
    try {
      const response = await fetch('/api/gate/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, prd })
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || 'Verification failed');
      setStatus(json.data.status as VerifyStatus);
      setSnapshot(json.data.snapshot as Snapshot | null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  const verdict = status ? VERDICT[status] : null;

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
            <BadgeCheck className="h-7 w-7 text-[#2196F3]" />
            Verify Gate Pass
          </h1>
          <Link
            href="/gate"
            className="border-[3px] border-black bg-[#FFEB3B] px-3 py-2 text-sm font-bold text-black uppercase shadow-[3px_3px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000]"
          >
            PM: Gate a PRD
          </Link>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl px-4 py-8">
        <p className="mb-6 text-lg font-medium text-gray-700">
          Before grooming, paste the gate code the PM gave you{' '}
          <span className="font-bold">and</span> the PRD you received. The check
          confirms the pass is authentic and that the PRD hasn&apos;t changed
          since it cleared the gate.
        </p>

        <div className="space-y-6 border-[4px] border-black bg-white p-6 shadow-[6px_6px_0px_#000]">
          <div>
            <label className="mb-2 block text-sm font-bold tracking-wide text-black uppercase">
              Gate code
            </label>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={3}
              placeholder="Paste the gate code..."
              className="w-full border-[3px] border-black bg-white p-3 font-mono text-xs text-black shadow-[4px_4px_0px_#000] focus:border-[#2196F3] focus:shadow-[4px_4px_0px_#2196F3] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-bold tracking-wide text-black uppercase">
              PRD you received
            </label>
            <textarea
              value={prd}
              onChange={(e) => setPrd(e.target.value)}
              rows={12}
              placeholder="Paste the PRD content..."
              className="w-full border-[3px] border-black bg-white p-3 font-mono text-sm text-black shadow-[4px_4px_0px_#000] focus:border-[#2196F3] focus:shadow-[4px_4px_0px_#2196F3] focus:outline-none"
            />
          </div>

          <Button
            variant="secondary"
            onClick={handleVerify}
            isLoading={isVerifying}
            loadingLabel="Verifying..."
            disabled={!code.trim() || !prd.trim()}
            className="px-6 py-3"
          >
            Verify pass
          </Button>

          {error && (
            <p className="border-[3px] border-black bg-[#F44336] p-3 font-bold text-white">
              {error}
            </p>
          )}
        </div>

        {verdict && (
          <div
            className={`mt-8 border-[4px] border-black p-6 shadow-[6px_6px_0px_#000] ${verdict.bg}`}
          >
            <h2
              className="flex items-center gap-3 text-3xl font-black tracking-wide text-white uppercase"
              style={{ fontFamily: headingFont }}
            >
              <verdict.Icon className="h-9 w-9" />
              {verdict.label}
            </h2>
            <p className="mt-3 font-medium text-white">{verdict.blurb}</p>
            {snapshot && (
              <div className="mt-4 border-t-[3px] border-black/40 pt-3 text-white">
                <p className="font-bold">{snapshot.title}</p>
                <p className="text-sm font-medium">
                  Scored {scoreToPercent(snapshot.score)}% against a{' '}
                  {scoreToPercent(snapshot.threshold)}% gate • issued{' '}
                  {new Date(snapshot.issuedAt).toLocaleString()}
                </p>
                {snapshot.fingerprint && (
                  <p className="mt-1 font-mono text-xs">
                    Content fingerprint: {snapshot.fingerprint}
                  </p>
                )}
                {snapshot.docUrl && (
                  <p className="mt-1 text-sm">
                    Source doc:{' '}
                    <a
                      href={snapshot.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold underline"
                    >
                      {snapshot.docUrl}
                    </a>{' '}
                    - compare the gated snapshot against the live doc.
                  </p>
                )}
                {snapshot.waivers && snapshot.waivers.length > 0 && (
                  <div className="mt-3 border-[2px] border-black bg-white/90 p-3 text-black">
                    <p className="text-xs font-black tracking-wide uppercase">
                      Waived with reason ({snapshot.waivers.length}) - review
                      before grooming:
                    </p>
                    <ul className="mt-1 space-y-1">
                      {snapshot.waivers.map((w, i) => (
                        <li key={i} className="text-sm">
                          <span className="font-bold">{w.label}:</span>{' '}
                          {w.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {snapshot.rubricModified && (
                  <div className="mt-3 border-[2px] border-black bg-[#FF9800] p-3 text-black">
                    <p className="text-sm font-black tracking-wide uppercase">
                      Gated against a MODIFIED checklist
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      This score was measured against a customized Definition of
                      Ready, not the standard one. Criteria may have been removed
                      or softened - review the rubric before trusting the score.
                    </p>
                  </div>
                )}
                {snapshot.rubricRecorded === false && (
                  <p className="mt-2 text-xs font-medium text-white/90">
                    Note: the checklist used was not recorded in this pass.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
