'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { GameProvider } from '@/lib/game/store'
import { LobbyView } from './lobby/lobby-view'
import { MazeGame } from './play/maze-game'

type View = 'lobby' | 'zooming' | 'game'

function GameShell() {
  const [view, setView] = useState<View>('lobby')
  const [runId, setRunId] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  const play = useCallback(() => {
    setView((v) => {
      if (v !== 'lobby') return v
      timer.current = setTimeout(() => {
        setRunId((n) => n + 1)
        setView('game')
      }, 950)
      return 'zooming'
    })
  }, [])

  if (view === 'game') {
    return <MazeGame key={runId} onExit={() => setView('lobby')} onReplay={() => setRunId((n) => n + 1)} />
  }
  return <LobbyView zooming={view === 'zooming'} onPlay={play} />
}

export default function GameRoot() {
  return (
    <GameProvider>
      <GameShell />
    </GameProvider>
  )
}
