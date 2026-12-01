'use client'

import { useEffect, useRef } from 'react'
import { getSkyTheme, type SkyThemeId } from '@/lib/game/themes'

type Cloud = { x: number; y: number; w: number; h: number; speed: number; alpha: number; puffs: number; seed: number }
type Star = { x: number; y: number; r: number; phase: number; speed: number }
type RainDrop = { x: number; y: number; len: number; speed: number }

export function LobbySky({ skyId }: { skyId: SkyThemeId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const theme = getSkyTheme(skyId)
    let w = 1
    let h = 1

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = Math.max(320, window.innerWidth)
      h = Math.max(240, window.innerHeight)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const stars: Star[] = Array.from({ length: 160 }, (_, i) => ({
      x: ((i * 7919) % 1000) / 1000,
      y: ((i * 3571) % 620) / 1000,
      r: 0.7 + ((i * 13) % 10) * 0.17,
      phase: (i * 1.37) % (Math.PI * 2),
      speed: 1.2 + ((i * 17) % 10) * 0.25,
    }))

    const clouds: Cloud[] = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 173) % 120) / 100 - 0.1,
      y: 0.08 + ((i * 37) % 38) / 100,
      w: 160 + ((i * 61) % 210),
      h: 42 + ((i * 29) % 44),
      speed: (skyId === 'storm' ? 0.024 : skyId === 'daylight' ? 0.016 : 0.009) * (0.65 + (i % 5) * 0.22),
      alpha: skyId === 'daylight' ? 0.84 : skyId === 'storm' ? 0.64 : 0.44,
      puffs: 4 + (i % 4),
      seed: i * 97 + 11,
    }))

    const rain: RainDrop[] = Array.from({ length: 110 }, (_, i) => ({
      x: ((i * 421) % 1000) / 1000,
      y: ((i * 733) % 1000) / 1000,
      len: 14 + (i % 16),
      speed: 0.75 + (i % 7) * 0.14,
    }))

    let lightningFlash = 0
    let nextLightning = 1.6
    let boltPoints: [number, number][] = []
    let shootingStar = { active: false, x: 0.2, y: 0.12, vx: 0.48, vy: 0.16, life: 0, cooldown: 3.5 }

    const drawCloud = (c: Cloud, tintTop: string, tintBot: string, flashBoost = 0) => {
      const cx = c.x * (w + c.w * 1.4) - c.w * 0.7
      const cy = c.y * h
      ctx.save()
      ctx.globalAlpha = Math.min(0.95, c.alpha + flashBoost * 0.3)
      const grad = ctx.createLinearGradient(cx, cy - c.h * 0.8, cx, cy + c.h * 0.7)
      grad.addColorStop(0, tintTop)
      grad.addColorStop(1, tintBot)
      ctx.fillStyle = grad
      ctx.beginPath()
      for (let p = 0; p < c.puffs; p++) {
        const frac = p / Math.max(1, c.puffs - 1)
        const px = cx + (frac - 0.5) * c.w
        const py = cy + Math.sin(frac * Math.PI + c.seed) * c.h * 0.22
        const rx = c.w * (0.24 + Math.sin(frac * Math.PI) * 0.18)
        const ry = c.h * (0.42 + Math.sin(frac * Math.PI) * 0.36)
        ctx.moveTo(px + rx, py)
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2)
      }
      ctx.fill()
      ctx.restore()
    }

    let raf = 0
    let last = performance.now()

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now * 0.001

      const horizonY = h * 0.68
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY)
      grad.addColorStop(0, theme.skyTop)
      grad.addColorStop(0.55, theme.skyMid)
      grad.addColorStop(1, theme.skyHorizon)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const lower = ctx.createLinearGradient(0, horizonY - 20, 0, h)
      lower.addColorStop(0, theme.skyHorizon)
      lower.addColorStop(0.35, skyId === 'daylight' ? '#2c4a6b' : '#0b0e18')
      lower.addColorStop(1, '#04070d')
      ctx.fillStyle = lower
      ctx.fillRect(0, horizonY - 20, w, h - horizonY + 20)

      if (skyId === 'sunset') {
        const sunX = w * 0.5
        const sunY = horizonY * 0.84
        const sunR = Math.min(w, h) * 0.13

        const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 4.2)
        halo.addColorStop(0, 'rgba(255, 232, 165, 0.95)')
        halo.addColorStop(0.22, 'rgba(255, 145, 77, 0.55)')
        halo.addColorStop(0.55, 'rgba(209, 58, 108, 0.22)')
        halo.addColorStop(1, 'rgba(22, 11, 44, 0)')
        ctx.fillStyle = halo
        ctx.fillRect(0, 0, w, horizonY + 80)

        ctx.save()
        ctx.translate(sunX, sunY)
        ctx.rotate(Math.sin(t * 0.15) * 0.08)
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2
          ctx.fillStyle = 'rgba(255, 190, 110, 0.055)'
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.arc(0, 0, Math.max(w, h) * 0.75, a, a + 0.12)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()

        const disc = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR)
        disc.addColorStop(0, '#fff4cc')
        disc.addColorStop(0.6, '#ffae42')
        disc.addColorStop(1, '#ff5436')
        ctx.fillStyle = disc
        ctx.beginPath()
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
        ctx.fill()

        for (const c of clouds) {
          c.x = (c.x + c.speed * dt) % 1.2
          drawCloud(c, '#ff9c6e', '#4f1d45')
        }
      } else if (skyId === 'night') {
        ctx.save()
        for (let band = 0; band < 2; band++) {
          ctx.beginPath()
          const baseY = h * (0.16 + band * 0.08)
          ctx.moveTo(0, baseY)
          for (let x = 0; x <= w; x += 28) {
            const y = baseY + Math.sin(x * 0.005 + t * (0.45 + band * 0.2) + band) * 28
            ctx.lineTo(x, y)
          }
          ctx.lineTo(w, baseY + 95)
          ctx.lineTo(0, baseY + 95)
          ctx.closePath()
          const ag = ctx.createLinearGradient(0, baseY - 25, 0, baseY + 95)
          ag.addColorStop(0, 'rgba(46, 230, 255, 0)')
          ag.addColorStop(0.45, band === 0 ? 'rgba(46, 230, 255, 0.14)' : 'rgba(139, 92, 246, 0.11)')
          ag.addColorStop(1, 'rgba(46, 230, 255, 0)')
          ctx.fillStyle = ag
          ctx.fill()
        }
        ctx.restore()

        for (const s of stars) {
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))
          ctx.fillStyle = `rgba(220, 240, 255, ${tw})`
          ctx.beginPath()
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2)
          ctx.fill()
        }

        if (!shootingStar.active) {
          shootingStar.cooldown -= dt
          if (shootingStar.cooldown <= 0) {
            shootingStar = {
              active: true,
              x: 0.15 + Math.random() * 0.55,
              y: 0.06 + Math.random() * 0.2,
              vx: 0.52,
              vy: 0.16,
              life: 0.65,
              cooldown: 4 + Math.random() * 5,
            }
          }
        } else {
          shootingStar.x += shootingStar.vx * dt
          shootingStar.y += shootingStar.vy * dt
          shootingStar.life -= dt
          const sx = shootingStar.x * w
          const sy = shootingStar.y * h
          const sg = ctx.createLinearGradient(sx, sy, sx - 90, sy - 28)
          sg.addColorStop(0, `rgba(255,255,255,${Math.max(0, shootingStar.life * 1.4)})`)
          sg.addColorStop(1, 'rgba(46,230,255,0)')
          ctx.strokeStyle = sg
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(sx, sy)
          ctx.lineTo(sx - 90, sy - 28)
          ctx.stroke()
          if (shootingStar.life <= 0) shootingStar.active = false
        }

        const mx = w * 0.76
        const my = h * 0.18
        const mr = Math.min(w, h) * 0.055
        const mHalo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4.5)
        mHalo.addColorStop(0, 'rgba(210, 236, 255, 0.55)')
        mHalo.addColorStop(0.4, 'rgba(90, 175, 255, 0.15)')
        mHalo.addColorStop(1, 'rgba(7, 20, 43, 0)')
        ctx.fillStyle = mHalo
        ctx.beginPath()
        ctx.arc(mx, my, mr * 4.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#e8f4ff'
        ctx.beginPath()
        ctx.arc(mx, my, mr, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(130, 155, 185, 0.25)'
        ctx.beginPath()
        ctx.arc(mx - mr * 0.28, my - mr * 0.15, mr * 0.2, 0, Math.PI * 2)
        ctx.arc(mx + mr * 0.22, my + mr * 0.24, mr * 0.14, 0, Math.PI * 2)
        ctx.fill()
      } else if (skyId === 'storm') {
        nextLightning -= dt
        if (nextLightning <= 0) {
          lightningFlash = 1
          nextLightning = 2.6 + Math.random() * 4.2
          const bx = w * (0.18 + Math.random() * 0.64)
          boltPoints = [[bx, 0]]
          let cy = 0
          let cx = bx
          while (cy < horizonY * 0.92) {
            cy += 24 + Math.random() * 34
            cx += (Math.random() - 0.5) * 44
            boltPoints.push([cx, cy])
          }
        }
        lightningFlash = Math.max(0, lightningFlash - dt * 3.4)

        if (lightningFlash > 0.05) {
          ctx.fillStyle = `rgba(175, 210, 255, ${lightningFlash * 0.26})`
          ctx.fillRect(0, 0, w, horizonY + 40)
        }

        for (const c of clouds) {
          c.x = (c.x + c.speed * dt) % 1.2
          drawCloud(c, lightningFlash > 0.2 ? '#7b8eb5' : '#3a4258', '#141724', lightningFlash)
        }

        if (lightningFlash > 0.18 && boltPoints.length > 1) {
          ctx.save()
          ctx.strokeStyle = `rgba(225, 240, 255, ${lightningFlash})`
          ctx.shadowColor = '#7cb3ff'
          ctx.shadowBlur = 18
          ctx.lineWidth = 2.4
          ctx.beginPath()
          ctx.moveTo(boltPoints[0][0], boltPoints[0][1])
          for (let i = 1; i < boltPoints.length; i++) {
            ctx.lineTo(boltPoints[i][0], boltPoints[i][1])
          }
          ctx.stroke()
          ctx.restore()
        }

        ctx.strokeStyle = 'rgba(180, 210, 255, 0.22)'
        ctx.lineWidth = 1
        ctx.beginPath()
        for (const drop of rain) {
          drop.y = (drop.y + drop.speed * dt) % 1
          drop.x = (drop.x - drop.speed * 0.18 * dt + 1) % 1
          const rx = drop.x * w
          const ry = drop.y * h
          ctx.moveTo(rx, ry)
          ctx.lineTo(rx - 4, ry + drop.len)
        }
        ctx.stroke()
      } else {
        const sunX = w * 0.78
        const sunY = h * 0.16
        const sunR = Math.min(w, h) * 0.065
        const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 4.5)
        halo.addColorStop(0, 'rgba(255, 252, 232, 0.95)')
        halo.addColorStop(0.25, 'rgba(255, 238, 175, 0.45)')
        halo.addColorStop(1, 'rgba(77, 166, 255, 0)')
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(sunX, sunY, sunR * 4.5, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#fffbe6'
        ctx.beginPath()
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2)
        ctx.fill()

        for (const c of clouds) {
          c.x = (c.x + c.speed * dt) % 1.2
          drawCloud(c, '#ffffff', '#cfe6fb')
        }
      }

      ctx.fillStyle = skyId === 'daylight' ? 'rgba(20, 44, 72, 0.55)' : 'rgba(6, 10, 20, 0.78)'
      ctx.beginPath()
      ctx.moveTo(0, horizonY + 12)
      const segs = 28
      for (let i = 0; i <= segs; i++) {
        const bx = (i / segs) * w
        const bh = 18 + ((i * 53 + 19) % 72) * (i % 3 === 0 ? 1.15 : 0.65)
        ctx.lineTo(bx, horizonY - bh)
        ctx.lineTo(bx + w / segs, horizonY - bh)
      }
      ctx.lineTo(w, horizonY + 30)
      ctx.lineTo(0, horizonY + 30)
      ctx.closePath()
      ctx.fill()

      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [skyId])

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
}
