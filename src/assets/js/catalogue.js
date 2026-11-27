/* Exercise catalogue cache. Loads synchronously from localStorage so the
   workout builder stays usable offline, then refreshes quietly from Laravel. */
(() => {
  const KEY = 'hezron.exercises.v1';

  const loadCache = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const list = JSON.parse(raw);
      return Array.isArray(list) && list.length ? list : null;
    } catch { return null; }
  };

  const saveCache = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* quota */ }
  };

  const purge = () => {
    try { localStorage.removeItem(KEY); } catch { /* private mode */ }
    globalThis.HezronApp?.clearCachedAlts?.();
  };

  const refresh = async () => {
    try {
      const response = await fetch(`${window.HEZRON_API}/api/exercises`);
      if (!response.ok) return false;
      const data = await response.json();
      const list = Array.isArray(data?.exercises) ? data.exercises : [];
      if (!list.length) {
        globalThis.HezronApp?.hydrateExercises?.([]);
        saveCache([]);
        return true;
      }
      if (!globalThis.HezronApp?.hydrateExercises?.(list)) return false;
      saveCache(list);
      return true;
    } catch { return false; }
  };

  globalThis.HezronCatalogue = { loadCache, saveCache, refresh, purge, KEY };

  // Hydrate before any page script renders, then revalidate in the background.
  const cached = loadCache();
  if (cached) globalThis.HezronApp?.hydrateExercises?.(cached);
  document.addEventListener('DOMContentLoaded', () => { refresh(); });
})();
