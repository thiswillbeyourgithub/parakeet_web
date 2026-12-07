// Tier-1 unit test for the remote-mic E2E crypto (app/ui/src/lib/remote-crypto.js).
// Exercises the real Web Crypto API exposed on Node 22's globalThis (crypto.subtle,
// btoa/atob, TextEncoder) and the vendored ML-KEM-1024, so no browser stub is needed.
//
// Covers the protocol-6 hybrid handshake (ECDH P-384 + ML-KEM-1024): key-share
// validation (length caps, on-curve point, FIPS 203 modulus check), the key
// schedule (both halves feed master, suite id + transcript binding, K in the
// salt, pinned against an independent node:crypto HKDF), MITM and tampered
// ciphertext rejection, the per-direction / per-epoch keys, and the AES-GCM
// round trip. Ported in part from WebSend's crypto tests. Built with Claude Code.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, hkdfSync, createCipheriv, randomBytes } from 'node:crypto';
import {
  generateDesktopKeyPair, generatePhoneKeyPair, exportDesktopShare, decodeKeyShare, desktopSession, phoneSession,
  deriveSessionKeys, deriveDirectionKey, DIRECTION_PHONE_TO_DESKTOP, DIRECTION_DESKTOP_TO_PHONE,
  generateQrSecret, isQrSecret, decodeQrSecret, QR_SECRET_BYTES, KDF_LABEL, SUITE,
  EC_POINT_BYTES, KEM_PART_BYTES, KEY_SHARE_BYTES,
  encrypt, decrypt,
} from '../../app/ui/src/lib/remote-crypto.js';

const enc = (s) => new TextEncoder().encode(s).buffer;
const dec = (b) => new TextDecoder().decode(b);
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));

// A full handshake between two fresh peers, exactly as the app runs it.
// aKey/bKey are the phone-to-desktop key as each side derives it.
async function pair({ qrA, qrB } = {}) {
  const k = generateQrSecret();
  const a = await generateDesktopKeyPair(); // desktop
  const b = await generatePhoneKeyPair(); // phone
  const desktopShare = await exportDesktopShare(a);
  const { phoneShare, keys: phone } = await phoneSession(b, desktopShare, qrB ?? k);
  const desk = await desktopSession(a, phoneShare, qrA ?? k);
  return { a, b, k, desktopShare, phoneShare, desk, phone, aKey: desk.phoneToDesktop, bKey: phone.phoneToDesktop };
}

// Whether a phone-to-desktop frame sealed under binding A opens under binding B.
async function agrees(bindingA, bindingB) {
  const a = await deriveSessionKeys(bindingA);
  const b = await deriveSessionKeys(bindingB);
  const pkt = await encrypt(enc('x'), a.phoneToDesktop);
  try { await decrypt(pkt, b.phoneToDesktop); return true; } catch { return false; }
}

// Two deriveSessionKeys bindings that agree, for the low-level tests.
function sameBinding() {
  return {
    ecdhSecret: rnd(48), kemSecret: rnd(32),
    desktopShare: rnd(KEY_SHARE_BYTES), phoneShare: rnd(KEY_SHARE_BYTES),
    qrSecret: generateQrSecret(),
  };
}

describe('key shares', () => {
  test('both shares are 1665 bytes (P-384 point || ML-KEM-1024 part), 2220 base64 chars', async () => {
    assert.equal(EC_POINT_BYTES, 97);
    assert.equal(KEM_PART_BYTES, 1568);
    assert.equal(KEY_SHARE_BYTES, 1665);
    const { desktopShare, phoneShare } = await pair();
    for (const share of [desktopShare, phoneShare]) {
      assert.equal(share.length, 2220);
      const d = decodeKeyShare(share);
      assert.equal(d.raw.length, 1665);
      assert.equal(d.point.length, 97);
      assert.equal(d.point[0], 0x04);
      assert.equal(d.kemPart.length, 1568);
    }
  });

  test('only the desktop key pair holds an ML-KEM secret key (the phone only encapsulates)', async () => {
  const desktop = await generateDesktopKeyPair();
  assert.equal(desktop.kem.publicKey.length, KEM_PART_BYTES);
  assert.equal(desktop.kem.secretKey.length, 3168); // ML-KEM-1024 decapsulation key
  const phone = await generatePhoneKeyPair();
  assert.deepEqual(Object.keys(phone).sort(), ['privateKey', 'publicKey']);
  assert.equal(phone.kem, undefined);
  assert.equal(phone.privateKey.algorithm.namedCurve, 'P-384');
});

test('decodeKeyShare rejects malformed shares before Web Crypto / ML-KEM', async () => {
    const good = await exportDesktopShare(await generateDesktopKeyPair());
    assert.throws(() => decodeKeyShare('not base64!'), /encoding/);
    assert.throws(() => decodeKeyShare('A'.repeat(2224)), /encoding/); // over the cap, never decoded
    assert.throws(() => decodeKeyShare(12), /encoding/);
    const raw = Buffer.from(good, 'base64');
    raw[0] = 0x02; // right length but a compressed-point prefix
    assert.throws(() => decodeKeyShare(raw.toString('base64')), /expected 1665/);
    // A protocol-5 style bare P-256 point (65 bytes) is refused.
    assert.throws(() => decodeKeyShare(Buffer.alloc(65, 4).toString('base64')), /expected 1665/);
  });

  test('phoneSession refuses a desktop ML-KEM key failing the FIPS 203 modulus check', async () => {
    const raw = Buffer.from(await exportDesktopShare(await generateDesktopKeyPair()), 'base64');
    raw.fill(0xff, 97, 97 + 384); // first polynomial coefficients >= q
    const phone = await generatePhoneKeyPair();
    await assert.rejects(() => phoneSession(phone, raw.toString('base64'), generateQrSecret()));
  });

  test('phoneSession refuses a P-384 point that is not on the curve', async () => {
    const raw = Buffer.from(await exportDesktopShare(await generateDesktopKeyPair()), 'base64');
    raw[96] ^= 1; // flip a bit of Y
    const phone = await generatePhoneKeyPair();
    await assert.rejects(() => phoneSession(phone, raw.toString('base64'), generateQrSecret()));
  });

  test('desktopSession refuses a phone point that is not on the curve', async () => {
    const { a, k, phoneShare } = await pair();
    const raw = Buffer.from(phoneShare, 'base64');
    raw[96] ^= 1;
    await assert.rejects(() => desktopSession(a, raw.toString('base64'), k));
  });
});

describe('QR secret K', () => {
  test('generated secrets are 43-char base64url, 32 bytes, and unique', () => {
    assert.equal(QR_SECRET_BYTES, 32);
    const k = generateQrSecret();
    assert.equal(k.length, 43);
    assert.ok(isQrSecret(k), k);
    assert.equal(decodeQrSecret(k).length, QR_SECRET_BYTES);
    assert.notEqual(generateQrSecret(), k);
  });

  test('malformed secrets are refused', () => {
    for (const bad of ['', 'short', 'x'.repeat(42), 'x'.repeat(44), 'a+b/'.repeat(10) + 'abc', null, 42]) {
      assert.equal(isQrSecret(bad), false, String(bad));
    }
    assert.throws(() => decodeQrSecret('nope'), /malformed/);
  });

  test('a pre-v5 16-byte K (22 chars) is refused', () => {
    // An old QR still lying around must not pair with only 64 bits of
    // post-quantum margin.
    const oldK = 'q3V0d2l0aC1jbGF1ZGUtY2';
    assert.equal(oldK.length, 22);
    assert.equal(isQrSecret(oldK), false);
    assert.throws(() => decodeQrSecret(oldK), /malformed/);
  });
});

describe('protocol 6 key schedule', () => {
  test('both sides agree per direction, directions never cross', async () => {
    const { desk, phone } = await pair();
    const down = await encrypt(enc('{"type":"stop"}'), desk.desktopToPhone);
    assert.equal(dec(await decrypt(down, phone.desktopToPhone)), '{"type":"stop"}');
    // A frame reflected back to its sender does not decrypt there.
    await assert.rejects(() => decrypt(down, desk.phoneToDesktop));
  });

  test('a different K on one side (relay swapped shares, cannot know K) breaks agreement', async () => {
    const { aKey, bKey } = await pair({ qrB: generateQrSecret() });
    const pkt = await encrypt(enc('x'), bKey);
    await assert.rejects(() => decrypt(pkt, aKey));
  });

  test('both hybrid halves feed the master (either one differing fails)', async () => {
    const base = sameBinding();
    assert.equal(await agrees(base, { ...base }), true);
    // An attacker who breaks P-384 (knows ecdhSecret) still lacks the
    // ML-KEM secret, and vice versa.
    assert.equal(await agrees(base, { ...base, kemSecret: rnd(32) }), false);
    assert.equal(await agrees(base, { ...base, ecdhSecret: rnd(48) }), false);
  });

  test('swapped share order fails', async () => {
    const base = sameBinding();
    assert.equal(await agrees(base, { ...base, desktopShare: base.phoneShare, phoneShare: base.desktopShare }), false);
  });

  test('one flipped byte in either share fails (transcript binding)', async () => {
    const base = sameBinding();
    for (const field of ['desktopShare', 'phoneShare']) {
      const t = Uint8Array.from(base[field]);
      t[1000] ^= 1; // inside the ML-KEM part, not just the point
      assert.equal(await agrees(base, { ...base, [field]: t }), false, field);
    }
  });

  test('matches an independent HKDF of the documented key schedule', async () => {
    // Recompute master and the epoch-0 phone-to-desktop key with node:crypto
    // from the formula in remote-crypto.js, seal a frame with it, and check
    // decrypt() opens it with the derived key: pins the label, suite id,
    // transcript hash and K placement against accidental drift.
    const b = sameBinding();
    const label = 'ParakeetWeb-RemoteMic-v6';
    assert.equal(KDF_LABEL, label);
    assert.equal(SUITE, 'P384+MLKEM1024');
    const transcript = createHash('sha256').update(b.desktopShare).update(b.phoneShare).digest();
    const master = Buffer.from(hkdfSync('sha256',
      Buffer.concat([b.ecdhSecret, b.kemSecret]),
      Buffer.concat([Buffer.from(label), decodeQrSecret(b.qrSecret)]),
      Buffer.concat([Buffer.from(`${label}|P384+MLKEM1024|master|`), transcript]), 32));
    const dirKey = Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0),
      Buffer.from(`${label}|${DIRECTION_PHONE_TO_DESKTOP}|0`), 32));
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', dirKey, iv);
    const pkt = Buffer.concat([iv, cipher.update('pinned'), cipher.final(), cipher.getAuthTag()]);
    const keys = await deriveSessionKeys(b);
    assert.equal(dec(await decrypt(pkt, keys.phoneToDesktop)), 'pinned');
  });

  test('a MITM-substituted key share fails even with the right K', async () => {
    // The MITM answers the desktop with its own phone share and hands the
    // phone its own desktop share. Even if M knew K, each honest side binds
    // the shares it saw, so their keys cannot line up.
    const k = generateQrSecret();
    const desktop = await generateDesktopKeyPair();
    const m = await generateDesktopKeyPair(); // plays both roles: desktop to the phone, phone to the desktop
    const { keys: phone } = await phoneSession(await generatePhoneKeyPair(), await exportDesktopShare(m), k);
    const { phoneShare: mToDesktop } = await phoneSession(m, await exportDesktopShare(desktop), k);
    const desk = await desktopSession(desktop, mToDesktop, k);
    const pkt = await encrypt(enc('x'), phone.phoneToDesktop);
    await assert.rejects(() => decrypt(pkt, desk.phoneToDesktop));
  });

  test('a tampered ML-KEM ciphertext fails (implicit rejection)', async () => {
    const { a, k, phoneShare, bKey } = await pair();
    const raw = Buffer.from(phoneShare, 'base64');
    raw[500] ^= 1;
    // Decapsulation does not throw: it yields an unrelated secret.
    const desk = await desktopSession(a, raw.toString('base64'), k);
    const pkt = await encrypt(enc('x'), bKey);
    await assert.rejects(() => decrypt(pkt, desk.phoneToDesktop));
  });

  test('epochs: same epoch agrees, another epoch cannot decrypt', async () => {
    const { desk, phone } = await pair();
    const d1 = await deriveDirectionKey(desk.master, DIRECTION_PHONE_TO_DESKTOP, 1);
    const p1 = await deriveDirectionKey(phone.master, DIRECTION_PHONE_TO_DESKTOP, 1);
    const pkt = await encrypt(enc('epoch1'), p1);
    assert.equal(dec(await decrypt(pkt, d1)), 'epoch1');
    await assert.rejects(() => decrypt(pkt, desk.phoneToDesktop));
    assert.notEqual(DIRECTION_PHONE_TO_DESKTOP, DIRECTION_DESKTOP_TO_PHONE);
  });

  test('a missing or malformed binding is refused', async () => {
    const good = sameBinding();
    await assert.rejects(() => deriveSessionKeys(), /malformed QR secret/);
    await assert.rejects(() => deriveSessionKeys({ ...good, qrSecret: 'tooshort' }), /malformed QR secret/);
    await assert.rejects(() => deriveSessionKeys({ ...good, phoneShare: rnd(65) }), /malformed binding/);
    await assert.rejects(() => deriveSessionKeys({ ...good, ecdhSecret: rnd(32) }), /malformed binding/);
    await assert.rejects(() => deriveSessionKeys({ ...good, kemSecret: 'x' }), /malformed binding/);
  });
});

describe('hybrid key agreement + AES-GCM round trip', () => {
  test('both peers derive the same key (encrypt on A, decrypt on B)', async () => {
    const { aKey, bKey } = await pair();
    const plaintext = new TextEncoder().encode('hello from the phone');
    const packet = await encrypt(plaintext.buffer, aKey);
    const out = new Uint8Array(await decrypt(packet, bKey));
    assert.deepEqual(Array.from(out), Array.from(plaintext));
  });

  test('packet layout is [12-byte IV][ciphertext+tag] and IV is random per call', async () => {
    const { aKey } = await pair();
    const data = new Uint8Array([1, 2, 3, 4]).buffer;
    const p1 = new Uint8Array(await encrypt(data, aKey));
    const p2 = new Uint8Array(await encrypt(data, aKey));
    // 12-byte IV + 4-byte plaintext + 16-byte GCM tag = 32 bytes.
    assert.equal(p1.byteLength, 12 + 4 + 16);
    const iv1 = p1.slice(0, 12), iv2 = p2.slice(0, 12);
    assert.notDeepEqual(Array.from(iv1), Array.from(iv2), 'IVs must differ');
  });

  test('a tampered ciphertext fails the GCM auth tag', async () => {
    const { aKey, bKey } = await pair();
    const packet = new Uint8Array(await encrypt(new Uint8Array([9, 9, 9]).buffer, aKey));
    packet[packet.length - 1] ^= 0xff; // flip a tag byte
    await assert.rejects(() => decrypt(packet.buffer, bKey));
  });

  test('a different key cannot decrypt', async () => {
    const { aKey } = await pair();
    const { bKey: strangerKey } = await pair();
    const packet = await encrypt(new TextEncoder().encode('secret').buffer, aKey);
    await assert.rejects(() => decrypt(packet, strangerKey));
  });
});
