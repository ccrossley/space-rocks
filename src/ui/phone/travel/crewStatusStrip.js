/**
 * Phone crew status strip — read-only phase / ship / travel from StateSync.
 */

/**
 * @param {HTMLElement} container
 * @param {ReturnType<import('../../shared/stateMirror.js').createStateMirror>} mirror
 */
export function mountCrewStatusStrip(container, mirror) {
  container.className = 'crew-status ui-panel';
  container.hidden = true;

  const phaseRow = createRow('Phase', 'crew-status__phase');
  const routeRow = createRow('Route', 'crew-status__route');
  const speedRow = createRow('Speed', 'crew-status__speed');
  const progressRow = createRow('Progress', 'crew-status__progress');
  const fuelRow = createRow('Fuel', 'crew-status__fuel');
  const hullRow = createRow('Hull', 'crew-status__hull');

  container.append(phaseRow.root, routeRow.root, speedRow.root, progressRow.root, fuelRow.root, hullRow.root);

  mirror.subscribe((state) => {
    container.hidden = false;
    phaseRow.value.textContent = state.phase;
    routeRow.value.textContent = shortenRouteId(state.travel.routeId);
    speedRow.value.textContent = `${state.travel.speed.toFixed(1)} u/s`;
    progressRow.value.textContent = `${Math.round(state.travel.levelProgress * 100)}%`;
    fuelRow.value.textContent = formatResource(state.ship.fuel?.current, state.ship.fuel?.max);
    hullRow.value.textContent = formatResource(state.ship.hull?.current, state.ship.hull?.max);
  });

  return { element: container };
}

/**
 * @param {string} label
 * @param {string} valueClass
 */
function createRow(label, valueClass) {
  const root = document.createElement('div');
  root.className = 'crew-status__row';

  const labelEl = document.createElement('span');
  labelEl.className = 'ui-label crew-status__label';
  labelEl.textContent = label;

  const value = document.createElement('span');
  value.className = `ui-value ${valueClass}`;

  root.append(labelEl, value);
  return { root, value };
}

/**
 * @param {string} routeId
 */
function shortenRouteId(routeId) {
  const parts = routeId.split('.');
  return parts[parts.length - 1] ?? routeId;
}

/**
 * @param {number | undefined} current
 * @param {number | undefined} max
 */
function formatResource(current, max) {
  if (typeof current !== 'number' || typeof max !== 'number') {
    return '—';
  }
  return `${Math.round(current)} / ${Math.round(max)}`;
}
