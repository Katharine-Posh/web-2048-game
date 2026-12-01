'use strict';

const assert = require('node:assert/strict');
const engine = require('../js/engine.js');

let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('✓ ' + name);
  } catch (error) {
    console.error('✗ ' + name);
    throw error;
  }
}

function makeState(rows, score) {
  const tiles = [];

  rows.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value) {
        tiles.push({
          id: rowIndex * 4 + colIndex + 1,
          value: value,
          row: rowIndex,
          col: colIndex
        });
      }
    });
  });

  return {
    size: 4,
    tiles: tiles,
    score: score || 0,
    status: 'playing',
    nextId: tiles.length + 1
  };
}

function board(state) {
  const cells = Array(16).fill(0);

  state.tiles.forEach((tile) => {
    cells[tile.row * 4 + tile.col] = tile.value;
  });

  return [
    cells.slice(0, 4),
    cells.slice(4, 8),
    cells.slice(8, 12),
    cells.slice(12, 16)
  ];
}

function sequenceRng(values) {
  let index = 0;
  return function rng() {
    const value = values[index % values.length];
    index += 1;
    return value;
  };
}

test('initial board has 1-3 tiles with values 2 or 4 in unique cells', () => {
  for (let i = 0; i < 50; i += 1) {
    const state = engine.createInitialState();

    assert.ok(state.tiles.length >= 1 && state.tiles.length <= 3);
    assert.equal(state.score, 0);
    assert.equal(state.status, 'playing');

    const cells = new Set();
    state.tiles.forEach((tile) => {
      assert.ok(tile.value === 2 || tile.value === 4);
      assert.ok(tile.row >= 0 && tile.row < 4);
      assert.ok(tile.col >= 0 && tile.col < 4);
      cells.add(tile.row + ',' + tile.col);
    });
    assert.equal(cells.size, state.tiles.length);
  }
});

test('initial board is deterministic when rng is injected', () => {
  const state = engine.createInitialState(
    sequenceRng([0.9, 0, 0.01, 0.5, 0.99, 0.99, 0.01])
  );

  assert.equal(state.tiles.length, 3);
  assert.deepEqual(
    state.tiles.map((tile) => [tile.value, tile.row, tile.col]),
    [[2, 0, 0], [4, 2, 0], [2, 3, 3]]
  );
});

test('[4,4,4,4] merges into [16] and scores 32', () => {
  const result = engine.move(makeState([[4, 4, 4, 4]]), 'left');

  assert.deepEqual(board(result.state)[0], [16, 0, 0, 0]);
  assert.equal(result.gained, 32);
  assert.equal(result.state.score, 32);
  assert.equal(result.removedIds.length, 3);
  assert.deepEqual(result.updated, [{ id: 1, value: 16 }]);
  assert.equal(result.transitions.length, 4);
});

test('[16,16,2,2] merges into [32,4] and scores 36', () => {
  const result = engine.move(makeState([[16, 16, 2, 2]]), 'left');

  assert.deepEqual(board(result.state)[0], [32, 4, 0, 0]);
  assert.equal(result.gained, 36);
  assert.equal(result.state.score, 36);
});

test('[2,2,2,2] with score 20 becomes 36', () => {
  const result = engine.move(makeState([[2, 2, 2, 2]], 20), 'left');

  assert.deepEqual(board(result.state)[0], [8, 0, 0, 0]);
  assert.equal(result.gained, 16);
  assert.equal(result.state.score, 36);
});

test('merges work to the right', () => {
  const result = engine.move(makeState([[4, 4, 4, 4]]), 'right');

  assert.deepEqual(board(result.state)[0], [0, 0, 0, 16]);
  assert.equal(result.gained, 32);
});

test('merges work upwards', () => {
  const result = engine.move(makeState([[2], [2], [2], [2]]), 'up');

  assert.deepEqual(board(result.state)[0], [8, 0, 0, 0]);
  assert.equal(result.gained, 16);
});

test('merges work downwards', () => {
  const result = engine.move(makeState([[2], [2], [2], [2]]), 'down');

  assert.deepEqual(board(result.state)[3], [8, 0, 0, 0]);
  assert.equal(result.gained, 16);
});

test('a move that changes nothing is rejected', () => {
  const state = makeState([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]);
  const result = engine.move(state, 'left');

  assert.equal(result.moved, false);
  assert.equal(result.gained, 0);
  assert.equal(result.state, state);
});

test('an unknown direction is rejected', () => {
  const state = makeState([[2, 0, 0, 0]]);
  const result = engine.move(state, 'sideways');

  assert.equal(result.moved, false);
  assert.equal(result.state, state);
});

test('move does not mutate the previous state', () => {
  const state = makeState([[4, 4, 0, 0]]);
  const before = JSON.stringify(state);

  engine.move(state, 'left');

  assert.equal(JSON.stringify(state), before);
});

test('spawn adds 1-2 tiles of value 2 or 4 into free cells', () => {
  const state = makeState([[2, 0, 0, 0]]);

  for (let i = 0; i < 50; i += 1) {
    const result = engine.spawnAfterMove(state);
    const before = state.tiles.length;
    const after = result.state.tiles.length;
    const occupied = new Set(state.tiles.map((tile) => tile.row + ',' + tile.col));

    assert.ok(result.spawned === 1 || result.spawned === 2);
    assert.equal(after - before, result.spawned);
    assert.equal(result.spawnedIds.length, result.spawned);

    result.state.tiles.slice(before).forEach((tile) => {
      assert.ok(tile.value === 2 || tile.value === 4);
      assert.ok(!occupied.has(tile.row + ',' + tile.col));
    });
  }
});

test('spawn is deterministic when rng is injected', () => {
  const result = engine.spawnAfterMove(
    makeState([[2, 0, 0, 0]]),
    sequenceRng([0.9, 0, 0.01, 0, 0.99])
  );

  assert.equal(result.spawned, 2);
  assert.deepEqual(
    result.state.tiles.slice(1).map((tile) => [tile.value, tile.row, tile.col]),
    [[2, 0, 1], [4, 0, 2]]
  );
});

test('game over requires a full board without equal neighbours', () => {
  assert.equal(
    engine.isGameOver(makeState([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2]
    ])),
    true
  );

  assert.equal(
    engine.isGameOver(makeState([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 4]
    ])),
    false
  );

  assert.equal(
    engine.isGameOver(makeState([
      [0, 0, 0, 0],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4]
    ])),
    false
  );
});

console.log('\n' + passed + ' tests passed');
