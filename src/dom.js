// filepath: src/dom.js
// DOM module: turns Player/Gameboard state into a working UI.
// Public surface (used by index.html's <script type="module">):
//   - mountGame(rootEl)  -> wires up everything inside the given root
//   - renderGame()       -> redraws both boards and the status line
//
// Exposed on globalThis for Node-driven inspection in tests.

import { createPlayer } from './player.js';
import { createGameboard, createShip } from './gameboard.js';

const BOARD_SIZE = 10;
// Standard Battleship fleet: 1×4, 2×3, 3×2, 4×1 = 10 cells.
const FLEET = [
  { name: 'Carrier', length: 4 },
  { name: 'Battleship', length: 3 },
  { name: 'Cruiser', length: 3 },
  { name: 'Submarine', length: 2 },
  { name: 'Destroyer', length: 1 },
];

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => {
      node.dataset[dk] = dv;
    });
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'text') {
      node.textContent = v;
    } else {
      node.setAttribute(k, v);
    }
  });
  children.forEach((c) => {
    if (c == null) return;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

function cellClass(cell, perspective) {
  // perspective: 'self' = own board, 'enemy' = opponent's board
  const classes = ['cell'];
  if (cell.hit) classes.push('hit');
  if (cell.ship) {
    if (perspective === 'self') classes.push('ship');
    else if (cell.hit) classes.push('ship-revealed'); // only show enemy ships that were hit
  } else if (cell.hit) {
    classes.push('miss');
  }
  return classes.join(' ');
}

function buildBoardView(player, { perspective, onCellClick }) {
  const board = el('div', { class: 'board' });
  for (let y = 0; y < player.gameboard.getSize(); y += 1) {
    for (let x = 0; x < player.gameboard.getSize(); x += 1) {
      const cell = player.gameboard.getCell(x, y);
      const cellEl = el('button', {
        class: cellClass(cell, perspective),
        type: 'button',
        dataset: { x: String(x), y: String(y) },
        'aria-label': `${String.fromCharCode(65 + x)}${y + 1}`,
      });
      if (onCellClick) {
        cellEl.addEventListener('click', () => onCellClick(x, y, cellEl));
      }
      board.appendChild(cellEl);
    }
  }
  return board;
}

// Randomly place the fleet on an empty board, no overlap.
function autoPlaceFleet(player) {
  const directions = ['horizontal', 'vertical'];
  FLEET.forEach(({ length }) => {
    let placed = false;
    let safety = 0;
    while (!placed && safety < 500) {
      safety += 1;
      const dir = directions[Math.floor(Math.random() * directions.length)];
      const x = Math.floor(Math.random() * BOARD_SIZE);
      const y = Math.floor(Math.random() * BOARD_SIZE);
      try {
        const ship = createShip(length);
        player.gameboard.placeShip(ship, [x, y], dir);
        placed = true;
      } catch (_) {
        // try again
      }
    }
    if (!placed) throw new Error('autoPlaceFleet could not fit all ships');
  });
}

function setupGame() {
  const human = createPlayer('real');
  const cpu = createPlayer('computer');
  autoPlaceFleet(human);
  autoPlaceFleet(cpu);
  return { human, cpu, current: 'human' };
}

export function mountGame(root) {
  if (!root) throw new Error('mountGame needs a root element');
  let state = setupGame();
  let gameOver = false;

  const statusEl = el('div', { class: 'status', text: 'Your turn — click a square on the enemy grid.' });
  const newGameBtn = el('button', { type: 'button', class: 'btn new-game' }, ['New Game']);

  // --- Placement UI (drag-and-drop) ---
  const placementPanel = el('section', { class: 'placement' }, [
    el('h2', {}, ['Place your fleet']),
    el('p', { class: 'hint' }, [
      'Drag a ship onto your board, or double-click the board to cycle orientation (horizontal/vertical).',
    ]),
    el('div', { class: 'palette' }),
    el('div', { class: 'placement-actions' }, [
      el('button', { type: 'button', class: 'btn randomize' }, ['Randomize']),
      el('button', { type: 'button', class: 'btn reset' }, ['Clear']),
      el('button', { type: 'button', class: 'btn start primary' }, ['Start Game']),
    ]),
  ]);
  const palette = placementPanel.querySelector('.palette');

  const shipsToPlace = FLEET.map((f) => ({ ...f, id: `${f.name}-${Math.random().toString(36).slice(2, 7)}` }));
  let orientation = 'horizontal';
  let placing = new Set(shipsToPlace.map((s) => s.id));

  function renderPalette() {
    palette.innerHTML = '';
    shipsToPlace.forEach((s) => {
      if (!placing.has(s.id)) return;
      const tile = el('div', {
        class: 'ship-tile',
        draggable: 'true',
        dataset: { shipId: s.id, length: String(s.length) },
      });
      for (let i = 0; i < s.length; i += 1) {
        tile.appendChild(el('div', { class: 'ship-tile-cell' }));
      }
      const label = el('span', { class: 'ship-label', text: `${s.name} (${s.length})` });
      tile.appendChild(label);
      tile.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', s.id);
        e.dataTransfer.effectAllowed = 'move';
      });
      palette.appendChild(tile);
    });
    const orientInfo = el('div', { class: 'orientation' }, [
      `Orientation: ${orientation} (double-click board to toggle)`,
    ]);
    palette.appendChild(orientInfo);
  }

  // --- Boards ---
  const humanBoardHost = el('div', { class: 'board-wrap' });
  const enemyBoardHost = el('div', { class: 'board-wrap' });
  const stage = el('section', { class: 'stage hidden' }, [
    el('div', { class: 'boards' }, [
      el('div', { class: 'side' }, [el('h3', {}, ['Your Fleet']), humanBoardHost]),
      el('div', { class: 'side' }, [el('h3', {}, ['Enemy Waters']), enemyBoardHost]),
    ]),
    statusEl,
  ]);

  function renderBoards() {
    humanBoardHost.innerHTML = '';
    enemyBoardHost.innerHTML = '';
    humanBoardHost.appendChild(buildBoardView(state.human, { perspective: 'self' }));
    enemyBoardHost.appendChild(buildBoardView(state.cpu, {
      perspective: 'enemy',
      onCellClick: handleAttack,
    }));
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function handleAttack(x, y) {
    if (gameOver) return;
    if (state.current !== 'human') return;
    const result = state.human.attack(state.cpu, [x, y]);
    if (result === 'invalid') return; // already shot
    if (state.cpu.gameboard.allSunk()) {
      gameOver = true;
      setStatus('You win! Every enemy ship has been sunk.');
      disableEnemyBoard();
      return;
    }
    state.current = 'cpu';
    setStatus(result === 'hit' ? 'Hit! CPU is thinking…' : 'Miss. CPU is thinking…');
    // Give the browser a frame to repaint before the CPU "thinks".
    setTimeout(cpuTurn, 350);
  }

  function cpuTurn() {
    if (gameOver) return;
    const { coords, result } = state.human.gameboard.allSunk()
      ? { coords: null, result: null }
      : state.cpu.takeTurn(state.human);
    if (coords) {
      const [cx, cy] = coords;
      setStatus(result === 'hit'
        ? `CPU hit (${String.fromCharCode(65 + cx)}${cy + 1}). Your turn.`
        : `CPU missed (${String.fromCharCode(65 + cx)}${cy + 1}). Your turn.`);
    }
    if (state.human.gameboard.allSunk()) {
      gameOver = true;
      setStatus('You lose — the CPU has sunk your fleet.');
      disableEnemyBoard();
      return;
    }
    state.current = 'human';
    renderBoards();
  }

  function disableEnemyBoard() {
    enemyBoardHost.querySelectorAll('.cell').forEach((c) => {
      c.disabled = true;
    });
  }

  // --- Placement wiring ---
  const humanHost = humanBoardHost; // alias for clarity

  function placeShipFromPalette(shipId, x, y) {
    const meta = shipsToPlace.find((s) => s.id === shipId);
    if (!meta) return false;
    const ship = createShip(meta.length);
    try {
      state.human.gameboard.placeShip(ship, [x, y], orientation);
      placing.delete(shipId);
      return true;
    } catch (e) {
      setStatus(`Can't place there: ${e.message}`);
      return false;
    }
  }

  // Render a placement board (cells are drop targets)
  function renderPlacementBoard() {
    humanHost.innerHTML = '';
    const board = el('div', { class: 'board placement-board' });
    for (let y = 0; y < BOARD_SIZE; y += 1) {
      for (let x = 0; x < BOARD_SIZE; x += 1) {
        const cell = state.human.gameboard.getCell(x, y);
        const cellEl = el('div', {
          class: cellClass(cell, 'self') + ' drop-target',
          dataset: { x: String(x), y: String(y) },
        });
        cellEl.addEventListener('dragover', (e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          cellEl.classList.add('dragover');
        });
        cellEl.addEventListener('dragleave', () => cellEl.classList.remove('dragover'));
        cellEl.addEventListener('drop', (e) => {
          e.preventDefault();
          cellEl.classList.remove('dragover');
          const shipId = e.dataTransfer.getData('text/plain');
          if (placeShipFromPalette(shipId, x, y)) {
            renderPlacementBoard();
            renderPalette();
          }
        });
        cellEl.addEventListener('dblclick', () => {
          orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
          renderPalette();
        });
        board.appendChild(cellEl);
      }
    }
    humanHost.appendChild(board);
  }

  function resetPlacement() {
    state = { human: createPlayer('real'), cpu: state.cpu, current: 'human' };
    state.cpu.resetMemory();
    placing = new Set(shipsToPlace.map((s) => s.id));
    orientation = 'horizontal';
    renderPalette();
    renderPlacementBoard();
  }

  function startGame() {
    if (placing.size > 0) {
      setStatus(`Place all ${placing.size} remaining ship(s) first.`);
      return;
    }
    gameOver = false;
    state.current = 'human';
    placementPanel.classList.add('hidden');
    stage.classList.remove('hidden');
    setStatus('Your turn — click a square on the enemy grid.');
    renderBoards();
  }

  function newGame() {
    state = setupGame();
    state.cpu.resetMemory();
    state.human.resetMemory();
    gameOver = false;
    placing = new Set(shipsToPlace.map((s) => s.id));
    orientation = 'horizontal';
    stage.classList.add('hidden');
    placementPanel.classList.remove('hidden');
    renderPalette();
    renderPlacementBoard();
    setStatus('Place your fleet, then press Start Game.');
  }

  // wire buttons
  placementPanel.querySelector('.start').addEventListener('click', startGame);
  placementPanel.querySelector('.reset').addEventListener('click', resetPlacement);
  placementPanel.querySelector('.randomize').addEventListener('click', () => {
    state.human = createPlayer('real');
    autoPlaceFleet(state.human);
    placing.clear();
    renderPalette();
    renderPlacementBoard();
  });
  newGameBtn.addEventListener('click', newGame);

  // initial mount
  root.appendChild(placementPanel);
  root.appendChild(stage);
  root.appendChild(newGameBtn);
  setStatus('Place your fleet, then press Start Game.');
  renderPalette();
  renderPlacementBoard();

  // Expose for inspection
  return {
    getState: () => state,
    isGameOver: () => gameOver,
    render: () => { renderBoards(); },
  };
}

// Expose on globalThis so a Node test (or the browser console) can poke at it.
const g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
g.BattleshipDOM = { mountGame, autoPlaceFleet };
