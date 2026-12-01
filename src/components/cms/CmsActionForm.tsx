'use client';

import React, { useActionState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import type { CmsActionResult } from '@/lib/cms/actionResult';
import { useCmsToast } from './CmsToastProvider';

interface CmsActionFormProps {
  action: (formData: FormData) => Promise<CmsActionResult>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  showInlineError?: boolean;
}

export function CmsActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  showInlineError = true,
}: CmsActionFormProps) {
  const toast = useCmsToast();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [state, formAction] = useActionState<CmsActionResult | null, FormData>(
    async (_prevState, formData) => {
      try {
        return await action(formData);
      } catch (err: unknown) {
        return {
          ok: false,
          error:
            err instanceof Error && err.message
              ? err.message
              : 'Request failed. Please try again.',
        };
      }
    },
    null
  );

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      toast.success(state.message);
      if (resetOnSuccess) {
        formRef.current?.reset();
      }
      router.refresh();
    } else {
      toast.error(state.error);
    }
  }, [state, toast, resetOnSuccess, router]);

  return (
    <form ref={formRef} action={formAction} className={className}>
      {showInlineError && state && !state.ok && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}
      {children}
    </form>
  );
}
