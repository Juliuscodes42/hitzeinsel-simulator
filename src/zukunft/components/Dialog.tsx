import { type ReactNode, type RefObject, useId } from 'react'

interface Props {
  /** Zum Öffnen von außen: `ref.current.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>
  title: string
  /** Zusätzliche Klasse, z. B. für eine andere Breite. */
  className?: string
  children: ReactNode
}

/** Fenster über der Seite, mit Überschrift und Schließen-Knopf. Ein Klick daneben schließt es auch. */
export function Dialog({ ref, title, className, children }: Props) {
  const titleId = useId()
  return (
    <dialog
      ref={ref}
      className={className ? `info-dialog ${className}` : 'info-dialog'}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
    >
      <div className="info-content">
        <div className="info-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="info-close" onClick={() => ref.current?.close()} aria-label="Schließen">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
