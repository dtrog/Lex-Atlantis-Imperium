import * as THREE from 'three';

/**
 * Dispose every geometry, material and texture reachable from a scene graph.
 *
 * Several standalone 3D views (dungeon, ranch, interrogation, zoo, Zersetzung)
 * build their set dressing inline and only dispose their rigs and the renderer
 * on unmount. `WebGLRenderer.dispose()` drops its property caches but does not
 * call `.dispose()` on geometries/materials, so each remount leaked the GL
 * buffers of the whole set. Call this from the effect cleanup after the rigs.
 *
 * Double-dispose is safe in Three.js (it only re-emits the dispose event), so a
 * rig that also disposes itself may be traversed here without harm.
 */
export function disposeSceneResources(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const shadowLights = new Set<THREE.Light>();

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const light = object as THREE.Light;
    if (light.isLight) shadowLights.add(light);
    const material = mesh.material;
    const list = Array.isArray(material) ? material : material ? [material] : [];
    for (const entry of list) {
      if (entry) materials.add(entry);
    }
  });

  // Three allocates a WebGLRenderTarget per shadow-casting light, and
  // WebGLRenderer.dispose() does not free it. Without this, each rite mount
  // leaked a 1024² shadow target even though its meshes were disposed.
  // `DirectionalLight.dispose()` / `SpotLight.dispose()` call shadow.dispose()
  // themselves, so release the shadow directly and do not call both.
  for (const light of shadowLights) {
    (light as THREE.DirectionalLight).shadow?.dispose?.();
  }

  for (const material of materials) {
    for (const value of Object.values(material)) {
      disposeTextureValues(value);
    }
    const shader = material as THREE.ShaderMaterial;
    if (shader.uniforms) {
      for (const uniform of Object.values(shader.uniforms)) {
        disposeTextureValues(uniform?.value);
      }
    }
    material.dispose();
  }

  for (const geometry of geometries) {
    geometry.dispose();
  }
}

function disposeTextureValues(value: unknown): void {
  if (Array.isArray(value)) {
    for (const entry of value) disposeTextureValues(entry);
    return;
  }
  if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
    (value as THREE.Texture).dispose();
  }
}
