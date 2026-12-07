// Bộ sinh số ngẫu nhiên giả lập Mulberry32 tất định 100%
// Không dùng Math.random(), bảo đảm tái hiện trận đấu hoàn toàn qua seed

export function createRng(seed = 1) {
  let s = (seed >>> 0) || 1;

  return {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },

    range(a, b) {
      return a + (b - a) * this.next();
    },

    int(a, b) {
      return Math.floor(this.range(a, b + 1));
    }
  };
}
