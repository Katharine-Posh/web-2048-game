(function (global) {
  'use strict';

  function bootstrap() {
    var state = global.GameEngine.createInitialState();

    global.GameUI.init({
      cells: document.getElementById('board-cells'),
      tiles: document.getElementById('board-tiles'),
      score: document.getElementById('score'),
      bestScore: document.getElementById('best-score')
    });

    global.GameUI.render(state);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
