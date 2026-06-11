/**
 * PC pilot controls — keyboard + on-screen buttons → travel intents.
 */

/** @typedef {ReturnType<import('../../shared/intentBridge.js').createIntentBridge>} IntentBridge */

/**
 * @param {HTMLElement} container
 * @param {IntentBridge} intentBridge
 */
export function mountPilotControls(container, intentBridge) {
  container.className = 'pilot-controls';

  const hint = document.createElement('p');
  hint.className = 'pilot-controls__hint ui-label';
  hint.textContent = 'WASD / arrows — throttle & turn';

  const grid = document.createElement('div');
  grid.className = 'pilot-controls__grid';

  const accelerate = createIntentButton('Thrust', 'accelerate', intentBridge);
  const brake = createIntentButton('Brake', 'brake', intentBridge);
  const port = createIntentButton('Port', 'turnPort', intentBridge);
  const starboard = createIntentButton('Stbd', 'turnStarboard', intentBridge);

  grid.append(
    document.createElement('span'),
    accelerate.button,
    document.createElement('span'),
    port.button,
    brake.button,
    starboard.button,
  );

  container.append(hint, grid);

  const keyMap = new Map([
    ['ArrowUp', 'accelerate'],
    ['KeyW', 'accelerate'],
    ['ArrowDown', 'brake'],
    ['KeyS', 'brake'],
    ['ArrowLeft', 'turnPort'],
    ['KeyA', 'turnPort'],
    ['ArrowRight', 'turnStarboard'],
    ['KeyD', 'turnStarboard'],
  ]);

  /** @type {Set<string>} */
  const activeKeys = new Set();

  /**
   * @param {KeyboardEvent} event
   */
  function onKeyDown(event) {
    if (event.repeat) {
      return;
    }
    const intent = keyMap.get(event.code);
    if (!intent || activeKeys.has(event.code)) {
      return;
    }
    event.preventDefault();
    activeKeys.add(event.code);
    intentBridge.pressTravelIntent(intent);
    setButtonHeld(intent, true);
  }

  /**
   * @param {KeyboardEvent} event
   */
  function onKeyUp(event) {
    const intent = keyMap.get(event.code);
    if (!intent || !activeKeys.has(event.code)) {
      return;
    }
    event.preventDefault();
    activeKeys.delete(event.code);
    intentBridge.releaseTravelIntent(intent);
    setButtonHeld(intent, false);
  }

  function onBlur() {
    for (const code of [...activeKeys]) {
      const intent = keyMap.get(code);
      if (intent) {
        intentBridge.releaseTravelIntent(intent);
        setButtonHeld(intent, false);
      }
    }
    activeKeys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  /** @type {Map<string, { button: HTMLButtonElement, setHeld: (held: boolean) => void }>} */
  const buttons = new Map([
    ['accelerate', accelerate],
    ['brake', brake],
    ['turnPort', port],
    ['turnStarboard', starboard],
  ]);

  /**
   * @param {string} intentType
   * @param {boolean} held
   */
  function setButtonHeld(intentType, held) {
    buttons.get(intentType)?.setHeld(held);
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    onBlur();
  }

  return { element: container, destroy };
}

/**
 * @param {string} label
 * @param {string} intentType
 * @param {IntentBridge} intentBridge
 */
function createIntentButton(label, intentType, intentBridge) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ui-btn pilot-controls__btn';
  button.textContent = label;

  function setHeld(held) {
    button.classList.toggle('is-held', held);
  }

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    intentBridge.pressTravelIntent(intentType);
    setHeld(true);
  });

  button.addEventListener('pointerup', (event) => {
    event.preventDefault();
    if (button.hasPointerCapture(event.pointerId)) {
      button.releasePointerCapture(event.pointerId);
    }
    intentBridge.releaseTravelIntent(intentType);
    setHeld(false);
  });

  button.addEventListener('pointercancel', () => {
    intentBridge.releaseTravelIntent(intentType);
    setHeld(false);
  });

  return { button, setHeld };
}
