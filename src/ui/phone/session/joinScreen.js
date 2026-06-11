/**
 * Phone join screen — WebSocket connect + handshake.
 */

/** @typedef {ReturnType<import('../../net/WsClient.js').createWsClient>} WsClient */

/**
 * @param {HTMLElement} container
 * @param {object} deps
 * @param {WsClient} deps.wsClient
 * @param {import('../shared/connectionBadge.js').mountConnectionBadge extends (...args: infer _) => infer R ? R : never} deps.badge
 * @param {() => string} [deps.getWsUrl]
 * @param {(displayName: string) => string} [deps.getClientId]
 * @param {() => void} [deps.onJoined]
 */
export function mountJoinScreen(container, deps) {
  const { wsClient, badge, onJoined } = deps;

  container.className = 'join-screen ui-panel';

  const title = document.createElement('h2');
  title.className = 'join-screen__title';
  title.textContent = 'Join crew';

  const form = document.createElement('form');
  form.className = 'join-screen__form';
  form.noValidate = true;

  const nameLabel = document.createElement('label');
  nameLabel.className = 'ui-label';
  nameLabel.textContent = 'Callsign';
  nameLabel.htmlFor = 'crew-callsign';

  const nameInput = document.createElement('input');
  nameInput.id = 'crew-callsign';
  nameInput.className = 'join-screen__input';
  nameInput.type = 'text';
  nameInput.placeholder = 'Engineer';
  nameInput.autocomplete = 'off';
  nameInput.maxLength = 24;

  const connectBtn = document.createElement('button');
  connectBtn.type = 'submit';
  connectBtn.className = 'ui-btn join-screen__submit';
  connectBtn.textContent = 'Connect';

  const errorEl = document.createElement('p');
  errorEl.className = 'join-screen__error';
  errorEl.hidden = true;
  errorEl.setAttribute('role', 'alert');

  form.append(nameLabel, nameInput, connectBtn, errorEl);
  container.append(title, form);

  /** @type {boolean} */
  let joined = false;

  function getWsUrl() {
    if (deps.getWsUrl) {
      return deps.getWsUrl();
    }
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${location.host}`;
  }

  function getClientId(displayName) {
    if (deps.getClientId) {
      return deps.getClientId(displayName);
    }
    const slug = displayName.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 16);
    return `phone-${slug || 'crew'}-${Math.random().toString(36).slice(2, 7)}`;
  }

  /**
   * @param {string} message
   */
  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (joined) {
      return;
    }

    const displayName = nameInput.value.trim() || 'Crew';
    showError('');
    badge.setStatus('connecting');
    connectBtn.disabled = true;

    try {
      await wsClient.connect(getWsUrl());
      wsClient.sendHandshake({
        role: 'phone',
        clientId: getClientId(displayName),
        displayName,
        useReconnectToken: true,
      });
    } catch (err) {
      badge.setStatus('error', 'Connect failed');
      showError(err instanceof Error ? err.message : 'Connection failed');
      connectBtn.disabled = false;
    }
  });

  wsClient.onHandshakeAck = () => {
    joined = true;
    badge.setStatus('connected', nameInput.value.trim() || 'Crew');
    container.hidden = true;
    onJoined?.();
  };

  wsClient.onError = (error) => {
    badge.setStatus('error', error.message ?? 'Error');
    showError(error.message ?? 'Host rejected connection');
    connectBtn.disabled = false;
  };

  wsClient.onClose = () => {
    joined = false;
    container.hidden = false;
    badge.setStatus('idle', 'Disconnected');
    connectBtn.disabled = false;
    showError('Disconnected from host');
  };

  return {
    element: container,
    isJoined: () => joined,
    show: () => {
      container.hidden = false;
    },
  };
}
