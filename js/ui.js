(function (global) {
  'use strict';

  var EFFECT_MS = 220;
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

  function updateTileNode(node, tile) {
    node.className = classForValue(tile.value);
    node.textContent = String(tile.value);
    node.style.setProperty('--row', tile.row);
    node.style.setProperty('--col', tile.col);
  }

  function createTile(tile) {
    var node = document.createElement('div');

    node.dataset.id = String(tile.id);
    elements.tiles.appendChild(node);
    tileNodes.set(tile.id, node);
    updateTileNode(node, tile);

    return node;
  }

  function addEffect(node, effectClass) {
    void node.offsetWidth;
    node.classList.add(effectClass);

    global.setTimeout(function () {
      node.classList.remove(effectClass);
    }, EFFECT_MS);
  }

  function syncTiles(tiles) {
    var activeIds = new Set();

    tiles.forEach(function (tile) {
      activeIds.add(tile.id);

      var node = tileNodes.get(tile.id);

      if (!node) {
        node = createTile(tile);
      } else {
        updateTileNode(node, tile);
      }
    });

    tileNodes.forEach(function (node, id) {
      if (!activeIds.has(id)) {
        node.remove();
        tileNodes.delete(id);
      }
    });
  }

  function animateMove(transitions) {
    transitions.forEach(function (transition) {
      var node = tileNodes.get(transition.id);

      if (node) {
        node.style.setProperty('--row', transition.toRow);
        node.style.setProperty('--col', transition.toCol);
      }
    });
  }

  function finishMove(tiles, removedIds, updated, spawnedIds) {
    var updatedById = Object.create(null);
    var spawnedSet = Object.create(null);

    updated.forEach(function (item) {
      updatedById[item.id] = true;
    });

    spawnedIds.forEach(function (id) {
      spawnedSet[id] = true;
    });

    removedIds.forEach(function (id) {
      var node = tileNodes.get(id);

      if (node) {
        node.remove();
        tileNodes.delete(id);
      }
    });

    var activeIds = new Set();

    tiles.forEach(function (tile) {
      activeIds.add(tile.id);

      var node = tileNodes.get(tile.id);

      if (!node) {
        node = createTile(tile);
      } else {
        updateTileNode(node, tile);
      }

      if (spawnedSet[tile.id]) {
        addEffect(node, 'tile--new');
      } else if (updatedById[tile.id]) {
        addEffect(node, 'tile--merged');
      }
    });

    tileNodes.forEach(function (node, id) {
      if (!activeIds.has(id)) {
        node.remove();
        tileNodes.delete(id);
      }
    });
  }

  function clearEffects() {
    tileNodes.forEach(function (node) {
      node.classList.remove('tile--new', 'tile--merged');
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
    syncTiles: syncTiles,
    animateMove: animateMove,
    finishMove: finishMove,
    clearEffects: clearEffects
  };
})(window);
