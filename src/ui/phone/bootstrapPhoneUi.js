import { createWsClient } from '../../net/WsClient.js';
import { createStateMirror } from '../shared/stateMirror.js';
import { mountConnectionBadge } from '../shared/connectionBadge.js';
import { mountJoinScreen } from './session/joinScreen.js';
import { mountCrewStatusStrip } from './travel/crewStatusStrip.js';

const PHONE_STYLES = `
  .phone-ui {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    gap: var(--ui-gap);
    padding: 1rem;
    background: var(--ui-bg-solid);
    color: var(--ui-text);
    font-family: var(--ui-font);
  }

  .phone-ui__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--ui-gap);
  }

  .phone-ui__title {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .phone-ui__main {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--ui-gap);
  }

  .join-screen {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;
  }

  .join-screen__title {
    margin: 0;
    font-size: 1rem;
  }

  .join-screen__form {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .join-screen__input {
    pointer-events: auto;
    font-family: var(--ui-font);
    font-size: 1rem;
    padding: 0.65rem 0.75rem;
    border-radius: var(--ui-radius);
    border: 1px solid var(--ui-border);
    background: rgba(0, 0, 0, 0.35);
    color: var(--ui-text);
  }

  .join-screen__error {
    margin: 0;
    font-size: 0.8rem;
    color: var(--ui-accent-danger);
  }

  .crew-status {
    padding: 0.85rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  .crew-status__row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
  }

  .crew-status__label {
    flex-shrink: 0;
  }
`;

/**
 * Mount full phone client UI.
 *
 * @param {HTMLElement} rootEl
 * @param {object} [options]
 * @param {ReturnType<typeof createWsClient>} [options.wsClient]
 */
export function bootstrapPhoneUi(rootEl, options = {}) {
  rootEl.className = 'phone-ui';
  rootEl.innerHTML = '';

  injectStylesheet(new URL('../shared/styles/tokens.css', import.meta.url).href);
  injectStyles('phone-ui-styles', PHONE_STYLES);

  const wsClient = options.wsClient ?? createWsClient();
  const mirror = createStateMirror();

  const header = document.createElement('header');
  header.className = 'phone-ui__header';

  const title = document.createElement('h1');
  title.className = 'phone-ui__title';
  title.textContent = 'Space Rocks — Crew';

  const badgeHost = document.createElement('div');
  header.append(title, badgeHost);

  const main = document.createElement('main');
  main.className = 'phone-ui__main';

  rootEl.append(header, main);

  const badge = mountConnectionBadge(badgeHost);
  badge.setStatus('idle');

  const joinPanel = document.createElement('section');
  main.appendChild(joinPanel);

  const statusPanel = document.createElement('section');
  main.appendChild(statusPanel);

  mountJoinScreen(joinPanel, {
    wsClient,
    badge,
    onJoined: () => {
      statusPanel.hidden = false;
    },
  });

  mountCrewStatusStrip(statusPanel, mirror);

  wsClient.onStateSync = (sync) => {
    mirror.update(sync);
  };

  return {
    wsClient,
    mirror,
    destroy() {
      wsClient.disconnect();
      rootEl.innerHTML = '';
      rootEl.className = '';
    },
  };
}

/**
 * @param {string} href
 */
function injectStylesheet(href) {
  if (document.querySelector(`link[data-ui-stylesheet="${href}"]`)) {
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.dataset.uiStylesheet = href;
  document.head.appendChild(link);
}

/**
 * @param {string} id
 * @param {string} css
 */
function injectStyles(id, css) {
  if (document.getElementById(id)) {
    return;
  }
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.appendChild(style);
}
