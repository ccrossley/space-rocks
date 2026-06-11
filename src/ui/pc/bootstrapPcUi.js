import { createWsClient } from '../../net/WsClient.js';
import { createStateMirror } from '../shared/stateMirror.js';
import { createIntentBridge } from '../shared/intentBridge.js';
import { createPhaseRouter } from '../shared/phaseRouter.js';
import { mountConnectionBadge } from '../shared/connectionBadge.js';
import { mountTravelHud } from './travel/travelHud.js';
import { mountPilotControls } from './travel/pilotControls.js';

const PC_STYLES = `
  .pc-ui {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 1rem;
    pointer-events: none;
  }

  .pc-ui__top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--ui-gap);
    pointer-events: auto;
  }

  .travel-hud {
    padding: 0.85rem 1rem;
    min-width: 16rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .travel-hud__header {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
  }

  .travel-hud__stat {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .travel-hud__stat--wide {
    flex: 1 1 100%;
  }

  .travel-hud__bars {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .travel-hud__bar-row {
    display: grid;
    grid-template-columns: 3rem 1fr;
    align-items: center;
    gap: 0.5rem;
  }

  .pc-ui__bottom {
    display: flex;
    justify-content: center;
    pointer-events: auto;
  }

  .pilot-controls {
    padding: 0.85rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
    align-items: center;
  }

  .pilot-controls__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(4.5rem, 1fr));
    gap: 0.45rem;
  }

  .pilot-controls__hint {
    margin: 0;
  }
`;

/**
 * @returns {string}
 */
export function defaultPcWsUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}`;
}

/**
 * Mount PC pilot HUD and controls into #ui-root.
 *
 * @param {HTMLElement} rootEl
 * @param {object} [options]
 * @param {ReturnType<typeof createWsClient>} [options.wsClient]
 * @param {() => string} [options.getWsUrl]
 * @param {boolean} [options.useRemoteHost=true] — connect to Node WS host (authoritative sim)
 * @param {() => object} [options.getStateSync] — local dev fallback when useRemoteHost is false
 * @param {() => import('../../core/ServiceLocator.js').ServiceLocator} [options.getLocator]
 */
export function bootstrapPcUi(rootEl, options = {}) {
  const useRemoteHost = options.useRemoteHost !== false;
  const wsClient = useRemoteHost ? (options.wsClient ?? createWsClient()) : null;

  rootEl.classList.add('ui-root', 'pc-ui-shell');
  rootEl.innerHTML = '';

  injectStylesheet(new URL('../shared/styles/tokens.css', import.meta.url).href);
  injectStyles('pc-ui-styles', PC_STYLES);

  const shell = document.createElement('div');
  shell.className = 'pc-ui';

  const top = document.createElement('div');
  top.className = 'pc-ui__top';

  const bottom = document.createElement('div');
  bottom.className = 'pc-ui__bottom';

  shell.append(top, bottom);
  rootEl.appendChild(shell);

  const mirror = createStateMirror();
  const phaseRouter = createPhaseRouter(shell);
  const intentBridge = createIntentBridge({
    mode: 'host',
    wsClient: wsClient ?? undefined,
    getLocator: useRemoteHost ? undefined : options.getLocator,
  });

  const badgeHost = document.createElement('div');
  top.appendChild(badgeHost);
  const badge = mountConnectionBadge(badgeHost, {
    label: useRemoteHost ? 'Host link' : 'Host local',
  });

  const hudPanel = phaseRouter.createPanel('travel', 'ui-panel travel-hud');
  top.appendChild(hudPanel);
  mountTravelHud(hudPanel, mirror);

  const controlsPanel = phaseRouter.createPanel('travel', 'ui-panel pilot-controls');
  bottom.appendChild(controlsPanel);
  const controls = mountPilotControls(controlsPanel, intentBridge);

  mirror.subscribe((state) => {
    phaseRouter.setPhase(state.phase);
  });

  let rafId = 0;
  /** @type {Promise<void> | null} */
  let connectPromise = null;

  if (useRemoteHost && wsClient) {
    badge.setStatus('connecting', 'Connecting…');

    wsClient.onStateSync = (sync) => {
      mirror.update(sync);
    };

    wsClient.onError = () => {
      badge.setStatus('error', 'Link error');
    };

    wsClient.onClose = () => {
      badge.setStatus('disconnected', 'Disconnected');
    };

    wsClient.onHandshakeAck = () => {
      badge.setStatus('connected', 'Ship AI linked');
    };

    connectPromise = connectPcHost(wsClient, {
      getWsUrl: options.getWsUrl ?? defaultPcWsUrl,
    });
  } else if (options.getStateSync) {
    badge.setStatus('connected', 'Host local');

    function syncFrame() {
      mirror.update(options.getStateSync());
      rafId = requestAnimationFrame(syncFrame);
    }

    rafId = requestAnimationFrame(syncFrame);
  }

  return {
    mirror,
    intentBridge,
    phaseRouter,
    wsClient,
    connectPromise,
    destroy() {
      cancelAnimationFrame(rafId);
      controls.destroy();
      wsClient?.disconnect();
      rootEl.innerHTML = '';
      rootEl.classList.remove('ui-root', 'pc-ui-shell');
    },
  };
}

/**
 * @param {ReturnType<typeof createWsClient>} wsClient
 * @param {object} options
 * @param {() => string} options.getWsUrl
 */
async function connectPcHost(wsClient, { getWsUrl }) {
  await wsClient.connect(getWsUrl());
  wsClient.sendHandshake({
    role: 'host',
    clientId: 'pc-ship-ai',
    displayName: 'Ship AI',
  });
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
