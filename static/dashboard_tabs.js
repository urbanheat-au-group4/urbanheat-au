// Switch between dashboard views and retain the selected locations.
(function () {
  'use strict';
  var TABS = window.UrbanHeatState.TABS;
  var buttons = document.querySelectorAll('[data-tab-button]');
  var baseline = document.getElementById('baseline');
  var swap = document.getElementById('swap-locations');
  var monthly = document.getElementById('monthly-heat-content');
  var overviewMonthly = document.getElementById('overview-monthly');
  var historicalMonthly = document.getElementById('historical-monthly');
  var quickStatus = document.getElementById('historical-quick-status');
  var quickTable = document.getElementById('historical-quick-table');
  var currentTab = 'overview';
  var store;

  function cell(row, tag, value, scope) {
    var item = document.createElement(tag);
    if (scope) item.scope = scope;
    item.textContent = value;
    row.append(item);
  }

  function renderBaseline(selection) {
    quickTable.replaceChildren();
    if (!selection?.cityId || !selection.baselineId) {
      quickStatus.textContent = 'Choose a location and a baseline above to see their differences.';
      return;
    }
    var result = window.UrbanHeatMetrics.compareRows(selection.selected, selection.baseline);
    quickStatus.textContent = result.notes.join(' ');
    var table = document.createElement('table');
    var head = table.createTHead().insertRow();
    ['Measure', selection.selected.name, selection.baseline.name, 'Difference'].forEach(function (label) {
      cell(head, 'th', label, 'col');
    });
    var body = table.createTBody();
    for (var row of result.rows) {
      if (!['annual_mean_c', 'annual_average_max_c', 'average_annual_rainfall_mm'].includes(row.key)) continue;
      var tr = body.insertRow();
      cell(tr, 'th', row.label, 'row');
      for (var value of [row.selectedText, row.baselineText, row.differenceText]) cell(tr, 'td', value);
    }
    quickTable.append(table);
  }

  function notify(selection) {
    if (currentTab === 'historical') renderBaseline(selection);
    window.dispatchEvent(new CustomEvent('urbanheat:selection', {detail: selection}));
  }

  function show(tab) {
    if (!TABS.includes(tab)) return;
    currentTab = tab;
    var monthlySlot = tab === 'historical' ? historicalMonthly : overviewMonthly;
    if (monthly.parentNode !== monthlySlot) monthlySlot.append(monthly);
    TABS.forEach(function (name) {
      document.getElementById('panel-' + name).hidden = name !== tab;
    });
    buttons.forEach(function (button) {
      var active = button.getAttribute('data-tab-button') === tab;
      button.classList.toggle('active', active);
      if (button.getAttribute('role') === 'tab') {
        button.setAttribute('aria-selected', active ? 'true' : 'false');
        button.tabIndex = active ? 0 : -1;
      } else if (active) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    });
    document.querySelector('main').scrollTop = 0;
    if (store) store.selectTab(tab);
    else notify(null);
    try { window.sessionStorage.setItem('urbanheat.tab', tab); } catch (error) { /* storage unavailable */ }
  }

  function init(locations, metric) {
    store = window.UrbanHeatState.newStore(locations, {tab: currentTab, metric: metric});
    var savedBaseline = '';
    try { savedBaseline = window.sessionStorage.getItem('urbanheat.baseline') || ''; } catch (error) { /* storage unavailable */ }
    locations.forEach(function (point) {
      baseline.add(new Option(point.name + ' (' + point.state + ')', point.id));
    });
    baseline.disabled = false;
    baseline.addEventListener('change', function () { store.selectBaseline(baseline.value); });
    swap.addEventListener('click', function () { store.swap(); });
    store.subscribe(function (selection) {
      baseline.value = selection.baselineId;
      try { window.sessionStorage.setItem('urbanheat.baseline', selection.baselineId || ''); } catch (error) { /* storage unavailable */ }
      for (var option of baseline.options) {
        option.disabled = !!selection.cityId && option.value === selection.cityId;
      }
      swap.disabled = !selection.cityId || !selection.baselineId;
      notify(selection);
    });
    if (savedBaseline && locations.some(function (point) { return point.id === savedBaseline; })) store.selectBaseline(savedBaseline);
    return store;
  }

  window.UrbanHeatDashboard = {
    init: init,
    show: show,
    getState: function () { return store ? store.getState() : null; },
    getTab: function () { return currentTab; }
  };

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      show(button.getAttribute('data-tab-button'));
      if (window.matchMedia('(max-width: 740px)').matches) window.scrollTo(0, 0);
    });
  });

  // Arrow keys, Home and End move between the top tabs.
  var tablist = document.querySelector('.tab-bar');
  tablist.addEventListener('keydown', function (event) {
    var current = TABS.indexOf(document.activeElement.getAttribute('data-tab-button'));
    if (current < 0) return;
    var next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (current + TABS.length - 1) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    show(TABS[next]);
    document.getElementById('tab-' + TABS[next]).focus();
  });

  var saved = 'overview';
  try { saved = window.sessionStorage.getItem('urbanheat.tab') || 'overview'; } catch (error) { /* storage unavailable */ }
  show(TABS.includes(saved) ? saved : 'overview');
})();
(function () {
  // On wide screens the location card sits beside the map, so start it open.
  var card = document.getElementById('location-card');
  if (card && window.matchMedia('(min-width: 1101px)').matches) card.open = true;
})();
