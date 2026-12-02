// Render the national climate map and its interactive controls.
const svg = document.getElementById('national-map');
const state = document.getElementById('state');
const metric = document.getElementById('metric');
const place = document.getElementById('place');
const detail = document.getElementById('detail');
const back = document.getElementById('back-to-australia');
const heading = document.getElementById('map-title');
const NS = 'http://www.w3.org/2000/svg';
const labels = window.NationalAnnotations;
const FIELDS = {
  annual_mean_c: 'Average temperature',
  annual_average_max_c: 'Daytime maximum',
  hottest_day_c: 'Hottest modelled day',
  hottest_10_percent_mean_c: 'Average of hottest 10% of days',
  hottest_25_percent_mean_c: 'Average of hottest 25% of days',
  hottest_50_percent_mean_c: 'Average of hottest 50% of days',
  annual_average_min_c: 'Nighttime minimum',
  average_annual_rainfall_mm: 'Annual rainfall',
  average_days_at_least_35c: 'Days ≥35°C per year'
};
const STATES = {
  NSW: 'New South Wales', VIC: 'Victoria', QLD: 'Queensland', WA: 'Western Australia',
  SA: 'South Australia', TAS: 'Tasmania', ACT: 'Australian Capital Territory',
  NT: 'Northern Territory'
};

// Describe the colour scale in words for accessibility.
const LEGEND_WORDS = {
  average_annual_rainfall_mm: ['Less rain', 'More rain'],
  average_days_at_least_35c: ['Fewer hot days', 'More hot days']
};

let points = [];
let boundaries = [];
let selected = '';
let selectionStore;
let focusLocations = false;
let dataPeriod = '';
const focusButton = document.getElementById('focus-samples');
const coverageNote = document.getElementById('sample-coverage-note');

function element(tag, attributes = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
function project([lon, lat]) {
  return [36 + (lon - 112) * 928 / 42.5, 36 + (-10 - lat) * 688 / 34.5];
}
function rings(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  return [];
}
function paths(geometry) {
  return rings(geometry).map(ring => ring.map((point, index) => {
    const [x, y] = project(point);
    return (index ? 'L' : 'M') + x.toFixed(2) + ',' + y.toFixed(2);
  }).join(' ') + 'Z').join(' ');
}
function boundaryState(feature) {
  const p = feature.properties || {};
  const raw = String(p.shapeName || p.STE_NAME21 || p.name || p.NAME_1 || p.admin1Name || '')
    .trim().toLowerCase();
  return Object.keys(STATES).find(code =>
    raw === code.toLowerCase() || raw === STATES[code].toLowerCase()) || null;
}
function stateBoundaryCorners(code) {
  const corners = [];
  for (const feature of boundaries) {
    if (boundaryState(feature) !== code) continue;
    let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity;
    for (const ring of rings(feature.geometry)) {
      for (const coordinate of ring) {
        if (!Array.isArray(coordinate) || !Number.isFinite(coordinate[0]) ||
            !Number.isFinite(coordinate[1])) continue;
        const [x, y] = project(coordinate);
        west = Math.min(west, x); east = Math.max(east, x);
        north = Math.min(north, y); south = Math.max(south, y);
      }
    }
    if (Number.isFinite(west)) corners.push([west, north], [east, south]);
  }
  return corners;
}
function color(value, low, high) {
  const t = low === high ? 0.5 : Math.max(0, Math.min(1, (value-low)/(high-low)));
  const stops = [[82,163,195], [244,231,178], [221,110,64]];
  const i = Math.min(1, Math.floor(t*2)), f = t*2-i;
  return 'rgb(' + stops[i].map((v,j) => Math.round(v+(stops[i+1][j]-v)*f)).join(',') + ')';
}
function stateAverages() {
  const result = {};
  for (const code of Object.keys(STATES)) {
    const rows = points.filter(p => p.state === code && Number.isFinite(p[metric.value]));
    if (rows.length) result[code] = {
      value: rows.reduce((sum, p) => sum + p[metric.value], 0) / rows.length,
      count: rows.length
    };
  }
  return result;
}
function focusState(code) {
  if (!selectionStore) return;
  const wasFocused = focusLocations;
  focusLocations = false;
  const previous = selectionStore.getState();
  const current = selectionStore.selectState(code);
  if (wasFocused && previous.stateCode === current.stateCode && previous.cityId === current.cityId) draw();
}
function selectPoint(id) {
  document.getElementById('location-card').open = true;
  selectionStore.update({cityId: id});
}
function drawBoundaries(averages, low, high, view) {
  const group = element('g', {role: 'group', 'aria-label': 'State and territory boundaries'});
  for (const feature of boundaries) {
    const d = paths(feature.geometry);
    if (!d) continue;
    const code = boundaryState(feature);
    const avg = averages[code];
    const active = state.value === 'ALL' || state.value === code;
    const path = element('path', {
      d, 'fill-rule': 'evenodd',
      fill: avg ? color(avg.value, low, high) : '#d5e2e6',
      class: 'boundary' + (code ? ' selectable-state' : ''),
      opacity: active ? '0.83' : '0.16',
      'stroke-width': view.width / 1000 * 1.4
    });
    if (code) {
      path.setAttribute('role', 'button');
      path.setAttribute('tabindex', '0');
      path.setAttribute('aria-label', 'Zoom into ' + STATES[code]);
      const title = element('title'); title.textContent = 'Explore ' + STATES[code];
      path.append(title);
      path.addEventListener('click', () => focusState(code));
      path.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); focusState(code); state.focus();
        }
      });
    }
    group.append(path);
  }
  svg.append(group);
}
function drawMarkers(visible, low, high, view) {
  const scale = view.width / 1000;
  const group = element('g', {role: 'group', 'aria-label': 'Climate locations'});
  for (const p of visible) {
    const value = p[metric.value];
    const circle = element('circle', {
      'data-location-id': p.id,
      cx: p.x, cy: p.y, r: (selected === p.id ? 9 : 5.5) * scale,
      fill: Number.isFinite(value) ? color(value, low, high) : '#9ba9b2',
      class: 'marker' + (selected === p.id ? ' selected' : ''),
      'stroke-width': 1.7 * scale,
      role: 'button', tabindex: state.value === 'ALL' ? '-1' : '0',
      'aria-pressed': p.id === selected ? 'true' : 'false',
      'aria-label': p.name + ', ' + p.state + ': ' + labels.format(value, metric.value)
    });
    const title = element('title');
    title.textContent = p.name + ' · ' + labels.format(value, metric.value);
    circle.append(title);
    circle.addEventListener('click', () => selectPoint(p.id));
    circle.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); selectPoint(p.id);
        place.focus();
      }
    });
    group.append(circle);
  }
  svg.append(group);
}
function drawCallouts(visible, view) {
  const scale = view.width / 1000;
  const group = element('g', {class: 'map-callouts', role: 'group', 'aria-label': 'Labelled climate locations'});
  for (const rect of labels.labelLayout(visible, metric.value, state.value, selected, view)) {
    const p = rect.point, x = rect.x, y = rect.y;
    const reading = labels.format(p[metric.value], metric.value);
    const tag = element('g', {
      class: 'callout-tag' + (p.id === selected ? ' active' : ''), role: 'button', tabindex: '0',
      'data-location-id': p.id,
      'aria-pressed': p.id === selected ? 'true' : 'false',
      'aria-label': [p.name, reading, rect.annotation].filter(Boolean).join(' ')
    });
    const nearestX = Math.min(x + rect.width, Math.max(x, p.x));
    const nearestY = Math.min(y + rect.height, Math.max(y, p.y));
    tag.append(element('line', {
      x1: p.x, y1: p.y, x2: nearestX, y2: nearestY,
      class: 'callout-line', 'stroke-width': 1.8 * scale
    }));
    tag.append(element('rect', {
      x, y, width: rect.width, height: rect.height,
      rx: 8 * scale, class: 'callout-box',
      'stroke-width': (p.id === selected ? 2.7 : 1) * scale
    }));
    const name = element('text', {
      x: x + 10*scale, y: y + 19*scale,
      class: 'callout-name', 'font-size': 13*scale
    });
    name.textContent = p.name;
    tag.append(name);
    const value = element('text', {
      x: x + 10*scale, y: y + 37*scale,
      class: 'callout-value', 'font-size': 15*scale
    });
    value.textContent = reading;
    tag.append(' ', value);
    if (rect.annotation) {
      const note = element('text', {
        x: x + 10*scale, y: y + 54*scale,
        class: 'callout-note', 'font-size': 10.5*scale
      });
      note.textContent = rect.annotation;
      tag.append(' ', note);
    }
    tag.addEventListener('click', () => selectPoint(p.id));
    tag.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); selectPoint(p.id);
        place.focus();
      }
    });
    group.append(tag);
  }
  svg.append(group);
}
function updateHighlights(visible) {
  const panel = document.getElementById('highlights');
  panel.replaceChildren();
  const ordered = visible.filter(p => Number.isFinite(p[metric.value]))
    .sort((a,b) => a[metric.value] - b[metric.value]);
  if (!ordered.length) {
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    message.textContent = 'No climate measurements are available for these locations and this measure.';
    panel.append(message);
    return;
  }
  for (const [label, point] of [['Lowest', ordered[0]], ['Highest', ordered[ordered.length-1]]]) {
    const card = document.createElement('div');
    const caption = document.createElement('span');
    caption.textContent = label + ' · ' + FIELDS[metric.value];
    const name = document.createElement('strong');
    name.textContent = point.name + ' (' + point.state + ')';
    const value = document.createElement('b');
    value.textContent = labels.format(point[metric.value], metric.value);
    card.append(caption, name, value);
    panel.append(card);
  }
}
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function updateMonthlyHeat() {
  const chart = document.getElementById('monthly-heat-chart');
  const status = document.getElementById('monthly-heat-status');
  const valuesPanel = document.getElementById('monthly-heat-values');
  const tableDisclosure = valuesPanel.closest('details');
  chart.replaceChildren();
  valuesPanel.replaceChildren();
  const point = points.find(p => p.id === selected);
  const months = point && point.monthly_average_max_c;
  const hasHeatData = points.some(p => Array.isArray(p.monthly_average_max_c));
  if (!Array.isArray(months) || months.length !== 12 ||
      months.some(value => !Number.isFinite(value))) {
    tableDisclosure.hidden = true;
    chart.setAttribute('hidden', '');
    status.textContent = !hasHeatData
      ? 'The saved climate data is out of date. Run python3 run.py to rebuild it.'
      : (point
        ? 'Monthly maximum temperatures are not available for this location.'
        : 'Choose a location above to see its monthly temperatures.');
    return;
  }
  tableDisclosure.hidden = false;
  chart.removeAttribute('hidden');
  status.textContent = point.name + ': average daytime maximum for each month (°C).';

  // Leave room for month names and the temperature scale.
  const left = 55, right = 685, top = 30, bottom = 200;
  const low = Math.floor(Math.min(...months) / 5) * 5 - 5;
  const high = Math.ceil(Math.max(...months) / 5) * 5 + 5;
  const height = high - low;
  const coordinates = months.map((temperature, i) => ({
    x: left + i * (right - left) / 11,
    y: bottom - (temperature - low) * (bottom - top) / height
  }));
  for (let i = 0; i <= 4; i++) {
    const temperature = low + i * height / 4;
    const y = bottom - i * (bottom - top) / 4;
    chart.append(element('line', {x1:left, x2:right, y1:y, y2:y,
      stroke:'#6b8594', 'stroke-opacity':'0.4'}));
    const number = element('text', {x:45, y:y+4, 'text-anchor':'end',
      fill:'#d2e1ed', 'font-size':12});
    number.textContent = temperature.toFixed(0) + '°';
    chart.append(number);
  }
  const line = element('polyline', {
    points:coordinates.map(p => p.x.toFixed(1)+','+p.y.toFixed(1)).join(' '),
    fill:'none',stroke:'#ff956f','stroke-width':3,'stroke-linejoin':'round'
  });
  chart.append(line);
  coordinates.forEach((p, i) => {
    const dot = element('circle', {cx:p.x,cy:p.y,r:4.5,fill:'#ff956f'});
    const title = element('title');
    title.textContent = MONTHS[i] + ': ' + months[i].toFixed(1) + ' °C';
    dot.append(title);
    chart.append(dot);
    const month = element('text', {x:p.x,y:225,'text-anchor':'middle',
      fill:'#d2e1ed','font-size':12});
    month.textContent = MONTHS[i];
    chart.append(month);
  });
  chart.setAttribute('aria-label', point.name +
    ': modelled average daily maximum temperature for January through December');

  const table = document.createElement('table');
  const caption = document.createElement('caption');
  caption.textContent = point.name + ': monthly average daily maximum (°C)';
  table.append(caption);
  const body = document.createElement('tbody');
  MONTHS.forEach((month, i) => {
    const row = document.createElement('tr');
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = month;
    const value = document.createElement('td');
    value.textContent = months[i].toFixed(1) + ' °C';
    row.append(name, value);
    body.append(row);
  });
  table.append(body);
  valuesPanel.append(table);
}

function updateDetail() {
  detail.replaceChildren();
  const point = points.find(p => p.id === selected);
  if (!point) {
    detail.textContent = 'Choose any map marker or use the location selector.';
    return;
  }
  const title = document.createElement('strong');
  title.textContent = point.name + ' · ' + point.state;
  detail.append(title);
  const period = document.createElement('p');
  period.className = 'detail-period';
  period.textContent = 'Data period: ' + (dataPeriod || 'Dates not listed');
  detail.append(period);

  const baseline = selectionStore?.getState().baseline;
  const comparison = window.UrbanHeatMetrics.compareRows(point, baseline);
  const grid = document.createElement('div');
  grid.className = 'climate-snapshot';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', 'Climate snapshot');
  const items = [
    ['annual_mean_c', 'neutral'],
    ['annual_average_max_c', 'warm'],
    ['annual_average_min_c', 'cool'],
    ['average_annual_rainfall_mm', 'rain'],
    ['average_days_at_least_35c', 'warm'],
    ['hottest_day_c', 'hot']
  ];
  for (const [key, tone] of items) {
    const card = document.createElement('div');
    card.className = 'climate-stat climate-stat--' + tone;
    card.dataset.metric = key;
    const label = document.createElement('span');
    label.className = 'climate-stat-label';
    label.textContent = FIELDS[key] + ':';
    const value = document.createElement('span');
    value.className = 'value climate-stat-value';
    value.textContent = labels.format(point[key], key);
    card.append(label, value);
    if (key === 'hottest_day_c' && Number.isFinite(point[key]) &&
        /^\d{4}-\d{2}-\d{2}$/.test(point.hottest_day_date || '')) {
      const date = document.createElement('span');
      date.className = 'climate-stat-date';
      date.textContent = '(' + point.hottest_day_date + ')';
      card.append(date);
    }
    if (baseline) {
      const row = comparison.rows.find(item => item.key === key);
      const delta = document.createElement('span');
      delta.className = 'climate-stat-delta';
      delta.textContent = row.differenceText;
      card.append(delta);
    }
    grid.append(card);
  }
  detail.append(grid);
  const note = document.createElement('p');
  note.className = 'climate-snapshot-note';
  note.textContent = baseline
    ? 'Differences vs ' + baseline.name + '. ' + comparison.notes.join(' ')
    : 'Select a comparison baseline above to see differences.';
  detail.append(note);

  const extremes = document.createElement('section');
  extremes.className = 'extreme-detail climate-extremes';
  const extremeTitle = document.createElement('h3');
  extremeTitle.textContent = 'Average of hottest days';
  extremes.append(extremeTitle);
  const heatGrid = document.createElement('div');
  heatGrid.className = 'climate-extreme-grid';
  for (const percent of [10, 25, 50]) {
    const key = 'hottest_' + percent + '_percent_mean_c';
    const row = document.createElement('div');
    row.className = 'climate-extreme-stat';
    row.dataset.metric = key;
    const label = document.createElement('span');
    label.textContent = 'Hottest ' + percent + '%';
    const value = document.createElement('span');
    value.className = 'value';
    value.textContent = labels.format(point[key], key);
    row.append(label, value);
    heatGrid.append(row);
  }
  extremes.append(heatGrid);
  detail.append(extremes);
}
function updateBands() {
  const panel = document.getElementById('heat-annotations');
  panel.replaceChildren();
  const bands = labels.bandSummaries(points, metric.value, state.value);
  for (const band of bands) {
    const card = document.createElement('div');
    card.className = 'heat-band';
    const title = document.createElement('span');
    title.textContent = band.name + ' · ' + band.count + ' places';
    const value = document.createElement('strong');
    value.textContent = labels.format(band.value, metric.value);
    card.append(title, value); panel.append(card);
  }
}
function updateStateSummary(averages) {
  const summary = document.getElementById('state-summary');
  summary.replaceChildren();
  for (const [code, average] of Object.entries(averages)) {
    if (state.value !== 'ALL' && code !== state.value) continue;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'state-summary-item';
    const reading = labels.format(average.value, metric.value);
    card.setAttribute('aria-label', code + ' ' + reading + ', explore ' + STATES[code]);
    const name = document.createElement('strong');
    name.textContent = code;
    const value = document.createElement('span');
    value.textContent = reading;
    card.append(name, ' ', value);
    card.addEventListener('click', event => {
      focusState(code);
      if (event.detail === 0) state.focus();
    });
    summary.append(card);
  }
}
function renderMobileStateTags(visible) {
  const section = document.getElementById('state-locations');
  const list = document.getElementById('state-location-list');
  section.hidden = state.value === 'ALL';
  list.replaceChildren();
  if (state.value === 'ALL') return;
  document.getElementById('state-locations-title').textContent =
    STATES[state.value] + ' · ' + visible.length + ' locations';
  for (const p of [...visible].sort((a,b) => a.name.localeCompare(b.name))) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'state-location-tag' + (p.id === selected ? ' active' : '');
    button.setAttribute('data-location-id', p.id);
    button.setAttribute('aria-pressed', p.id === selected ? 'true' : 'false');
    const name = document.createElement('span');
    name.textContent = p.name;
    const value = document.createElement('strong');
    value.textContent = labels.format(p[metric.value], metric.value);
    button.append(name, value);
    button.addEventListener('click', event => {
      selectPoint(p.id);
      if (event.detail === 0) place.focus();
    });
    list.append(button);
  }
}

function draw() {
  if (!points.length) return;
  const corners = stateBoundaryCorners(state.value);
  const clustered = labels.hasClusteredCoverage(points, state.value, corners);
  focusButton.hidden = !clustered;
  focusButton.textContent = focusLocations ? 'Show full state' : 'Focus sampled locations';
  coverageNote.hidden = !clustered;
  coverageNote.textContent = clustered
    ? 'These 14 sampled locations are clustered in one part of ' + STATES[state.value] +
      '. They do not represent the full geographic range of the state.'
    : '';
  const view = labels.stateViewBox(points, state.value, corners, focusLocations);
  svg.setAttribute('viewBox', [view.x, view.y, view.width, view.height].join(' '));
  svg.replaceChildren();
  const visible = points.filter(p => state.value === 'ALL' || p.state === state.value);
  const values = points.map(p => p[metric.value]).filter(Number.isFinite);
  const low = Math.min(...values), high = Math.max(...values);
  const averages = stateAverages();
  drawBoundaries(averages, low, high, view);
  drawMarkers(visible, low, high, view);
  drawCallouts(visible, view);
  renderMobileStateTags(visible);
  updateHighlights(visible);
  updateBands();
  updateStateSummary(averages);
  updateDetail();
  updateMonthlyHeat();
  const words = LEGEND_WORDS[metric.value] || ['Cooler', 'Warmer'];
  document.getElementById('low').textContent = words[0] + ': ' + labels.format(low, metric.value);
  document.getElementById('high').textContent = words[1] + ': ' + labels.format(high, metric.value);
  document.getElementById('status').textContent = state.value === 'ALL' ?
    visible.length + ' locations' : visible.length + ' locations · all labels shown';
  heading.textContent = state.value === 'ALL' ? 'Australia · National Overview' : STATES[state.value] + ' · State view';
  back.hidden = state.value === 'ALL';
  svg.setAttribute('aria-label', (state.value === 'ALL' ? 'Australia' : STATES[state.value]) +
    ' interactive climate map, ' + visible.length + ' locations');
}
function showSource(data) {
  // The page should describe the file we actually loaded.
  const start = /^\d{4}-\d{2}-\d{2}$/.test(data.start_date || '') ? data.start_date : null;
  const end = /^\d{4}-\d{2}-\d{2}$/.test(data.end_date || '') ? data.end_date : null;
  const dates = start && end && start <= end ? start + ' to ' + end : 'Dates not listed';
  dataPeriod = dates;
  const model = typeof data.model === 'string' && data.model.trim() ? data.model.toUpperCase() : 'Model not listed';
  const source = typeof data.source === 'string' && data.source.trim() ? data.source : 'Source not listed';
  const info = source + ' · ' + model + ' · ' + dates;
  document.getElementById('dataset-info').textContent = info;
  document.getElementById('source-period').textContent = info;
}

async function load() {
  try {
    const data = await window.UrbanHeatData.read('map');
    if (!Array.isArray(data.locations) || !data.locations.length) throw new Error('National data missing');
    showSource(data);
    points = data.locations;
    const outdated = !points.some(p => Array.isArray(p.monthly_average_max_c));
    const warning = document.getElementById('heat-data-warning');
    warning.hidden = !outdated;
    warning.textContent = outdated
      ? 'The saved climate data is out of date. Stop the server and run python3 run.py to rebuild it.'
      : '';
    for (const code of Object.keys(STATES)) {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = STATES[code];
      state.append(option);
    }
    const locations = [...points].sort((a,b) => a.name.localeCompare(b.name));
    for (const p of locations) {
      const option = document.createElement('option');
      option.value = p.id;
      option.textContent = p.name + ' (' + p.state + ')';
      place.append(option);
    }
    selectionStore = window.UrbanHeatDashboard.init(locations, metric.value);
    let previous = selectionStore.getState();
    selectionStore.subscribe(current => {
      const mapChanged = current.stateCode !== previous.stateCode ||
        current.cityId !== previous.cityId || current.metric !== previous.metric;
      if (current.stateCode !== previous.stateCode) focusLocations = false;
      const baselineChanged = current.baselineId !== previous.baselineId;
      previous = current;
      if (!mapChanged) {
        if (baselineChanged) updateDetail();
        return;
      }
      selected = current.cityId;
      state.value = current.stateCode;
      metric.value = current.metric;
      place.value = selected;
      if (selected) document.getElementById('location-card').open = true;
      draw();
    });
    try {
      const geo = await fetch('/static/australia_states.geojson', {cache:'no-store'});
      if (geo.ok) {
        const json = await geo.json();
        if (json.type === 'FeatureCollection' && Array.isArray(json.features)) boundaries = json.features;
      }
    } catch (_error) {
      // The state selector still works if outlines are unavailable.
    }
    draw();
    if (!boundaries.length) {
      document.getElementById('status').textContent += ' · boundary download needed';
    }
  } catch (error) {
    let message = error.message;
    if (error.status === 404) message = 'Climate data has not been added yet.';
    else if (error.status) message = 'Climate data is temporarily unavailable. Please try again later.';
    else if (error instanceof TypeError) message = 'Could not connect to climate data. Check your connection and try again.';
    document.getElementById('status').textContent = message;
  }
}
state.addEventListener('change', () => focusState(state.value));
metric.addEventListener('change', () => selectionStore?.selectMetric(metric.value));
place.addEventListener('change', () => selectionStore?.selectCity(place.value));
back.addEventListener('click', () => {focusState('ALL'); state.focus();});
focusButton.addEventListener('click', () => {focusLocations = !focusLocations; draw(); focusButton.focus();});
load();
