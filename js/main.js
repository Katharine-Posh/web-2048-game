(function (global) {
  'use strict';

  var state = null;

  function showGameOver() {
    document.getElementById('game-over-text').textContent =
      'Ходов больше нет. Ваш счёт: ' + state.score;
    document.getElementById('game-over-modal').hidden = false;
    document.getElementById('controls').hidden = true;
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

    global.GameController = {
      applyMove: applyMove,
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
