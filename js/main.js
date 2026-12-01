(function (global) {
  'use strict';

  var MOVE_MS = 140;

  var state = null;
  var history = [];
  var isAnimating = false;
  var animationTimer = null;

  function persist() {
    if (state) {
      global.GameStorage.saveGame(state);
    }
  }

  function cancelAnimation() {
    if (animationTimer !== null) {
      global.clearTimeout(animationTimer);
      animationTimer = null;
    }

    isAnimating = false;
    global.GameUI.clearEffects();
  }

  function syncControlsVisibility() {
    var gameOverOpen = !document.getElementById('game-over-modal').hidden;
    var leaderboardOpen = !document.getElementById('leaderboard-modal').hidden;

    document.getElementById('controls').hidden =
      gameOverOpen || leaderboardOpen || !state || state.status !== 'playing';
  }

  function isModalOpen() {
    return (
      !document.getElementById('game-over-modal').hidden ||
      !document.getElementById('leaderboard-modal').hidden
    );
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && !document.getElementById('leaderboard-modal').hidden) {
      closeLeaderboard();
      return;
    }

    if (isModalOpen()) {
      return;
    }

    var directions = {
      ArrowUp: 'up',
      ArrowRight: 'right',
      ArrowDown: 'down',
      ArrowLeft: 'left'
    };

    var direction = directions[event.key];

    if (direction) {
      event.preventDefault();
      applyMove(direction);
    }
  }

  function bindSwipe() {
    var board = document.getElementById('board');
    var start = null;

    board.addEventListener('touchstart', function (event) {
      if (isModalOpen() || !state || state.status !== 'playing') {
        return;
      }

      var touch = event.changedTouches[0];
      start = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });

    board.addEventListener('touchmove', function (event) {
      if (start) {
        event.preventDefault();
      }
    }, { passive: false });

    board.addEventListener('touchend', function (event) {
      if (!start) {
        return;
      }

      var touch = event.changedTouches[0];
      var dx = touch.clientX - start.x;
      var dy = touch.clientY - start.y;
      var absX = Math.abs(dx);
      var absY = Math.abs(dy);

      start = null;

      if (Math.max(absX, absY) < 24) {
        return;
      }

      if (absX > absY) {
        applyMove(dx > 0 ? 'right' : 'left');
      } else {
        applyMove(dy > 0 ? 'down' : 'up');
      }
    }, { passive: true });

    board.addEventListener('touchcancel', function () {
      start = null;
    }, { passive: true });
  }

  function bindDirectionButtons() {
    var buttons = document.querySelectorAll('[data-direction]');

    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function (event) {
        applyMove(event.currentTarget.dataset.direction);
      });
    }
  }

  function showGameOver() {
    var saved = Boolean(state.recordSaved);

    document.getElementById('game-over-text').textContent = saved
      ? 'Ваш рекорд сохранен'
      : 'Ходов больше нет. Ваш счёт: ' + state.score;
    document.getElementById('submit-result').hidden = saved;
    document.getElementById('game-over-actions-saved').hidden = !saved;
    document.getElementById('game-over-modal').hidden = false;
    syncControlsVisibility();

    if (!saved) {
      document.getElementById('player-name').focus();
    }
  }

  function resetGameOverUi() {
    document.getElementById('submit-result').hidden = false;
    document.getElementById('game-over-actions-saved').hidden = true;
    document.getElementById('player-name').value = '';
    document.getElementById('name-error').hidden = true;
  }

  function hideGameOver() {
    document.getElementById('game-over-modal').hidden = true;
    syncControlsVisibility();
  }

  function openLeaderboard() {
    global.GameLeaderboard.load();
    document.getElementById('leaderboard-modal').hidden = false;
    syncControlsVisibility();
    document.getElementById('leaderboard-close').focus();
  }

  function closeLeaderboard() {
    document.getElementById('leaderboard-modal').hidden = true;
    syncControlsVisibility();
  }

  function saveScore() {
    var input = document.getElementById('player-name');
    var error = document.getElementById('name-error');
    var name = input.value.trim();

    if (!name) {
      error.hidden = false;
      input.focus();
      return;
    }

    error.hidden = true;

    if (state.recordSaved) {
      return;
    }

    global.GameLeaderboard.add(name, state.score);
    state = Object.assign({}, state, { recordSaved: true });
    persist();
    global.GameUI.renderBestScore(global.GameLeaderboard.bestScore());
    showGameOver();
  }

  function cloneState(source) {
    return {
      size: source.size,
      tiles: source.tiles.map(function (tile) {
        return { id: tile.id, value: tile.value, row: tile.row, col: tile.col };
      }),
      score: source.score,
      status: source.status,
      nextId: source.nextId,
      recordSaved: Boolean(source.recordSaved)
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

    cancelAnimation();
    state = history.pop();
    updateUndoButton();
    global.GameUI.render(state);
    persist();
    syncControlsVisibility();
  }

  function restart() {
    cancelAnimation();
    state = global.GameEngine.createInitialState();
    history = [];
    hideGameOver();
    resetGameOverUi();
    updateUndoButton();
    global.GameUI.render(state);
    persist();
  }

  function applyMove(direction) {
    if (!state || state.status !== 'playing' || isAnimating) {
      return false;
    }

    var previous = cloneState(state);
    var result = global.GameEngine.move(state, direction);

    if (!result.moved) {
      return false;
    }

    history.push(previous);

    var spawned = global.GameEngine.spawnAfterMove(result.state);
    state = spawned.state;

    if (global.GameEngine.isGameOver(state)) {
      state = Object.assign({}, state, { status: 'over' });
    }

    updateUndoButton();
    persist();
    global.GameUI.renderScore(state.score);
    syncControlsVisibility();

    isAnimating = true;
    global.GameUI.animateMove(result.transitions);

    animationTimer = global.setTimeout(function () {
      animationTimer = null;
      global.GameUI.finishMove(
        state.tiles,
        result.removedIds,
        result.updated,
        spawned.spawnedIds
      );
      isAnimating = false;

      if (state.status === 'over') {
        showGameOver();
      }
    }, MOVE_MS);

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

    global.GameLeaderboard.init({
      body: document.getElementById('leaderboard-body'),
      table: document.getElementById('leaderboard-table'),
      empty: document.getElementById('leaderboard-empty')
    });

    global.GameUI.render(state);
    global.GameUI.renderBestScore(global.GameLeaderboard.bestScore());

    document.getElementById('restart-button').addEventListener('click', restart);
    document.getElementById('game-over-restart').addEventListener('click', restart);
    document.getElementById('game-over-restart-saved').addEventListener('click', restart);
    document.getElementById('undo-button').addEventListener('click', undo);
    document.getElementById('leaderboard-open').addEventListener('click', openLeaderboard);
    document.getElementById('leaderboard-close').addEventListener('click', closeLeaderboard);
    document.getElementById('save-score').addEventListener('click', saveScore);

    document.getElementById('leaderboard-modal').addEventListener('click', function (event) {
      if (event.target === event.currentTarget) {
        closeLeaderboard();
      }
    });

    document.getElementById('player-name').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveScore();
      }
    });

    document.getElementById('player-name').addEventListener('input', function () {
      document.getElementById('name-error').hidden = true;
    });

    document.addEventListener('keydown', handleKeydown);
    bindSwipe();
    bindDirectionButtons();

    updateUndoButton();
    persist();
    syncControlsVisibility();

    if (state.status === 'over') {
      showGameOver();
    }

    global.GameController = {
      applyMove: applyMove,
      restart: restart,
      undo: undo,
      openLeaderboard: openLeaderboard,
      closeLeaderboard: closeLeaderboard,
      saveScore: saveScore,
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
