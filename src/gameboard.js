// filepath: src/gameboard.js
// Gameboard: 10x10 grid that owns the ships for one player.
//
// Public interface:
//   - placeShip(ship, [x, y], direction) -> ship
//   - receiveAttack([x, y]) -> 'hit' | 'miss' | 'invalid'
//   - allSunk() -> boolean
//   - getMissedAttacks() -> array of [x, y]
//   - getShips() -> array of ship objects
//   - getSize() -> 10
//   - getCell(x, y) -> { ship, hit } | { ship: null, hit: boolean }
//
// `hit` here means "has been fired at", regardless of whether a ship was
// there. The DOM layer reads getCell() to render.

import { createShip } from './ship.js';

export const BOARD_SIZE = 10;
const DIRECTIONS = {
  horizontal: [1, 0],
  vertical: [0, 1],
};

export function createGameboard(size = BOARD_SIZE) {
  if (!Number.isInteger(size) || size < 1) {
    throw new Error('Board size must be a positive integer');
  }

  // 2D grid. Each cell: { ship: ship|null, hit: boolean }
  const grid = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({ ship: null, hit: false })),
  );
  const ships = [];
  const missedAttacks = [];

  function inBounds(x, y) {
    return x >= 0 && y >= 0 && x < size && y < size;
  }

  function placeShip(ship, [startX, startY], direction = 'horizontal') {
    if (!ship) throw new Error('placeShip requires a ship');
    const delta = DIRECTIONS[direction];
    if (!delta) throw new Error(`Unknown direction: ${direction}`);

    const coords = [];
    for (let i = 0; i < ship.length; i += 1) {
      const x = startX + delta[0] * i;
      const y = startY + delta[1] * i;
      if (!inBounds(x, y)) {
        throw new Error('Ship placement out of bounds');
      }
      if (grid[y][x].ship !== null) {
        throw new Error('Ship placement overlaps another ship');
      }
      coords.push([x, y]);
    }

    coords.forEach(([x, y]) => {
      grid[y][x].ship = ship;
    });
    // mutating an array passed in by the caller; we just replace the reference
    // so the ship knows where it sits
    ship.coordinates = coords;
    ships.push(ship);
    return ship;
  }

  function receiveAttack([x, y]) {
    if (!inBounds(x, y)) return 'invalid';
    const cell = grid[y][x];
    if (cell.hit) return 'invalid'; // can't shoot same square twice
    cell.hit = true;
    if (cell.ship) {
      cell.ship.hit();
      return 'hit';
    }
    missedAttacks.push([x, y]);
    return 'miss';
  }

  function allSunk() {
    return ships.length > 0 && ships.every((s) => s.isSunk());
  }

  function getMissedAttacks() {
    return missedAttacks.slice();
  }

  function getShips() {
    return ships.slice();
  }

  function getSize() {
    return size;
  }

  function getCell(x, y) {
    if (!inBounds(x, y)) return null;
    return { ship: grid[y][x].ship, hit: grid[y][x].hit };
  }

  // Convenience for tests / debug: a snapshot of every cell.
  function snapshot() {
    return grid.map((row) => row.map((cell) => ({ ...cell })));
  }

  return {
    placeShip,
    receiveAttack,
    allSunk,
    getMissedAttacks,
    getShips,
    getSize,
    getCell,
    snapshot,
  };
}

// Re-export for callers that want to build a ship and place it in one go.
export { createShip };
