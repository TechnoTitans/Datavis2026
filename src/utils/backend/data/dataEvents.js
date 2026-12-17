const listeners = new Set()
export const subscribeData = listener => { listeners.add(listener); return () => listeners.delete(listener) }
export const notifyData = (key = '*') => {
  for (const listener of listeners) listener(key)
}
