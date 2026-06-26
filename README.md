# Battleship

The Odin Project — JavaScript: Battleship (TDD, ESM + Jest via Babel).

## Stack

- Vanilla JS (ES modules, no build step).
- Jest 29 + Babel 7 (CJS Babel config so Jest can load it synchronously, even though the app source is ESM).
- jsdom test environment for any DOM-touching tests.

## Run the unit tests

```bash
npm install
npm test
```

## Play the game

Open `index.html` in a modern browser, or serve the folder:

```bash
npx http-server .
# then visit http://localhost:8080
```

The browser loads `src/main.js` as `<script type="module">`.

## Layout

```
src/
  ship.js        # createShip(length, coords?)
  gameboard.js   # createGameboard(size?), createShip re-export
  player.js      # createPlayer('real'|'computer', board?)
  dom.js         # mountGame(root) — wires up the UI, drag/drop, AI turns
  main.js        # entry point (imported by index.html)
tests/
  ship.test.js
  gameboard.test.js
  player.test.js
index.html
styles.css
```

## Gameplay

- The fleet is auto-placed for both players (1×Carrier, 1×Battleship, 1×Cruiser, 1×Submarine, 1×Destroyer).
- Drag ships from the palette onto your own grid; double-click the grid to flip orientation; **Randomize** fills the board for you; **Start Game** begins the battle.
- Click an enemy square to attack. Hits turn red, misses mark with a dot. The CPU uses a hunt/target AI: random shots until a hit, then it queues adjacent squares to finish the ship.
- The game ends as soon as one fleet is fully sunk.

## Conventions

- All source modules use ES module syntax. `package.json` declares `"type": "module"`.
- `babel.config.cjs` (not `.js`) so Jest's synchronous Babel loader can read it.
- The DOM module (`dom.js`) is the only place that touches the DOM. Game logic (`ship.js`, `gameboard.js`, `player.js`) is pure JS and fully tested.
