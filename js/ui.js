(function (global) {
  'use strict';

  var elements = null;
  var tileNodes = new Map();

  function renderCells() {
    var fragment = document.createDocumentFragment();

    for (var i = 0; i < 16; i += 1) {
      var cell = document.createElement('div');
      cell.className = 'cell';
      fragment.appendChild(cell);
    }

    elements.cells.appendChild(fragment);
  }

  function classForValue(value) {
    return 'tile tile--' + (value <= 2048 ? value : 'super');
  }

  function syncTiles(tiles) {
    var activeIds = new Set();

    tiles.forEach(function (tile) {
      activeIds.add(tile.id);

      var node = tileNodes.get(tile.id);

      if (!node) {
        node = document.createElement('div');
        node.dataset.id = String(tile.id);
        elements.tiles.appendChild(node);
        tileNodes.set(tile.id, node);
      }

      node.className = classForValue(tile.value);
      node.textContent = String(tile.value);
      node.style.setProperty('--row', tile.row);
      node.style.setProperty('--col', tile.col);
    });

    tileNodes.forEach(function (node, id) {
      if (!activeIds.has(id)) {
        node.remove();
        tileNodes.delete(id);
      }
    });
  }

  function renderScore(score) {
    elements.score.textContent = String(score);
  }

  function renderBestScore(bestScore) {
    elements.bestScore.textContent = String(bestScore);
  }

  function render(state) {
    syncTiles(state.tiles);
    renderScore(state.score);
  }

  function init(refs) {
    elements = refs;
    renderCells();
  }

  global.GameUI = {
    init: init,
    render: render,
    renderScore: renderScore,
    renderBestScore: renderBestScore,
    syncTiles: syncTiles
  };
})(window);
