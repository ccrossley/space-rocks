/** @typedef {'idle'|'connecting'|'connected'|'error'} ConnectionStatus */

/**
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {string} [options.label]
 */
export function mountConnectionBadge(container, options = {}) {
  const badge = document.createElement('div');
  badge.className = 'ui-badge';
  badge.setAttribute('role', 'status');

  const dot = document.createElement('span');
  dot.className = 'ui-badge__dot';
  dot.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'ui-badge__text';
  text.textContent = options.label ?? 'Offline';

  badge.append(dot, text);
  container.appendChild(badge);

  /** @type {ConnectionStatus} */
  let status = 'idle';

  /**
   * @param {ConnectionStatus} next
   * @param {string} [message]
   */
  function setStatus(next, message) {
    status = next;
    badge.className = 'ui-badge';

    switch (next) {
      case 'connected':
        badge.classList.add('ui-badge--connected');
        text.textContent = message ?? 'Connected';
        break;
      case 'connecting':
        badge.classList.add('ui-badge--connecting');
        text.textContent = message ?? 'Connecting…';
        break;
      case 'error':
        badge.classList.add('ui-badge--error');
        text.textContent = message ?? 'Connection error';
        break;
      default:
        text.textContent = message ?? 'Offline';
        break;
    }
  }

  return {
    element: badge,
    setStatus,
    getStatus: () => status,
  };
}
