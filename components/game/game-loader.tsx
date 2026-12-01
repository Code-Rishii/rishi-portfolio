'use client'

import dynamic from 'next/dynamic'

const GameRoot = dynamic(() => import('./game-root'), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh w-full items-center justify-center bg-background">
      <p className="font-mono text-sm tracking-[0.3em] text-cyber animate-pulse">BOOTING TACTICAL LINK…</p>
    </div>
  ),
})

export function GameLoader() {
  return <GameRoot />
}
