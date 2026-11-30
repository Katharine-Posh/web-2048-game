(function (global) {
  'use strict';

  var SIZE = 4;

  function randomInt(rng, max) {
    return Math.floor(rng() * max);
  }

  function tileValue(rng) {
    return rng() < 0.9 ? 2 : 4;
  }

  function freeCells(state) {
    var occupied = Object.create(null);

    state.tiles.forEach(function (tile) {
      occupied[tile.row + ',' + tile.col] = true;
    });

    var cells = [];

    for (var row = 0; row < SIZE; row += 1) {
      for (var col = 0; col < SIZE; col += 1) {
        if (!occupied[row + ',' + col]) {
          cells.push({ row: row, col: col });
        }
      }
    }

    return cells;
  }

  function addTiles(state, count, rng) {
    var tiles = state.tiles.slice();
    var nextId = state.nextId;
    var cells = freeCells(state);

    for (var i = 0; i < count && cells.length > 0; i += 1) {
      var index = randomInt(rng, cells.length);
      var cell = cells.splice(index, 1)[0];

      tiles.push({
        id: nextId,
        value: tileValue(rng),
        row: cell.row,
        col: cell.col
      });

      nextId += 1;
    }

    return Object.assign({}, state, { tiles: tiles, nextId: nextId });
  }

  function createInitialState(rng) {
    rng = rng || Math.random;

    var state = {
      size: SIZE,
      tiles: [],
      score: 0,
      status: 'playing',
      nextId: 1
    };

    // The task requires 1-3 randomly placed tiles at the start of a game.
    return addTiles(state, 1 + randomInt(rng, 3), rng);
  }

  var api = {
    SIZE: SIZE,
    freeCells: freeCells,
    addTiles: addTiles,
    createInitialState: createInitialState
  };

  global.GameEngine = api;

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
