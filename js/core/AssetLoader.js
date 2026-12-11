import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Preloads all sculpted 3D GLB assets (Mixamo rigged runner + CC0 sculpted minivan/SUV)
 * with optional user override for custom toyota_alphard.glb.
 */
export async function loadGameAssets(onProgress) {
  const loader = new GLTFLoader();

  const loadGLB = (url) =>
    new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });

  const assets = {
    runner: null,
    van: null,
    suv: null,
    customAlphard: null
  };

  if (onProgress) onProgress(15, 'Загружаем 3D-модели...');

  const tasks = [
    loadGLB('./assets/models/runner.glb').then((g) => {
      assets.runner = g;
      if (onProgress) onProgress(55, 'Загружаем Тойота Альфард...');
    }),
    loadGLB('./assets/models/van.glb').then((g) => {
      assets.van = g;
      if (onProgress) onProgress(80, 'Готовим проспект Астаны...');
    }),
    loadGLB('./assets/models/suv_luxury.glb')
      .then((g) => {
        assets.suv = g;
      })
      .catch(() => {})
  ];

  // Optional custom toyota_alphard.glb drop-in override
  const customCheck = fetch('./assets/models/toyota_alphard.glb', { method: 'HEAD' })
    .then((res) => (res.ok ? loadGLB('./assets/models/toyota_alphard.glb') : null))
    .then((g) => {
      if (g) assets.customAlphard = g;
    })
    .catch(() => {});

  await Promise.all([...tasks, customCheck]);
  if (onProgress) onProgress(100, 'Погнали!');
  return assets;
}
