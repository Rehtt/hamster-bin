import type { ReactNode } from 'react';

const descriptions: Record<string, string> = {
  '预入库': '先记录采购，收货后确认入库。',
};

export function PageHeader({ title, actions, description }: { title: string; actions?: ReactNode; description?: string }) {
  const text = description ?? descriptions[title];
  return <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
      {text && <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>;
}
