import { PLANETS, MAX_FLEET, getShipPrice, buyScoutShip, addLogEntry, applyEffects, saveState } from './state.js';
import { INTRO_COPY, PLANET_SEQUENCES, SPACE_EVENT_CARDS, resolveCard, getRevisitSummary, getActiveFlagBadges } from './content.js';

const $ = (id) => document.getElementById(id);
const text = (id, value) => { const el = $(id); if (el) el.textContent = value ?? ''; };
const show = (el, yes) => { if (el) el.hidden = !yes; };
const money = (n) => `${Math.round(Number(n) || 0)} cr`;
const escapeHTML = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

export function createUI({ getState, setState, audio, engine, controls, onNewGame }) {
  let activePlanet = null;
  let currentCard = null;
  let currentEvent = null;
  let toastTimer = 0;
  const allOverlays = ['overlayIntro','overlayPlanet','overlayEvent','overlayFleet','overlayLog','overlayResult','overlayMenu'];
  const setOpen = (id, open) => { const el = $(id); if (el) { el.classList.toggle('open', open); el.setAttribute('aria-hidden', String(!open)); } };
  const save = () => saveState(getState());
  const closeAllOverlays = () => allOverlays.forEach((id) => setOpen(id, false));
  const anyOverlayOpen = () => allOverlays.some((id) => $(id)?.classList.contains('open'));
  const showToast = (message) => {
    const el = $('toast'); if (!el) return;
    el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };
  function updateHUD() {
    const s = getState(); if (!s) return;
    text('hudSector', s.sector || 'THE CHARTER REACH');
    text('hudFleetCount', `Fleet ${s.fleet?.length || 1}/${MAX_FLEET}`);
    text('hudCredits', money(s.credits)); text('hudGlory', `Glory ${s.glory ?? 0}`);
    text('hudHullNum', `${Math.ceil(s.hull ?? 0)}%`); text('hudShieldNum', `${Math.ceil(s.shield ?? 0)}%`);
    const hull = $('hudHullBar'); if (hull) hull.style.width = `${Math.max(0, Math.min(100, 100 * (s.hull || 0) / (s.maxHull || 100)))}%`;
    const shield = $('hudShieldBar'); if (shield) shield.style.width = `${Math.max(0, Math.min(100, 100 * (s.shield || 0) / (s.maxShield || 60)))}%`;
    const speed = Math.hypot(s.vx || 0, s.vy || 0); text('hudSpeed', `${Math.round(speed)} m/s`);
    const land = $('btnLand');
    const rt = engine?.getRuntime?.() || {};
    const nearRuntime = rt.nearPlanet || rt.nearestPlanet || rt.landingTarget || rt.canLand;
    const near = !!nearRuntime || PLANETS.some((p) => Math.hypot((s.x || 0) - p.x, (s.y || 0) - p.y) <= p.r + 42);
    if (land) { land.disabled = !near || anyOverlayOpen(); land.classList.toggle('dimmed', !near); }
    text('btnLandLabel', 'LAND');
    text('hudTargetInfo', rt.target?.name || rt.targetName || 'No target');
    const battle = $('battleBanner'); if (battle) battle.classList.toggle('active', !!(s.inBattle || rt.inBattle));
  }
  function cardDefinition(pid, index) {
    const seq = PLANET_SEQUENCES[pid] || [];
    return seq[index] ? resolveCard(seq[index], getState()) : null;
  }
  function fillChoices(containerId, choices, onChoose) {
    const host = $(containerId); if (!host) return;
    host.replaceChildren();
    (choices || []).forEach((choice) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'choice-button';
      b.textContent = choice.locked ? `${choice.label} — ${choice.lockReason || 'Unavailable'}` : choice.label;
      b.disabled = !!choice.locked; b.addEventListener('click', () => onChoose(choice)); host.appendChild(b);
    });
  }
  function renderPlanetCard() {
    if (!activePlanet) return;
    const s = getState(); const progress = s.planetProgress?.[activePlanet.id] || { cardIndex: 0, completed: false };
    const seq = PLANET_SEQUENCES[activePlanet.id] || [];
    currentCard = progress.completed ? null : cardDefinition(activePlanet.id, progress.cardIndex || 0);
    text('planetType', activePlanet.type); text('planetName', activePlanet.name);
    text('planetProgress', progress.completed ? 'Port state: remembered' : `Decision ${Math.min((progress.cardIndex || 0) + 1, seq.length)} / ${seq.length}`);
    const story = $('planetStoryView'), services = $('planetServicesView');
    const storyTab = $('tabStory'), serviceTab = $('tabServices');
    const completed = !!progress.completed;
    if (completed) {
      text('cardTitle', 'A familiar port');
      text('cardProse', getRevisitSummary(activePlanet.id, s) || 'The port remembers you. Familiar faces keep your berth ready, and its services remain open.');
      fillChoices('cardChoices', [], () => {}); show($('cardResult'), false);
      text('planetRevisitNote', getRevisitSummary(activePlanet.id, s) || 'The port remembers you.');
      show(storyTab, false); show(services, true); show(story, false);
    } else {
      const card = currentCard;
      text('cardTitle', card?.title || 'Port record'); text('cardProse', card?.prose || 'The station is quiet for now.');
      show($('cardResult'), false); show($('btnCardContinue'), false);
      fillChoices('cardChoices', card?.choices, (choice) => {
        const state = getState(); const deltas = applyEffects(state, choice.effects || {});
        addLogEntry(state, { kind:'decision', title:card.title, detail:choice.reply || choice.label, origin:activePlanet.name });
        text('cardResultText', choice.reply || 'Your choice is recorded.');
        const deltaEl = $('cardResultDeltas'); if (deltaEl) deltaEl.textContent = deltas.length ? deltas.join(' · ') : 'No stat changes';
        show($('cardResult'), true); show($('btnCardContinue'), true);
        const choicesEl = $('cardChoices'); if (choicesEl) choicesEl.replaceChildren();
        save(); updateHUD();
      });
      show(storyTab, true); show(story, true); show(services, false);
    }
    if (storyTab) storyTab.onclick = () => { show(story, !completed); show(services, completed); };
    if (serviceTab) serviceTab.onclick = () => { show(story, false); show(services, true); renderServices(); };
    renderServices();
  }
  function renderServices() {
    const host = $('planetServicesList'); if (!host || !activePlanet) return;
    host.replaceChildren(); const s = getState();
    const addService = (label, detail, action, disabled = false) => {
      const row = document.createElement('div'); row.className = 'service-row';
      const info = document.createElement('div'); info.className = 'service-copy';
      const title = document.createElement('strong'); title.textContent = label;
      const desc = document.createElement('span'); desc.textContent = detail;
      info.append(title, desc); const button = document.createElement('button'); button.type = 'button'; button.textContent = disabled ? 'Unavailable' : 'Select'; button.disabled = disabled;
      button.addEventListener('click', action); row.append(info, button); host.appendChild(row);
    };
    if (activePlanet.id === 'tinkers') {
      const price = getShipPrice(s); const cap = (s.fleet?.length || 1) >= MAX_FLEET;
      addService('Buy Scout Ship', `${money(price)} · Fleet ${s.fleet?.length || 1}/${MAX_FLEET}${cap ? ' · Fleet capacity reached' : ''}`, () => {
        const result = buyScoutShip(getState()); if (!result.ok) { showToast(result.reason); renderServices(); return; }
        addLogEntry(getState(), { kind:'purchase', title:'Scout ship commissioned', detail:`${result.ship.name} added for ${money(result.price)}.`, origin:"Tinker's Yard" });
        save(); updateHUD(); showToast('Scout ship added to your fleet.'); renderServices();
      }, cap || (s.credits || 0) < price);
      addService('Hull Repair', `Restore hull to ${s.maxHull || 100}% · ${money(Math.ceil(Math.max(0, (s.maxHull || 100) - (s.hull || 0)) * 0.6))}`, () => {
        const state = getState(); const cost = Math.ceil(Math.max(0, (state.maxHull || 100) - (state.hull || 0)) * 0.6);
        if ((state.credits || 0) < cost) { showToast('Not enough credits for repairs.'); return; }
        state.credits -= cost; state.hull = state.maxHull || 100; addLogEntry(state, {kind:'service',title:'Hull repaired',detail:`Hull restored for ${money(cost)}.`,origin:"Tinker's Yard"});
        save(); updateHUD(); renderServices();
      }, (s.hull || 0) >= (s.maxHull || 100) || (s.credits || 0) < Math.ceil(Math.max(0, (s.maxHull || 100) - (s.hull || 0)) * 0.6));
    } else {
      addService('Contract desk', 'Review the port’s active offers in your Captain’s Log.', () => { closeAllOverlays(); openLog(); });
      addService('Berth and provisions', 'Your ship is secure. No charge for a brief stop.', () => showToast('Berth confirmed.'));
    }
  }
  function openIntro(howTo = false) {
    const copy = INTRO_COPY || {};
    text('introTitle', howTo ? (copy.howToTitle || 'Flight controls') : (copy.briefingTitle || 'A charter at the edge'));
    text('introProse', howTo ? (copy.howToProse || '') : (copy.briefingProse || '')); closeAllOverlays(); setOpen('overlayIntro', true);
  }
  function openPlanet(planet) {
    activePlanet = typeof planet === 'string' ? PLANETS.find((p) => p.id === planet) : planet;
    if (!activePlanet) return;
    closeAllOverlays(); setOpen('overlayPlanet', true); renderPlanetCard();
  }
  function chooseEvent(choice) {
    const s = getState(); const deltas = applyEffects(s, choice.effects || {});
    addLogEntry(s, {kind:'event',title:currentEvent?.title || currentEvent?.name || 'Space encounter',detail:choice.reply || choice.label,origin:'Deep space'});
    text('eventResultText', choice.reply || 'The encounter is resolved.');
    const target = $('eventResultDeltas'); if (target) target.textContent = deltas.length ? deltas.join(' · ') : 'No stat changes';
    show($('eventResult'), true); show($('btnEventContinue'), true); $('eventChoices')?.replaceChildren(); save(); updateHUD();
  }
  function openSpaceEvent(id) {
    currentEvent = SPACE_EVENT_CARDS[id]; if (!currentEvent) return;
    closeAllOverlays(); text('eventType', 'SPACE EVENT'); text('eventTitle', currentEvent.title || currentEvent.name);
    text('eventProse', currentEvent.prose || 'A signal cuts through the quiet between worlds.');
    show($('eventResult'), false); show($('btnEventContinue'), false);
    fillChoices('eventChoices', currentEvent.choices, chooseEvent); setOpen('overlayEvent', true); audio?.playEvent?.();
  }
  function openFleet() {
    const s = getState(); closeAllOverlays(); setOpen('overlayFleet', true);
    text('fleetHeaderTitle', `Fleet formation · ${s.fleet?.length || 1}/${MAX_FLEET}`);
    $('btnFormLine')?.classList.toggle('selected', s.formation === 'line'); $('btnFormWedge')?.classList.toggle('selected', s.formation === 'wedge');
    const host = $('fleetList'); if (!host) return; host.replaceChildren();
    (s.fleet || []).forEach((ship) => { const row = document.createElement('div'); row.className = 'fleet-ship'; row.innerHTML = `<strong>${escapeHTML(ship.name)}</strong><span>${escapeHTML(ship.role || 'Scout')} · Hull ${Math.ceil(ship.hull ?? 100)}%</span>`; host.appendChild(row); });
  }
  function openLog() {
    const s = getState(); closeAllOverlays(); setOpen('overlayLog', true);
    const flags = getActiveFlagBadges(s) || []; const bar = $('logFlagsBar');
    if (bar) { bar.replaceChildren(); (Array.isArray(flags) ? flags : Object.values(flags)).forEach((flag) => { const chip = document.createElement('span'); chip.className = 'flag-chip'; chip.textContent = typeof flag === 'string' ? flag : flag.label || flag.name || ''; bar.appendChild(chip); }); }
    const list = $('logEntriesList'); if (!list) return; list.replaceChildren();
    (s.log || []).slice().reverse().forEach((entry) => { const article = document.createElement('article'); article.className = 'log-entry'; article.innerHTML = `<small>${escapeHTML(entry.kind || 'entry')} · ${escapeHTML(entry.origin || 'Flight')}</small><strong>${escapeHTML(entry.title)}</strong><p>${escapeHTML(entry.detail)}</p>`; list.appendChild(article); });
    if (!s.log?.length) list.textContent = 'No entries yet. Your decisions and promises will be recorded here.';
  }
  function openMenu() { closeAllOverlays(); setOpen('overlayMenu', true); text('btnMenuSound', getState().muted ? 'Sound: Off' : 'Sound: On'); }
  function openBattleResult(result = {}) {
    closeAllOverlays(); text('resultTitle', result.title || 'Skirmish resolved');
    text('resultProse', result.prose || result.detail || 'The raiders break off and the lane falls quiet.');
    setOpen('overlayResult', true); save(); updateHUD();
  }
  const on = (id, event, fn) => $(id)?.addEventListener(event, fn);
  on('btnCloseIntro', 'click', closeAllOverlays); on('btnStartFlight', 'click', () => { const s = getState(); s.seenIntro = true; save(); closeAllOverlays(); });
  on('btnUndock', 'click', closeAllOverlays); on('btnCardContinue', 'click', () => {
    const s = getState(); const p = s.planetProgress[activePlanet.id]; p.cardIndex += 1;
    if (p.cardIndex >= (PLANET_SEQUENCES[activePlanet.id] || []).length) p.completed = true;
    save(); renderPlanetCard(); updateHUD();
  });
  on('btnEventContinue', 'click', closeAllOverlays); on('btnCloseFleet', 'click', closeAllOverlays); on('btnCloseLog', 'click', closeAllOverlays);
  on('btnResultContinue', 'click', closeAllOverlays); on('btnResumeMenu', 'click', closeAllOverlays); on('btnMenuResume', 'click', closeAllOverlays);
  on('btnFleet', 'click', openFleet); on('btnMenu', 'click', openMenu); on('btnMenuLog', 'click', openLog);
  on('btnMenuBattle', 'click', () => { closeAllOverlays(); engine?.spawnSkirmish?.(false); });
  on('btnFormLine', 'click', () => { getState().formation = 'line'; save(); openFleet(); });
  on('btnFormWedge', 'click', () => { getState().formation = 'wedge'; save(); openFleet(); });
  on('btnMenuSound', 'click', () => { const muted = !getState().muted; getState().muted = muted; audio?.setMuted?.(muted); save(); openMenu(); });
  on('btnMenuHowTo', 'click', () => openIntro(true)); on('btnMenuNewGame', 'click', () => { closeAllOverlays(); onNewGame?.(); });

  return { updateHUD, openIntro, openPlanet, openSpaceEvent, openFleet, openLog, openMenu, openBattleResult, closeAllOverlays, anyOverlayOpen, showToast };
}
