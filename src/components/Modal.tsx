import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useStore } from '../store'
import { IconButton } from './ui'

/** A window over the page. The browser keeps the focus inside and gives it back on closing. */
export function Modal({ title, head, footer, wide, onClose, children }: { title: string; head?: ReactNode; footer: ReactNode; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const { t } = useStore()
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const window = dialog.current
    window?.showModal()
    return () => window?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={wide ? 'modal wide' : 'modal'}
      aria-labelledby={id}
      onClose={() => dialog.current?.open || onClose()}
      onPointerDown={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="modal-box">
        <div className="modal-head">
          <IconButton icon={X} label={t('modal.close')} onClick={onClose} />
          <h2 id={id}>{title}</h2>
          {head}
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-foot">{footer}</div>
      </div>
    </dialog>
  )
}
