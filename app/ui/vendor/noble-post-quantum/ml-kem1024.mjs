/*! @noble/post-quantum v0.8.1 (ml_kem1024 only), bundled with @noble/hashes v2.5.1 | MIT License (c) Paul Miller (paulmillr.com) | https://github.com/paulmillr/noble-post-quantum | vendored for ParakeetWeb: esbuild entry.js --bundle --format=esm --target=es2020 --legal-comments=inline, exports a frozen ml_kem1024 { keygen, encapsulate, decapsulate, lengths } */
// node_modules/@noble/hashes/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
}
var atitle = (title) => title ? `"${title}" ` : "";
function anumber(n, title = "") {
  if (typeof n !== "number")
    throw new TypeError(atitle(title) + "expected number, got " + typeof n);
  if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
  return n;
}
function abytes(value, length, title = "") {
  if (isBytes(value) && (length === void 0 || value.length === length))
    return value;
  if (length !== void 0)
    anumber(length, "length");
  const bytes = isBytes(value);
  const ofLen = length !== void 0 ? ` of length ${length}` : "";
  const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
  const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
  if (!bytes)
    throw new TypeError(message);
  throw new RangeError(message);
}
function randomBytes(bytesLength = 32) {
  anumber(bytesLength, "bytesLength");
  const cr = typeof globalThis === "object" ? globalThis.crypto : null;
  if (typeof cr?.getRandomValues !== "function")
    throw new Error("crypto.getRandomValues must be defined");
  if (bytesLength > 65536)
    throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
  return cr.getRandomValues(new Uint8Array(bytesLength));
}

// node_modules/@noble/hashes/sha3.js
var SHA3_IOTA = /* @__PURE__ */ (() => {
  const t = new Int32Array(48);
  for (let round = 0, R = 1; round < 24; round++) {
    for (let j = 0; j < 7; j++) {
      R = (R << 1 ^ (R >> 7) * 113) & 255;
      if (R & 2) {
        if (j === 0)
          t[round] ^= 1;
        else
          t[round + 24] ^= 1 << (1 << j - 1) - 1;
      }
    }
  }
  return t;
})();
var rotl = (x, s) => x << s | x >>> 32 - s;
function _keccakP1600BI(s, t, rounds = 24) {
  let v;
  let c0, c1, c2, c3, c4;
  let c5, c6, c7, c8, c9;
  let d0, d1, d2, d3, d4;
  let d5, d6, d7, d8, d9;
  let e0, e1, e2, e3, e4;
  c0 = s[0] ^ s[10] ^ s[20] ^ s[30] ^ s[40];
  c1 = s[1] ^ s[11] ^ s[21] ^ s[31] ^ s[41];
  c2 = s[2] ^ s[12] ^ s[22] ^ s[32] ^ s[42];
  c3 = s[3] ^ s[13] ^ s[23] ^ s[33] ^ s[43];
  c4 = s[4] ^ s[14] ^ s[24] ^ s[34] ^ s[44];
  c5 = s[5] ^ s[15] ^ s[25] ^ s[35] ^ s[45];
  c6 = s[6] ^ s[16] ^ s[26] ^ s[36] ^ s[46];
  c7 = s[7] ^ s[17] ^ s[27] ^ s[37] ^ s[47];
  c8 = s[8] ^ s[18] ^ s[28] ^ s[38] ^ s[48];
  c9 = s[9] ^ s[19] ^ s[29] ^ s[39] ^ s[49];
  const start = 24 - rounds;
  for (let round = start & ~1; round < 24; round++) {
    if (round < start)
      t.set(s);
    else {
      const a = s, b = t;
      d0 = rotl(c3, 1) ^ c8;
      d1 = c2 ^ c9;
      d2 = rotl(c5, 1) ^ c0;
      d3 = c4 ^ c1;
      d4 = rotl(c7, 1) ^ c2;
      d5 = c6 ^ c3;
      d6 = rotl(c9, 1) ^ c4;
      d7 = c8 ^ c5;
      d8 = rotl(c1, 1) ^ c6;
      d9 = c0 ^ c7;
      e0 = a[0] ^ d0;
      e1 = rotl(a[12] ^ d2, 22);
      e2 = rotl(a[25] ^ d5, 22);
      e3 = rotl(a[37] ^ d7, 11);
      e4 = rotl(a[48] ^ d8, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round];
      b[0] = v;
      c0 = v;
      v = e1 ^ ~e2 & e3;
      b[2] = v;
      c2 = v;
      v = ~e2 ^ (e3 | e4);
      b[4] = v;
      c4 = v;
      v = e3 ^ e4 & e0;
      b[6] = v;
      c6 = v;
      v = e4 ^ (e0 | e1);
      b[8] = v;
      c8 = v;
      e0 = rotl(a[6] ^ d6, 14);
      e1 = rotl(a[18] ^ d8, 10);
      e2 = rotl(a[21] ^ d1, 2);
      e3 = rotl(a[33] ^ d3, 23);
      e4 = rotl(a[45] ^ d5, 31);
      v = e0 ^ e1 & e2;
      b[10] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[12] = v;
      c2 ^= v;
      v = e2 ^ (~e3 | e4);
      b[14] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[16] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[18] = v;
      c8 ^= v;
      e0 = rotl(a[3] ^ d3, 1);
      e1 = rotl(a[14] ^ d4, 3);
      e2 = rotl(a[27] ^ d7, 13);
      e3 = rotl(a[38] ^ d8, 4);
      e4 = rotl(a[40] ^ d0, 9);
      v = e0 ^ e1 & e2;
      b[20] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[22] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[24] = v;
      c4 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[26] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[28] = v;
      c8 ^= v;
      e0 = rotl(a[9] ^ d9, 14);
      e1 = rotl(a[10] ^ d0, 18);
      e2 = rotl(a[22] ^ d2, 5);
      e3 = rotl(a[35] ^ d5, 8);
      e4 = rotl(a[46] ^ d6, 28);
      v = e0 ^ (e1 | e2);
      b[30] = v;
      c0 ^= v;
      v = e1 ^ e2 & ~e3;
      b[32] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[34] = v;
      c4 ^= v;
      v = e3 ^ (e4 | e0);
      b[36] = v;
      c6 ^= v;
      v = e4 ^ e0 & e1;
      b[38] = v;
      c8 ^= v;
      e0 = rotl(a[4] ^ d4, 31);
      e1 = rotl(a[17] ^ d7, 28);
      e2 = rotl(a[29] ^ d9, 20);
      e3 = rotl(a[31] ^ d1, 21);
      e4 = rotl(a[42] ^ d2, 1);
      v = e0 ^ e1 & e2;
      b[40] = v;
      c0 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[42] = v;
      c2 ^= v;
      v = e2 ^ (e3 | e4);
      b[44] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[46] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[48] = v;
      c8 ^= v;
      e0 = a[1] ^ d1;
      e1 = rotl(a[13] ^ d3, 22);
      e2 = rotl(a[24] ^ d4, 21);
      e3 = rotl(a[36] ^ d6, 10);
      e4 = rotl(a[49] ^ d9, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round + 24];
      b[1] = v;
      c1 = v;
      v = e1 ^ ~e2 & e3;
      b[3] = v;
      c3 = v;
      v = ~e2 ^ (e3 | e4);
      b[5] = v;
      c5 = v;
      v = e3 ^ e4 & e0;
      b[7] = v;
      c7 = v;
      v = e4 ^ (e0 | e1);
      b[9] = v;
      c9 = v;
      e0 = rotl(a[7] ^ d7, 14);
      e1 = rotl(a[19] ^ d9, 10);
      e2 = rotl(a[20] ^ d0, 1);
      e3 = rotl(a[32] ^ d2, 22);
      e4 = rotl(a[44] ^ d4, 30);
      v = e0 ^ e1 & e2;
      b[11] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[13] = v;
      c3 ^= v;
      v = e2 ^ (~e3 | e4);
      b[15] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[17] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[19] = v;
      c9 ^= v;
      e0 = a[2] ^ d2;
      e1 = rotl(a[15] ^ d5, 3);
      e2 = rotl(a[26] ^ d6, 12);
      e3 = rotl(a[39] ^ d9, 4);
      e4 = rotl(a[41] ^ d1, 9);
      v = e0 ^ e1 & e2;
      b[21] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[23] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[25] = v;
      c5 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[27] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[29] = v;
      c9 ^= v;
      e0 = rotl(a[8] ^ d8, 13);
      e1 = rotl(a[11] ^ d1, 18);
      e2 = rotl(a[23] ^ d3, 5);
      e3 = rotl(a[34] ^ d4, 7);
      e4 = rotl(a[47] ^ d7, 28);
      v = e0 ^ (e1 | e2);
      b[31] = v;
      c1 ^= v;
      v = e1 ^ e2 & ~e3;
      b[33] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[35] = v;
      c5 ^= v;
      v = e3 ^ (e4 | e0);
      b[37] = v;
      c7 ^= v;
      v = e4 ^ e0 & e1;
      b[39] = v;
      c9 ^= v;
      e0 = rotl(a[5] ^ d5, 31);
      e1 = rotl(a[16] ^ d6, 27);
      e2 = rotl(a[28] ^ d8, 19);
      e3 = rotl(a[30] ^ d0, 20);
      e4 = rotl(a[43] ^ d3, 1);
      v = e0 ^ e1 & e2;
      b[41] = v;
      c1 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[43] = v;
      c3 ^= v;
      v = e2 ^ (e3 | e4);
      b[45] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[47] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[49] = v;
      c9 ^= v;
    }
    round++;
    {
      const a = t, b = s;
      d0 = rotl(c3, 1) ^ c8;
      d1 = c2 ^ c9;
      d2 = rotl(c5, 1) ^ c0;
      d3 = c4 ^ c1;
      d4 = rotl(c7, 1) ^ c2;
      d5 = c6 ^ c3;
      d6 = rotl(c9, 1) ^ c4;
      d7 = c8 ^ c5;
      d8 = rotl(c1, 1) ^ c6;
      d9 = c0 ^ c7;
      e0 = a[0] ^ d0;
      e1 = rotl(a[12] ^ d2, 22);
      e2 = rotl(a[25] ^ d5, 22);
      e3 = rotl(a[37] ^ d7, 11);
      e4 = rotl(a[48] ^ d8, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round];
      b[0] = v;
      c0 = v;
      v = e1 ^ ~e2 & e3;
      b[2] = v;
      c2 = v;
      v = ~e2 ^ (e3 | e4);
      b[4] = v;
      c4 = v;
      v = e3 ^ e4 & e0;
      b[6] = v;
      c6 = v;
      v = e4 ^ (e0 | e1);
      b[8] = v;
      c8 = v;
      e0 = rotl(a[6] ^ d6, 14);
      e1 = rotl(a[18] ^ d8, 10);
      e2 = rotl(a[21] ^ d1, 2);
      e3 = rotl(a[33] ^ d3, 23);
      e4 = rotl(a[45] ^ d5, 31);
      v = e0 ^ e1 & e2;
      b[10] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[12] = v;
      c2 ^= v;
      v = e2 ^ (~e3 | e4);
      b[14] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[16] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[18] = v;
      c8 ^= v;
      e0 = rotl(a[3] ^ d3, 1);
      e1 = rotl(a[14] ^ d4, 3);
      e2 = rotl(a[27] ^ d7, 13);
      e3 = rotl(a[38] ^ d8, 4);
      e4 = rotl(a[40] ^ d0, 9);
      v = e0 ^ e1 & e2;
      b[20] = v;
      c0 ^= v;
      v = e1 ^ (e2 | e3);
      b[22] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[24] = v;
      c4 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[26] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[28] = v;
      c8 ^= v;
      e0 = rotl(a[9] ^ d9, 14);
      e1 = rotl(a[10] ^ d0, 18);
      e2 = rotl(a[22] ^ d2, 5);
      e3 = rotl(a[35] ^ d5, 8);
      e4 = rotl(a[46] ^ d6, 28);
      v = e0 ^ (e1 | e2);
      b[30] = v;
      c0 ^= v;
      v = e1 ^ e2 & ~e3;
      b[32] = v;
      c2 ^= v;
      v = e2 ^ e3 & e4;
      b[34] = v;
      c4 ^= v;
      v = e3 ^ (e4 | e0);
      b[36] = v;
      c6 ^= v;
      v = e4 ^ e0 & e1;
      b[38] = v;
      c8 ^= v;
      e0 = rotl(a[4] ^ d4, 31);
      e1 = rotl(a[17] ^ d7, 28);
      e2 = rotl(a[29] ^ d9, 20);
      e3 = rotl(a[31] ^ d1, 21);
      e4 = rotl(a[42] ^ d2, 1);
      v = e0 ^ e1 & e2;
      b[40] = v;
      c0 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[42] = v;
      c2 ^= v;
      v = e2 ^ (e3 | e4);
      b[44] = v;
      c4 ^= v;
      v = e3 ^ e4 & e0;
      b[46] = v;
      c6 ^= v;
      v = e4 ^ (e0 | e1);
      b[48] = v;
      c8 ^= v;
      e0 = a[1] ^ d1;
      e1 = rotl(a[13] ^ d3, 22);
      e2 = rotl(a[24] ^ d4, 21);
      e3 = rotl(a[36] ^ d6, 10);
      e4 = rotl(a[49] ^ d9, 7);
      v = e0 ^ e1 & e2 ^ SHA3_IOTA[round + 24];
      b[1] = v;
      c1 = v;
      v = e1 ^ ~e2 & e3;
      b[3] = v;
      c3 = v;
      v = ~e2 ^ (e3 | e4);
      b[5] = v;
      c5 = v;
      v = e3 ^ e4 & e0;
      b[7] = v;
      c7 = v;
      v = e4 ^ (e0 | e1);
      b[9] = v;
      c9 = v;
      e0 = rotl(a[7] ^ d7, 14);
      e1 = rotl(a[19] ^ d9, 10);
      e2 = rotl(a[20] ^ d0, 1);
      e3 = rotl(a[32] ^ d2, 22);
      e4 = rotl(a[44] ^ d4, 30);
      v = e0 ^ e1 & e2;
      b[11] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[13] = v;
      c3 ^= v;
      v = e2 ^ (~e3 | e4);
      b[15] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[17] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[19] = v;
      c9 ^= v;
      e0 = a[2] ^ d2;
      e1 = rotl(a[15] ^ d5, 3);
      e2 = rotl(a[26] ^ d6, 12);
      e3 = rotl(a[39] ^ d9, 4);
      e4 = rotl(a[41] ^ d1, 9);
      v = e0 ^ e1 & e2;
      b[21] = v;
      c1 ^= v;
      v = e1 ^ (e2 | e3);
      b[23] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[25] = v;
      c5 ^= v;
      v = e3 ^ (e4 | ~e0);
      b[27] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[29] = v;
      c9 ^= v;
      e0 = rotl(a[8] ^ d8, 13);
      e1 = rotl(a[11] ^ d1, 18);
      e2 = rotl(a[23] ^ d3, 5);
      e3 = rotl(a[34] ^ d4, 7);
      e4 = rotl(a[47] ^ d7, 28);
      v = e0 ^ (e1 | e2);
      b[31] = v;
      c1 ^= v;
      v = e1 ^ e2 & ~e3;
      b[33] = v;
      c3 ^= v;
      v = e2 ^ e3 & e4;
      b[35] = v;
      c5 ^= v;
      v = e3 ^ (e4 | e0);
      b[37] = v;
      c7 ^= v;
      v = e4 ^ e0 & e1;
      b[39] = v;
      c9 ^= v;
      e0 = rotl(a[5] ^ d5, 31);
      e1 = rotl(a[16] ^ d6, 27);
      e2 = rotl(a[28] ^ d8, 19);
      e3 = rotl(a[30] ^ d0, 20);
      e4 = rotl(a[43] ^ d3, 1);
      v = e0 ^ e1 & e2;
      b[41] = v;
      c1 ^= v;
      v = e1 ^ (e2 | ~e3);
      b[43] = v;
      c3 ^= v;
      v = e2 ^ (e3 | e4);
      b[45] = v;
      c5 ^= v;
      v = e3 ^ e4 & e0;
      b[47] = v;
      c7 ^= v;
      v = e4 ^ (e0 | e1);
      b[49] = v;
      c9 ^= v;
    }
  }
}
var setBytes = Uint8Array.prototype.set;

// node_modules/@noble/post-quantum/_hashes.js
/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */
var KECCAK_LC_MASK = 4342146;
function unshuffle32(x) {
  let t = (x ^ x >>> 1) & 572662306;
  x ^= t ^ t << 1;
  t = (x ^ x >>> 2) & 202116108;
  x ^= t ^ t << 2;
  t = (x ^ x >>> 4) & 15728880;
  x ^= t ^ t << 4;
  t = (x ^ x >>> 8) & 65280;
  return x ^ t ^ t << 8;
}
function shuffle32(x) {
  let t = (x ^ x >>> 8) & 65280;
  x ^= t ^ t << 8;
  t = (x ^ x >>> 4) & 15728880;
  x ^= t ^ t << 4;
  t = (x ^ x >>> 2) & 202116108;
  x ^= t ^ t << 2;
  t = (x ^ x >>> 1) & 572662306;
  return x ^ t ^ t << 1;
}
function initLCState(s) {
  s.fill(0);
  s[2] = -1;
  s[3] = -1;
  s[14] = -1;
  s[15] = -1;
  s[16] = -1;
  s[17] = -1;
  s[28] = -1;
  s[29] = -1;
  s[34] = -1;
  s[35] = -1;
  s[44] = -1;
  s[45] = -1;
}
function xorBytesBI(s, dstWord, src, srcOff, lanes) {
  for (let i = 0; i < lanes; i++, dstWord += 2, srcOff += 8) {
    const lo = unshuffle32(src[srcOff] | src[srcOff + 1] << 8 | src[srcOff + 2] << 16 | src[srcOff + 3] << 24);
    const hi = unshuffle32(src[srcOff + 4] | src[srcOff + 5] << 8 | src[srcOff + 6] << 16 | src[srcOff + 7] << 24);
    s[dstWord] ^= lo & 65535 | hi << 16;
    s[dstWord + 1] ^= lo >>> 16 | hi & 4294901760;
  }
}
function writeBILane(dst, dstOff, ev, od) {
  const lo = shuffle32(ev & 65535 | od << 16);
  const hi = shuffle32(ev >>> 16 | od & 4294901760);
  dst[dstOff] = lo;
  dst[dstOff + 1] = lo >>> 8;
  dst[dstOff + 2] = lo >>> 16;
  dst[dstOff + 3] = lo >>> 24;
  dst[dstOff + 4] = hi;
  dst[dstOff + 5] = hi >>> 8;
  dst[dstOff + 6] = hi >>> 16;
  dst[dstOff + 7] = hi >>> 24;
}
function writeBIState(dst, dstOff, s, nLanes) {
  writeBILane(dst, dstOff, s[0], s[1]);
  writeBILane(dst, dstOff + 8, ~s[2], ~s[3]);
  if (nLanes >= 3)
    writeBILane(dst, dstOff + 16, s[4], s[5]);
  if (nLanes === 4)
    writeBILane(dst, dstOff + 24, s[6], s[7]);
}
function unpackBILanes(dst, dstOff, s, lanes) {
  for (let lane = 0; lane < lanes; lane++) {
    const m = KECCAK_LC_MASK >>> lane & 1 ? -1 : 0;
    writeBILane(dst, dstOff + (lane << 3), s[lane << 1] ^ m, s[(lane << 1) + 1] ^ m);
  }
}
function keccakAbsorbBI(s, t, buf, rate, ds, in1, in2 = null, in3 = null) {
  const rateLanes = rate >>> 3;
  initLCState(s);
  let pos = 0;
  const absorb = (src) => {
    let off = 0;
    const len = src.length;
    if (pos > 0) {
      const need = rate - pos;
      if (len < need) {
        buf.set(src, pos);
        pos += len;
        return;
      }
      buf.set(src.subarray(0, need), pos);
      xorBytesBI(s, 0, buf, 0, rateLanes);
      _keccakP1600BI(s, t);
      off = need;
      pos = 0;
    }
    while (off + rate <= len) {
      xorBytesBI(s, 0, src, off, rateLanes);
      _keccakP1600BI(s, t);
      off += rate;
    }
    if (off < len) {
      buf.set(src.subarray(off), 0);
      pos = len - off;
    }
  };
  absorb(in1);
  if (in2 !== null)
    absorb(in2);
  if (in3 !== null)
    absorb(in3);
  const tailLanes = pos + 8 >>> 3;
  buf.fill(0, pos, tailLanes << 3);
  buf[pos] = pos === rate - 1 ? ds | 128 : ds;
  xorBytesBI(s, 0, buf, 0, tailLanes);
  if (pos < rate - 1)
    s[(rateLanes << 1) - 1] ^= 2147483648 | 0;
  _keccakP1600BI(s, t);
}

// node_modules/@noble/post-quantum/utils.js
/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */
var abytesDoc = abytes;
var randomBytes2 = randomBytes;
function equalBytes(a, b) {
  a = abytes(a);
  b = abytes(b);
  if (a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++)
    diff |= a[i] ^ b[i];
  return diff === 0;
}
function copyBytes(bytes) {
  return new Uint8Array(abytes(bytes));
}
function cleanBytes(...list) {
  for (const t of list) {
    if (Array.isArray(t))
      for (const b of t)
        b.fill(0);
    else if (t)
      t.fill(0);
  }
}

// node_modules/@noble/post-quantum/ml-kem.js
/*! noble-post-quantum - MIT License (c) 2024 Paul Miller (paulmillr.com) */
var N = 256;
var Q = 3329;
var Q_HALF = 1664;
var F = 3303;
var ROOT_OF_UNITY = 17;
var QINV = -3327;
var F_MONT = 512;
var PARAMS = /* @__PURE__ */ (() => Object.freeze({
  512: Object.freeze({ N, Q, K: 2, ETA1: 3, ETA2: 2, du: 10, dv: 4, RBGstrength: 128 }),
  768: Object.freeze({ N, Q, K: 3, ETA1: 2, ETA2: 2, du: 10, dv: 4, RBGstrength: 192 }),
  1024: Object.freeze({ N, Q, K: 4, ETA1: 2, ETA2: 2, du: 11, dv: 5, RBGstrength: 256 })
}))();
var NTT_TABLES = /* @__PURE__ */ (() => {
  const cmodQ = (x) => {
    const r = (x % Q + Q) % Q;
    return r > Q_HALF ? r - Q : r;
  };
  const pows = new Uint16Array(128);
  let p = 1;
  for (let i = 0; i < 128; i++) {
    pows[i] = p;
    p = p * ROOT_OF_UNITY % Q;
  }
  const zetasMont = new Int16Array(128);
  let z1 = 0;
  for (let i = 0; i < 128; i++) {
    let brv = 0;
    for (let b = 0, x = i; b < 7; b++, x >>= 1)
      brv = brv << 1 | x & 1;
    const z = pows[brv];
    if (i === 1)
      z1 = z;
    zetasMont[i] = cmodQ(z * 65536);
  }
  const gammasMont = new Int16Array(128);
  for (let i = 0; i < 128; i++) {
    const zm = zetasMont[64 + (i >> 1)];
    gammasMont[i] = i & 1 ? -zm : zm;
  }
  const z1fMont = cmodQ(z1 * F * 65536);
  return { zetasMont, gammasMont, z1fMont };
})();
function nttForward(a, off) {
  const { zetasMont } = NTT_TABLES;
  let k = 0;
  for (let len = 128; len >= 8; len >>= 2) {
    const half = len >> 1, step = len << 1;
    for (let start = 0; start < N; start += step) {
      const z0 = zetasMont[++k], k1 = k << 1;
      const z1 = zetasMont[k1], z2 = zetasMont[k1 + 1];
      for (let j = off + start, end = off + start + half; j < end; j++) {
        const j1 = j + half, j2 = j + len, j3 = j2 + half;
        const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
        const p2 = Math.imul(x2, z0);
        const t2 = p2 - Math.imul(Math.imul(p2, QINV) << 16 >> 16, Q) >> 16;
        const p3 = Math.imul(x3, z0);
        const t3 = p3 - Math.imul(Math.imul(p3, QINV) << 16 >> 16, Q) >> 16;
        const y0 = x0 + t2 | 0, y2 = x0 - t2 | 0, y1 = x1 + t3 | 0, y3 = x1 - t3 | 0;
        const q1 = Math.imul(y1, z1);
        const u1 = q1 - Math.imul(Math.imul(q1, QINV) << 16 >> 16, Q) >> 16;
        const q3 = Math.imul(y3, z2);
        const u3 = q3 - Math.imul(Math.imul(q3, QINV) << 16 >> 16, Q) >> 16;
        a[j] = y0 + u1 | 0;
        a[j1] = y0 - u1 | 0;
        a[j2] = y2 + u3 | 0;
        a[j3] = y2 - u3 | 0;
      }
    }
    k += N / len;
  }
  for (let start = 0; start < N; start += 4) {
    const z = zetasMont[++k], j = off + start;
    const x0 = a[j], x2 = a[j + 2], p0 = Math.imul(x2, z);
    const t0 = p0 - Math.imul(Math.imul(p0, QINV) << 16 >> 16, Q) >> 16;
    a[j] = x0 + t0 | 0;
    a[j + 2] = x0 - t0 | 0;
    const x1 = a[j + 1], x3 = a[j + 3], p1 = Math.imul(x3, z);
    const t1 = p1 - Math.imul(Math.imul(p1, QINV) << 16 >> 16, Q) >> 16;
    a[j + 1] = x1 + t1 | 0;
    a[j + 3] = x1 - t1 | 0;
  }
}
function nttInverse(a, off) {
  const { zetasMont, z1fMont } = NTT_TABLES;
  let k = 127;
  for (let start = 0; start < N; start += 4) {
    const z = zetasMont[k--], j = off + start;
    const x0 = a[j], x2 = a[j + 2], d0 = x2 - x0 | 0, p0 = Math.imul(d0, z);
    a[j] = x0 + x2 | 0;
    a[j + 2] = p0 - Math.imul(Math.imul(p0, QINV) << 16 >> 16, Q) >> 16;
    const x1 = a[j + 1], x3 = a[j + 3], d1 = x3 - x1 | 0, p1 = Math.imul(d1, z);
    a[j + 1] = x1 + x3 | 0;
    a[j + 3] = p1 - Math.imul(Math.imul(p1, QINV) << 16 >> 16, Q) >> 16;
  }
  for (let len = 4; len <= 16; len <<= 2) {
    const dbl = len << 1, step = len << 2;
    for (let start = 0, kp = 128 / len - 1; start < N; start += step, kp--) {
      const kR = kp << 1, kL = kR + 1;
      const zL2 = zetasMont[kL], zR2 = zetasMont[kR], zP = zetasMont[kp];
      for (let j = off + start, end = off + start + len; j < end; j++) {
        const j1 = j + len, j2 = j + dbl, j3 = j2 + len;
        const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
        const y0 = x0 + x1 | 0, d0 = x1 - x0 | 0, p0 = Math.imul(d0, zL2);
        const y1 = p0 - Math.imul(Math.imul(p0, QINV) << 16 >> 16, Q) >> 16;
        const y2 = x2 + x3 | 0, d1 = x3 - x2 | 0, p1 = Math.imul(d1, zR2);
        const y3 = p1 - Math.imul(Math.imul(p1, QINV) << 16 >> 16, Q) >> 16;
        a[j] = y0 + y2 | 0;
        const d2 = y2 - y0 | 0, p2 = Math.imul(d2, zP);
        a[j2] = p2 - Math.imul(Math.imul(p2, QINV) << 16 >> 16, Q) >> 16;
        a[j1] = y1 + y3 | 0;
        const d3 = y3 - y1 | 0, p3 = Math.imul(d3, zP);
        a[j3] = p3 - Math.imul(Math.imul(p3, QINV) << 16 >> 16, Q) >> 16;
      }
    }
  }
  const zL = zetasMont[3], zR = zetasMont[2];
  for (let j = off, end = off + 64; j < end; j++) {
    const j1 = j + 64, j2 = j + 128, j3 = j + 192;
    const x0 = a[j], x1 = a[j1], x2 = a[j2], x3 = a[j3];
    const y0 = x0 + x1 | 0, d0 = x1 - x0 | 0, p0 = Math.imul(d0, zL);
    const y1 = p0 - Math.imul(Math.imul(p0, QINV) << 16 >> 16, Q) >> 16;
    const y2 = x2 + x3 | 0, d1 = x3 - x2 | 0, p1 = Math.imul(d1, zR);
    const y3 = p1 - Math.imul(Math.imul(p1, QINV) << 16 >> 16, Q) >> 16;
    const s0 = y0 + y2 | 0, pS0 = Math.imul(s0, F_MONT);
    a[j] = pS0 - Math.imul(Math.imul(pS0, QINV) << 16 >> 16, Q) >> 16;
    const d2 = y2 - y0 | 0, pD2 = Math.imul(d2, z1fMont);
    a[j2] = pD2 - Math.imul(Math.imul(pD2, QINV) << 16 >> 16, Q) >> 16;
    const s1 = y1 + y3 | 0, pS1 = Math.imul(s1, F_MONT);
    a[j1] = pS1 - Math.imul(Math.imul(pS1, QINV) << 16 >> 16, Q) >> 16;
    const d3 = y3 - y1 | 0, pD3 = Math.imul(d3, z1fMont);
    a[j3] = pD3 - Math.imul(Math.imul(pD3, QINV) << 16 >> 16, Q) >> 16;
  }
}
function pack12(out, outOff, p, pOff) {
  for (let i = 0; i < 128; i++) {
    const j = pOff + (i << 1), o = outOff + i * 3;
    const t0 = p[j], t1 = p[j + 1];
    out[o] = t0;
    out[o + 1] = t0 >> 8 | t1 << 4;
    out[o + 2] = t1 >> 4;
  }
}
function unpack12(out, outOff, src, srcOff) {
  for (let i = 0; i < 128; i++) {
    const j = outOff + (i << 1), o = srcOff + i * 3;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2];
    const d0 = (b0 | (b1 & 15) << 8) - Q, d1 = (b1 >> 4 | b2 << 4) - Q;
    out[j] = d0 + (d0 >> 31 & Q);
    out[j + 1] = d1 + (d1 >> 31 & Q);
  }
}
function unpack12Checked(out, outOff, src, srcOff, fn) {
  for (let i = 0; i < 128; i++) {
    const j = outOff + (i << 1), o = srcOff + i * 3;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2];
    const t0 = b0 | (b1 & 15) << 8, t1 = b1 >> 4 | b2 << 4;
    if (t0 >= Q || t1 >= Q)
      throw new Error(`ML-KEM.${fn}: wrong publicKey modulus`);
    out[j] = t0;
    out[j + 1] = t1;
  }
}
function compressPack1(out, outOff, p) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = outOff + i;
    const t0 = (p[j] - 833 ^ p[j] - 2497) >>> 31, t1 = (p[j + 1] - 833 ^ p[j + 1] - 2497) >>> 31, t2 = (p[j + 2] - 833 ^ p[j + 2] - 2497) >>> 31, t3 = (p[j + 3] - 833 ^ p[j + 3] - 2497) >>> 31, t4 = (p[j + 4] - 833 ^ p[j + 4] - 2497) >>> 31, t5 = (p[j + 5] - 833 ^ p[j + 5] - 2497) >>> 31, t6 = (p[j + 6] - 833 ^ p[j + 6] - 2497) >>> 31, t7 = (p[j + 7] - 833 ^ p[j + 7] - 2497) >>> 31;
    out[o] = t0 | t1 << 1 | t2 << 2 | t3 << 3 | t4 << 4 | t5 << 5 | t6 << 6 | t7 << 7;
  }
}
function unpackDecompress1(out, src, srcOff) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = srcOff + i;
    const b0 = src[o];
    out[j] = -(b0 & 1) & 1665;
    out[j + 1] = -(b0 >> 1 & 1) & 1665;
    out[j + 2] = -(b0 >> 2 & 1) & 1665;
    out[j + 3] = -(b0 >> 3 & 1) & 1665;
    out[j + 4] = -(b0 >> 4 & 1) & 1665;
    out[j + 5] = -(b0 >> 5 & 1) & 1665;
    out[j + 6] = -(b0 >> 6 & 1) & 1665;
    out[j + 7] = -(b0 >> 7) & 1665;
  }
}
function compressPack5(out, outOff, p) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = outOff + i * 5;
    const t0 = Math.imul(p[j], 2520) + 131068 >>> 18 & 31, t1 = Math.imul(p[j + 1], 2520) + 131068 >>> 18 & 31, t2 = Math.imul(p[j + 2], 2520) + 131068 >>> 18 & 31, t3 = Math.imul(p[j + 3], 2520) + 131068 >>> 18 & 31, t4 = Math.imul(p[j + 4], 2520) + 131068 >>> 18 & 31, t5 = Math.imul(p[j + 5], 2520) + 131068 >>> 18 & 31, t6 = Math.imul(p[j + 6], 2520) + 131068 >>> 18 & 31, t7 = Math.imul(p[j + 7], 2520) + 131068 >>> 18 & 31;
    out[o] = t0 | t1 << 5;
    out[o + 1] = t1 >> 3 | t2 << 2 | t3 << 7;
    out[o + 2] = t3 >> 1 | t4 << 4;
    out[o + 3] = t4 >> 4 | t5 << 1 | t6 << 6;
    out[o + 4] = t6 >> 2 | t7 << 3;
  }
}
function unpackDecompress5(out, src, srcOff) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = srcOff + i * 5;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4];
    out[j] = Math.imul(b0 & 31, Q) + 16 >>> 5;
    out[j + 1] = Math.imul(b0 >> 5 | (b1 & 3) << 3, Q) + 16 >>> 5;
    out[j + 2] = Math.imul(b1 >> 2 & 31, Q) + 16 >>> 5;
    out[j + 3] = Math.imul(b1 >> 7 | (b2 & 15) << 1, Q) + 16 >>> 5;
    out[j + 4] = Math.imul(b2 >> 4 | (b3 & 1) << 4, Q) + 16 >>> 5;
    out[j + 5] = Math.imul(b3 >> 1 & 31, Q) + 16 >>> 5;
    out[j + 6] = Math.imul(b3 >> 6 | (b4 & 7) << 2, Q) + 16 >>> 5;
    out[j + 7] = Math.imul(b4 >> 3, Q) + 16 >>> 5;
  }
}
function compress11(x) {
  const u = (x << 11) + 1664, q = Math.imul(u >> 8, 20158) >> 18;
  return q + (3328 - (u - Math.imul(q, Q)) >>> 31) & 2047;
}
function compressPack11(out, outOff, p) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = outOff + i * 11;
    const t0 = compress11(p[j]), t1 = compress11(p[j + 1]), t2 = compress11(p[j + 2]), t3 = compress11(p[j + 3]), t4 = compress11(p[j + 4]), t5 = compress11(p[j + 5]), t6 = compress11(p[j + 6]), t7 = compress11(p[j + 7]);
    out[o] = t0;
    out[o + 1] = t0 >> 8 | t1 << 3;
    out[o + 2] = t1 >> 5 | t2 << 6;
    out[o + 3] = t2 >> 2;
    out[o + 4] = t2 >> 10 | t3 << 1;
    out[o + 5] = t3 >> 7 | t4 << 4;
    out[o + 6] = t4 >> 4 | t5 << 7;
    out[o + 7] = t5 >> 1;
    out[o + 8] = t5 >> 9 | t6 << 2;
    out[o + 9] = t6 >> 6 | t7 << 5;
    out[o + 10] = t7 >> 3;
  }
}
function unpackDecompress11(out, src, srcOff) {
  for (let i = 0; i < 32; i++) {
    const j = i << 3, o = srcOff + i * 11;
    const b0 = src[o], b1 = src[o + 1], b2 = src[o + 2], b3 = src[o + 3], b4 = src[o + 4], b5 = src[o + 5], b6 = src[o + 6], b7 = src[o + 7], b8 = src[o + 8], b9 = src[o + 9], b10 = src[o + 10];
    out[j] = Math.imul(b0 | (b1 & 7) << 8, Q) + 1024 >>> 11;
    out[j + 1] = Math.imul(b1 >> 3 | (b2 & 63) << 5, Q) + 1024 >>> 11;
    out[j + 2] = Math.imul(b2 >> 6 | b3 << 2 | (b4 & 1) << 10, Q) + 1024 >>> 11;
    out[j + 3] = Math.imul(b4 >> 1 | (b5 & 15) << 7, Q) + 1024 >>> 11;
    out[j + 4] = Math.imul(b5 >> 4 | (b6 & 127) << 4, Q) + 1024 >>> 11;
    out[j + 5] = Math.imul(b6 >> 7 | b7 << 1 | (b8 & 3) << 9, Q) + 1024 >>> 11;
    out[j + 6] = Math.imul(b8 >> 2 | (b9 & 31) << 6, Q) + 1024 >>> 11;
    out[j + 7] = Math.imul(b9 >> 5 | b10 << 3, Q) + 1024 >>> 11;
  }
}
function barrettCanon(v) {
  const q = Math.imul(v, 20159) + 33554432 >> 26;
  const r = v - Math.imul(q, Q) | 0;
  return r + (r >> 31 & Q) | 0;
}
function barrettLarge(v) {
  const q1 = Math.imul(v >> 14, 20159) + 2048 >> 12;
  const r1 = v - Math.imul(q1, Q) | 0;
  const q2 = Math.imul(r1, 20159) + 33554432 >> 26;
  return r1 - Math.imul(q2, Q) | 0;
}
function canonModQ(v) {
  const r = barrettLarge(v);
  return r + (r >> 31 & Q) | 0;
}
function baseMulAccum(acc, a, aOff, b, bOff) {
  const { gammasMont } = NTT_TABLES;
  for (let i = 0; i < 128; i++) {
    const i2 = i << 1;
    const a0 = a[aOff + i2];
    const a1 = a[aOff + i2 + 1];
    const b0 = b[bOff + i2];
    const b1 = b[bOff + i2 + 1];
    const p1 = Math.imul(a1, b1);
    const t1 = p1 - Math.imul(Math.imul(p1, QINV) << 16 >> 16, Q) >> 16;
    acc[i2] = acc[i2] + Math.imul(a0, b0) + Math.imul(t1, gammasMont[i]) | 0;
    acc[i2 + 1] = acc[i2 + 1] + Math.imul(a0, b1) + Math.imul(a1, b0) | 0;
  }
}
function precomputeBaseMulG(vec, outG, K) {
  const { gammasMont } = NTT_TABLES;
  for (let j = 0; j < K; j++) {
    const vOff = j * N;
    const gOff = j * 128;
    for (let i = 0; i < 128; i++) {
      const p = Math.imul(vec[vOff + (i << 1) + 1], gammasMont[i]);
      outG[gOff + i] = p - Math.imul(Math.imul(p, QINV) << 16 >> 16, Q) >> 16;
    }
  }
}
function baseMulAccumG(acc, a, b, bOff, bG, bGOff) {
  for (let i = 0; i < 128; i++) {
    const i2 = i << 1;
    const a0 = a[i2];
    const a1 = a[i2 + 1];
    const b0 = b[bOff + i2];
    const b1 = b[bOff + i2 + 1];
    acc[i2] = acc[i2] + Math.imul(a0, b0) + Math.imul(a1, bG[bGOff + i]) | 0;
    acc[i2 + 1] = acc[i2 + 1] + Math.imul(a0, b1) + Math.imul(a1, b0) | 0;
  }
}
function baseMulDotG(out, a, aBase, b, bG, K) {
  for (let i = 0; i < 128; i++) {
    const i2 = i << 1;
    let c0 = 0;
    let c1 = 0;
    for (let j = 0; j < K; j++) {
      const aj = aBase + j * N + i2;
      const bj = j * N + i2;
      const a0 = a[aj];
      const a1 = a[aj + 1];
      const b0 = b[bj];
      const b1 = b[bj + 1];
      c0 = c0 + Math.imul(a0, b0) + Math.imul(a1, bG[j * 128 + i]) | 0;
      c1 = c1 + Math.imul(a0, b1) + Math.imul(a1, b0) | 0;
    }
    out[i2] = barrettLarge(c0);
    out[i2 + 1] = barrettLarge(c1);
  }
}
function reducePolyForINTT(acc) {
  for (let i = 0; i < N; i++)
    acc[i] = barrettLarge(acc[i]);
}
function newSponge() {
  return {
    s: new Int32Array(50),
    t: new Int32Array(50),
    tpl: new Int32Array(50),
    b: new Uint8Array(192)
  };
}
function cleanSponge(sp) {
  cleanBytes(sp.s, sp.t, sp.tpl, sp.b);
}
function writeBIState64(dst, s) {
  writeBILane(dst, 0, s[0], s[1]);
  writeBILane(dst, 8, ~s[2], ~s[3]);
  writeBILane(dst, 16, s[4], s[5]);
  writeBILane(dst, 24, s[6], s[7]);
  writeBILane(dst, 32, s[8], s[9]);
  writeBILane(dst, 40, s[10], s[11]);
  writeBILane(dst, 48, s[12], s[13]);
  writeBILane(dst, 56, ~s[14], ~s[15]);
}
function hashG33(sp, seed, k, out) {
  const { s, t } = sp;
  initLCState(s);
  xorBytesBI(s, 0, seed, 0, 4);
  const lo4 = unshuffle32(k | 1536);
  s[8] ^= lo4 & 65535;
  s[9] ^= lo4 >>> 16;
  s[17] ^= 2147483648 | 0;
  _keccakP1600BI(s, t);
  writeBIState64(out, s);
}
function hashG64(sp, m, h, out) {
  const { s, t } = sp;
  initLCState(s);
  xorBytesBI(s, 0, m, 0, 4);
  xorBytesBI(s, 8, h, 0, 4);
  s[16] ^= 2;
  s[17] ^= 2147483649 | 0;
  _keccakP1600BI(s, t);
  writeBIState64(out, s);
}
function hashH(sp, ek, out) {
  keccakAbsorbBI(sp.s, sp.t, sp.b, 136, 6, ek);
  writeBIState(out, 0, sp.s, 4);
}
function hashJ(sp, z, ct, out) {
  keccakAbsorbBI(sp.s, sp.t, sp.b, 136, 31, z, ct);
  writeBIState(out, 0, sp.s, 4);
}
function initTpl32(tpl, seed, endWord) {
  initLCState(tpl);
  xorBytesBI(tpl, 0, seed, 0, 4);
  tpl[endWord] ^= 2147483648 | 0;
}
function sampleNTTFromTpl(sp, tpl, out, off, x, y) {
  const { s, t } = sp;
  s.set(tpl);
  const lo4 = unshuffle32(x | y << 8 | 2031616);
  s[8] ^= lo4 & 65535;
  s[9] ^= lo4 >>> 16;
  let j = 0;
  while (j < N) {
    _keccakP1600BI(s, t);
    for (let lane = 0; lane < 21 && j < N; lane += 3) {
      const i0 = lane << 1;
      const m0 = KECCAK_LC_MASK >>> lane & 1 ? -1 : 0;
      const e0 = s[i0] ^ m0, o0 = s[i0 + 1] ^ m0;
      const m1 = KECCAK_LC_MASK >>> lane + 1 & 1 ? -1 : 0;
      const e1 = s[i0 + 2] ^ m1, o1 = s[i0 + 3] ^ m1;
      const m2 = KECCAK_LC_MASK >>> lane + 2 & 1 ? -1 : 0;
      const e2 = s[i0 + 4] ^ m2, o2 = s[i0 + 5] ^ m2;
      if (j <= 240) {
        const w0 = shuffle32(e0 & 65535 | o0 << 16);
        const w1 = shuffle32(e0 >>> 16 | o0 & 4294901760);
        const w2 = shuffle32(e1 & 65535 | o1 << 16);
        const w3 = shuffle32(e1 >>> 16 | o1 & 4294901760);
        const w4 = shuffle32(e2 & 65535 | o2 << 16);
        const w5 = shuffle32(e2 >>> 16 | o2 & 4294901760);
        let d;
        d = w0 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w0 >>> 12 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = (w0 >>> 24 | w1 << 8) & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w1 >>> 4 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w1 >>> 16 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = (w1 >>> 28 | w2 << 4) & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w2 >>> 8 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w2 >>> 20;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w3 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w3 >>> 12 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = (w3 >>> 24 | w4 << 8) & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w4 >>> 4 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w4 >>> 16 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = (w4 >>> 28 | w5 << 4) & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w5 >>> 8 & 4095;
        out[off + j] = d;
        j += d - Q >>> 31;
        d = w5 >>> 20;
        out[off + j] = d;
        j += d - Q >>> 31;
      } else {
        const b = sp.b;
        writeBILane(b, 0, e0, o0);
        writeBILane(b, 8, e1, o1);
        writeBILane(b, 16, e2, o2);
        for (let p = 0; p < 24 && j < N; p += 3) {
          const d1 = b[p] | (b[p + 1] & 15) << 8;
          if (d1 < Q)
            out[off + j++] = d1;
          const d2 = b[p + 1] >> 4 | b[p + 2] << 4;
          if (d2 < Q && j < N)
            out[off + j++] = d2;
        }
      }
    }
  }
}
function cbd2(out, off, buf) {
  for (let i = 0; i < 32; i++) {
    const o = i << 2, j = off + (i << 3);
    const t = buf[o] | buf[o + 1] << 8 | buf[o + 2] << 16 | buf[o + 3] << 24;
    const d = (t & 1431655765) + (t >>> 1 & 1431655765);
    out[j] = (d & 3) - (d >>> 2 & 3);
    out[j + 1] = (d >>> 4 & 3) - (d >>> 6 & 3);
    out[j + 2] = (d >>> 8 & 3) - (d >>> 10 & 3);
    out[j + 3] = (d >>> 12 & 3) - (d >>> 14 & 3);
    out[j + 4] = (d >>> 16 & 3) - (d >>> 18 & 3);
    out[j + 5] = (d >>> 20 & 3) - (d >>> 22 & 3);
    out[j + 6] = (d >>> 24 & 3) - (d >>> 26 & 3);
    out[j + 7] = (d >>> 28 & 3) - (d >>> 30 & 3);
  }
}
function sampleCBD2(sp, tpl, out, off, nonce) {
  const { s, t, b } = sp;
  s.set(tpl);
  const lo4 = unshuffle32(nonce | 7936);
  s[8] ^= lo4 & 65535;
  s[9] ^= lo4 >>> 16;
  _keccakP1600BI(s, t);
  unpackBILanes(b, 0, s, 16);
  cbd2(out, off, b);
}
function selectKey(cipherText, cipherText2, Khat, Kbar) {
  let diff = 0;
  for (let i = 0; i < cipherText.length; i++)
    diff |= cipherText[i] ^ cipherText2[i];
  const mask = diff - 1 >> 31 & 255;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++)
    out[i] = Kbar[i] ^ mask & (Khat[i] ^ Kbar[i]);
  return out;
}
function createKyber(params, coders) {
  const { K, du, dv } = params;
  const { cPackU, uDecompU, cPackV, uDecompV, cbd1 } = coders;
  const dkPkeLen = 384 * K;
  const pkLen = dkPkeLen + 32;
  const skLen = 2 * dkPkeLen + 96;
  const duBytes = 32 * du;
  const dvBytes = 32 * dv;
  const ctLen = K * duBytes + dvBytes;
  const msgLen = 32;
  const seedLen = 64;
  const encryptCore = (tHat, A, rho, msg, seed, sponge) => {
    const rHatLen = K * N;
    const rHatGLen = K * 128;
    const baseTmp = rHatLen + rHatGLen;
    const basePolyE = baseTmp + N;
    const baseTplSeed = basePolyE + N;
    const slabLen = A === null ? baseTplSeed + 50 + N + 50 : baseTplSeed + 50;
    const slab = new Int32Array(slabLen);
    const rHat = slab.subarray(0, rHatLen);
    const rHatG = slab.subarray(rHatLen, baseTmp);
    const tmp = slab.subarray(baseTmp, basePolyE);
    const polyE = slab.subarray(basePolyE, baseTplSeed);
    const tplSeed = slab.subarray(baseTplSeed, baseTplSeed + 50);
    const polyA = A === null ? slab.subarray(baseTplSeed + 50, baseTplSeed + 50 + N) : null;
    const tplA = A === null ? slab.subarray(baseTplSeed + 50 + N, slabLen) : null;
    try {
      initTpl32(tplSeed, seed, 33);
      if (tplA !== null)
        initTpl32(tplA, rho, 41);
      for (let i = 0; i < K; i++) {
        cbd1(sponge, tplSeed, rHat, i * N, i);
        nttForward(rHat, i * N);
      }
      precomputeBaseMulG(rHat, rHatG, K);
      const cipherText = new Uint8Array(ctLen);
      for (let i = 0; i < K; i++) {
        if (A !== null) {
          baseMulDotG(tmp, A, i * K * N, rHat, rHatG, K);
        } else {
          tmp.fill(0);
          for (let j = 0; j < K; j++) {
            sampleNTTFromTpl(sponge, tplA, polyA, 0, i, j);
            baseMulAccumG(tmp, polyA, rHat, j * N, rHatG, j * 128);
          }
          reducePolyForINTT(tmp);
        }
        nttInverse(tmp, 0);
        sampleCBD2(sponge, tplSeed, polyE, 0, K + i);
        for (let m = 0; m < N; m++)
          tmp[m] = barrettCanon(tmp[m] + polyE[m] | 0);
        cPackU(cipherText, i * duBytes, tmp);
      }
      baseMulDotG(tmp, tHat, 0, rHat, rHatG, K);
      nttInverse(tmp, 0);
      sampleCBD2(sponge, tplSeed, polyE, 0, 2 * K);
      for (let m = 0; m < N; m++)
        tmp[m] = tmp[m] + polyE[m] | 0;
      unpackDecompress1(polyE, msg, 0);
      for (let m = 0; m < N; m++)
        tmp[m] = barrettCanon(tmp[m] + polyE[m] | 0);
      cPackV(cipherText, K * duBytes, tmp);
      return cipherText;
    } finally {
      slab.fill(0);
    }
  };
  const decryptCore = (cipherText, privateKey) => {
    const slab = new Int32Array(3 * N);
    const tmp = slab.subarray(0, N);
    const polyU = slab.subarray(N, 2 * N);
    const polyS = slab.subarray(2 * N, 3 * N);
    try {
      for (let i = 0; i < K; i++) {
        uDecompU(polyU, cipherText, i * duBytes);
        nttForward(polyU, 0);
        unpack12(polyS, 0, privateKey, i * 384);
        baseMulAccum(tmp, polyS, 0, polyU, 0);
      }
      reducePolyForINTT(tmp);
      nttInverse(tmp, 0);
      uDecompV(polyU, cipherText, K * duBytes);
      for (let m = 0; m < N; m++)
        polyU[m] = barrettCanon(polyU[m] - tmp[m] | 0);
      const msg = new Uint8Array(msgLen);
      compressPack1(msg, 0, polyU);
      return msg;
    } finally {
      slab.fill(0);
    }
  };
  const decapsCore = (cipherText, secretKey, tHat, A, rho, pkHash, sponge) => {
    const z = secretKey.subarray(skLen - 32, skLen);
    const kr = new Uint8Array(64);
    const Kbar = new Uint8Array(32);
    let msg;
    let cipherText2;
    try {
      msg = decryptCore(cipherText, secretKey);
      hashG64(sponge, msg, pkHash, kr);
      cipherText2 = encryptCore(tHat, A, rho, msg, kr.subarray(32, 64), sponge);
      hashJ(sponge, z, cipherText, Kbar);
      return selectKey(cipherText, cipherText2, kr.subarray(0, 32), Kbar);
    } finally {
      cleanBytes(kr, Kbar, msg, cipherText2);
    }
  };
  const kemLengths = Object.freeze({
    secretKey: skLen,
    publicKey: pkLen,
    cipherText: ctLen,
    seed: seedLen,
    msg: msgLen,
    msgRand: msgLen
  });
  return Object.freeze({
    info: Object.freeze({ type: "ml-kem" }),
    lengths: kemLengths,
    keygen: (seed) => {
      const ownSeed = seed === void 0;
      const s = ownSeed ? randomBytes2(seedLen) : seed;
      const sponge = newSponge();
      const seedHash = new Uint8Array(64);
      const sHatLen = K * N;
      const sHatGLen = K * 128;
      const slab = new Int32Array(sHatLen + sHatGLen + 3 * N + 100);
      const sHat = slab.subarray(0, sHatLen);
      const sHatG = slab.subarray(sHatLen, sHatLen + sHatGLen);
      const polyE = slab.subarray(sHatLen + sHatGLen, sHatLen + sHatGLen + N);
      const polyA = slab.subarray(sHatLen + sHatGLen + N, sHatLen + sHatGLen + 2 * N);
      const acc = slab.subarray(sHatLen + sHatGLen + 2 * N, sHatLen + sHatGLen + 3 * N);
      const tplSigma = slab.subarray(sHatLen + sHatGLen + 3 * N, sHatLen + sHatGLen + 3 * N + 50);
      const tplRho = slab.subarray(sHatLen + sHatGLen + 3 * N + 50);
      const publicKeyHash = new Uint8Array(32);
      try {
        abytesDoc(s, seedLen, "seed");
        hashG33(sponge, s.subarray(0, 32), K, seedHash);
        const rho = seedHash.subarray(0, 32);
        const sigma = seedHash.subarray(32, 64);
        initTpl32(tplSigma, sigma, 33);
        initTpl32(tplRho, rho, 41);
        const publicKey = new Uint8Array(pkLen);
        const secretKey = new Uint8Array(skLen);
        for (let i = 0; i < K; i++) {
          cbd1(sponge, tplSigma, sHat, i * N, i);
          nttForward(sHat, i * N);
          const base = i * N;
          for (let m = 0; m < N; m++)
            sHat[base + m] = barrettCanon(sHat[base + m]);
          pack12(secretKey, i * 384, sHat, base);
        }
        precomputeBaseMulG(sHat, sHatG, K);
        for (let i = 0; i < K; i++) {
          cbd1(sponge, tplSigma, polyE, 0, K + i);
          nttForward(polyE, 0);
          acc.fill(0);
          for (let j = 0; j < K; j++) {
            sampleNTTFromTpl(sponge, tplRho, polyA, 0, j, i);
            baseMulAccumG(acc, polyA, sHat, j * N, sHatG, j * 128);
          }
          for (let m = 0; m < N; m++)
            acc[m] = canonModQ(acc[m] + polyE[m] | 0);
          pack12(publicKey, i * 384, acc, 0);
        }
        publicKey.set(rho, dkPkeLen);
        hashH(sponge, publicKey, publicKeyHash);
        secretKey.set(publicKey, dkPkeLen);
        secretKey.set(publicKeyHash, dkPkeLen + pkLen);
        secretKey.set(s.subarray(32, 64), skLen - 32);
        return { publicKey, secretKey };
      } finally {
        cleanSponge(sponge);
        cleanBytes(seedHash, slab, publicKeyHash);
        if (ownSeed)
          s.fill(0);
      }
    },
    getPublicKey: (secretKey) => {
      abytesDoc(secretKey, skLen, "secretKey");
      return Uint8Array.from(secretKey.subarray(dkPkeLen, dkPkeLen + pkLen));
    },
    encapsulate: (publicKey, msg) => {
      const ownMsg = msg === void 0;
      const m = ownMsg ? randomBytes2(msgLen) : msg;
      const sponge = newSponge();
      const kr = new Uint8Array(64);
      const pkHash = new Uint8Array(32);
      const tHat = new Int32Array(K * N);
      try {
        publicKey = copyBytes(abytesDoc(publicKey, pkLen, "publicKey"));
        abytesDoc(m, msgLen, "message");
        for (let i = 0; i < K; i++)
          unpack12Checked(tHat, i * N, publicKey, i * 384, "encapsulate");
        hashH(sponge, publicKey, pkHash);
        hashG64(sponge, m, pkHash, kr);
        const cipherText = encryptCore(tHat, null, publicKey.subarray(dkPkeLen), m, kr.subarray(32, 64), sponge);
        return {
          cipherText,
          sharedSecret: copyBytes(kr.subarray(0, 32))
        };
      } finally {
        cleanSponge(sponge);
        cleanBytes(kr, pkHash, tHat);
        if (ownMsg)
          m.fill(0);
      }
    },
    decapsulate: (cipherText, secretKey) => {
      abytesDoc(secretKey, skLen, "secretKey");
      cipherText = copyBytes(abytesDoc(cipherText, ctLen, "cipherText"));
      const ek = secretKey.subarray(dkPkeLen, dkPkeLen + pkLen);
      const storedHash = secretKey.subarray(dkPkeLen + pkLen, skLen - 32);
      const sponge = newSponge();
      const ekHash = new Uint8Array(32);
      const tHat = new Int32Array(K * N);
      try {
        hashH(sponge, ek, ekHash);
        if (!equalBytes(ekHash, storedHash))
          throw new Error("invalid secretKey: hash check failed");
        for (let i = 0; i < K; i++)
          unpack12(tHat, i * N, ek, i * 384);
        return decapsCore(cipherText, secretKey, tHat, null, ek.subarray(dkPkeLen), storedHash, sponge);
      } finally {
        cleanSponge(sponge);
        cleanBytes(ekHash, tHat);
      }
    },
    /**
     * Experimental prototype: pre-expand a public key so repeated encapsulate/decapsulate
     * against the same key skip re-validation, H(ek), t̂ decoding and the K² SampleNTT
     * XOF expansions of Â. Only public data is cached; see {@link KEMPrepared}.
     */
    prepare: (publicKey) => {
      abytesDoc(publicKey, pkLen, "publicKey");
      const ek = copyBytes(publicKey);
      const tHat = new Int32Array(K * N);
      for (let i = 0; i < K; i++)
        unpack12Checked(tHat, i * N, ek, i * 384, "prepare");
      const publicKeyHash = new Uint8Array(32);
      const A = new Int32Array(K * K * N);
      const rho = ek.subarray(dkPkeLen);
      const prepSponge = newSponge();
      try {
        hashH(prepSponge, ek, publicKeyHash);
        initTpl32(prepSponge.tpl, rho, 41);
        for (let i = 0; i < K; i++)
          for (let j = 0; j < K; j++)
            sampleNTTFromTpl(prepSponge, prepSponge.tpl, A, (i * K + j) * N, i, j);
      } finally {
        cleanSponge(prepSponge);
      }
      let cleaned = false;
      return Object.freeze({
        publicKey: ek,
        encapsulate: (msg) => {
          if (cleaned)
            throw new Error("ML-KEM.encapsulate: prepared key used after clean()");
          const ownMsg = msg === void 0;
          const m = ownMsg ? randomBytes2(msgLen) : msg;
          const sponge = newSponge();
          const kr = new Uint8Array(64);
          try {
            abytesDoc(m, msgLen, "message");
            hashG64(sponge, m, publicKeyHash, kr);
            const cipherText = encryptCore(tHat, A, null, m, kr.subarray(32, 64), sponge);
            return {
              cipherText,
              sharedSecret: copyBytes(kr.subarray(0, 32))
            };
          } finally {
            cleanSponge(sponge);
            kr.fill(0);
            if (ownMsg)
              m.fill(0);
          }
        },
        decapsulate: (cipherText, secretKey) => {
          if (cleaned)
            throw new Error("ML-KEM.decapsulate: prepared key used after clean()");
          abytesDoc(secretKey, skLen, "secretKey");
          cipherText = copyBytes(abytesDoc(cipherText, ctLen, "cipherText"));
          const ekEmbedded = secretKey.subarray(dkPkeLen, dkPkeLen + pkLen);
          const storedHash = secretKey.subarray(dkPkeLen + pkLen, skLen - 32);
          if (!equalBytes(ekEmbedded, ek) || !equalBytes(storedHash, publicKeyHash))
            throw new Error("ML-KEM.decapsulate: secretKey does not match prepared publicKey");
          const sponge = newSponge();
          try {
            return decapsCore(cipherText, secretKey, tHat, A, null, publicKeyHash, sponge);
          } finally {
            cleanSponge(sponge);
          }
        },
        clean: () => {
          if (!cleaned) {
            cleanBytes(tHat, A);
            cleaned = true;
          }
        }
      });
    }
  });
}
var ml_kem1024 = /* @__PURE__ */ (() => createKyber(PARAMS[1024], {
  cPackU: compressPack11,
  uDecompU: unpackDecompress11,
  cPackV: compressPack5,
  uDecompV: unpackDecompress5,
  cbd1: sampleCBD2
}))();

// entry.js
var ml_kem10242 = Object.freeze({
  keygen: ml_kem1024.keygen,
  encapsulate: ml_kem1024.encapsulate,
  decapsulate: ml_kem1024.decapsulate,
  lengths: Object.freeze({ ...ml_kem1024.lengths })
});
export {
  ml_kem10242 as ml_kem1024
};
