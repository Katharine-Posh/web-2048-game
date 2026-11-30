(function (global) {
  'use strict';

  function bootstrap() {
    // The game controller is wired up together with the game logic.
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
