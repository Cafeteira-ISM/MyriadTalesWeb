// Pool Implementation to prevent any GC spikes in Update & Draw loops
export class ObjectPool<T> {
  private pool: T[] = [];
  private activeCount: number = 0;
  private factory: () => T;
  private reset: (item: T) => void;

  constructor(initialCapacity: number, factory: () => T, reset: (item: T) => void) {
    this.factory = factory;
    this.reset = reset;
    for (let i = 0; i < initialCapacity; i++) {
      this.pool.push(this.factory());
    }
  }

  public get(): T {
    if (this.activeCount >= this.pool.length) {
      // Expand gently if strictly needed
      this.pool.push(this.factory());
    }
    const item = this.pool[this.activeCount];
    this.reset(item);
    this.activeCount++;
    return item;
  }

  public release(index: number) {
    if (index < 0 || index >= this.activeCount) return;
    this.activeCount--;
    // Swap back
    const temp = this.pool[index];
    this.pool[index] = this.pool[this.activeCount];
    this.pool[this.activeCount] = temp;
  }

  public getActive(index: number): T {
    return this.pool[index];
  }

  public get count(): number {
    return this.activeCount;
  }
}
