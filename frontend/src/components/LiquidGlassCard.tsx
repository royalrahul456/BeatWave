import React, { useEffect, useRef } from 'react'
import type { LiquidGlass } from '@ybouane/liquidglass'

export function LiquidGlassCard({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const glass = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.WebGL2RenderingContext) return
    let instance: LiquidGlass | undefined
    let disposed = false
    import('@ybouane/liquidglass').then(async mod => {
      if (disposed || !root.current || !glass.current) return
      const effect = await mod.LiquidGlass.init({
        root: root.current, glassElements: [glass.current],
        defaults: { blurAmount: .22, refraction: .35, cornerRadius: 20, zRadius: 10, edgeHighlight: .08 }
      })
      if (disposed) effect.destroy()
      else instance = effect
    }).catch(() => console.info('BeatWave using CSS glass'))
    return () => { disposed = true; instance?.destroy() }
  }, [])
  return <div ref={root} className="lens">
    <div className="lens-bg" />
    <div ref={glass} className="lens-pane"><div>{children}</div></div>
  </div>
}
