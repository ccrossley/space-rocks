/**
 * Show/hide UI panels based on game phase.
 */

/** @typedef {'menu'|'travel'|'encounter'|'minigame'|'paused'} GamePhase */

/**
 * @param {HTMLElement} [root]
 */
export function createPhaseRouter(root = document.body) {
  /** @type {Map<GamePhase | '*', Set<HTMLElement>>} */
  const panels = new Map();

  /** @type {GamePhase | null} */
  let currentPhase = null;

  /**
   * @param {GamePhase | '*'} phase — '*' for always-visible panels
   * @param {HTMLElement} element
   */
  function registerPanel(phase, element) {
    if (!panels.has(phase)) {
      panels.set(phase, new Set());
    }
    panels.get(phase).add(element);
    element.dataset.uiPhase = phase;
    if (phase !== '*' && currentPhase && phase !== currentPhase) {
      element.hidden = true;
    }
  }

  /**
   * @param {GamePhase} phase
   */
  function setPhase(phase) {
    currentPhase = phase;

    for (const [registeredPhase, elements] of panels) {
      if (registeredPhase === '*') {
        continue;
      }
      const visible = registeredPhase === phase;
      for (const el of elements) {
        el.hidden = !visible;
      }
    }
  }

  /**
   * @param {GamePhase} phase
   * @param {string} className
   * @returns {HTMLElement}
   */
  function createPanel(phase, className = 'ui-panel') {
    const el = document.createElement('section');
    el.className = className;
    el.hidden = phase !== '*' && phase !== currentPhase;
    root.appendChild(el);
    registerPanel(phase, el);
    return el;
  }

  return {
    registerPanel,
    setPhase,
    createPanel,
    getPhase: () => currentPhase,
  };
}
