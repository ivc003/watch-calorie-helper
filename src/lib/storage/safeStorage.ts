import type { StateStorage } from 'zustand/middleware';

/** True when the last localStorage call failed (private mode, quota, disabled). */
export let storageFailed = false;

const memory = new Map<string, string>();

/**
 * localStorage wrapped in try/catch. If the browser refuses, the app keeps working from memory
 * for this session and shows a banner instead of crashing.
 */
export const safeStorage: StateStorage = {
  getItem(name) {
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null;
    } catch {
      storageFailed = true;
      return memory.get(name) ?? null;
    }
  },
  setItem(name, value) {
    memory.set(name, value);
    try {
      window.localStorage.setItem(name, value);
    } catch {
      storageFailed = true;
    }
  },
  removeItem(name) {
    memory.delete(name);
    try {
      window.localStorage.removeItem(name);
    } catch {
      storageFailed = true;
    }
  },
};
