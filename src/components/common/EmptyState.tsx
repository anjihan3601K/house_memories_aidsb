import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  hint?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, hint, icon, action }: EmptyStateProps) {
  return (
    <div className="ink-card mx-auto max-w-xl rounded-3xl p-7 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#0e0e2c] bg-[#ffd93b] text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c]">
        {icon ?? <Sparkles className="h-6 w-6" />}
      </div>
      <h3 className="font-display text-xl font-extrabold text-[#0e0e2c]">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[#4b4b63]">{description}</p>
      {hint && (
        <p className="mt-3 inline-block rounded-xl border-2 border-[#0e0e2c] bg-[#fff3b0] px-3 py-1.5 font-mono text-xs font-bold text-[#0e0e2c]">
          {hint}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
