(function (global) {
  'use strict';

  var state = null;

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

  function restart() {
    state = global.GameEngine.createInitialState();
    hideGameOver();
    resetGameOverUi();
    global.GameUI.render(state);
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing') {
      return false;
    }

    var result = global.GameEngine.move(state, direction);

    if (!result.moved) {
      return false;
    }

    state = global.GameEngine.spawnAfterMove(result.state).state;

    if (global.GameEngine.isGameOver(state)) {
      state = Object.assign({}, state, { status: 'over' });
    }

    global.GameUI.render(state);

    if (state.status === 'over') {
      showGameOver();
    }

    return true;
  }

  function bootstrap() {
    state = global.GameEngine.createInitialState();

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

    global.GameController = {
      applyMove: applyMove,
      restart: restart,
      getState: function () {
        return state;
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
