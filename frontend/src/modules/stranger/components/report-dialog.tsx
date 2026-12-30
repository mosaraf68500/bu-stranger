'use client';

import { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import type { ReportReason } from '@/shared/types/contracts';
import { Button } from '@/shared/ui/button';
import { ChoiceChip } from '@/shared/ui/choice-chip';
import { REPORT_REASONS } from '../config/options';

interface ReportDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (reason: ReportReason) => Promise<void>;
}

export function ReportDialog({ open, onClose, onSubmit }: ReportDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = async () => {
    if (!reason) return;
    setSubmitting(true);
    await onSubmit(reason);
    setSubmitting(false);
    setReason(null);
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(92vw,420px)] rounded-3xl border border-white/10 bg-ink-850 p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-red-500/15 text-red-300">
            <Flag className="size-5" />
          </span>
          <div>
            <h2 className="font-bold">Report this stranger</h2>
            <p className="text-xs text-white/50">The chat ends and you won&apos;t be matched with them again.</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {REPORT_REASONS.map((r) => (
            <ChoiceChip key={r.value} selected={reason === r.value} onSelect={() => setReason(r.value)}>
              {r.label}
            </ChoiceChip>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" disabled={!reason} loading={submitting} onClick={submit}>
            Report & leave
          </Button>
        </div>
      </div>
    </dialog>
  );
}
