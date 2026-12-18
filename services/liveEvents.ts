// Shared SSE (Server-Sent Events) connection manager.
// Ensures at most ONE EventSource('/api/events') per browser tab,
// pauses reconnects when hidden, and backs off exponentially on 429 / network errors
// to prevent "Rate exceeded." proxy storms.

export interface LiveEventPayload {
  type: string;
  data?: any;
  submission?: any;
  timestamp?: number;
}

type EventHandler = (event: LiveEventPayload) => void;
type StatusHandler = (connected: boolean) => void;

const listeners = new Set<EventHandler>();
const statusListeners = new Set<StatusHandler>();

let eventSource: EventSource | null = null;
let isConnected = false;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let hiddenCloseTimer: ReturnType<typeof setTimeout> | null = null;
let consecutiveErrors = 0;
let lifecycleListenersAttached = false;

function notifyStatus(connected: boolean) {
  if (isConnected === connected) return;
  isConnected = connected;
  for (const cb of statusListeners) {
    try {
      cb(connected);
    } catch (_) {}
  }
}

function clearTimers() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (hiddenCloseTimer) {
    clearTimeout(hiddenCloseTimer);
    hiddenCloseTimer = null;
  }
}

function closeConnection() {
  if (eventSource) {
    try {
      eventSource.close();
    } catch (_) {}
    eventSource = null;
  }
  notifyStatus(false);
}

function scheduleReconnect() {
  if (reconnectTimer || listeners.size === 0) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  // Exponential backoff: 10s, 20s, 40s, 60s + jitter
  const baseMs = Math.min(60000, 10000 * Math.pow(2, Math.max(0, consecutiveErrors - 1)));
  const jitterMs = Math.floor(Math.random() * 3000);
  const delayMs = baseMs + jitterMs;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    ensureConnected();
  }, delayMs);
}

function ensureConnected() {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  if (listeners.size === 0) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  if (eventSource || reconnectTimer) return;

  try {
    const es = new EventSource('/api/events');
    eventSource = es;

    es.onopen = () => {
      consecutiveErrors = 0;
      notifyStatus(true);
    };

    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (!parsed || typeof parsed !== 'object') return;
        for (const cb of listeners) {
          try {
            cb(parsed);
          } catch (_) {}
        }
      } catch (_) {}
    };

    es.onerror = () => {
      consecutiveErrors++;
      // Close immediately so native EventSource does NOT spin up a 3s reconnect storm
      closeConnection();
      scheduleReconnect();
    };
  } catch (_) {
    consecutiveErrors++;
    closeConnection();
    scheduleReconnect();
  }
}

function handleVisibilityChange() {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'hidden') {
    // Keep alive briefly for quick tab switches, close if left hidden > 10s
    if (!hiddenCloseTimer) {
      hiddenCloseTimer = setTimeout(() => {
        hiddenCloseTimer = null;
        if (document.visibilityState === 'hidden') {
          closeConnection();
          if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
        }
      }, 10000);
    }
  } else {
    if (hiddenCloseTimer) {
      clearTimeout(hiddenCloseTimer);
      hiddenCloseTimer = null;
    }
    if (listeners.size > 0 && !eventSource && !reconnectTimer) {
      ensureConnected();
    }
  }
}

function handleOnline() {
  if (listeners.size > 0 && !eventSource && !reconnectTimer) {
    consecutiveErrors = Math.min(consecutiveErrors, 1);
    ensureConnected();
  }
}

function attachLifecycleListeners() {
  if (lifecycleListenersAttached || typeof window === 'undefined') return;
  lifecycleListenersAttached = true;
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
}

export function subscribeLiveEvents(
  handler: EventHandler,
  onStatusChange?: StatusHandler
): () => void {
  attachLifecycleListeners();
  listeners.add(handler);
  if (onStatusChange) {
    statusListeners.add(onStatusChange);
    try {
      onStatusChange(isConnected);
    } catch (_) {}
  }

  ensureConnected();

  return () => {
    listeners.delete(handler);
    if (onStatusChange) {
      statusListeners.delete(onStatusChange);
    }
    if (listeners.size === 0) {
      clearTimers();
      closeConnection();
      consecutiveErrors = 0;
    }
  };
}

export function getLiveEventsConnected(): boolean {
  return isConnected;
}
