/**
 * Zero-GC Object Pool (classic mobile game optimization from Subway Surfers / Unity).
 * Reuses meshes instead of allocating/destroying them every frame on iOS Safari.
 */
export class ObjectPool {
  constructor(factoryFn, initialSize = 0) {
    this.factoryFn = factoryFn;
    this.free = [];
    for (let i = 0; i < initialSize; i++) {
      const item = this.factoryFn();
      if (item.visible !== undefined) item.visible = false;
      this.free.push(item);
    }
  }

  acquire() {
    if (this.free.length > 0) {
      const item = this.free.pop();
      if (item.visible !== undefined) item.visible = true;
      return item;
    }
    return this.factoryFn();
  }

  release(item) {
    if (item.visible !== undefined) item.visible = false;
    this.free.push(item);
  }
}
