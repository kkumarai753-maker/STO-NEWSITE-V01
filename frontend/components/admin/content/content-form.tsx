"use client";

/**
 * One editor for every kind of website content: it renders the fields listed
 * in lib/content/sections.ts, keeps the edited document in state and sends it
 * as JSON to a server action (which the backend validates again).
 * Why client: repeatable groups, the picture picker and unsaved-change hints.
 */
import { useActionState, useEffect, useId, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, LoaderCircle, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import type { ContentActionState } from "@/app/admin/(panel)/content/actions";
import type { FieldSpec } from "@/lib/content/sections";
import type { MediaAsset } from "@/lib/server/admin-api";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { ImageField } from "./image-field";
import { VideoField } from "./video-field";

type Doc = Record<string, unknown>;
type Action = (prev: ContentActionState, data: FormData) => Promise<ContentActionState>;
const IDLE: ContentActionState = { ok: true };

/** An empty value for a field (used for new list rows). */
export function blankFor(field: FieldSpec): unknown {
  switch (field.type) {
    case "checkbox":
      return false;
    case "checkboxes":
      return [];
    case "number":
      return field.min;
    case "select":
      return field.options[0]?.value ?? "";
    case "focus":
      return "center";
    case "date":
      return null;
    case "list":
      return [];
    case "group":
      return blankDoc(field.fields);
    default:
      return "";
  }
}

function blankDoc(fields: FieldSpec[]): Doc {
  return Object.fromEntries(fields.map((f) => [f.name, blankFor(f)]));
}

export function ContentForm({
  section,
  fields,
  initial,
  action,
  media,
  hidden = {},
  published,
  redirectBase,
  footer,
}: {
  section: string;
  fields: FieldSpec[];
  initial: Doc;
  action: Action;
  media: MediaAsset[];
  /** Extra form values (e.g. the item id). */
  hidden?: Record<string, string>;
  /** Collections: show a "visible on the website" switch. */
  published?: boolean;
  /** After creating an item, go to `${redirectBase}/${id}`. */
  redirectBase?: string;
  footer?: ReactNode;
}) {
  const router = useRouter();
  const [value, setValue] = useState<Doc>(() => ({ ...blankDoc(fields), ...initial }));
  const [live, setLive] = useState(published ?? true);
  const [saved, setSaved] = useState(() => JSON.stringify({ ...blankDoc(fields), ...initial }) + String(published ?? true));
  const [state, formAction, pending] = useActionState(action, IDLE);
  const dirty = JSON.stringify(value) + String(live) !== saved;

  // After a successful save: remember the saved version, open a newly created item.
  const [handled, setHandled] = useState<ContentActionState | null>(null);
  if (state !== handled && state !== IDLE) {
    setHandled(state);
    if (state.ok) {
      setSaved(JSON.stringify(value) + String(live));
      if (redirectBase && state.id && !hidden.id) router.replace(`${redirectBase}/${state.id}?saved=1`);
    }
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="value" value={JSON.stringify(value)} />
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      <FieldGrid fields={fields} value={value} onChange={setValue} media={media} path={section} />

      {published !== undefined ? (
        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
          <input
            type="checkbox"
            name="published"
            checked={live}
            onChange={(e) => setLive(e.target.checked)}
            className="size-4 accent-brand"
          />
          <span>
            <span className="font-medium text-text">Show on the website</span>
            <span className="block text-text-muted">Untick to keep it as a hidden draft.</span>
          </span>
        </label>
      ) : null}

      {state.message && state !== IDLE ? (
        <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>
      ) : null}

      <div className="sticky bottom-0 z-10 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bg/90 px-5 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <p className="text-sm text-text-muted" aria-live="polite">
          {pending ? "Saving…" : dirty ? "You have unsaved changes." : "All changes saved."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {footer}
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}

function FieldGrid({
  fields,
  value,
  onChange,
  media,
  path,
}: {
  fields: FieldSpec[];
  value: Doc;
  onChange: (next: Doc) => void;
  media: MediaAsset[];
  path: string;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.name} className={cn(field.wide || field.type === "list" || field.type === "group" ? "sm:col-span-2" : undefined)}>
          <FieldInput
            field={field}
            value={value[field.name]}
            onChange={(v) => onChange({ ...value, [field.name]: v })}
            media={media}
            path={`${path}-${field.name}`}
          />
        </div>
      ))}
    </div>
  );
}

function Label({ htmlFor, field }: { htmlFor?: string; field: FieldSpec }) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag {...(htmlFor ? { htmlFor } : {})} className="text-sm font-medium text-text">
      {field.label}
      {field.required ? <span className="text-danger" aria-hidden> *</span> : null}
    </Tag>
  );
}

function Hint({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="text-[0.8125rem] text-subtle">
      {text}
    </p>
  ) : null;
}

const FOCUS_PRESETS = ["center", "top", "bottom", "left", "right", "70% center", "30% center", "center 30%"];

function FieldInput({
  field,
  value,
  onChange,
  media,
  path,
}: {
  field: FieldSpec;
  value: unknown;
  onChange: (v: unknown) => void;
  media: MediaAsset[];
  path: string;
}) {
  const reactId = useId();
  const id = `${path}-${reactId}`.replace(/[^a-zA-Z0-9_-]/g, "");
  const hintId = `${id}-hint`;
  const described = field.hint ? hintId : undefined;
  const text = typeof value === "string" ? value : value == null ? "" : String(value);

  switch (field.type) {
    case "text":
    case "url":
    case "email":
    case "tel":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <input
            id={id}
            type={field.type === "url" ? "text" : field.type}
            inputMode={field.type === "url" ? "url" : undefined}
            value={text}
            required={field.required}
            maxLength={field.max ?? 300}
            placeholder={field.placeholder}
            aria-describedby={described}
            onChange={(e) => onChange(e.target.value)}
            className="field-control"
          />
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "textarea":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <textarea
            id={id}
            rows={field.rows ?? 3}
            value={text}
            required={field.required}
            maxLength={field.max ?? 300}
            placeholder={field.placeholder}
            aria-describedby={described}
            onChange={(e) => onChange(e.target.value)}
            className="field-control min-h-24 resize-y py-3"
          />
          <div className="flex justify-between gap-3">
            <Hint id={hintId} text={field.hint} />
            <span className="ml-auto text-xs text-subtle tabular-nums">
              {text.length}/{field.max ?? 300}
            </span>
          </div>
        </div>
      );
    case "number":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <input
            id={id}
            type="number"
            min={field.min}
            max={field.max}
            value={typeof value === "number" ? value : field.min}
            onChange={(e) => onChange(Number(e.target.value))}
            className="field-control max-w-40"
          />
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "date":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <input
            id={id}
            type="date"
            value={text}
            onChange={(e) => onChange(e.target.value || null)}
            className="field-control max-w-56"
          />
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "checkbox":
      return (
        <label className="flex items-start gap-3 pt-1 text-sm text-text">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className="mt-0.5 size-4 accent-brand"
          />
          <span>
            {field.label}
            {field.hint ? <span className="block text-[0.8125rem] text-subtle">{field.hint}</span> : null}
          </span>
        </label>
      );
    case "select":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <select id={id} value={text} onChange={(e) => onChange(e.target.value)} className="field-control">
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "checkboxes": {
      const chosen = Array.isArray(value) ? (value as string[]) : [];
      return (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-text">{field.label}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {field.options.map((o) => (
              <label key={o.value} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={chosen.includes(o.value)}
                  onChange={(e) =>
                    onChange(e.target.checked ? [...chosen, o.value] : chosen.filter((c) => c !== o.value))
                  }
                  className="size-4 accent-brand"
                />
                {o.label}
              </label>
            ))}
          </div>
          <Hint id={hintId} text={field.hint} />
        </fieldset>
      );
    }
    case "focus":
      return (
        <div className="flex flex-col gap-2">
          <Label htmlFor={id} field={field} />
          <input
            id={id}
            list={`${id}-presets`}
            value={text}
            maxLength={24}
            pattern="[a-z0-9%. ]*"
            aria-describedby={described}
            onChange={(e) => onChange(e.target.value.toLowerCase())}
            className="field-control"
          />
          <datalist id={`${id}-presets`}>
            {FOCUS_PRESETS.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
          <Hint id={hintId} text={field.hint ?? "e.g. center, top, or 70% 30% (left→right, top→bottom)."} />
        </div>
      );
    case "image":
      return (
        <div className="flex flex-col gap-2">
          <Label field={field} />
          <ImageField value={text} onChange={onChange} media={media} required={field.required} label={field.label} />
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "video":
      return (
        <div className="flex flex-col gap-2">
          <Label field={field} />
          <VideoField value={text} onChange={onChange} required={field.required} label={field.label} />
          <Hint id={hintId} text={field.hint} />
        </div>
      );
    case "list":
      return <ListField field={field} value={value} onChange={onChange} media={media} path={path} />;
    case "group": {
      const doc = value && typeof value === "object" && !Array.isArray(value) ? (value as Doc) : {};
      return (
        <fieldset className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <legend className="px-1 text-sm font-semibold text-text">{field.label}</legend>
          {field.hint ? <p className="-mt-2 text-[0.8125rem] text-subtle">{field.hint}</p> : null}
          <FieldGrid
            fields={field.fields}
            value={{ ...blankDoc(field.fields), ...doc }}
            onChange={onChange}
            media={media}
            path={path}
          />
        </fieldset>
      );
    }
  }
}

function ListField({
  field,
  value,
  onChange,
  media,
  path,
}: {
  field: Extract<FieldSpec, { type: "list" }>;
  value: unknown;
  onChange: (v: unknown) => void;
  media: MediaAsset[];
  path: string;
}) {
  const rows = Array.isArray(value) ? (value as Doc[]) : [];
  const [open, setOpen] = useState<number | null>(rows.length === 1 ? 0 : null);
  const min = field.min ?? 0;

  const move = (from: number, to: number) => {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
    setOpen(to);
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 flex w-full items-baseline justify-between gap-3 text-sm font-medium text-text">
        <span>
          {field.label} <span className="font-normal text-text-muted">({rows.length})</span>
        </span>
      </legend>
      {field.hint ? <p className="text-[0.8125rem] text-subtle">{field.hint}</p> : null}
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const title = field.titleField ? String(row[field.titleField] ?? "").trim() : "";
          const isOpen = open === index;
          return (
            <li key={index} className="rounded-2xl border border-line bg-surface">
              <div className="flex items-center gap-1 p-2 pl-4">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex min-w-0 flex-1 items-center gap-3 py-1.5 text-left text-sm"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-tint/6 text-xs text-text-muted tabular-nums">
                    {index + 1}
                  </span>
                  <span className="truncate font-medium text-text">{title || `New ${field.itemLabel}`}</span>
                </button>
                <IconButton label="Move up" disabled={index === 0} onClick={() => move(index, index - 1)}>
                  <ChevronUp className="size-4" />
                </IconButton>
                <IconButton label="Move down" disabled={index === rows.length - 1} onClick={() => move(index, index + 1)}>
                  <ChevronDown className="size-4" />
                </IconButton>
                <IconButton
                  label={`Remove ${field.itemLabel}`}
                  disabled={rows.length <= min}
                  onClick={() => {
                    onChange(rows.filter((_, i) => i !== index));
                    setOpen(null);
                  }}
                  danger
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
              {isOpen ? (
                <div className="border-t border-line p-4 sm:p-5">
                  <FieldGrid
                    fields={field.fields}
                    value={{ ...blankDoc(field.fields), ...row }}
                    onChange={(next) => onChange(rows.map((r, i) => (i === index ? next : r)))}
                    media={media}
                    path={`${path}-${index}`}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {rows.length < field.max ? (
        <button
          type="button"
          onClick={() => {
            onChange([...rows, blankDoc(field.fields)]);
            setOpen(rows.length);
          }}
          className="inline-flex w-fit items-center gap-2 rounded-full border border-dashed border-line-strong px-4 py-2 text-sm text-text-muted transition-colors hover:border-text/40 hover:text-text"
        >
          <Plus className="size-4" aria-hidden /> Add {field.itemLabel}
        </button>
      ) : (
        <p className="text-xs text-subtle">Maximum of {field.max} reached.</p>
      )}
    </fieldset>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-lg text-text-muted transition-colors hover:bg-tint/6 hover:text-text disabled:pointer-events-none disabled:opacity-30",
        danger && "hover:text-danger",
      )}
    >
      {children}
    </button>
  );
}

/** "Restore built-in content" for settings: asks first. */
export function ResetButton({ section, action }: { section: string; action: Action }) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const [confirming, setConfirming] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  // After a restore, a new ?restored value remounts the editor with the built-in content.
  useEffect(() => {
    if (state !== IDLE && state.ok) router.replace(`${pathname}?restored=${Date.now()}`);
  }, [state, router, pathname]);
  if (!confirming || (state !== IDLE && state.ok)) {
    return (
      <Button type="button" variant="ghost" onClick={() => setConfirming(true)}>
        <RotateCcw className="size-4" aria-hidden /> Restore built-in
      </Button>
    );
  }
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2 text-sm">
      <input type="hidden" name="section" value={section} />
      <span className="text-text-muted">Replace your changes with the built-in content?</span>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Restoring…" : "Yes, restore"}
      </Button>
      <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
      {!state.ok && state.message ? <span className="text-danger">{state.message}</span> : null}
    </form>
  );
}
