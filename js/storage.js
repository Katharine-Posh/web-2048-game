(function (global) {
  'use strict';

  var KEYS = {
    game: 'game2048.state.v1',
    leaderboard: 'game2048.leaderboard.v1'
  };

  function read(key) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function remove(key) {
    try {
      global.localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  function isInteger(value) {
    return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
  }

  function isValidState(state) {
    if (!state || state.size !== 4 || !Array.isArray(state.tiles)) {
      return false;
    }

    if (!isInteger(state.score) || state.score < 0) {
      return false;
    }

    if (state.status !== 'playing' && state.status !== 'over') {
      return false;
    }

    if (!isInteger(state.nextId) || state.nextId < 1) {
      return false;
    }

    if (state.tiles.length > 16) {
      return false;
    }

    var ids = Object.create(null);
    var cells = Object.create(null);

    for (var i = 0; i < state.tiles.length; i += 1) {
      var tile = state.tiles[i];

      if (!tile || !isInteger(tile.id) || tile.id < 1) {
        return false;
      }

      if (!isInteger(tile.value) || tile.value < 2) {
        return false;
      }

      if (!isInteger(tile.row) || tile.row < 0 || tile.row > 3) {
        return false;
      }

      if (!isInteger(tile.col) || tile.col < 0 || tile.col > 3) {
        return false;
      }

      if (ids[tile.id]) {
        return false;
      }

      ids[tile.id] = true;

      var cell = tile.row + ',' + tile.col;

      if (cells[cell]) {
        return false;
      }

      cells[cell] = true;
    }

    return true;
  }

  function isValidRecord(record) {
    return Boolean(
      record &&
      typeof record.name === 'string' &&
      record.name.trim().length > 0 &&
      record.name.trim().length <= 20 &&
      isInteger(record.score) &&
      record.score >= 0 &&
      typeof record.date === 'string' &&
      !isNaN(Date.parse(record.date))
    );
  }

  function loadGame() {
    var state = read(KEYS.game);
    return isValidState(state) ? state : null;
  }

  function saveGame(state) {
    return write(KEYS.game, state);
  }

  function clearGame() {
    return remove(KEYS.game);
  }

  function loadLeaderboard() {
    var records = read(KEYS.leaderboard);
    return Array.isArray(records) ? records.filter(isValidRecord) : [];
  }

  function saveLeaderboard(records) {
    return write(KEYS.leaderboard, records);
  }

  var api = {
    KEYS: KEYS,
    loadGame: loadGame,
    saveGame: saveGame,
    clearGame: clearGame,
    loadLeaderboard: loadLeaderboard,
    saveLeaderboard: saveLeaderboard
  };

  global.GameStorage = api;

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
