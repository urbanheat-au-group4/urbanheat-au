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
  const legend = document.getElementById('daily-legend');
  const rangeButtons = document.querySelectorAll('[data-daily-range]');
  const colours = [['#ff956f', '#68c7f1'], ['#f2c879', '#8fe3da']];
  const rangeStarts = {month: '2025-12-01', year: '2025-01-01', all: '2015-01-01'};
  const rangeEnd = '2025-12-31';
  let plot = null;
  let cursor = null;
  let baselineMissing = false;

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
    if (cursor && plot) {
      cursor.replaceChildren(svg('line', {x1:plot.x(index),x2:plot.x(index),y1:plot.top,y2:plot.bottom,stroke:'#c2d2df','stroke-dasharray':'3 4',opacity:0.8}));
      visible.forEach((series, i) => {
        const values = series.byDate.get(row[0]) || [];
        [1, 2].forEach(column => {
          if (Number.isFinite(values[column])) cursor.append(svg('circle', {cx:plot.x(index),cy:plot.y(values[column]),r:4,fill:i?'#101e2b':colours[i][column-1],stroke:colours[i][column-1],'stroke-width':2}));
        });
      });
    }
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
    // Match the viewBox to the rendered chart so it uses the full panel width.
    const width = Math.max(280, Math.round(chart.clientWidth));
    const height = Math.max(250, Math.round(chart.clientHeight));
    chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const left = width < 450 ? 43 : 62;
    const right = width - 18;
    const top = 28;
    const bottom = height - 47;
    const low = Math.floor(Math.min(...values) / 5) * 5;
    const high = Math.max(low + 5, Math.ceil(Math.max(...values) / 5) * 5);
    const step = (high - low) > 55 ? 10 : 5;
    const x = i => rows.length === 1 ? (left + right) / 2 : left + (right - left) * i / (rows.length - 1);
    const y = value => top + (bottom - top) * (high - value) / (high - low);
    plot = {x, y, left, right, top, bottom};
    chart.append(svg('text', {x:left,y:16,fill:'#d2e1ed','font-size':12,'font-weight':600}, 'Temperature (°C)'));
    for (let t = low; t <= high; t += step) {
      chart.append(svg('line', {x1:left,x2:right,y1:y(t),y2:y(t),stroke:t===0?'#8399ac':'#344a5c','stroke-width':1}));
      chart.append(svg('text', {x:left-9,y:y(t)+4,'text-anchor':'end','font-size':12,fill:'#d2e1ed'}, t));
    }
    chart.append(svg('path', {d:`M${left} ${top}V${bottom}H${right}`,fill:'none',stroke:'#8399ac','stroke-width':1}));
    const ticks = Math.min(rows.length, Math.max(2, Math.floor((right-left)/110)+1));
    const shortDate = new Intl.DateTimeFormat('en-AU', {day:'numeric',month:'short',year:'2-digit',timeZone:'UTC'});
    for (let i = 0; i < ticks; i++) {
      const index = ticks === 1 ? 0 : Math.round((rows.length-1)*i/(ticks-1));
      const px = x(index);
      chart.append(svg('line', {x1:px,x2:px,y1:top,y2:bottom,stroke:'#344a5c','stroke-dasharray':'2 5'}));
      chart.append(svg('line', {x1:px,x2:px,y1:bottom,y2:bottom+5,stroke:'#8399ac'}));
      chart.append(svg('text', {x:px,y:bottom+19,'text-anchor':ticks===1?'middle':i===0?'start':i===ticks-1?'end':'middle','font-size':11,fill:'#d2e1ed'}, shortDate.format(new Date(rows[index][0]+'T00:00:00Z'))));
    }
    chart.append(svg('text', {x:(left+right)/2,y:height-7,'text-anchor':'middle','font-size':12,fill:'#d2e1ed','font-weight':600}, 'Date'));
    // Each path contains every original value. Missing readings break the line.
    visible.forEach((series, seriesIndex) => {
      [1, 2].forEach(column => {
        let path = '', drawing = false;
        rows.forEach((row, i) => {
          const value = (series.byDate.get(row[0]) || [])[column];
          if (!Number.isFinite(value)) { drawing = false; return; }
          path += (drawing ? 'L' : 'M') + x(i).toFixed(2) + ' ' + y(value).toFixed(2) + ' ';
          drawing = true;
          if (rows.length <= 31) chart.append(svg('circle', {cx:x(i),cy:y(value),r:2.5,fill:colours[seriesIndex][column-1]}));
        });
        chart.append(svg('path', {d:path,fill:'none',stroke:colours[seriesIndex][column-1],'stroke-width':rows.length>1000?1:1.8,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':seriesIndex?'6 5':'none'}));
      });
    });
    cursor = svg('g', {'pointer-events':'none'});
    chart.append(cursor);
    legend.replaceChildren();
    visible.forEach((series, index) => {
      ['Daily maximum', 'Daily minimum'].forEach((label, column) => {
        const key = document.createElement('span');
        if (index) key.dataset.baselineKey = '';
        const swatch = document.createElement('i');
        swatch.className = 'daily-swatch' + (index ? ' dashed' : '');
        swatch.style.borderColor = colours[index][column];
        swatch.setAttribute('aria-hidden', 'true');
        key.append(swatch, document.createTextNode(series.name + ' · ' + label));
        legend.append(key);
      });
    });
    status.textContent = visible.map(series => series.name).join(' vs ') + ' · ' + rows.length + ' days · ERA5 modelled estimates' + (baselineMissing ? ' · Baseline data unavailable' : '');
    day.min = rows[0][0];
    day.max = rows[rows.length-1][0];
    const previous = rows.findIndex(row => row[0] === day.value);
    inspect(previous < 0 ? 0 : previous);
    for (const button of rangeButtons) {
      const first = rangeStarts[button.dataset.dailyRange];
      button.setAttribute('aria-pressed', String(start.value === first && end.value === rangeEnd));
    }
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
    const token = ++request;
    if (dashboard.getTab() !== 'historical') return;
    const selection = dashboard.getState();
    datasets = [];
    visible = [];
    baselineMissing = false;
    plot = null;
    cursor = null;
    legend.querySelectorAll('[data-baseline-key]').forEach(key => key.remove());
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
      baselineMissing = !!(baseline.checked && selection.baselineId && !comparison);
      draw();
      showTable();
    } catch (_) {
      if (token === request) status.textContent = 'Daily data is unavailable for this location. Local users can generate it with python3 daily_export.py.';
    }
  }
  function redraw() {
    draw();
    showTable();
  }

  start.addEventListener('change', redraw);
  end.addEventListener('change', redraw);
  baseline.addEventListener('change', refresh);
  disclosure.addEventListener('toggle', showTable);
  day.addEventListener('change', () => inspect(visible[0]?.rows.findIndex(row => row[0] === day.value)));
  for (const button of rangeButtons) {
    button.addEventListener('click', () => {
      start.value = rangeStarts[button.dataset.dailyRange];
      end.value = rangeEnd;
      redraw();
    });
  }
  chart.addEventListener('pointermove', event => {
    if (!visible.length || !plot) return;
    const matrix = chart.getScreenCTM();
    if (!matrix) return;
    const point = chart.createSVGPoint();
    point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const index = Math.round((local.x - plot.left) / (plot.right - plot.left) * (visible[0].rows.length - 1));
    inspect(Math.max(0, Math.min(visible[0].rows.length - 1, index)));
  });
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (dashboard.getTab() === 'historical' && datasets.length) redraw();
    }, 120);
  });
  window.addEventListener('urbanheat:selection', refresh);
})();
