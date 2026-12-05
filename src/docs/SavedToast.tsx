import { useEffect, useState } from 'react'

const VISIBLE_MS = 1800

/** Floating "Saved" pill at the bottom of the screen; shows each time `tick` changes. */
export function SavedToast({ tick }: { tick: number }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (tick === 0) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), VISIBLE_MS)
    return () => clearTimeout(t)
  }, [tick])

  return (
    <div className={`saved-toast${visible ? ' visible' : ''}`} role="status" aria-live="polite">
      {visible && (
        <>
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Saved
        </>
      )}
    </div>
  )
}
