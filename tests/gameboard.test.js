// filepath: tests/gameboard.test.js
import { createGameboard, createShip } from '../src/gameboard.js';

describe('Gameboard', () => {
  test('placeShip puts a ship on the board at the given coordinates', () => {
    const board = createGameboard();
    const ship = createShip(3);
    board.placeShip(ship, [0, 0], 'horizontal');

    expect(ship.coordinates).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
    ]);
    expect(board.getCell(0, 0).ship).toBe(ship);
    expect(board.getCell(2, 0).ship).toBe(ship);
    expect(board.getCell(3, 0).ship).toBeNull();
  });

  test('placeShip supports vertical orientation', () => {
    const board = createGameboard();
    const ship = createShip(3);
    board.placeShip(ship, [0, 0], 'vertical');
    expect(ship.coordinates).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
    ]);
  });

  test('placeShip refuses out-of-bounds placements', () => {
    const board = createGameboard();
    expect(() => board.placeShip(createShip(4), [8, 0], 'horizontal'))
      .toThrow(/bounds/);
    expect(() => board.placeShip(createShip(4), [0, 9], 'vertical'))
      .toThrow(/bounds/);
  });

  test('placeShip refuses overlapping placements', () => {
    const board = createGameboard();
    board.placeShip(createShip(3), [0, 0], 'horizontal');
    expect(() => board.placeShip(createShip(3), [1, 0], 'vertical'))
      .toThrow(/overlap/);
  });

  test('receiveAttack returns "miss" for empty water and records it', () => {
    const board = createGameboard();
    expect(board.receiveAttack([5, 5])).toBe('miss');
    expect(board.getMissedAttacks()).toEqual([[5, 5]]);
    expect(board.getCell(5, 5).hit).toBe(true);
  });

  test('receiveAttack returns "hit" when it strikes a ship and calls ship.hit()', () => {
    const board = createGameboard();
    const ship = createShip(2);
    board.placeShip(ship, [0, 0], 'horizontal');
    expect(board.receiveAttack([0, 0])).toBe('hit');
    expect(ship.hits).toBe(1);
  });

  test('receiveAttack on the same square twice returns "invalid"', () => {
    const board = createGameboard();
    expect(board.receiveAttack([0, 0])).toBe('miss');
    expect(board.receiveAttack([0, 0])).toBe('invalid');
  });

  test('receiveAttack on out-of-bounds returns "invalid"', () => {
    const board = createGameboard();
    expect(board.receiveAttack([-1, 0])).toBe('invalid');
    expect(board.receiveAttack([10, 10])).toBe('invalid');
  });

  test('allSunk is false when ships are still alive', () => {
    const board = createGameboard();
    const a = createShip(2);
    const b = createShip(3);
    board.placeShip(a, [0, 0], 'horizontal');
    board.placeShip(b, [0, 2], 'horizontal');
    expect(board.allSunk()).toBe(false);
  });

  test('allSunk becomes true once every ship is sunk', () => {
    const board = createGameboard();
    const a = createShip(1);
    const b = createShip(1);
    board.placeShip(a, [0, 0], 'horizontal');
    board.placeShip(b, [1, 0], 'horizontal');
    board.receiveAttack([0, 0]);
    expect(board.allSunk()).toBe(false);
    board.receiveAttack([1, 0]);
    expect(board.allSunk()).toBe(true);
  });

  test('allSunk returns false when there are no ships at all', () => {
    const board = createGameboard();
    expect(board.allSunk()).toBe(false);
  });

  test('getMissedAttacks returns a copy, not the internal array', () => {
    const board = createGameboard();
    board.receiveAttack([0, 0]);
    const list = board.getMissedAttacks();
    list.push([9, 9]);
    expect(board.getMissedAttacks()).toEqual([[0, 0]]);
  });

  test('ship coordinates are owned by the board after placement', () => {
    const board = createGameboard();
    const ship = createShip(3);
    board.placeShip(ship, [2, 2], 'vertical');
    expect(ship.coordinates).toEqual([
      [2, 2],
      [2, 3],
      [2, 4],
    ]);
  });
});
