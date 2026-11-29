// Display original daily highs and lows for the selected location.
(function () {
  'use strict';
  const dashboard = window.UrbanHeatDashboard;
  const chart = document.getElementById('daily-chart');
  const status = document.getElementById('daily-status');
  const start = document.getElementById('daily-start');
  const end = document.getElementById('daily-end');
  const day = document.getElementById('daily-day');
  const reading = document.getElementById('daily-reading');
  const baseline = document.getElementById('daily-baseline');
  const table = document.getElementById('daily-values');
  const disclosure = table.closest('details');
  const ns = 'http://www.w3.org/2000/svg';
  let request = 0;
  let datasets = [];
  let visible = [];
  const cache = new Map();

  function svg(tag, attrs, label) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (label !== undefined) node.textContent = label;
    return node;
  }

  async function load(id) {
    if (!cache.has(id)) {
      cache.set(id, fetch('/static/daily/' + encodeURIComponent(id) + '.json')
        .then(response => {
          if (!response.ok) throw new Error('Daily data unavailable');
          return response.json();
        }).then(data => {
          if (data.id !== id || !Array.isArray(data.days)) throw new Error('Invalid daily data');
          return data;
        }).catch(error => { cache.delete(id); throw error; }));
    }
    return cache.get(id);
  }

  function format(value) {
    return Number.isFinite(value) ? value + ' °C' : 'No data';
  }

  function inspect(index) {
    if (!visible.length) return;
    const row = visible[0].rows[index];
    if (!row) return;
    day.value = row[0];
    const lines = visible.map(series => {
      const values = series.byDate.get(row[0]) || [];
      return series.name + ': high ' + format(values[1]) + ', low ' + format(values[2]);
    });
    reading.textContent = row[0] + ' | ' + lines.join(' | ');
  }

  function draw() {
    chart.replaceChildren();
    table.replaceChildren();
    reading.textContent = '';
    disclosure.hidden = true;
    visible = [];
    if (!datasets.length) return;
    if (!start.value || !end.value || start.value > end.value) {
      status.textContent = 'Choose an end date on or after the start date.';
      chart.setAttribute('hidden', '');
      return;
    }
    visible = datasets.map(data => {
      const rows = data.days.filter(row => row[0] >= start.value && row[0] <= end.value);
      return {name: data.name, rows, byDate: new Map(rows.map(row => [row[0], row]))};
    });
    const rows = visible[0].rows;
    const values = visible.flatMap(series => series.rows.flatMap(row => row.slice(1))).filter(Number.isFinite);
    if (!rows.length || !values.length) {
      status.textContent = 'No daily temperatures in this date range.';
      chart.setAttribute('hidden', '');
      return;
    }
    chart.removeAttribute('hidden');
    const low = Math.floor(Math.min(...values) / 5) * 5;
    const high = Math.max(low + 5, Math.ceil(Math.max(...values) / 5) * 5);
    const x = i => 55 + 705 * i / Math.max(1, rows.length - 1);
    const y = value => 20 + 250 * (high - value) / (high - low);
    for (let t = low; t <= high; t += 5) {
      chart.append(svg('line', {x1:55,x2:760,y1:y(t),y2:y(t),stroke:'#c3d2d8'}));
      chart.append(svg('text', {x:45,y:y(t)+4,'text-anchor':'end','font-size':12,fill:'currentColor'}, t + '°'));
    }
    for (let i = 0; i <= 4; i++) {
      const index = Math.round((rows.length - 1) * i / 4);
      if (i && index === Math.round((rows.length - 1) * (i - 1) / 4)) continue;
      chart.append(svg('text', {x:x(index),y:292,'text-anchor':i===0?'start':i===4?'end':'middle','font-size':12,fill:'currentColor'}, rows[index][0]));
    }
    // Draw every daily value; missing readings break the line.
    visible.forEach((series, seriesIndex) => {
      [1, 2].forEach(column => {
        let path = '', drawing = false;
        rows.forEach((row, i) => {
          const value = (series.byDate.get(row[0]) || [])[column];
          if (!Number.isFinite(value)) { drawing = false; return; }
          path += (drawing ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(value).toFixed(2) + ' ';
          drawing = true;
          if (rows.length <= 31) chart.append(svg('circle', {cx:x(i),cy:y(value),r:2,fill:column===1?'#b5441f':'#1b5f7c'}));
        });
        chart.append(svg('path', {d:path,fill:'none',stroke:column===1?'#b5441f':'#1b5f7c','stroke-width':1.5,'stroke-dasharray':seriesIndex?'5 4':'none'}));
      });
    });
    status.textContent = visible.map(series => series.name).join(' vs ') + ' | ' + rows.length + ' days per series. Solid: selected location. Dashed: comparison baseline.';
    day.min = rows[0][0];
    day.max = rows[rows.length-1][0];
    inspect(0);
    disclosure.hidden = false;
  }

  function showTable() {
    if (!disclosure.open || !visible.length) return;
    const result = document.createElement('table');
    const head = result.createTHead().insertRow();
    ['Date', ...visible.flatMap(series => [series.name + ' high', series.name + ' low'])].forEach(label => {
      const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; head.append(th);
    });
    const body = result.createTBody();
    for (const row of visible[0].rows) {
      const tr = body.insertRow();
      [row[0], ...visible.flatMap(series => {
        const values = series.byDate.get(row[0]) || [];
        return [format(values[1]), format(values[2])];
      })].forEach(value => { tr.insertCell().textContent = value; });
    }
    table.replaceChildren(result);
  }

  async function refresh() {
    if (dashboard.getTab() !== 'historical') return;
    const token = ++request;
    const selection = dashboard.getState();
    datasets = [];
    visible = [];
    chart.replaceChildren();
    chart.setAttribute('hidden', '');
    disclosure.hidden = true;
    table.replaceChildren();
    reading.textContent = '';
    if (!selection?.cityId) {
      status.textContent = 'Choose a location to see its daily temperatures.';
      return;
    }
    status.textContent = 'Loading daily temperatures…';
    try {
      const primary = await load(selection.cityId);
      let comparison = null;
      if (baseline.checked && selection.baselineId) {
        try { comparison = await load(selection.baselineId); } catch (_) { /* Keep the primary chart available. */ }
      }
      if (token !== request) return;
      datasets = comparison ? [primary, comparison] : [primary];
      draw();
      if (baseline.checked && selection.baselineId && !comparison) status.textContent += ' Baseline daily data unavailable.';
      showTable();
    } catch (_) {
      if (token === request) status.textContent = 'Daily data is unavailable for this location. Local users can generate it with python3 daily_export.py.';
    }
  }
  start.addEventListener('change', () => { draw(); showTable(); });
  end.addEventListener('change', () => { draw(); showTable(); });
  baseline.addEventListener('change', refresh);
  disclosure.addEventListener('toggle', showTable);
  day.addEventListener('change', () => inspect(visible[0]?.rows.findIndex(row => row[0] === day.value)));
  chart.addEventListener('pointermove', event => {
    if (!visible.length) return;
    const box = chart.getBoundingClientRect();
    const index = Math.round(((event.clientX - box.left) / box.width * 800 - 55) / 705 * (visible[0].rows.length - 1));
    inspect(Math.max(0, Math.min(visible[0].rows.length - 1, index)));
  });
  window.addEventListener('urbanheat:selection', refresh);
})();
