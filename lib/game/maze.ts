import type { Rng } from './rng'

export const GRID_EMPTY = 0
export const GRID_WALL = 1
export const GRID_GATE = 2

export const CELL_PLAIN = 0
export const CELL_DECOY = 1
export const CELL_TARGET = 2

export type Maze = {
  size: number
  grid: Uint8Array
  kind: Uint8Array
  variant: Uint8Array
  gateCells: number[]
}

export function generateMaze(size: number, rng: Rng): Maze {
  const grid = new Uint8Array(size * size).fill(GRID_WALL)
  const idx = (x: number, y: number) => y * size + x
  const stack: [number, number][] = [[1, 1]]
  grid[idx(1, 1)] = GRID_EMPTY
  const dirs = [
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
  ]
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1]
    const options = dirs.filter(([dx, dy]) => {
      const nx = cx + dx
      const ny = cy + dy
      return nx > 0 && ny > 0 && nx < size - 1 && ny < size - 1 && grid[idx(nx, ny)] === GRID_WALL
    })
    if (!options.length) {
      stack.pop()
      continue
    }
    const [dx, dy] = options[Math.floor(rng() * options.length)]
    grid[idx(cx + dx / 2, cy + dy / 2)] = GRID_EMPTY
    grid[idx(cx + dx, cy + dy)] = GRID_EMPTY
    stack.push([cx + dx, cy + dy])
  }

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (grid[idx(x, y)] !== GRID_WALL) continue
      const horizontal = grid[idx(x - 1, y)] === GRID_EMPTY && grid[idx(x + 1, y)] === GRID_EMPTY
      const vertical = grid[idx(x, y - 1)] === GRID_EMPTY && grid[idx(x, y + 1)] === GRID_EMPTY
      if ((horizontal || vertical) && rng() < 0.12) grid[idx(x, y)] = GRID_EMPTY
    }
  }

  const gateCandidates: number[] = []
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (grid[idx(x, y)] !== GRID_EMPTY) continue
      if (Math.hypot(x + 0.5 - 1.5, y + 0.5 - 1.5) < 2.2) continue
      const horizDoor =
        grid[idx(x - 1, y)] === GRID_EMPTY &&
        grid[idx(x + 1, y)] === GRID_EMPTY &&
        grid[idx(x, y - 1)] === GRID_WALL &&
        grid[idx(x, y + 1)] === GRID_WALL
      const vertDoor =
        grid[idx(x, y - 1)] === GRID_EMPTY &&
        grid[idx(x, y + 1)] === GRID_EMPTY &&
        grid[idx(x - 1, y)] === GRID_WALL &&
        grid[idx(x + 1, y)] === GRID_WALL
      if (horizDoor || vertDoor) gateCandidates.push(idx(x, y))
    }
  }

  for (let i = gateCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[gateCandidates[i], gateCandidates[j]] = [gateCandidates[j], gateCandidates[i]]
  }

  const gateCells: number[] = []
  const TARGET_GATES = 5
  for (const c of gateCandidates) {
    if (gateCells.length >= TARGET_GATES) break
    const gx = c % size
    const gy = Math.floor(c / size)
    const tooClose = gateCells.some((other) => {
      const ox = other % size
      const oy = Math.floor(other / size)
      return Math.hypot(gx - ox, gy - oy) < 3.2
    })
    if (!tooClose) {
      grid[c] = GRID_GATE
      gateCells.push(c)
    }
  }

  if (gateCells.length < TARGET_GATES) {
    for (const c of gateCandidates) {
      if (gateCells.length >= TARGET_GATES) break
      if (!gateCells.includes(c)) {
        grid[c] = GRID_GATE
        gateCells.push(c)
      }
    }
  }

  const kind = new Uint8Array(size * size)
  const variant = new Uint8Array(size * size)
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] !== GRID_WALL) continue
    variant[i] = Math.floor(rng() * 256)
    kind[i] = rng() < 0.35 ? CELL_DECOY : CELL_PLAIN
  }
  return { size, grid, kind, variant, gateCells }
}

export function isWall(maze: Maze, x: number, y: number) {
  if (x < 0 || y < 0 || x >= maze.size || y >= maze.size) return true
  return maze.grid[y * maze.size + x] === GRID_WALL
}

export function isGate(maze: Maze, x: number, y: number) {
  if (x < 0 || y < 0 || x >= maze.size || y >= maze.size) return false
  return maze.grid[y * maze.size + x] === GRID_GATE
}

export function exposedWallCells(maze: Maze): number[] {
  const cells: number[] = []
  for (let y = 0; y < maze.size; y++) {
    for (let x = 0; x < maze.size; x++) {
      if (!isWall(maze, x, y)) continue
      const exposed =
        (x > 0 && !isWall(maze, x - 1, y)) ||
        (x < maze.size - 1 && !isWall(maze, x + 1, y)) ||
        (y > 0 && !isWall(maze, x, y - 1)) ||
        (y < maze.size - 1 && !isWall(maze, x, y + 1))
      if (exposed) cells.push(y * maze.size + x)
    }
  }
  return cells
}
