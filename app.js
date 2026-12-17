(() => {
  const FIRST_GUEST_RATE = 25;
  const ADDITIONAL_GUEST_RATE = 10;
  const MAX_GUESTS = 30;
  const STORAGE_KEY = 'torodel-usage-v1';

  const $ = (id) => document.getElementById(id);
  const arrivalEl = $('arrival');
  const departureEl = $('departure');
  const guestsEl = $('guests');
  const minusBtn = $('guests-minus');
  const plusBtn = $('guests-plus');
  const errorEl = $('error');
  const nightsCard = $('nights-card');
  const nightsList = $('nights');
  const totalEl = $('total');
  const summaryEl = $('summary');

  const state = load() || { arrival: '', departure: '', guests: 1, overrides: {} };

  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }

  // Parse "YYYY-MM-DD" as a local date (avoids UTC off-by-one).
  function parseDate(s) {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function toKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function nightlyFee(guests) {
    return guests <= 0 ? 0 : FIRST_GUEST_RATE + ADDITIONAL_GUEST_RATE * (guests - 1);
  }

  function getNights() {
    const start = parseDate(state.arrival);
    const end = parseDate(state.departure);
    if (!start || !end || end <= start) return [];
    const nights = [];
    for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) {
      nights.push(toKey(d));
    }
    return nights;
  }

  const money = (n) => '$' + n.toLocaleString('en-US');
  const dateLabel = (key) =>
    parseDate(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  function guestsFor(key) {
    return key in state.overrides ? state.overrides[key] : state.guests;
  }

  function render() {
    arrivalEl.value = state.arrival;
    departureEl.value = state.departure;
    guestsEl.textContent = state.guests;
    minusBtn.disabled = state.guests <= 1;
    plusBtn.disabled = state.guests >= MAX_GUESTS;
    if (state.arrival) departureEl.min = state.arrival;

    const bothSet = state.arrival && state.departure;
    const invalid = bothSet && parseDate(state.departure) <= parseDate(state.arrival);
    errorEl.hidden = !invalid;
    if (invalid) errorEl.textContent = 'Departure needs to be after arrival, groovy traveler.';

    const nights = getNights();
    nightsCard.hidden = nights.length === 0;
    nightsList.innerHTML = '';

    let total = 0;
    let guestNights = 0;
    for (const key of nights) {
      const g = guestsFor(key);
      const fee = nightlyFee(g);
      total += fee;
      guestNights += g;
      nightsList.appendChild(nightRow(key, g, fee));
    }

    totalEl.textContent = money(total);
    if (nights.length) {
      summaryEl.innerHTML =
        `${nights.length} night${nights.length === 1 ? '' : 's'}<br>` +
        `${guestNights} guest-night${guestNights === 1 ? '' : 's'}`;
    } else {
      summaryEl.textContent = 'Pick your dates';
    }
  }

  function nightRow(key, guests, fee) {
    const li = document.createElement('li');
    const changed = key in state.overrides;
    li.className = 'night' + (changed ? ' changed' : '') + (guests === 0 ? ' away' : '');

    const date = document.createElement('span');
    date.className = 'date';
    date.textContent = dateLabel(key);

    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    const minus = document.createElement('button');
    minus.type = 'button';
    minus.textContent = '−';
    minus.setAttribute('aria-label', `Fewer guests on ${dateLabel(key)}`);
    minus.disabled = guests <= 0;
    minus.onclick = () => setNight(key, guests - 1);
    const out = document.createElement('output');
    out.textContent = guests;
    const plus = document.createElement('button');
    plus.type = 'button';
    plus.textContent = '+';
    plus.setAttribute('aria-label', `More guests on ${dateLabel(key)}`);
    plus.disabled = guests >= MAX_GUESTS;
    plus.onclick = () => setNight(key, guests + 1);
    stepper.append(minus, out, plus);

    const feeEl = document.createElement('span');
    feeEl.className = 'fee';
    feeEl.textContent = guests === 0
      ? 'Nobody here · $0'
      : `${guests} guest${guests === 1 ? '' : 's'} · ${money(fee)}`;
    if (changed) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'reset';
      reset.textContent = 'reset';
      reset.onclick = () => { delete state.overrides[key]; update(); };
      feeEl.appendChild(reset);
    }

    li.append(date, stepper, feeEl);
    return li;
  }

  function setNight(key, n) {
    n = Math.max(0, Math.min(MAX_GUESTS, n));
    if (n === state.guests) delete state.overrides[key];
    else state.overrides[key] = n;
    update();
  }

  function pruneOverrides() {
    const valid = new Set(getNights());
    for (const k of Object.keys(state.overrides)) {
      if (!valid.has(k)) delete state.overrides[k];
    }
  }

  function update() {
    pruneOverrides();
    save();
    render();
  }

  arrivalEl.addEventListener('change', () => {
    state.arrival = arrivalEl.value;
    // Helpful default: if departure is missing or before arrival, suggest next day.
    if (state.arrival && (!state.departure || parseDate(state.departure) <= parseDate(state.arrival))) {
      const next = parseDate(state.arrival);
      next.setDate(next.getDate() + 1);
      state.departure = toKey(next);
    }
    update();
  });
  departureEl.addEventListener('change', () => { state.departure = departureEl.value; update(); });
  minusBtn.addEventListener('click', () => { state.guests = Math.max(1, state.guests - 1); update(); });
  plusBtn.addEventListener('click', () => { state.guests = Math.min(MAX_GUESTS, state.guests + 1); update(); });

  update();
})();
