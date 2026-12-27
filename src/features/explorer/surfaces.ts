import * as T from "three";

type Surface = T.MeshStandardMaterial | T.MeshLambertMaterial;

// Share maps across materials with the same tiling. Leave the original colour
// in place if a file fails to load or WebGL is being tested without a DOM.
export function surfaces(manager?: T.LoadingManager) {
  const loader =
    typeof document === "undefined" ? null : new T.TextureLoader(manager);
  const maps = new Map<string, Promise<T.Texture | null>>();
  function finish(
    material: Surface,
    name: string,
    u = 1,
    v = 1,
    brightness = 1,
    rotation = 0,
  ) {
    if (!loader) return;
    const key = [name, u, v, rotation].join("/");
    let pending = maps.get(key);
    if (!pending) {
      pending = loader.loadAsync("/coast/" + name + ".webp").then(
        (map) => {
          map.colorSpace = T.SRGBColorSpace;
          map.wrapS = map.wrapT = T.RepeatWrapping;
          map.repeat.set(u, v);
          map.rotation = rotation;
          return map;
        },
        () => null,
      );
      maps.set(key, pending);
    }
    pending.then((texture) => {
      if (!texture) return;
      material.map = texture;
      material.color.multiplyScalar(brightness);
      material.needsUpdate = true;
    });
  }
  return finish;
}
export type Finish = ReturnType<typeof surfaces>;
