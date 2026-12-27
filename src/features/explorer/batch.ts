import * as T from "three";

// Draw matching static blocks together. The walls, paving and pool edge are
// hundreds of small boxes, which cost far more to submit than to shade.
export function batch(scene: T.Scene) {
  const groups = new Map<string, T.Mesh[]>();
  for (const item of scene.children) {
    if (
      !(item instanceof T.Mesh) ||
      item instanceof T.InstancedMesh ||
      !(item.geometry instanceof T.BoxGeometry) ||
      item.material.transparent ||
      item.name
    )
      continue;
    const key = item.geometry.uuid + item.material.uuid;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  for (const meshes of groups.values()) {
    if (meshes.length < 4) continue;
    const [{ geometry, material }] = meshes;
    const merged = new T.InstancedMesh(geometry, material, meshes.length);
    merged.castShadow = merged.receiveShadow = true;
    for (const [i, mesh] of meshes.entries()) {
      mesh.updateMatrix();
      merged.setMatrixAt(i, mesh.matrix);
      scene.remove(mesh);
    }
    scene.add(merged);
  }
}
