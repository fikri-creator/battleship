// filepath: src/ship.js
// Ship factory: represents a single ship in the game.
// Public interface (the only surface tested externally):
//   - length, hits, sunk
//   - hit()         -> increases hit count
//   - isSunk()      -> boolean
//
// `coordinates` is an array of [x, y] pairs assigned by Gameboard so the ship
// knows where it lives. It's an implementation detail, but we expose it because
// Gameboard.render() reads it to draw the ship on the board.

export function createShip(length, coordinates = []) {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error('Ship length must be a positive integer');
  }

  const ship = {
    length,
    hits: 0,
    sunk: false,
    coordinates, // mutable; Gameboard updates this when placing

    hit() {
      if (this.sunk) return; // hitting a sunk ship is a no-op
      if (this.hits < this.length) this.hits += 1;
      if (this.hits >= this.length) this.sunk = true;
    },

    isSunk() {
      return this.sunk;
    },

    hasCoordinate(x, y) {
      return this.coordinates.some(([cx, cy]) => cx === x && cy === y);
    },
  };

  return ship;
}
