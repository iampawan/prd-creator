'use client';

import { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  loadDrafts,
  deleteDraft,
  StoredDraft,
  migrateLocalStorageToIndexedDB
} from '@/lib/drafts';
import { scoreToPercent } from '@/lib/review';
import {
  Save,
  Calendar,
  Bot,
  ShieldCheck,
  Gauge,
  Copy,
  Check,
  ChevronDown
} from 'lucide-react';

/** Strip markdown to a short plain-text preview. */
function markdownSnippet(md: string, max = 160): string {
  const text = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`\-]/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max)}...` : text;
}

interface SavedDraftsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadDraft: (draft: StoredDraft) => void;
}

export function SavedDraftsModal({
  isOpen,
  onClose,
  onLoadDraft
}: SavedDraftsModalProps) {
  const [drafts, setDrafts] = useState<StoredDraft[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = async (text: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadDraftsData();
      // Attempt migration on first load
      migrateLocalStorageToIndexedDB().catch(() => {});
    }
  }, [isOpen]);

  const loadDraftsData = async () => {
    setIsLoading(true);
    try {
      const loadedDrafts = await loadDrafts();
      setDrafts(loadedDrafts);
    } catch {
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!confirm('Are you sure you want to delete this draft?')) {
      return;
    }

    setDeletingId(id);
    try {
      const updatedDrafts = await deleteDraft(id);
      setDrafts(updatedDrafts);
    } catch {
    } finally {
      setDeletingId(null);
    }
  };

  const handleLoadDraft = (draft: StoredDraft) => {
    onLoadDraft(draft);
    onClose();
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50" />
        <Dialog.Content className="fixed top-[50%] left-[50%] z-[101] max-h-[85vh] w-[95vw] max-w-3xl translate-x-[-50%] translate-y-[-50%] overflow-hidden border-[3px] border-black bg-white shadow-[8px_8px_0px_#000] focus:outline-none">
          <div className="flex h-full max-h-[85vh] flex-col">
            {/* Header */}
            <div className="border-b-[3px] border-black bg-[#FFEB3B] p-6">
              <div className="flex items-center justify-between">
                <Dialog.Title
                  className="text-2xl font-black tracking-wide text-black uppercase"
                  style={{
                    fontFamily:
                      "'Big Shoulders Display', 'Impact', 'Arial Black', sans-serif"
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Save className="h-5 w-5" />
                    Saved PRDs
                  </span>
                </Dialog.Title>
                <Dialog.Close className="text-black transition-colors hover:text-gray-700">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </Dialog.Close>
              </div>
              <p className="mt-2 text-sm font-medium text-black">
                {drafts.length} saved PRD{drafts.length !== 1 ? 's' : ''} (max
                12)
              </p>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-black border-t-transparent"></div>
                  <p className="font-bold text-black">Loading drafts...</p>
                </div>
              ) : drafts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <svg
                    className="mb-4 h-16 w-16 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <h3 className="mb-2 text-xl font-bold text-black">
                    No Saved PRDs
                  </h3>
                  <p className="font-medium text-gray-600">
                    Generate and save your first PRD to see it here!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {drafts.map((draft) => (
                    <div
                      key={draft.id}
                      onClick={() => handleLoadDraft(draft)}
                      className="cursor-pointer border-[3px] border-black bg-white p-4 shadow-[4px_4px_0px_#000] transition-all duration-150 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#000]"
                    >
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <h3 className="mb-1 truncate text-lg font-bold text-black">
                            {draft.title || 'Untitled PRD'}
                          </h3>
                          {/* badges */}
                          <div className="mb-1 flex flex-wrap gap-2">
                            {draft.review && (
                              <span className="flex items-center gap-1 border-[2px] border-black bg-[#FFEB3B] px-2 py-0.5 text-xs font-bold text-black uppercase">
                                <Gauge className="h-3 w-3" />
                                Readiness {scoreToPercent(draft.review.score)}%
                              </span>
                            )}
                            {draft.gate && (
                              <span className="flex items-center gap-1 border-[2px] border-black bg-[#4CAF50] px-2 py-0.5 text-xs font-bold text-white uppercase">
                                <ShieldCheck className="h-3 w-3" />
                                Gate pass
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-gray-600">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(draft.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Bot className="h-3 w-3" />
                              {draft.model}
                            </span>
                          </div>
                          {(draft.inputs.problemStatement ||
                            draft.markdown) && (
                            <p className="mt-2 line-clamp-2 text-sm font-medium text-gray-700">
                              {draft.inputs.problemStatement ||
                                markdownSnippet(draft.markdown)}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={(e) => handleDelete(draft.id, e)}
                          disabled={deletingId === draft.id}
                          className="ml-4 shrink-0 border-[3px] border-black bg-[#F44336] px-3 py-2 text-sm font-bold text-white uppercase shadow-[2px_2px_0px_#000] transition-all duration-150 hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000] disabled:cursor-not-allowed disabled:opacity-50"
                          title="Delete draft"
                        >
                          {deletingId === draft.id ? '...' : 'Delete'}
                        </button>
                      </div>

                      {/* Gate pass + Manifest hand-off */}
                      {draft.gate && (
                        <div className="mt-3 border-t-[2px] border-black/10 pt-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedId(
                                expandedId === draft.id ? null : draft.id
                              );
                            }}
                            className="flex items-center gap-1 text-xs font-bold text-[#2196F3] uppercase"
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${
                                expandedId === draft.id ? 'rotate-180' : ''
                              }`}
                            />
                            Gate pass &amp; Manifest hand-off
                          </button>

                          {expandedId === draft.id && (
                            <div
                              className="mt-3 space-y-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <p className="text-xs font-medium text-gray-700">
                                Passed {scoreToPercent(draft.gate.score)}%
                                {typeof draft.gate.threshold === 'number' &&
                                  ` vs ${scoreToPercent(draft.gate.threshold)}% bar`}
                                {draft.gate.fingerprint &&
                                  ` • fp: ${draft.gate.fingerprint}`}
                              </p>
                              {draft.gate.docUrl && (
                                <p className="text-xs">
                                  Source:{' '}
                                  <a
                                    href={draft.gate.docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-[#2196F3] underline"
                                  >
                                    {draft.gate.docUrl}
                                  </a>
                                </p>
                              )}
                              {draft.gate.waivers &&
                                draft.gate.waivers.length > 0 && (
                                  <div className="border-[2px] border-black bg-[#FFF3E0] p-2 text-xs">
                                    <span className="font-black uppercase">
                                      Waived:{' '}
                                    </span>
                                    {draft.gate.waivers
                                      .map((w) => `${w.label} (${w.reason})`)
                                      .join('; ')}
                                  </div>
                                )}

                              <div>
                                <span className="block text-xs font-bold text-black uppercase">
                                  Gate code
                                </span>
                                <code className="mt-1 block max-h-16 overflow-auto border-[2px] border-black bg-[#F5F5F5] p-2 font-mono text-[10px] break-all">
                                  {draft.gate.code}
                                </code>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                {draft.gate.report && (
                                  <button
                                    onClick={(e) =>
                                      copy(
                                        draft.gate!.report!,
                                        `${draft.id}-report`,
                                        e
                                      )
                                    }
                                    className="flex items-center gap-1 border-[2px] border-black bg-white px-2 py-1 text-xs font-bold uppercase shadow-[2px_2px_0px_#000]"
                                  >
                                    {copiedKey === `${draft.id}-report` ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    Copy report
                                  </button>
                                )}
                                {draft.gate.handoff && (
                                  <button
                                    onClick={(e) =>
                                      copy(
                                        draft.gate!.handoff!,
                                        `${draft.id}-handoff`,
                                        e
                                      )
                                    }
                                    className="flex items-center gap-1 border-[2px] border-black bg-[#F3E5F5] px-2 py-1 text-xs font-bold uppercase shadow-[2px_2px_0px_#000]"
                                  >
                                    {copiedKey === `${draft.id}-handoff` ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    Copy Manifest bundle
                                  </button>
                                )}
                                {draft.gate.code && (
                                  <button
                                    onClick={(e) =>
                                      copy(
                                        draft.gate!.code,
                                        `${draft.id}-code`,
                                        e
                                      )
                                    }
                                    className="flex items-center gap-1 border-[2px] border-black bg-white px-2 py-1 text-xs font-bold uppercase shadow-[2px_2px_0px_#000]"
                                  >
                                    {copiedKey === `${draft.id}-code` ? (
                                      <Check className="h-3 w-3" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                    Copy code
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t-[3px] border-black bg-[#F5F5F5] p-6">
              <div className="flex justify-end gap-3">
                <button
                  onClick={onClose}
                  className="border-[3px] border-black bg-white px-6 py-3 font-bold tracking-wide text-black uppercase shadow-[4px_4px_0px_#000] transition-all duration-150 hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0px_#000]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
