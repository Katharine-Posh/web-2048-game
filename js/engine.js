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

  function lineCoordinates(direction, index) {
    var coordinates = [];

    for (var step = 0; step < SIZE; step += 1) {
      if (direction === 'left') {
        coordinates.push({ row: index, col: step });
      } else if (direction === 'right') {
        coordinates.push({ row: index, col: SIZE - 1 - step });
      } else if (direction === 'up') {
        coordinates.push({ row: step, col: index });
      } else if (direction === 'down') {
        coordinates.push({ row: SIZE - 1 - step, col: index });
      } else {
        return null;
      }
    }

    return coordinates;
  }

  // Merging repeats within one move: [4,4,4,4] becomes [16] and scores 8 + 8 + 16.
  function collapseLine(entries) {
    var gained = 0;

    while (true) {
      var next = [];
      var merged = false;

      for (var i = 0; i < entries.length; i += 1) {
        var current = entries[i];
        var following = entries[i + 1];

        if (following && current.value === following.value) {
          next.push({
            tile: current.tile,
            value: current.value * 2,
            absorbed: current.absorbed.concat(following.absorbed, [following.tile.id])
          });

          gained += current.value * 2;
          merged = true;
          i += 1;
        } else {
          next.push(current);
        }
      }

      entries = next;

      if (!merged) {
        break;
      }
    }

    return { entries: entries, gained: gained };
  }

  function move(state, direction) {
    var tilesByCell = Object.create(null);
    var originalById = Object.create(null);
    var finalTiles = [];
    var transitions = [];
    var removedIds = [];
    var updated = [];
    var gained = 0;
    var moved = false;

    state.tiles.forEach(function (tile) {
      tilesByCell[tile.row + ',' + tile.col] = tile;
      originalById[tile.id] = tile;
    });

    for (var index = 0; index < SIZE; index += 1) {
      var coordinates = lineCoordinates(direction, index);

      if (!coordinates) {
        return {
          state: state,
          moved: false,
          gained: 0,
          transitions: [],
          removedIds: [],
          updated: []
        };
      }

      var entries = [];

      coordinates.forEach(function (coordinate) {
        var tile = tilesByCell[coordinate.row + ',' + coordinate.col];

        if (tile) {
          entries.push({ tile: tile, value: tile.value, absorbed: [] });
        }
      });

      var collapsed = collapseLine(entries);
      gained += collapsed.gained;

      collapsed.entries.forEach(function (entry, position) {
        var target = coordinates[position];

        finalTiles.push({
          id: entry.tile.id,
          value: entry.value,
          row: target.row,
          col: target.col
        });

        if (entry.absorbed.length > 0) {
          updated.push({ id: entry.tile.id, value: entry.value });
          removedIds = removedIds.concat(entry.absorbed);
        }

        [entry.tile.id].concat(entry.absorbed).forEach(function (id) {
          var from = originalById[id];

          transitions.push({
            id: id,
            fromRow: from.row,
            fromCol: from.col,
            toRow: target.row,
            toCol: target.col
          });

          if (from.row !== target.row || from.col !== target.col) {
            moved = true;
          }
        });
      });
    }

    if (gained > 0) {
      moved = true;
    }

    if (!moved) {
      return {
        state: state,
        moved: false,
        gained: 0,
        transitions: [],
        removedIds: [],
        updated: []
      };
    }

    return {
      state: Object.assign({}, state, {
        tiles: finalTiles,
        score: state.score + gained
      }),
      moved: moved,
      gained: gained,
      transitions: transitions,
      removedIds: removedIds,
      updated: updated,
      previous: state
    };
  }

  function spawnAfterMove(state, rng) {
    rng = rng || Math.random;
    var newState = addTiles(state, 1 + randomInt(rng, 2), rng);
    var spawnedIds = newState.tiles.slice(state.tiles.length).map(function (tile) {
      return tile.id;
    });

    return {
      state: newState,
      spawned: spawnedIds.length,
      spawnedIds: spawnedIds
    };
  }

  function isGameOver(state) {
    if (freeCells(state).length > 0) {
      return false;
    }

    var values = Object.create(null);

    state.tiles.forEach(function (tile) {
      values[tile.row + ',' + tile.col] = tile.value;
    });

    for (var row = 0; row < SIZE; row += 1) {
      for (var col = 0; col < SIZE; col += 1) {
        var value = values[row + ',' + col];

        if (value === undefined) {
          return false;
        }

        if (col < SIZE - 1 && values[row + ',' + (col + 1)] === value) {
          return false;
        }

        if (row < SIZE - 1 && values[(row + 1) + ',' + col] === value) {
          return false;
        }
      }
    }

    return true;
  }

  var api = {
    SIZE: SIZE,
    freeCells: freeCells,
    addTiles: addTiles,
    createInitialState: createInitialState,
    move: move,
    spawnAfterMove: spawnAfterMove,
    isGameOver: isGameOver
  };

  global.GameEngine = api;

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
