/**
 * PC travel HUD — phase, speed, progress, fuel/hull bars.
 */

/**
 * @param {HTMLElement} container
 * @param {import('../shared/stateMirror.js').createStateMirror extends () => infer R ? R : never} mirror
 */
export function mountTravelHud(container, mirror) {
  container.classList.add('travel-hud');

  const header = document.createElement('header');
  header.className = 'travel-hud__header';

  const phaseBlock = document.createElement('div');
  phaseBlock.className = 'travel-hud__stat';
  phaseBlock.innerHTML = '<span class="ui-label">Phase</span><span class="ui-value travel-hud__phase">—</span>';

  const speedBlock = document.createElement('div');
  speedBlock.className = 'travel-hud__stat';
  speedBlock.innerHTML = '<span class="ui-label">Speed</span><span class="ui-value travel-hud__speed">0</span>';

  const progressBlock = document.createElement('div');
  progressBlock.className = 'travel-hud__stat travel-hud__stat--wide';
  progressBlock.innerHTML =
    '<span class="ui-label">Route progress</span><span class="ui-value travel-hud__progress">0%</span>';

  header.append(phaseBlock, speedBlock, progressBlock);

  const bars = document.createElement('div');
  bars.className = 'travel-hud__bars';

  const fuelRow = createBarRow('Fuel', 'travel-hud__fuel');
  const hullRow = createBarRow('Hull', 'travel-hud__hull');

  bars.append(fuelRow.root, hullRow.root);
  container.append(header, bars);

  const phaseEl = /** @type {HTMLElement} */ (container.querySelector('.travel-hud__phase'));
  const speedEl = /** @type {HTMLElement} */ (container.querySelector('.travel-hud__speed'));
  const progressEl = /** @type {HTMLElement} */ (container.querySelector('.travel-hud__progress'));

  mirror.subscribe((state) => {
    phaseEl.textContent = state.phase;
    speedEl.textContent = formatSpeed(state.travel.speed);
    progressEl.textContent = `${Math.round(state.travel.levelProgress * 100)}%`;

    const fuelPct = percent(state.ship.fuel?.current, state.ship.fuel?.max);
    const hullPct = percent(state.ship.hull?.current, state.ship.hull?.max);

    fuelRow.fill.style.width = `${fuelPct}%`;
    hullRow.fill.style.width = `${hullPct}%`;
    hullRow.fill.classList.toggle('ui-bar-fill--low', hullPct < 30);
  });

  return { element: container };
}

/**
 * @param {string} label
 * @param {string} modifier
 */
function createBarRow(label, modifier) {
  const root = document.createElement('div');
  root.className = `travel-hud__bar-row ${modifier}`;

  const labelEl = document.createElement('span');
  labelEl.className = 'ui-label';
  labelEl.textContent = label;

  const bar = document.createElement('div');
  bar.className = 'ui-bar';

  const fill = document.createElement('div');
  fill.className = `ui-bar-fill ${modifier.includes('fuel') ? 'ui-bar-fill--fuel' : 'ui-bar-fill--hull'}`;
  fill.style.width = '100%';

  bar.appendChild(fill);
  root.append(labelEl, bar);

  return { root, fill };
}

/**
 * @param {number | undefined} current
 * @param {number | undefined} max
 */
function percent(current, max) {
  if (typeof current !== 'number' || typeof max !== 'number' || max <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (current / max) * 100));
}

/**
 * @param {number} speed
 */
function formatSpeed(speed) {
  return `${speed.toFixed(1)} u/s`;
}
