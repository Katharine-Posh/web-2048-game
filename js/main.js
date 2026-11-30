(function (global) {
  'use strict';

  var state = null;
  var history = [];

  function persist() {
    if (state) {
      global.GameStorage.saveGame(state);
    }
  }

  function showGameOver() {
    document.getElementById('game-over-text').textContent =
      'Ходов больше нет. Ваш счёт: ' + state.score;
    document.getElementById('game-over-modal').hidden = false;
    document.getElementById('controls').hidden = true;
  }

  function resetGameOverUi() {
    document.getElementById('submit-result').hidden = false;
    document.getElementById('game-over-actions-saved').hidden = true;
    document.getElementById('player-name').value = '';
    document.getElementById('name-error').hidden = true;
  }

  function hideGameOver() {
    document.getElementById('game-over-modal').hidden = true;
    document.getElementById('controls').hidden = false;
  }

  function cloneState(source) {
    return {
      size: source.size,
      tiles: source.tiles.map(function (tile) {
        return { id: tile.id, value: tile.value, row: tile.row, col: tile.col };
      }),
      score: source.score,
      status: source.status,
      nextId: source.nextId
    };
  }

  function updateUndoButton() {
    document.getElementById('undo-button').disabled =
      !state || state.status !== 'playing' || history.length === 0;
  }

  function undo() {
    if (!state || state.status !== 'playing' || history.length === 0) {
      return;
    }

    state = history.pop();
    updateUndoButton();
    global.GameUI.render(state);
    persist();
  }

  function restart() {
    state = global.GameEngine.createInitialState();
    history = [];
    hideGameOver();
    resetGameOverUi();
    updateUndoButton();
    global.GameUI.render(state);
    persist();
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing') {
      return false;
    }

    var previous = cloneState(state);
    var result = global.GameEngine.move(state, direction);

    if (!result.moved) {
      return false;
    }

    history.push(previous);
    state = global.GameEngine.spawnAfterMove(result.state).state;

    if (global.GameEngine.isGameOver(state)) {
      state = Object.assign({}, state, { status: 'over' });
    }

    global.GameUI.render(state);
    updateUndoButton();
    persist();

    if (state.status === 'over') {
      showGameOver();
    }

    return true;
  }

  function bootstrap() {
    state = global.GameStorage.loadGame() || global.GameEngine.createInitialState();

    global.GameUI.init({
      cells: document.getElementById('board-cells'),
      tiles: document.getElementById('board-tiles'),
      score: document.getElementById('score'),
      bestScore: document.getElementById('best-score')
    });

    global.GameUI.render(state);

    document.getElementById('restart-button').addEventListener('click', restart);
    document.getElementById('game-over-restart').addEventListener('click', restart);
    document.getElementById('game-over-restart-saved').addEventListener('click', restart);
    document.getElementById('undo-button').addEventListener('click', undo);

    updateUndoButton();
    persist();

    if (state.status === 'over') {
      showGameOver();
    }

    global.GameController = {
      applyMove: applyMove,
      restart: restart,
      undo: undo,
      getState: function () {
        return state;
      },
      getHistoryLength: function () {
        return history.length;
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
