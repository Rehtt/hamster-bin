import { useState } from 'react';
import { toast } from 'react-hot-toast';
import client from '../../api/client';
import type { NormalizationResult, ParsedComponentInfo } from '../../types';
import type { InventoryFieldsValue } from './InventoryFields';
import { Button } from '../ui/Button';

const labels: Record<string, string> = {
  name: '名称', description: '描述', model: '型号', manufacturer: '制造商', package: '封装',
  category: '分类 ID', value: '参数', supplier_part_number: '供应商料号',
  datasheet_url: '数据手册', image_url: '图片', quantity: '数量', supplier: '供应商',
};

export function NormalizationReview({ value, onChange, parsed }: {
  value: InventoryFieldsValue; onChange: (patch: Partial<InventoryFieldsValue>) => void; parsed?: ParsedComponentInfo;
}) {
  const [preview, setPreview] = useState<{ input: string; result: NormalizationResult }>();
  const [busy, setBusy] = useState(false);
  const input = JSON.stringify({
    name: value.name || '', description: value.description || '', model: value.model || '',
    manufacturer: value.manufacturer || '', package: value.package || '', category_id: Number(value.category) || 0,
  });
  const currentPreview = preview?.input === input ? preview.result : undefined;
  const run = async () => {
    setBusy(true);
    try {
      const res = await client.post('/normalization/preview', JSON.parse(input));
      setPreview({ input, result: res.data.data });
    } catch {
      toast.error('预览失败，请重试');
    } finally {
      setBusy(false);
    }
  };
  const candidate: Partial<InventoryFieldsValue> = currentPreview ? {
    ...currentPreview.candidate,
    category: currentPreview.candidate.category_id ? String(currentPreview.candidate.category_id) : '',
  } : parsed ? {
    name: parsed.name, description: parsed.description, model: parsed.model, manufacturer: parsed.manufacturer,
    package: parsed.package, value: parsed.value, category: parsed.category_id ? String(parsed.category_id) : '',
    supplier: parsed.supplier_name, supplier_part_number: parsed.platform_code,
    datasheet_url: parsed.datasheet_url, image_url: parsed.image_url, quantity: parsed.quantity,
  } : {};
  const meta = currentPreview ? {
    ...currentPreview.normalization,
    sources: parsed?.normalization?.sources || [],
    primary_source: parsed?.normalization?.primary_source,
    issues: [
      ...currentPreview.normalization.issues,
      ...(parsed?.normalization?.issues.filter(issue => issue.code === 'semantic_candidate' || issue.code === 'source_conflict') || []),
    ],
  } : parsed?.normalization;
  const original = meta?.sources.find(source => source.name === meta.primary_source)?.fields || meta?.sources[0]?.fields;
  const sourceValue = (key: string) => {
    const fields = original as Record<string, unknown> | undefined;
    if (key === 'category') return fields?.category_name;
    if (key === 'supplier') return fields?.supplier_name;
    if (key === 'supplier_part_number') return fields?.supplier_part_number || fields?.platform_code;
    return fields?.[key];
  };
  const keys = (Object.keys(candidate) as (keyof InventoryFieldsValue)[]).filter(key =>
    labels[key] && candidate[key] !== undefined && candidate[key] !== '' && candidate[key] !== null,
  );
  const differences = keys.filter(key => candidate[key] !== value[key]);
  const reviewKeys = keys.filter(key => differences.includes(key) ||
    meta?.changes.some(change => change.field === key) || meta?.issues.some(issue => issue.field === key),
  );

  return <section aria-label="规范与差异确认" className={meta ? 'space-y-3 rounded-lg border p-3' : 'flex justify-end'}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      {meta && <span className="font-medium">规范与差异确认</span>}
      <div className="flex flex-wrap gap-2">
        {currentPreview && parsed && <Button size="sm" variant="ghost" onClick={() => setPreview(undefined)}>查看解析候选</Button>}
        <Button size="sm" variant={meta ? 'outline' : 'ghost'} onClick={() => void run()} disabled={busy}>{busy ? '预览中…' : '本地规范预览'}</Button>
      </div>
    </div>
    {meta && <>
      <p className="text-xs leading-5 text-muted-foreground">{differences.length ? '已有资料会保留，选择需要替换的字段。' : '候选资料与当前表单一致。'}{meta.issues.some(issue => issue.code === 'needs_review') && ' 保留原文前，请勾选确认。'}</p>
      {!!reviewKeys.length && <div className="space-y-2">
        {reviewKeys.map(key => <div key={key} className="min-w-0 rounded-md border bg-muted/30 p-3">
          <div className="mb-2 flex items-center justify-between gap-2"><span className="text-sm font-medium">{labels[key]}</span>{candidate[key] !== value[key] && <Button size="sm" variant="outline" onClick={() => onChange({ [key]: candidate[key] })}>替换{labels[key]}</Button>}</div>
          <dl className="grid min-w-0 gap-3 text-xs sm:grid-cols-3">
            <div className="min-w-0"><dt className="mb-1 text-muted-foreground">当前表单值</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{String(value[key] ?? '') || '未填写'}</dd></div>
            <div className="min-w-0"><dt className="mb-1 text-muted-foreground">候选值</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{String(candidate[key])}</dd></div>
            <div className="min-w-0"><dt className="mb-1 text-muted-foreground">来源原文</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{String(sourceValue(key) ?? meta.changes.find(change => change.field === key)?.original ?? '—')}</dd></div>
          </dl>
        </div>)}
      </div>}
      {meta.issues.map((issue, index) => <p key={index} className="text-xs leading-5 [overflow-wrap:anywhere]">{labels[issue.field] || issue.field}：{issue.message}{issue.sources?.length ? `（${issue.sources.join('、')}）` : ''}</p>)}
      {currentPreview?.normalization.issues.filter(issue => issue.code === 'needs_review').map(issue => <label key={issue.field} className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={value.review_confirmations?.[issue.field] === value[issue.field as 'name' | 'description']} onChange={event => onChange({ review_confirmations: { ...value.review_confirmations, [issue.field]: event.target.checked ? String(value[issue.field as 'name' | 'description'] || '') : '' } })} />
        确认保留{labels[issue.field]}原文（修改后需重新确认）
      </label>)}
      <details className="text-xs">
        <summary className="cursor-pointer py-1 text-muted-foreground">规则版本与来源对照</summary>
        <div className="mt-2 space-y-3">
          <p className="text-muted-foreground">规则版本：{meta.version}</p>
          {meta.sources.map((source, index) => <div key={index} className="space-y-1 [overflow-wrap:anywhere]">
            <p>{source.name} · {source.queried_at}{source.truncated ? ' · 参数文本已截断' : ''}</p>
            {source.url && <a href={source.url} target="_blank" rel="noreferrer" className="text-primary underline">{source.url}</a>}
            <pre className="whitespace-pre-wrap">{JSON.stringify(source.fields, null, 2)}</pre>
            {source.parameters && <pre className="whitespace-pre-wrap">{source.parameters}</pre>}
          </div>)}
        </div>
      </details>
    </>}
  </section>;
}
