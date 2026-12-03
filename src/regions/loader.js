export function createRegionLoader(scene, { resolveRegion } = {}) {
  let active = null;
  let loadingToken = 0;
  const loadedModules = new Map();

  function unloadCurrent() {
    if (!active) return;
    try {
      active.instance.dispose?.();
    } catch {
      // Ensure scene graph cleanup continues even if a sub-mesh already disposed.
    }
    if (active.instance.root && scene?.remove) scene.remove(active.instance.root);
    active = null;
  }

  return {
    get current() {
      return active;
    },
    get loadedCount() {
      return loadedModules.size;
    },
    unload: unloadCurrent,
    async enter(regionId, context = {}) {
      const region = resolveRegion ? resolveRegion(regionId) : null;
      if (!region || !region.load) {
        unloadCurrent();
        return null;
      }
      const token = ++loadingToken;
      let mod = loadedModules.get(region.id);
      if (!mod) {
        mod = await region.load();
        loadedModules.set(region.id, mod);
      }
      if (token !== loadingToken) return null;
      unloadCurrent();
      const instance = mod.createRegion(scene, context);
      active = { id: region.id, region, instance };
      return active;
    },
  };
}
