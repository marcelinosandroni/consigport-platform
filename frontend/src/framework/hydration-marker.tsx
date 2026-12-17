'use client'

import { useEffect } from 'react'

/**
 * Says the interface is live, for whoever is driving it.
 *
 * The server HTML already renders the fields, so typing before React attaches
 * its listeners changes the DOM without the component noticing and the screen
 * stays mute. This effect runs after the commit — the listeners are already in
 * place — and then flags the document, which is what the end-to-end suite waits
 * for before the first keystroke.
 */
export function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = 'true'
  }, [])

  return null
}
