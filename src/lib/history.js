/**
 * Geri alınabilir durum. `setData(fn)` useState gibi çalışır; bir yazı kutusuna art arda
 * yazılan değişiklikler tek adımda birleşir, "Geri al" böylece harf harf değil işlem işlem geri döner.
 */
import { useCallback, useReducer } from 'react';

const COALESCE_MS = 600;
const LIMIT = 100;

export const historyReducer = (state, action) => {
  if (action.type === 'undo') {
    if (!state.past.length) return state;
    const past = state.past.slice(0, -1);
    return { present: state.past[state.past.length - 1], past, at: 0 };
  }
  if (action.type === 'replace') return { present: action.value, past: [], at: 0 };
  const next = typeof action.fn === 'function' ? action.fn(state.present) : action.fn;
  if (next === state.present) return state;
  const merge = state.past.length > 0 && action.at - state.at < COALESCE_MS;
  const past = merge ? state.past : [...state.past, state.present].slice(-LIMIT);
  return { present: next, past, at: action.at };
};

export const useHistory = (init) => {
  const [state, dispatch] = useReducer(historyReducer, null, () => ({ present: init(), past: [], at: 0 }));
  const setData = useCallback((fn) => dispatch({ type: 'set', fn, at: Date.now() }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  /** Yeni bir plan açıldığında geçmişi sıfırlar */
  const replace = useCallback((value) => dispatch({ type: 'replace', value }), []);
  return { data: state.present, setData, undo, replace, canUndo: state.past.length > 0 };
};
