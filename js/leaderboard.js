(function (global) {
  'use strict';

  var MAX_RECORDS = 10;
  var elements = null;
  var records = [];

  function compare(left, right) {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return new Date(left.date).getTime() - new Date(right.date).getTime();
  }

  function normalize(list) {
    return list
      .filter(function (record) {
        return (
          record &&
          typeof record.name === 'string' &&
          record.name.trim().length > 0 &&
          typeof record.date === 'string' &&
          !isNaN(Date.parse(record.date))
        );
      })
      .map(function (record) {
        return {
          name: record.name.trim().slice(0, 20),
          score: record.score,
          date: record.date
        };
      })
      .sort(compare)
      .slice(0, MAX_RECORDS);
  }

  function formatDate(isoDate) {
    var date = new Date(isoDate);

    if (isNaN(date.getTime())) {
      return '—';
    }

    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function render() {
    if (!elements) {
      return;
    }

    elements.body.textContent = '';

    records.forEach(function (record) {
      var row = document.createElement('tr');
      var name = document.createElement('td');
      var score = document.createElement('td');
      var date = document.createElement('td');

      name.textContent = record.name;
      score.textContent = String(record.score);
      date.textContent = formatDate(record.date);

      row.appendChild(name);
      row.appendChild(score);
      row.appendChild(date);
      elements.body.appendChild(row);
    });

    elements.table.hidden = records.length === 0;
    elements.empty.hidden = records.length > 0;
  }

  function load() {
    records = normalize(global.GameStorage.loadLeaderboard());
    render();
    return records.slice();
  }

  function add(name, score, date) {
    var record = {
      name: String(name).trim().slice(0, 20),
      score: score,
      date: date || new Date().toISOString()
    };

    records = normalize(records.concat(record));
    global.GameStorage.saveLeaderboard(records);
    render();

    return record;
  }

  function bestScore() {
    return records.length > 0 ? records[0].score : 0;
  }

  function list() {
    return records.slice();
  }

  function init(refs) {
    elements = refs;
    load();
  }

  global.GameLeaderboard = {
    MAX_RECORDS: MAX_RECORDS,
    init: init,
    load: load,
    add: add,
    list: list,
    bestScore: bestScore
  };
})(window);
