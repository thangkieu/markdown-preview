/**
 * Google Analytics 4: page views only. Never the markdown you paste or edit.
 *
 * Only in production builds (not `npm run dev`). Uses the same Measurement ID as
 * Where did I put it; it is public (it is in every page that uses GA), so it lives
 * here. VITE_GA_ID overrides it, and an empty VITE_GA_ID turns analytics off.
 */
export const GA_ID: string = import.meta.env.PROD ? (import.meta.env.VITE_GA_ID ?? 'G-735LK73RZH') : ''

type Gtag = (...args: unknown[]) => void
const w = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag }

export function initAnalytics() {
  if (!GA_ID) return
  w.dataLayer = w.dataLayer || []
  w.gtag = function gtag() {
    // gtag.js expects the arguments object itself.
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  }
  w.gtag('js', new Date())
  w.gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`
  document.head.appendChild(s)
}
