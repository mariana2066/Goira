import { Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { IconButton } from './ui'

/** A number with a minus and a plus. */
export function Stepper({ label, note, value, min, max, onChange }: { label: string; note?: ReactNode; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const { t } = useStore()
  return (
    <div className="stepper-row" role="group" aria-label={label}>
      <div>
        <p>{label}</p>
        {note && <p className="hint">{note}</p>}
      </div>
      <IconButton icon={Minus} label={t('stepper.less', { name: label })} disabled={value <= min} onClick={() => onChange(value - 1)} />
      <output>{value}</output>
      <IconButton icon={Plus} label={t('stepper.more', { name: label })} disabled={value >= max} onClick={() => onChange(value + 1)} />
    </div>
  )
}
