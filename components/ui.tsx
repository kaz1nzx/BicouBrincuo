"use client";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import { X, Bird, Plus } from "lucide-react";
export function Brand({
  small = false,
  logo = "",
}: {
  small?: boolean;
  logo?: string;
}) {
  return (
    <div className={"brand " + (small ? "small" : "")}>
      {logo ? (
        <img src={logo} alt="Logo" className="brand-logo" />
      ) : (
        <span className="brand-symbol">
          <svg
            width={small ? 30 : 38}
            height={small ? 30 : 38}
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 24c0-9 8-14 15-13c1-6 10-8 13-2l4 4l-5 3c-1 11-9 18-20 16l-7 6l2-12"
              fill="currentColor"
            />
            <path
              d="M12 21c2 5 6 7 12 3"
              stroke="var(--paper)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="29" cy="10" r="1.5" fill="var(--paper)" />
            <path d="M17 32v5m7-6v6" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
      )}
      <div>
        <strong>
          Bicou Brincou<span>®</span>
        </strong>
        <small>by Peck Fun</small>
      </div>
    </div>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={"badge " + tone}>{children}</span>;
}
export function Empty({
  title = "Nada por aqui ainda",
  description = "Use o botão acima para fazer seu primeiro cadastro.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty">
      <Bird size={38} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  actionLabel = "Novo cadastro",
}: {
  eyebrow?: string;
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="section-header">
      <div>
        <p className="eyebrow">{eyebrow || "SEU ATELIÊ, ORGANIZADO"}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action ? (
        <button className="btn primary" onClick={action}>
          <Plus size={18} />
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const cancel = (e: Event) => {
      e.preventDefault();
      closeRef.current();
    };
    d?.addEventListener("cancel", cancel);
    return () => {
      d?.removeEventListener("cancel", cancel);
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-inner">
        <header>
          <h2>{title}</h2>
          <button
            className="icon-btn"
            type="button"
            onClick={onClose}
            aria-label="Fechar"
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export type Values = Record<string, string | number | boolean>;
/** Lê um número digitado com vírgula ou ponto ("22,06" ou "22.06").
 * Devolve "" para campo vazio e null quando o texto não é um número. */
export function parseDecimal(text: string): number | "" | null {
  let t = text.trim().replace(/\s/g, "");
  if (t === "") return "";
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
const decimalText = (v: unknown) =>
  v === "" || v === null || v === undefined || !Number.isFinite(Number(v))
    ? ""
    : String(Number(v)).replace(".", ",");
/** Texto mostrado no campo: o zero aparece vazio (só como dica cinza "0"),
 * para a pessoa já sair digitando sem precisar apagar nada. */
const fieldText = (v: unknown) => (Number(v) === 0 ? "" : decimalText(v));
/** Campo numérico que guarda o texto enquanto a pessoa digita, para que
 * "22," ou "22,0" não sejam apagados antes de ela terminar (ex.: 22,06).
 * Campo vazio vale 0; se o campo for obrigatório, vazio pede preenchimento. */
export function NumberInput({
  value,
  onValueChange,
  min,
  max,
  integer = false,
  required,
  disabled,
  placeholder = "0",
  "aria-label": ariaLabel,
}: {
  value: number | "";
  onValueChange: (value: number | "") => void;
  min?: number;
  max?: number;
  integer?: boolean;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = useState(() => fieldText(value));
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const parsed = parseDecimal(text);
    const typed = parsed === "" ? 0 : parsed;
    const current = value === "" ? 0 : Number(value);
    if (typed !== current) setText(fieldText(value));
    // Só reage quando o valor vem de fora (ex.: formulário reaberto).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  useEffect(() => {
    const parsed = parseDecimal(text);
    let message = "";
    if (parsed === null)
      message = "Digite um número válido, por exemplo 22,06.";
    else if (parsed === "") {
      if (required) message = "Preencha este campo.";
    } else if (integer && !Number.isInteger(parsed))
      message = "Use um número inteiro.";
    else if (min !== undefined && parsed < min)
      message = "O valor mínimo é " + (decimalText(min) || "0") + ".";
    else if (max !== undefined && parsed > max)
      message = "O valor máximo é " + (decimalText(max) || "0") + ".";
    ref.current?.setCustomValidity(message);
  }, [text, min, max, integer, required]);
  return (
    <input
      ref={ref}
      aria-label={ariaLabel}
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      autoComplete="off"
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        const parsed = parseDecimal(e.target.value);
        if (parsed === "") onValueChange(required ? "" : 0);
        else if (parsed !== null) onValueChange(parsed);
      }}
      disabled={disabled}
    />
  );
}
export interface Field {
  key: string;
  label: string;
  type?:
    | "number"
    | "date"
    | "email"
    | "textarea"
    | "checkbox"
    | "select"
    | "category";
  options?: { value: string; label: string }[];
  /** Texto da primeira opção (valor vazio) de um select. */
  emptyLabel?: string;
  required?: boolean;
  step?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  hint?: string;
}
export function Fields({
  fields,
  values,
  onChange,
}: {
  fields: Field[];
  values: Values;
  onChange: (values: Values) => void;
}) {
  return (
    <div className="form-grid">
      {fields.map((f) => (
        <label className={f.type === "textarea" ? "wide" : ""} key={f.key}>
          {f.label}
          {f.type === "checkbox" ? (
            <input
              aria-label={f.label}
              type="checkbox"
              checked={Boolean(values[f.key])}
              onChange={(e) =>
                onChange({ ...values, [f.key]: e.target.checked })
              }
            />
          ) : f.type === "select" ? (
            <select
              aria-label={f.label}
              value={String(values[f.key] ?? "")}
              onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
              required={f.required}
              disabled={f.disabled}
            >
              <option value="">{f.emptyLabel || "Selecione"}</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === "category" ? (
            <CategoryInput
              label={f.label}
              value={String(values[f.key] ?? "")}
              options={(f.options || []).map((o) => o.value)}
              onChange={(v) => onChange({ ...values, [f.key]: v })}
            />
          ) : f.type === "textarea" ? (
            <textarea
              aria-label={f.label}
              value={String(values[f.key] ?? "")}
              onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
            />
          ) : f.type === "number" ? (
            <NumberInput
              aria-label={f.label}
              value={values[f.key] as number | ""}
              onValueChange={(v) => onChange({ ...values, [f.key]: v })}
              min={f.min ?? 0}
              max={f.max}
              integer={f.step === "1"}
              required={f.required}
              disabled={f.disabled}
            />
          ) : (
            <input
              aria-label={f.label}
              type={f.type || "text"}
              value={String(values[f.key] ?? "")}
              onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
              required={f.required}
              disabled={f.disabled}
            />
          )}{" "}
          {f.hint ? <small>{f.hint}</small> : null}
        </label>
      ))}
    </div>
  );
}
const NEW_CATEGORY = "__nova__";
/** Junta as categorias já usadas, sem repetir (ignora maiúsculas e
 * espaços), em ordem alfabética. */
export function categoryOptions(rows: { category?: string }[]) {
  const seen = new Map<string, string>();
  for (const r of rows) {
    const name = String(r.category || "").trim();
    if (name && !seen.has(name.toLocaleLowerCase("pt-BR")))
      seen.set(name.toLocaleLowerCase("pt-BR"), name);
  }
  return [...seen.values()]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((v) => ({ value: v, label: v }));
}
/** Escolhe uma categoria já cadastrada ou cria uma nova. */
export function CategoryInput({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
  label: string;
}) {
  const [typing, setTyping] = useState(
    () => Boolean(value) && !options.includes(value),
  );
  if (typing || !options.length)
    return (
      <span className="category-input">
        <input
          aria-label={label}
          value={value}
          placeholder="Nome da nova categoria"
          autoFocus={typing}
          onChange={(e) => onChange(e.target.value)}
        />
        {options.length ? (
          <button
            type="button"
            className="text-btn"
            onClick={() => {
              setTyping(false);
              const match = options.find(
                (o) =>
                  o.toLocaleLowerCase("pt-BR") ===
                  value.trim().toLocaleLowerCase("pt-BR"),
              );
              onChange(match || "");
            }}
          >
            Escolher uma categoria já cadastrada
          </button>
        ) : null}
      </span>
    );
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => {
        if (e.target.value === NEW_CATEGORY) {
          setTyping(true);
          onChange("");
        } else onChange(e.target.value);
      }}
    >
      <option value="">Sem categoria</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      <option value={NEW_CATEGORY}>+ Nova categoria…</option>
    </select>
  );
}
/** Erro do formulário mostrado perto do botão de salvar. No celular a
 * pessoa está no fim do formulário; o erro rola até ficar visível. */
export function FormError({
  message,
  title = "Não foi possível salvar.",
}: {
  message: string;
  title?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message)
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [message]);
  if (!message) return null;
  return (
    <div className="error" role="alert" ref={ref}>
      <b>{title}</b> {message}
    </div>
  );
}
export function FormFooter({
  busy,
  onClose,
}: {
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <footer className="form-footer">
      <button className="btn" type="button" onClick={onClose}>
        Cancelar
      </button>
      <button className="btn primary" type="submit" disabled={busy}>
        {busy ? "Salvando…" : "Salvar e confirmar"}
      </button>
    </footer>
  );
}
export function submit(handler: () => Promise<void>) {
  return async (e: FormEvent) => {
    e.preventDefault();
    try {
      await handler();
    } catch {
      /* Error shown by provider/form. */
    }
  };
}
