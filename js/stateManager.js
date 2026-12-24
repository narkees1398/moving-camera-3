const GAME_STATES = Object.freeze({
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_OVER: "GAME_OVER",
  VICTORY: "VICTORY",
});

const VALID_TRANSITIONS = {
  [GAME_STATES.MENU]: [GAME_STATES.PLAYING],
  [GAME_STATES.PLAYING]: [
    GAME_STATES.PAUSED,
    GAME_STATES.LEVEL_COMPLETE,
    GAME_STATES.GAME_OVER,
    GAME_STATES.VICTORY,
    GAME_STATES.MENU,
  ],
  [GAME_STATES.PAUSED]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.LEVEL_COMPLETE]: [GAME_STATES.PLAYING, GAME_STATES.VICTORY, GAME_STATES.MENU],
  [GAME_STATES.GAME_OVER]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
  [GAME_STATES.VICTORY]: [GAME_STATES.PLAYING, GAME_STATES.MENU],
};

class StateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.currentState = initialState;
    this.previousState = null;
    this.listeners = new Set();
    this.hooks = new Map();
  }

  getState() {
    return this.currentState;
  }

  is(state) {
    return this.currentState === state;
  }

  canTransition(nextState) {
    const allowed = VALID_TRANSITIONS[this.currentState] || [];
    return allowed.includes(nextState);
  }

  setState(nextState, payload = {}) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      console.warn(`Unknown game state: ${nextState}`);
      return false;
    }

    if (nextState === this.currentState) {
      return false;
    }

    if (!this.canTransition(nextState)) {
      console.warn(`Invalid transition: ${this.currentState} -> ${nextState}`);
      return false;
    }

    const prevState = this.currentState;
    const prevHooks = this.hooks.get(prevState);
    if (prevHooks?.onExit) {
      prevHooks.onExit(nextState, payload);
    }

    this.previousState = prevState;
    this.currentState = nextState;

    const nextHooks = this.hooks.get(nextState);
    if (nextHooks?.onEnter) {
      nextHooks.onEnter(prevState, payload);
    }

    this.listeners.forEach((listener) => listener(nextState, prevState, payload));
    return true;
  }

  registerHooks(state, { onEnter, onExit } = {}) {
    this.hooks.set(state, { onEnter, onExit });
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

window.GAME_STATES = GAME_STATES;
window.StateManager = StateManager;
