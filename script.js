'use strict';


const OWM_BASE = '/api/weather';
const OM_BASE = 'https://api.open-meteo.com/v1/forecast';
const HISTORY_KEY = 'swd_v5_coords_history';
const MAX_HIST = 8;

// ── DOM ─────────────────────────────────────────
const $ = id => document.getElementById(id);
const dom = {
    loader: $('loader'), cityBgImg: $('cityBgImg'),
    heroInfo: $('heroInfo'), bottomPanel: $('bottomPanel'),
    cityInput: $('cityInput'), geoBtn: $('geoBtn'),
    historyChips: $('historyChips'), sugBox: $('suggestionsBox'),
    errorBar: $('errorBar'), errorText: $('errorText'),
    changeCityBtn: $('changeCityBtn'), addCityBtn: $('addCityBtn'),
    toast: $('toast'), tempBig: $('tempBig'),
    condIcon: $('condIcon'), condText: $('condText'),
    cityTitle: $('cityTitle'), citySub: $('citySub'),
    clockBig: $('clockBig'), dateStr: $('dateStr'),
    stHumidity: $('stHumidity'), stPressure: $('stPressure'),
    stVisibility: $('stVisibility'), stWind: $('stWind'),
    stUV: $('stUV'), stDew: $('stDew'),
    pMorning: $('pMorning'), pAfternoon: $('pAfternoon'), pEvening: $('pEvening'),
    sunRise: $('sunRise'), sunSet: $('sunSet'),
    hourlyRow: $('hourlyRow'), dailyList: $('dailyList'),
};

let state = {
    unit: 'C', timezone: 'local', loading: false,
    lastData: null, currentCity: '', isFromGeo: false,
};
let sugIndex = -1;
let suggestionVersion = 0;
let searchVersion = 0;

// ════════════════════════════════════════════════
function init() {
    bindEvents(); bindSuggestions(); renderHistory(); startClock(); hideLoader(); bindWelcome();
    const hist = getHistory();
    if (hist.length) restoreCity(hist[0]);
}

// ════════════════════════════════════════════════
// EVENTOS
// ════════════════════════════════════════════════
function bindEvents() {
    dom.cityInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const items = dom.sugBox.querySelectorAll('.suggestion-item');
            if (sugIndex >= 0 && items[sugIndex]) {
                const el = items[sugIndex];
                searchByCoords(+el.dataset.lat, +el.dataset.lon, el.dataset.name, el.dataset.city, el.dataset.state || '', el.dataset.country || '');
                hideSuggestions(); dom.cityInput.value = '';
            } else {
                triggerSearch();
            }
        } else if (e.key === 'ArrowDown') { e.preventDefault(); moveSuggestion(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); moveSuggestion(-1); }
        else if (e.key === 'Escape') { hideSuggestions(); dom.cityInput.blur(); }
    });
    $('searchBtn').addEventListener('click', triggerSearch);
    dom.geoBtn.addEventListener('click', geoSearch);
    dom.changeCityBtn.addEventListener('click', () => { dom.cityInput.focus(); dom.cityInput.select(); });
    dom.addCityBtn.addEventListener('click', saveCurrentCity);
    $('btnC').addEventListener('click', () => setUnit('C'));
    $('btnF').addEventListener('click', () => setUnit('F'));
    document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        $(`pane-${btn.dataset.tab}`).classList.add('active');
    }));
    document.querySelectorAll('.tz-btn').forEach(btn => btn.addEventListener('click', () => {
        document.querySelectorAll('.tz-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.timezone = btn.dataset.tz || 'local';
        updateClock();
    }));
    document.addEventListener('click', e => {
        if (!e.target.closest('.search-wrap')) hideSuggestions();
    });
}

// ════════════════════════════════════════════════
// SUGERENCIAS NOMINATIM
// ════════════════════════════════════════════════
const placeCache = new Map();
const pendingPlaces = new Map();
async function lookupPlaces(q) {
    const key=q.trim().toLowerCase();
    if(placeCache.has(key)) return placeCache.get(key);
    if(pendingPlaces.has(key)) return pendingPlaces.get(key);
    const pending = (async () => {
        const r = await fetch('/api/places?q='+encodeURIComponent(q), {signal:AbortSignal.timeout(12000)});
        if (!r.ok) throw Error('Buscador no disponible');
        const places=(await r.json()).places || [];
        if(places.length) placeCache.set(key,places);
        return places;
    })();
    pendingPlaces.set(key,pending);
    try { return await pending; } finally { pendingPlaces.delete(key); }
}
function bindWelcome() {
    const dialog = $('welcomeDialog');
    const close = () => dialog.close();
    $('helpBtn').addEventListener('click', () => { hideSuggestions(); if (!dialog.open) dialog.showModal(); });
    $('closeWelcome').addEventListener('click', close);
    $('startWelcome').addEventListener('click', close);
    dialog.addEventListener('close', () => { try { localStorage.setItem('swd_welcome_seen','1'); } catch {} dom.cityInput.focus(); });
    let seen = false; try { seen = localStorage.getItem('swd_welcome_seen') === '1'; } catch {}
    if (!seen) dialog.showModal();
}
function bindSuggestions() {
    let timer;
    dom.cityInput.addEventListener('input', () => {
        clearTimeout(timer); hideSuggestions();
        const q = dom.cityInput.value.trim(), version = suggestionVersion;
        if (q.length < 2) return;
        dom.sugBox.innerHTML = '<div class="suggestion-status">Buscando localidades…</div>';
        dom.sugBox.classList.add('show');
        timer = setTimeout(async () => {
            if (version !== suggestionVersion) return;
            try {
                const places = await lookupPlaces(q);
                if (version !== suggestionVersion || dom.cityInput.value.trim() !== q) return;
                if (places.length) renderNominatimSuggestions(places);
                else dom.sugBox.innerHTML = '<div class="suggestion-status">No se encontraron localidades.</div>';
            } catch {
                if (version === suggestionVersion) dom.sugBox.innerHTML = '<div class="suggestion-status">Buscador no disponible. Intenta nuevamente.</div>';
            }
        }, 250);
    });
}

function renderNominatimSuggestions(places) {
    if (!places?.length) { hideSuggestions(); return; }
    sugIndex = -1;
    dom.sugBox.innerHTML = places.map((p) => {
        const a = p.address;
        const shortName = p.name;
        const parentCity = a.city || shortName;
        const context = [
            parentCity !== shortName ? parentCity : '',
            a.state,
            a.country_code?.toUpperCase(), p.type
        ].filter(Boolean).join(', ');
        const typeIcon = (p.type === 'administrative' || p.type === 'city')
            ? `<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>`
            : `<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>`;
        return `<div class="suggestion-item"
        data-lat="${p.lat}" data-lon="${p.lon}"
        data-name="${safe(shortName)}" data-city="${safe(parentCity || shortName)}"
        data-state="${safe(a.state || '')}" data-country="${safe(a.country_code || '')}">
      <svg class="sug-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${typeIcon}</svg>
      <span class="sug-name">${safe(shortName)}</span>
      <span class="sug-meta">${safe(context)}</span>
    </div>`;
    }).join('');

    dom.sugBox.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', e => {
            e.preventDefault();
            searchByCoords(+item.dataset.lat, +item.dataset.lon, item.dataset.name, item.dataset.city, item.dataset.state || '', item.dataset.country || '');
            hideSuggestions(); dom.cityInput.value = '';
        });
    });
    dom.sugBox.classList.add('show');
}

function safe(s) { return String(s ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function moveSuggestion(dir) {
    const items = dom.sugBox.querySelectorAll('.suggestion-item');
    if (!items.length) return;
    sugIndex = Math.max(-1, Math.min(items.length - 1, sugIndex + dir));
    items.forEach((el, i) => el.classList.toggle('active', i === sugIndex));
}
function hideSuggestions() { suggestionVersion++; dom.sugBox.classList.remove('show'); dom.sugBox.innerHTML = ''; sugIndex = -1; }

// ════════════════════════════════════════════════
// BÚSQUEDA
// ════════════════════════════════════════════════
function triggerSearch() {
    const city = dom.cityInput.value.trim();
    if (!city) { shakeBar(); return; }
    hideSuggestions(); searchCity(city);
}

let searchingText = false;
async function searchCity(city) {
    if(state.loading || searchingText)return;
    searchingText=true;
    const version=++searchVersion;
    try { const places=await lookupPlaces(city);
        if(version!==searchVersion)return;
        if(!places.length){showError('Ciudad no encontrada');return;}
        const p=places[0];
        hideSuggestions(); dom.cityInput.value="";
        await searchByCoords(p.lat,p.lon,p.name,p.address.city,p.address.state,p.address.country_code);
    } catch {showError('No se pudo consultar el buscador');}
    finally { searchingText=false; }
}
function restoreCity(c){ if(c && Number.isFinite(c.lat) && Number.isFinite(c.lon)) searchByCoords(c.lat,c.lon,c.name,c.city,c.region,c.country); }

async function searchByCoords(lat, lon, displayName, cityName, stateName = '', country = '') {
    if (state.loading) return;
    hideError(); showLoader();
    try {
        const [current, omData] = await Promise.all([
            owmFetch(`${OWM_BASE}?lat=${lat}&lon=${lon}&units=metric&lang=es`),
            fetchOpenMeteo(lat, lon),
        ]);
        current.coord = {lat, lon};
        if(country && current.sys.country && country.toUpperCase()!==current.sys.country.toUpperCase()) throw Error("País inconsistente");
        const resolvedCity = cityName || current.name;
        state.lastData = { current, omData, displayName, cityName: resolvedCity, stateName };
        state.currentCity = displayName; state.isFromGeo = false;
        render(current, omData, displayName, resolvedCity, stateName);
    } catch (err) { handleError(err); }
    finally { hideLoader(); }
}

async function geoSearch() {
    if (state.loading) return;
    if (!navigator.geolocation) { showError('Geolocalización no disponible'); return; }
    showLoader(); hideError();
    navigator.geolocation.getCurrentPosition(async pos => {
        const { latitude: lat, longitude: lon } = pos.coords;
        try {
            const [current, omData] = await Promise.all([
                owmFetch(`${OWM_BASE}?lat=${lat}&lon=${lon}&units=metric&lang=es`),
                fetchOpenMeteo(lat, lon),
            ]);
            current.coord = {lat, lon};
            const context = await reverseContext(lat, lon);
            const cityName = context.city || current.name;
            const stateName = context.state || '';
            state.lastData = { current, omData, displayName: context.place || cityName, cityName, stateName };
            state.currentCity = context.place || cityName; state.isFromGeo = true;
            render(current, omData, context.place || cityName, cityName, stateName);
        } catch (err) { handleError(err); }
        finally { hideLoader(); }
    }, () => { hideLoader(); showError('No se pudo obtener la ubicación'); }, {timeout: 12000});
}

async function reverseContext(lat, lon) {
    try {
        const url = new URL('https://nominatim.openstreetmap.org/reverse');
        url.search = new URLSearchParams({lat, lon, format: 'jsonv2', addressdetails: '1', 'accept-language': 'es'});
        const res = await fetch(url, {signal: AbortSignal.timeout(2500)});
        if (!res.ok) return {};
        const a = (await res.json()).address || {};
        return {place:a.neighbourhood || a.suburb || a.village || a.town || a.city, city: a.city || a.town || a.village || a.municipality, state: a.state};
    } catch { return {}; }
}

async function owmFetch(url) {
    const res = await fetch(url,{signal:AbortSignal.timeout(10000)});
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw { status: res.status, msg: d.message || 'Error' }; }
    return res.json();
}

// ════════════════════════════════════════════════
// OPEN-METEO
// ════════════════════════════════════════════════
async function fetchOpenMeteo(lat, lon) {
    const url = `${OM_BASE}?latitude=${lat}&longitude=${lon}` +
        `&hourly=temperature_2m,weathercode,relative_humidity_2m,uv_index,dew_point_2m,is_day` +
        `&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max` +
        `&timezone=auto&forecast_days=7`;
    const res = await fetch(url,{signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw { status: res.status, msg: 'Open-Meteo error' };
    return res.json();
}

function wmoInfo(code, isNight = false) {
    const n = isNight ? 'n' : 'd';
    if (code === 0) return { icon: `01${n}`, desc: 'Cielo despejado' };
    if (code <= 2) return { icon: `02${n}`, desc: 'Parcialmente nublado' };
    if (code === 3) return { icon: `04${n}`, desc: 'Nublado' };
    if (code <= 48) return { icon: `50${n}`, desc: 'Niebla' };
    if (code <= 55) return { icon: `09${n}`, desc: 'Llovizna' };
    if (code <= 65) return { icon: `10${n}`, desc: 'Lluvia' };
    if (code <= 75) return { icon: `13${n}`, desc: 'Nieve' };
    if (code <= 82) return { icon: `09${n}`, desc: 'Lluvia intensa' };
    if (code <= 86) return { icon: `13${n}`, desc: 'Nevada' };
    if (code <= 99) return { icon: `11${n}`, desc: 'Tormenta' };
    return { icon: `03${n}`, desc: 'Nublado' };
}

// ════════════════════════════════════════════════
// RENDER
// ════════════════════════════════════════════════
function render(current, omData, displayName, cityName, stateName = '', refreshBackground = true) {
    const isNight = current.weather[0].icon.endsWith('n');

    // Pasa nombre del barrio, ciudad padre y estado/región para fallback de imagen
    if (refreshBackground) setWeatherBackground(current.weather[0].id, current.weather[0].icon);

    dom.tempBig.textContent = toUnit(current.main.temp);
    dom.condIcon.src = `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`;
    dom.condIcon.alt = current.weather[0].description;
    dom.condText.textContent = capitalize(current.weather[0].description);
    dom.cityTitle.textContent = displayName || current.name;
    dom.citySub.textContent = current.sys.country;

    dom.stHumidity.textContent = `${current.main.humidity}%`;
    dom.stPressure.textContent = `${current.main.pressure} mb`;
    dom.stVisibility.textContent = current.visibility >= 10000
        ? '10 km o más' : `${(current.visibility / 1000).toFixed(1)} km`;
    dom.stWind.textContent = `${Math.round(current.wind.speed * 3.6)} km/h`;
    const idx = omData.hourly.time.findIndex(t => t === cityHour(omData));
    const uv = omData.hourly.uv_index?.[idx];
    const dew = omData.hourly.dew_point_2m?.[idx];
    dom.stUV.textContent = Number.isFinite(uv) ? uv.toFixed(1) : 'No disponible';
    dom.stDew.textContent = Number.isFinite(dew) ? `${toUnit(dew)}°${state.unit}` : 'No disponible';

    dom.sunRise.textContent = utcTime(current.sys.sunrise, current.timezone);
    dom.sunSet.textContent = utcTime(current.sys.sunset, current.timezone);

    renderPeriods(omData);
    renderHourly(omData);
    renderDaily(omData);

    dom.addCityBtn.innerHTML = state.isFromGeo
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>Guardar ubicación'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M12 5v14M5 12h14"/></svg>Guardar ciudad';

    dom.heroInfo.classList.add('visible');
    dom.bottomPanel.classList.add('visible');
}

// ════════════════════════════════════════════════
// PERIODOS DEL DÍA
// ════════════════════════════════════════════════
function cityHour(omData) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: omData.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:00`;
}
function renderPeriods(omData) {
    const todayStr = cityHour(omData).slice(0, 10);
    const manana = [], tarde = [], noche = [];
    omData.hourly.time.forEach((t, i) => {
        if (t.slice(0, 10) !== todayStr) return;
        const h = Number(t.slice(11, 13)), v = omData.hourly.temperature_2m[i];
        if (!Number.isFinite(v)) return;
        if (h >= 5 && h < 12) manana.push(v);
        if (h >= 12 && h < 18) tarde.push(v);
        if (h >= 18 && h < 24) noche.push(v);
    });
    const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
    const su = state.unit === 'C' ? 'c' : 'f';
    const fmt = v => v !== null ? `${toUnit(v)}°<sub>${su}</sub>` : `--°<sub>${su}</sub>`;
    dom.pMorning.innerHTML = fmt(avg(manana));
    dom.pAfternoon.innerHTML = fmt(avg(tarde));
    dom.pEvening.innerHTML = fmt(avg(noche));
}

// ════════════════════════════════════════════════
// POR HORA
// ════════════════════════════════════════════════
function renderHourly(omData) {
    const localHour = cityHour(omData);
    const nH = Number(localHour.slice(11, 13)) + 1;
    const pad = n => n.toString().padStart(2, '0');
    const td = localHour.slice(0, 10);
    const tom = new Date(td + "T00:00:00Z"); tom.setUTCDate(tom.getUTCDate() + 1);
    const tm = tom.toISOString().slice(0, 10);
    const items = [];
    omData.hourly.time.forEach((iso, i) => {
        const dp = iso.slice(0, 10), hp = parseInt(iso.slice(11, 13), 10);
        if (!(dp === td && hp >= nH) && !(dp === tm && hp === 0)) return;
        const info = wmoInfo(omData.hourly.weathercode[i], omData.hourly.is_day ? omData.hourly.is_day[i] === 0 : hp < 6 || hp >= 20);
        items.push({ time: `${pad(hp)}:00`, temp: omData.hourly.temperature_2m[i], icon: info.icon, desc: info.desc });
    });
    if (!items.length) { dom.hourlyRow.innerHTML = '<p class="no-data">Sin más horas hoy</p>'; return; }
    dom.hourlyRow.innerHTML = items.map(it =>
        `<div class="hourly-card">
      <span class="hc-time">${it.time}</span>
      <img class="hc-icon" src="https://openweathermap.org/img/wn/${it.icon}.png" alt="${it.desc}"/>
      <span class="hc-temp">${toUnit(it.temp)}°</span>
      <span class="hc-desc">${it.desc}</span>
    </div>`
    ).join('');
}

// ════════════════════════════════════════════════
// 7 DÍAS
// ════════════════════════════════════════════════
function renderDaily(omData) {
    const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    dom.dailyList.innerHTML = omData.daily.time.map((ds, i) => {
        const d = new Date(ds + 'T12:00:00'), info = wmoInfo(omData.daily.weathercode[i], false);
        const max = Math.round(omData.daily.temperature_2m_max[i]);
        const min = Math.round(omData.daily.temperature_2m_min[i]);
        const label = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : DIAS[d.getDay()];
        return `<div class="daily-row">
      <span class="dr-day">${label}</span>
      <img class="dr-icon" src="https://openweathermap.org/img/wn/${info.icon}.png" alt="${info.desc}"/>
      <span class="dr-desc">${info.desc}</span>
      <div class="dr-temps">
        <span class="dr-max">${toUnit(max)}°</span>
        <span class="dr-sep">/</span>
        <span class="dr-min">${toUnit(min)}°</span>
      </div>
    </div>`;
    }).join('');
}

// ════════════════════════════════════════════════
//  FONDO 
//
// Estrategia sin parpadeo:
//  1. Caché → instantáneo (si existe)
//  2. Gradiente de color → visible AL INSTANTE (sin SVG oscuro)
//  3. Pexels: barrio → ciudad → estado/región
//  4. Fallback temático de clima
//  5. Si todo falla → gradiente queda como fondo definitivo 
// ════════════════════════════════════════════════

function setWeatherBackground(id, icon) {
    const night = icon.endsWith('n');
    const theme = id < 300 ? 'thunder' : id < 600 ? 'rain' : id < 700 ? 'snow' : id < 800 ? 'fog' : id === 800 ? 'clear' : 'clouds';
    dom.cityBgImg.dataset.weather = theme;
    dom.cityBgImg.dataset.heavy = String([502,503,504,522,531,202,232].includes(id));
    dom.cityBgImg.dataset.night = String(night);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && dom.cityBgImg.animate) {
        dom.cityBgImg.getAnimations().forEach(a => { if (a.effect?.target === dom.cityBgImg) a.cancel(); });
        dom.cityBgImg.animate([{opacity: 0.65}, {opacity: 1}], {duration: 650, easing: 'ease-out'});
    }
}

// RELOJ
// ════════════════════════════════════════════════
function startClock() { updateClock(); setInterval(updateClock, 1000); }
function updateClock() {
    let now;
    if (state.timezone === 'local') { now = new Date(); }
    else {
        try { now = new Date(new Date().toLocaleString('en-US', { timeZone: state.timezone })); }
        catch { now = new Date(); }
    }
    dom.clockBig.textContent = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    dom.dateStr.textContent = `${DIAS[now.getDay()]}, ${now.getDate()} ${MESES[now.getMonth()]} ${now.getFullYear()}`;
}

// ════════════════════════════════════════════════
// UNIDADES / HISTORIAL / TOAST / UTILS
// ════════════════════════════════════════════════
function setUnit(unit) {
    state.unit = unit;
    $('btnC').classList.toggle('active', unit === 'C');
    $('btnF').classList.toggle('active', unit === 'F');
    if (state.lastData) {
        const { current, omData, displayName, cityName, stateName = '' } = state.lastData;
        render(current, omData, displayName, cityName, stateName, false);
    }
}
function toUnit(c) { return state.unit === 'F' ? Math.round(c * 9 / 5 + 32) : Math.round(c); }

function getHistory() { try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; } catch { return []; } }
function saveHistory(h) { localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); }

function autoSaveCity(name) {
    const cap = capitalize(name);
    let h = getHistory().filter(c => c.name.toLowerCase() !== name.toLowerCase());
    const d=state.lastData; if(!d?.current?.coord)return;
    h.unshift({name:cap,lat:d.current.coord.lat,lon:d.current.coord.lon,city:d.cityName,region:d.stateName,country:d.current.sys.country});
    if (h.length > MAX_HIST) h = h.slice(0, MAX_HIST);
    saveHistory(h); renderHistory();
}
function saveCurrentCity() {
    if (!state.currentCity) return;
    autoSaveCity(state.currentCity);
    showToast(state.isFromGeo
        ? ` Ubicación "${capitalize(state.currentCity)}" guardada`
        : ` "${capitalize(state.currentCity)}" guardada`);
}
function removeCity(name) {
    saveHistory(getHistory().filter(c => c.name.toLowerCase() !== name.toLowerCase()));
    renderHistory();
}
function renderHistory() {
    const hist = getHistory();
    if (!hist.length) { dom.historyChips.innerHTML = ''; return; }
    dom.historyChips.innerHTML = hist.map(c =>
        `<span class="h-chip-wrap">
      <button class="h-chip" data-city="${safe(c.name)}">${safe(c.name)}</button>
      <button class="h-chip-del" data-city="${safe(c.name)}" title="Eliminar">×</button>
    </span>`
    ).join('');
    dom.historyChips.querySelectorAll('.h-chip').forEach(b =>
        b.addEventListener('click', () => restoreCity(hist.find(c=>c.name===b.dataset.city))));
    dom.historyChips.querySelectorAll('.h-chip-del').forEach(b =>
        b.addEventListener('click', e => { e.stopPropagation(); removeCity(b.dataset.city); }));
}

function showToast(msg) {
    dom.toast.textContent = msg; dom.toast.classList.add('show');
    setTimeout(() => dom.toast.classList.remove('show'), 2500);
}
function handleError(err) {
    if (err.status === 401) showError('API Key inválida');
    else if (err.status === 503) showError('Servicio sin configurar. Revisa las variables de Vercel');
    else if (err.status === 404) showError('Ciudad no encontrada');
    else if (err.status === 429) showError('Demasiadas peticiones, espera un momento');
    else showError('Error de conexión');
}
function showError(msg) { dom.errorText.textContent = msg; dom.errorBar.classList.add('show'); setTimeout(() => dom.errorBar.classList.remove('show'), 4500); }
function hideError() { dom.errorBar.classList.remove('show'); }
function showLoader() { state.loading = true; dom.loader.classList.remove('hidden'); }
function hideLoader() { state.loading = false; dom.loader.classList.add('hidden'); }
function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function utcTime(ts, offset) {
    const d = new Date((ts + offset) * 1000);
    return `${d.getUTCHours().toString().padStart(2, '0')}:${d.getUTCMinutes().toString().padStart(2, '0')}`;
}
function shakeBar() {
    document.querySelector('.search-bar').animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' },
        { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }],
        { duration: 350, easing: 'ease-out' }
    );
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// ── START ────────────────────────────────────────
init();