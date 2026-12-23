import { Camera, ChevronDown, Loader2, QrCode, Sparkles } from 'lucide-react';
import type { ParsedComponentInfo, ParseMode, ParseTask } from '../../types';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { ParseModeSelect } from '../ParseModeSelect';
import { ParseTaskStatus } from '../ParseTaskStatus';
import { SupplierReference } from '../SupplierReference';

export function SmartEntry({ code, onCodeChange, onParse, onScan, onPhoto, busy, mode, onModeChange, task, reference }: {
  code: string; onCodeChange: (value: string) => void; onParse: () => void; onScan: () => void; onPhoto: () => void;
  busy: boolean; mode: ParseMode; onModeChange: (mode: ParseMode) => void; task?: ParseTask; reference?: ParsedComponentInfo;
}) {
  return <section aria-label="智能录入" className="rounded-lg border border-primary/15 bg-primary/5">
    <details open className="group/entry">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <Sparkles className="size-4 shrink-0 text-primary" />智能录入
        <span className="ml-auto text-xs font-normal text-muted-foreground">料号 / 扫码 / 拍照</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open/entry:rotate-180" />
      </summary>
      <div className="space-y-2 px-3 pb-3">
        <div className="flex gap-2">
          <Input aria-label="供应商料号解析" placeholder="供应商料号，例如 C2040" className="min-w-0 flex-1" value={code} onChange={e => onCodeChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!busy && code.trim()) onParse(); } }} />
          <Button onClick={onParse} disabled={busy || !code.trim()}>{busy && <Loader2 className="mr-2 size-4 animate-spin" />}解析</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onScan} disabled={busy}><QrCode className="mr-2 size-4" />扫码</Button>
          <Button variant="outline" size="sm" onClick={onPhoto} disabled={busy}><Camera className="mr-2 size-4" />拍照 AI</Button>
          <details className="ml-auto min-w-0 text-xs">
            <summary className="cursor-pointer rounded-md px-2 py-2 text-muted-foreground">解析设置</summary>
            <div className="pt-2 [&_label]:flex-wrap"><ParseModeSelect value={mode} onChange={onModeChange} /></div>
          </details>
        </div>
      </div>
    </details>
    {(task || reference?.supplier_quote) && <div className="space-y-3 border-t border-primary/15 p-3">
      <ParseTaskStatus task={task} />
      <SupplierReference component={reference} />
    </div>}
  </section>;
}
