// filepath: src/player.js
// Player: wraps a Gameboard with optional AI behaviour.
//
// Public interface:
//   - type:           'real' | 'computer'
//   - gameboard:      the underlying Gameboard
//   - attack(target, [x, y])  -> 'hit' | 'miss' | 'invalid'   (delegates)
//   - takeTurn(...)   -> for computer: returns coords of chosen move
//   - resetMemory()   -> clears the AI's hunt/target queues

import { createGameboard } from './gameboard.js';

const BOARD_SIZE = 10;

function randomInt(n) {
  return Math.floor(Math.random() * n);
}

function randomMove() {
  return [randomInt(BOARD_SIZE), randomInt(BOARD_SIZE)];
}

export function createPlayer(type = 'real', board = createGameboard()) {
  // Hunt/target state for the computer AI.
  // queue: when a hit lands, we push the 4 neighbours and keep firing from it
  // until exhausted, then go back to random hunt.
  const targetQueue = [];
  const tried = new Set();
  const key = (x, y) => `${x},${y}`;

  function isLegal(x, y, boardRef) {
    if (x < 0 || y < 0 || x >= BOARD_SIZE || y >= BOARD_SIZE) return false;
    const cell = boardRef.getCell(x, y);
    if (!cell) return false;
    return !cell.hit;
  }

  function attack(target, coords) {
    return target.gameboard.receiveAttack(coords);
  }

  function takeTurn(enemyBoard) {
    if (type !== 'computer') {
      throw new Error('takeTurn is only valid for computer players');
    }

    // 1. Drain the target queue first (we already know a ship is hereabouts)
    while (targetQueue.length > 0) {
      const next = targetQueue.shift();
      // Neighbours were already reserved via tried.add() in enqueueNeighbours,
      // so we only need to re-validate against the current board state.
      if (isLegal(next[0], next[1], enemyBoard)) {
        const result = enemyBoard.receiveAttack(next);
        if (result === 'hit') {
          enqueueNeighbours(next[0], next[1]);
        }
        return { coords: next, result };
      }
    }

    // 2. Hunt mode: random legal shot
    let pick;
    let safety = 0;
    do {
      pick = randomMove();
      safety += 1;
      if (safety > 500) {
        // Board is effectively full — find any remaining legal cell.
        const fallback = findFirstLegal(enemyBoard);
        if (fallback) pick = fallback;
        break;
      }
    } while (tried.has(key(...pick)) || !isLegal(pick[0], pick[1], enemyBoard));

    tried.add(key(...pick));
    const result = enemyBoard.receiveAttack(pick);
    if (result === 'hit') {
      enqueueNeighbours(pick[0], pick[1]);
    }
    return { coords: pick, result };
  }

  function findFirstLegal(boardRef) {
    for (let y = 0; y < BOARD_SIZE; y += 1) {
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        if (isLegal(x, y, boardRef) && !tried.has(key(x, y))) return [x, y];
      }
    }
    return null;
  }

  function enqueueNeighbours(x, y) {
    const neighbours = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (const [nx, ny] of neighbours) {
      if (nx < 0 || ny < 0 || nx >= BOARD_SIZE || ny >= BOARD_SIZE) continue;
      const k = key(nx, ny);
      if (tried.has(k)) continue;
      // Reserve the neighbour so the random hunter doesn't grab it first.
      tried.add(k);
      targetQueue.push([nx, ny]);
    }
  }

  function resetMemory() {
    targetQueue.length = 0;
    tried.clear();
  }

  return {
    type,
    gameboard: board,
    attack,
    takeTurn,
    resetMemory,
  };
}

export { createGameboard, BOARD_SIZE };
