import { type ButtonHTMLAttributes, useRef } from 'react'

/** So lange sieht man den Knopf nachgeben, bevor es weitergeht. */
const PRESS_DELAY_MS = 110

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type'> {
  onPress: () => void
}

/**
 * Knopf, der mit der Maus schon beim Drücken auslöst, nicht erst beim Loslassen.
 * Auf dem Handy bleibt es beim normalen Tippen, damit man über Knöpfe hinweg scrollen
 * kann. Tastatur (Enter, Leertaste) löst wie gewohnt aus.
 */
export function PressButton({ onPress, disabled, ...rest }: Props) {
  const firedOnPress = useRef(false)
  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled || e.pointerType !== 'mouse' || e.button !== 0) return
        firedOnPress.current = true
        window.setTimeout(onPress, PRESS_DELAY_MS)
      }}
      onKeyDown={() => {
        firedOnPress.current = false
      }}
      onClick={() => {
        if (firedOnPress.current) {
          firedOnPress.current = false
          return
        }
        onPress()
      }}
    />
  )
}
