'use client';

import { useCallback, useEffect, useState } from 'react';
import { FaEdit, FaPlus, FaTimes, FaTrash } from 'react-icons/fa';
import { ghostButtonClass, inputClass, labelClass, primaryButtonClass } from '@/components/admin/fieldStyles';

type FieldValue = string | number | boolean;
type FormValues = Record<string, FieldValue>;
type Item = { id: string } & Record<string, unknown>;

export interface FieldConfig {
    name: string;
    label: string;
    /** "tags" is edited as comma-separated text and stored as a string array. */
    type: 'text' | 'textarea' | 'number' | 'range' | 'checkbox' | 'tags' | 'select' | 'url';
    required?: boolean;
    placeholder?: string;
    help?: string;
    options?: string[];
    min?: number;
    max?: number;
    step?: number;
    defaultValue?: FieldValue;
    /** Span both columns of the form grid. */
    wide?: boolean;
}

interface CrudManagerProps {
    title: string;
    description: string;
    /** Singular noun for buttons and messages, e.g. "project". */
    noun: string;
    listUrl: string;
    writeUrl: string;
    fields: FieldConfig[];
    /** Field shown as the card heading. */
    titleField: string;
    /** Fields shown as a muted line under the heading. */
    metaFields?: string[];
    /** Field shown as clamped body text. */
    bodyField?: string;
    /** Array field shown as chips. */
    tagsField?: string;
}

function emptyValues(fields: FieldConfig[]): FormValues {
    const values: FormValues = {};
    for (const field of fields) {
        if (field.defaultValue !== undefined) values[field.name] = field.defaultValue;
        else if (field.type === 'checkbox') values[field.name] = false;
        else if (field.type === 'select') values[field.name] = field.options?.[0] ?? '';
        else values[field.name] = '';
    }
    return values;
}

function toFormValues(fields: FieldConfig[], item: Item): FormValues {
    const values: FormValues = {};
    for (const field of fields) {
        const raw = item[field.name];
        if (field.type === 'tags') values[field.name] = Array.isArray(raw) ? raw.join(', ') : '';
        else if (field.type === 'checkbox') values[field.name] = Boolean(raw);
        else if (field.type === 'number' || field.type === 'range') values[field.name] = typeof raw === 'number' ? raw : '';
        else values[field.name] = raw == null ? '' : String(raw);
    }
    return values;
}

function toPayload(fields: FieldConfig[], values: FormValues): Record<string, unknown> {
    const payload: Record<string, unknown> = {};
    for (const field of fields) {
        const value = values[field.name];
        if (field.type === 'tags') {
            payload[field.name] = String(value).split(',').map((tag) => tag.trim()).filter(Boolean);
        } else {
            payload[field.name] = value;
        }
    }
    return payload;
}

export default function CrudManager(props: CrudManagerProps) {
    const { title, description, noun, listUrl, writeUrl, fields, titleField, metaFields = [], bodyField, tagsField } = props;

    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [values, setValues] = useState<FormValues>(() => emptyValues(fields));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const load = useCallback(async () => {
        try {
            const res = await fetch(listUrl, { cache: 'no-store' });
            if (!res.ok) throw new Error(`Request failed with status ${res.status}`);
            setItems(await res.json());
            setError('');
        } catch (err) {
            console.error(err);
            setError(`Could not load ${title.toLowerCase()}. Refresh the page to try again.`);
        } finally {
            setLoading(false);
        }
    }, [listUrl, title]);

    useEffect(() => {
        load();
    }, [load]);

    const closeForm = () => {
        setFormOpen(false);
        setEditingId(null);
        setValues(emptyValues(fields));
        setFieldErrors({});
        setError('');
    };

    /** Sends a write and turns any failure into a visible message. */
    const send = async (url: string, init: RequestInit): Promise<boolean> => {
        try {
            const res = await fetch(url, init);
            if (res.ok) return true;
            if (res.status === 401) {
                window.location.href = '/admin/login';
                return false;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error || `Request failed with status ${res.status}`);
            setFieldErrors(data.fields || {});
            return false;
        } catch (err) {
            console.error(err);
            setError('Could not reach the server. Check your connection and try again.');
            return false;
        }
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setFieldErrors({});
        const payload = toPayload(fields, values);
        const ok = await send(writeUrl, {
            method: editingId ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
        });
        setSaving(false);
        if (ok) {
            closeForm();
            await load();
        }
    };

    const handleEdit = (item: Item) => {
        setValues(toFormValues(fields, item));
        setEditingId(item.id);
        setFormOpen(true);
        setFieldErrors({});
        setError('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (item: Item) => {
        if (!confirm(`Delete this ${noun}? This cannot be undone.`)) return;
        const ok = await send(`${writeUrl}?id=${encodeURIComponent(item.id)}`, { method: 'DELETE' });
        if (ok) await load();
    };

    const setValue = (name: string, value: FieldValue) => setValues((current) => ({ ...current, [name]: value }));

    return (
        <div className="flex flex-col gap-8">
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="mb-2 font-display text-4xl">{title}</h1>
                    <p className="text-muted">{description}</p>
                </div>
                <button type="button" className={primaryButtonClass} onClick={() => (formOpen ? closeForm() : setFormOpen(true))}>
                    {formOpen ? <FaTimes aria-hidden /> : <FaPlus aria-hidden />}
                    {formOpen ? 'Cancel' : `Add ${noun}`}
                </button>
            </header>

            {error && (
                <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>
            )}

            {formOpen && (
                <form onSubmit={handleSubmit} className="rounded-2xl border border-line bg-surface p-6">
                    <h2 className="mb-5 font-display text-2xl">{editingId ? `Edit ${noun}` : `New ${noun}`}</h2>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {fields.map((field) => {
                            const id = `field-${field.name}`;
                            const value = values[field.name];
                            const fieldError = fieldErrors[field.name];
                            const common = {
                                id,
                                required: field.required,
                                placeholder: field.placeholder,
                                'aria-invalid': fieldError ? true : undefined,
                                'aria-describedby': fieldError ? `${id}-error` : undefined,
                            };
                            return (
                                <div key={field.name} className={field.wide || field.type === 'textarea' ? 'md:col-span-2' : ''}>
                                    {field.type === 'checkbox' ? (
                                        <label htmlFor={id} className="flex items-center gap-3 text-sm text-ink">
                                            <input id={id} type="checkbox" checked={Boolean(value)}
                                                onChange={(e) => setValue(field.name, e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
                                            {field.label}
                                        </label>
                                    ) : (
                                        <>
                                            <label htmlFor={id} className={labelClass}>
                                                {field.label}{field.type === 'range' ? ` (${value}%)` : ''}
                                            </label>
                                            {field.type === 'textarea' ? (
                                                <textarea {...common} rows={5} value={String(value)}
                                                    onChange={(e) => setValue(field.name, e.target.value)} className={inputClass} />
                                            ) : field.type === 'select' ? (
                                                <select {...common} value={String(value)}
                                                    onChange={(e) => setValue(field.name, e.target.value)} className={inputClass}>
                                                    {/* Keep a value that is not in the preset list selectable. */}
                                                    {Array.from(new Set([...(field.options ?? []), String(value)])).filter(Boolean).map((option) => (
                                                        <option key={option}>{option}</option>
                                                    ))}
                                                </select>
                                            ) : field.type === 'range' ? (
                                                <input {...common} type="range" min={field.min} max={field.max} value={Number(value)}
                                                    onChange={(e) => setValue(field.name, Number(e.target.value))} className="w-full accent-[var(--accent)]" />
                                            ) : field.type === 'number' ? (
                                                <input {...common} type="number" min={field.min} max={field.max} step={field.step} value={value === '' ? '' : Number(value)}
                                                    onChange={(e) => setValue(field.name, e.target.value === '' ? '' : Number(e.target.value))} className={inputClass} />
                                            ) : (
                                                <input {...common} type={field.type === 'url' ? 'url' : 'text'} value={String(value)}
                                                    onChange={(e) => setValue(field.name, e.target.value)} className={inputClass} />
                                            )}
                                        </>
                                    )}
                                    {field.help && <p className="mt-1 text-xs text-muted">{field.help}</p>}
                                    {fieldError && <p id={`${id}-error`} className="mt-1 text-xs text-red-300">{fieldError}</p>}
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-6 flex gap-3">
                        <button type="submit" disabled={saving} className={primaryButtonClass}>
                            {saving ? 'Saving…' : editingId ? `Update ${noun}` : `Save ${noun}`}
                        </button>
                        <button type="button" onClick={closeForm} className={ghostButtonClass}>Cancel</button>
                    </div>
                </form>
            )}

            {loading ? (
                <p className="text-muted">Loading…</p>
            ) : items.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">Nothing here yet. Add your first {noun}.</p>
            ) : (
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {items.map((item) => {
                        const tags = tagsField && Array.isArray(item[tagsField]) ? (item[tagsField] as string[]) : [];
                        const meta = metaFields.map((name) => item[name]).filter((part) => part !== null && part !== undefined && part !== '');
                        return (
                            <li key={item.id} className="flex flex-col rounded-2xl border border-line bg-surface p-5">
                                <div className="mb-2 flex items-start justify-between gap-3">
                                    <h3 className="font-display text-xl leading-snug">{String(item[titleField] ?? '')}</h3>
                                    <div className="flex shrink-0 gap-1">
                                        <button type="button" onClick={() => handleEdit(item)} aria-label={`Edit ${String(item[titleField] ?? noun)}`}
                                            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-2 hover:text-ink"><FaEdit aria-hidden /></button>
                                        <button type="button" onClick={() => handleDelete(item)} aria-label={`Delete ${String(item[titleField] ?? noun)}`}
                                            className="rounded-lg p-2 text-red-400 transition-colors hover:bg-red-500/10"><FaTrash aria-hidden /></button>
                                    </div>
                                </div>
                                {meta.length > 0 && <p className="mb-2 font-mono text-xs text-accent-text">{meta.join(' · ')}</p>}
                                {bodyField && <p className="mb-3 line-clamp-3 whitespace-pre-line text-sm text-muted">{String(item[bodyField] ?? '')}</p>}
                                {tags.length > 0 && (
                                    <div className="mt-auto flex flex-wrap gap-1.5">
                                        {tags.map((tag) => (
                                            <span key={tag} className="rounded bg-surface-2 px-2 py-1 text-xs">{tag}</span>
                                        ))}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
