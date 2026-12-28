import { AlertTriangle, CheckCircle2, Circle, Info, type LucideIcon } from 'lucide-react'
import { useId, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type Look = { variant?: Variant; size?: 'm' | 'l'; icon?: LucideIcon }

export function Button({ variant = 'outline', size = 'm', icon: Icon, children, className = '', ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`button ${variant} size-${size} ${className}`} {...rest}>
      {Icon && <Icon size={20} strokeWidth={1.5} aria-hidden />}
      {children}
    </button>
  )
}

export function LinkButton({ variant = 'outline', size = 'm', icon: Icon, children, ...rest }: Look & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={`button ${variant} size-${size}`} {...rest}>
      {Icon && <Icon size={20} strokeWidth={1.5} aria-hidden />}
      {children}
    </a>
  )
}

export function IconButton({ icon: Icon, label, className = '', ...rest }: { icon: LucideIcon; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`icon-button ${className}`} aria-label={label} title={label} {...rest}>
      <Icon size={20} strokeWidth={1.5} aria-hidden />
    </button>
  )
}

export function Title({ children }: { children: ReactNode }) {
  // The app moves focus here after a step change, so that screen readers announce the new step.
  return (
    <h1 tabIndex={-1} data-page-title>
      {children}
    </h1>
  )
}

type FieldProps = {
  label: string
  icon?: LucideIcon
  note?: string
  hint?: ReactNode
  error?: string
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}

export function Field({ label, icon: Icon, note, hint, error, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>
        {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden />}
        {label}
        {note && <span className="note"> · {note}</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy || undefined, 'aria-invalid': error ? true : undefined })}
      {error && <ErrorText id={errorId}>{error}</ErrorText>}
      {hint && (
        <p className="hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  )
}

export function ErrorText({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="error-text" id={id}>
      <AlertTriangle size={16} strokeWidth={1.5} aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export function TextField({ label, icon, note, hint, error, ...rest }: Omit<FieldProps, 'children'> & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label} icon={icon} note={note} hint={hint} error={error}>
      {(ids) => <input className="input" {...ids} {...rest} />}
    </Field>
  )
}

/** One group of radio buttons or checkboxes, drawn as chips. */
export function ChipGroup<T extends string>(props: {
  legend: string
  hint?: string
  error?: string
  type: 'radio' | 'checkbox'
  options: { value: T; label: string; icon?: LucideIcon }[]
  selected: T[]
  onToggle: (value: T) => void
}) {
  const id = useId()
  const describedBy = [props.error && `${id}-error`, props.hint && `${id}-hint`].filter(Boolean).join(' ')
  return (
    <fieldset className="chips" aria-describedby={describedBy || undefined}>
      <legend>{props.legend}</legend>
      {props.hint && (
        <p className="hint" id={`${id}-hint`}>
          {props.hint}
        </p>
      )}
      <div className="chip-row">
        {props.options.map(({ value, label, icon: Icon = Circle }) => (
          <label className="chip" key={value}>
            <input
              type={props.type}
              name={id}
              checked={props.selected.includes(value)}
              onChange={() => props.onToggle(value)}
              aria-invalid={props.error ? true : undefined}
            />
            <Icon className="chip-icon" size={20} strokeWidth={1.5} aria-hidden />
            <CheckCircle2 className="chip-check" size={20} strokeWidth={2} aria-hidden />
            {label}
          </label>
        ))}
      </div>
      {props.error && <ErrorText id={`${id}-error`}>{props.error}</ErrorText>}
    </fieldset>
  )
}

type Tone = 'success' | 'warning' | 'info' | 'brand' | 'accent' | 'neutral'
export function Badge({ tone, icon: Icon, children }: { tone: Tone; icon?: LucideIcon; children: ReactNode }) {
  return (
    <span className={`badge ${tone}`}>
      {Icon && <Icon size={16} strokeWidth={1.5} aria-hidden />}
      {children}
    </span>
  )
}

const ALERT_ICONS = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: AlertTriangle }
export function Alert({ tone = 'info', children }: { tone?: keyof typeof ALERT_ICONS; children: ReactNode }) {
  const Icon = ALERT_ICONS[tone]
  return (
    <div className={`alert ${tone}`}>
      <Icon size={20} strokeWidth={1.5} aria-hidden />
      <div>{children}</div>
    </div>
  )
}

/** After a failed submit, puts the cursor into the first field with an error. */
export function focusFirstError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus())
}
