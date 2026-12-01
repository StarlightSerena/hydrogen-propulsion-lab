import { useEffect, useState } from 'react'

const read = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]

export function useHashRoute(): string {
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const h = () => { setRoute(read()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  return route
}

export const navigate = (path: string) => { window.location.hash = path }
