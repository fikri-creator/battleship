// filepath: tests/ship.test.js
import { createShip } from '../src/ship.js';

describe('Ship', () => {
  test('exposes length, hits, and sunk on construction', () => {
    const ship = createShip(4);
    expect(ship.length).toBe(4);
    expect(ship.hits).toBe(0);
    expect(ship.sunk).toBe(false);
  });

  test('hit() increases the number of hits', () => {
    const ship = createShip(3);
    ship.hit();
    expect(ship.hits).toBe(1);
    ship.hit();
    expect(ship.hits).toBe(2);
  });

  test('isSunk() returns false before hits reach length', () => {
    const ship = createShip(3);
    ship.hit();
    expect(ship.isSunk()).toBe(false);
    ship.hit();
    expect(ship.isSunk()).toBe(false);
  });

  test('isSunk() returns true once hits === length', () => {
    const ship = createShip(2);
    ship.hit();
    ship.hit();
    expect(ship.isSunk()).toBe(true);
  });

  test('extra hits beyond length are ignored', () => {
    const ship = createShip(2);
    ship.hit();
    ship.hit();
    ship.hit(); // over-hit
    expect(ship.hits).toBe(2);
    expect(ship.isSunk()).toBe(true);
  });

  test('refuses non-positive integer length', () => {
    expect(() => createShip(0)).toThrow();
    expect(() => createShip(-1)).toThrow();
    expect(() => createShip(1.5)).toThrow();
  });
});
