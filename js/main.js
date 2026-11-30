(function (global) {
  'use strict';

  function bootstrap() {
    var root = document.getElementById('app');
    if (!root) {
      return;
    }

    root.textContent = '2048';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(window);
