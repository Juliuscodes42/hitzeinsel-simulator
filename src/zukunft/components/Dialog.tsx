import { type ReactNode, type RefObject, useId } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  /** Zum Öffnen von außen: `ref.current.showModal()`. */
  ref: RefObject<HTMLDialogElement | null>
  title: string
  /** Zusätzliche Klasse, z. B. für eine andere Breite. */
  className?: string
  children: ReactNode
}

/**
 * Fenster über der Seite, mit Überschrift und Schließen-Knopf. Ein Klick daneben schließt es auch.
 * Es hängt direkt am <body>: So erbt es keine Farben der Milchglas-Bühne (dort ist Schrift weiß)
 * und hat helle oder dunkle Farben wie das Gerät.
 */
export function Dialog({ ref, title, className, children }: Props) {
  const titleId = useId()
  return createPortal(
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
    </dialog>,
    document.body,
  )
}
