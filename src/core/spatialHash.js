import { CFG } from '../config/constants.js';

export function createSpatialHash(cellSize = CFG.HASH_CELL) {
  const invCellSize = 1 / cellSize;
  const BUCKETS = CFG.HASH_BUCKETS;
  const MAX_NODES = CFG.HASH_NODES;

  const cellHead = new Int32Array(BUCKETS);
  const next = new Int32Array(MAX_NODES);
  const nodeCellX = new Int16Array(MAX_NODES);
  const nodeCellY = new Int16Array(MAX_NODES);

  cellHead.fill(-1);
  next.fill(-1);

  function hash(cx, cy) {
    let h = (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663)) % BUCKETS;
    return h < 0 ? h + BUCKETS : h;
  }

  function clear() {
    cellHead.fill(-1);
  }

  function insert(id, x, y, r) {
    if (id < 0 || id >= MAX_NODES) return;
    const cx = Math.floor(x * invCellSize) | 0;
    const cy = Math.floor(y * invCellSize) | 0;
    nodeCellX[id] = cx;
    nodeCellY[id] = cy;
    const h = hash(cx, cy);
    next[id] = cellHead[h];
    cellHead[h] = id;
  }

  function query(x, y, r, cb) {
    const minCX = Math.floor((x - r) * invCellSize) | 0;
    const maxCX = Math.floor((x + r) * invCellSize) | 0;
    const minCY = Math.floor((y - r) * invCellSize) | 0;
    const maxCY = Math.floor((y + r) * invCellSize) | 0;

    for (let cy = minCY; cy <= maxCY; cy++) {
      for (let cx = minCX; cx <= maxCX; cx++) {
        const h = hash(cx, cy);
        let curr = cellHead[h];
        while (curr !== -1) {
          if (nodeCellX[curr] === cx && nodeCellY[curr] === cy) {
            cb(curr);
          }
          curr = next[curr];
        }
      }
    }
  }

  return {
    clear,
    insert,
    query
  };
}
