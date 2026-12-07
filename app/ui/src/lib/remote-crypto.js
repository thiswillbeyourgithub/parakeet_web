/**
 * Crypto module for ParakeetWeb remote microphone.
 * Adapted from WebSend's crypto.js (https://github.com/thiswillbeyourgithub/WebSend).
 * Adapted with the help of Claude Code.
 *
 * Hybrid key exchange: ECDH P-384 (Web Crypto) combined with ML-KEM-1024
 * (FIPS 203, vendored @noble/post-quantum), then AES-256-GCM over the WebRTC
 * data channel / relay. Both halves are ephemeral (fresh per handshake), so
 * the session stays secret as long as EITHER the elliptic-curve half OR the
 * lattice half holds: a "harvest now, decrypt later" adversary with a
 * quantum computer breaks P-384 but not ML-KEM, and a flaw found in the
 * young ML-KEM still leaves P-384.
 *
 * Handshake (suite SUITE = 'P384+MLKEM1024', REMOTE_MIC_PROTOCOL 6):
 * 1. The desktop generates a P-384 key pair, an ML-KEM-1024 key pair and the
 *    QR secret K (shown only in the QR fragment).
 * 2. The desktop sends its key share {type:'public-key'}:
 *    P-384 point (97 B) || ML-KEM encapsulation key (1568 B).
 * 3. The phone (a P-384 key pair only, no ML-KEM pair of its own)
 *    encapsulates to that key and replies {type:'sender-public-key'} with its
 *    share: P-384 point (97 B) || ML-KEM ciphertext (1568 B).
 * 4. Both derive the master key (deriveSessionKeys) and the directional
 *    AES-GCM keys; the key-confirm (remote-mic-handshake.js) proves both
 *    ends hold the same keys before anything else is accepted.
 *
 * Uses Web Crypto for everything except ML-KEM.
 */

import { ml_kem1024 } from '../../vendor/noble-post-quantum/ml-kem1024.mjs';

/** Cipher suite id, bound into the HKDF info (a future suite derives
 *  unrelated keys even from identical inputs). */
export const SUITE = 'P384+MLKEM1024';
/** Raw P-384 uncompressed point: 0x04 || X(48) || Y(48). */
export const EC_POINT_BYTES = 97;
/** ML-KEM-1024 encapsulation key and ciphertext are both 1568 bytes. */
export const KEM_PART_BYTES = 1568;
/** Both key shares are point || kem part: 97 + 1568 = 1665 bytes. */
export const KEY_SHARE_BYTES = EC_POINT_BYTES + KEM_PART_BYTES;
/** Padded base64 length of a key share: ceil(1665 / 3) * 4 = 2220 chars. */
const KEY_SHARE_B64_CHARS = Math.ceil(KEY_SHARE_BYTES / 3) * 4;
const ECDH_SECRET_BYTES = 48;
const KEM_SECRET_BYTES = 32;

function bytesToBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

/** Fresh P-384 ECDH key pair; the public point goes into our key share. */
function generateEcdhKeyPair() {
    return crypto.subtle.generateKey(
        { name: 'ECDH', namedCurve: 'P-384' },
        true, // extractable: the public point goes into our key share
        ['deriveBits']
    );
}

/**
 * The desktop's ephemeral key material: a P-384 ECDH key pair plus an
 * ML-KEM-1024 key pair. The desktop is the only side that decapsulates, so it
 * is the only side holding an ML-KEM secret key.
 * @returns {Promise<{publicKey: CryptoKey, privateKey: CryptoKey,
 *   kem: {publicKey: Uint8Array, secretKey: Uint8Array}}>}
 */
export async function generateDesktopKeyPair() {
    const ec = await generateEcdhKeyPair();
    return { publicKey: ec.publicKey, privateKey: ec.privateKey, kem: ml_kem1024.keygen() };
}

/**
 * The phone's ephemeral key material: a P-384 ECDH key pair only. The phone
 * encapsulates to the desktop's ML-KEM key (phoneSession) instead of owning
 * one, so generating an ML-KEM pair here would leave an unused secret key
 * sitting in memory.
 * @returns {Promise<{publicKey: CryptoKey, privateKey: CryptoKey}>}
 */
export async function generatePhoneKeyPair() {
    const ec = await generateEcdhKeyPair();
    return { publicKey: ec.publicKey, privateKey: ec.privateKey };
}

/**
 * Decode and validate a base64 key share (either role) before any of it
 * reaches Web Crypto or ML-KEM. The string length is capped BEFORE the
 * regex / atob so a hostile peer (or a compromised signaling relay) cannot
 * make us decode a huge blob. Point-on-curve and the FIPS 203
 * encapsulation-key modulus check happen later, in importKey / encapsulate.
 * Example: a 2220-char base64 string -> {raw: 1665 B, point: 97 B, kemPart: 1568 B}
 * @param {string} b64
 * @returns {{raw: Uint8Array, point: Uint8Array, kemPart: Uint8Array}}
 */
export function decodeKeyShare(b64) {
    if (typeof b64 !== 'string' || b64.length > KEY_SHARE_B64_CHARS
        || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
        throw new Error('decodeKeyShare: invalid key share encoding');
    }
    let bin;
    try {
        bin = atob(b64);
    } catch {
        throw new Error('decodeKeyShare: invalid key share encoding');
    }
    if (bin.length !== KEY_SHARE_BYTES || bin.charCodeAt(0) !== 0x04) {
        throw new Error(`decodeKeyShare: expected ${KEY_SHARE_BYTES} bytes starting with an uncompressed P-384 point, got ${bin.length} bytes`);
    }
    const raw = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return { raw, point: raw.subarray(0, EC_POINT_BYTES), kemPart: raw.subarray(EC_POINT_BYTES) };
}

/**
 * The desktop's key share: P-384 point || ML-KEM encapsulation key.
 * @param {{publicKey: CryptoKey, kem: {publicKey: Uint8Array}}} keyPair - from generateDesktopKeyPair()
 * @returns {Promise<string>} base64 (2220 chars)
 */
export async function exportDesktopShare(keyPair) {
    const point = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
    return bytesToBase64(concatBytes(point, keyPair.kem.publicKey));
}

/**
 * ECDH half: import the peer's P-384 point (Web Crypto rejects points off
 * the curve) and derive the 48-byte shared secret.
 */
async function ecdhBits(privateKey, peerPoint) {
    const peer = await crypto.subtle.importKey(
        'raw', peerPoint, { name: 'ECDH', namedCurve: 'P-384' }, false, []);
    return new Uint8Array(await crypto.subtle.deriveBits(
        { name: 'ECDH', public: peer }, privateKey, ECDH_SECRET_BYTES * 8));
}

/**
 * Desktop side: decapsulate the phone's ML-KEM ciphertext, run ECDH against
 * the phone's point, and derive the session keys. ML-KEM decapsulation never
 * fails on a well-sized ciphertext (implicit rejection yields an unrelated
 * secret), so a tampered ciphertext just makes the key-confirm fail.
 * @param {Object} keyPair - from generateDesktopKeyPair()
 * @param {string} phoneShareB64 - the phone's 'sender-public-key' payload
 * @param {string} qrSecret - K
 * @returns {Promise<{master: CryptoKey, phoneToDesktop: CryptoKey, desktopToPhone: CryptoKey}>}
 */
export async function desktopSession(keyPair, phoneShareB64, qrSecret) {
    const peer = decodeKeyShare(phoneShareB64);
    const ours = decodeKeyShare(await exportDesktopShare(keyPair));
    const kemSecret = ml_kem1024.decapsulate(peer.kemPart, keyPair.kem.secretKey);
    const ecdhSecret = await ecdhBits(keyPair.privateKey, peer.point);
    return deriveSessionKeys({ ecdhSecret, kemSecret, desktopShare: ours.raw, phoneShare: peer.raw, qrSecret });
}

/**
 * Phone side: encapsulate to the desktop's ML-KEM key, run ECDH against the
 * desktop's point, and derive the session keys. Returns our share
 * (point || ciphertext) for the caller to send back; a second encapsulation
 * would be a different secret, so the caller must not run this twice for one
 * handshake (remote-mic-entry.jsx ignores duplicate 'public-key' messages).
 * @param {Object} keyPair - from generatePhoneKeyPair()
 * @param {string} desktopShareB64 - the desktop's 'public-key' payload
 * @param {string} qrSecret - K
 * @returns {Promise<{phoneShare: string, keys: {master: CryptoKey, phoneToDesktop: CryptoKey, desktopToPhone: CryptoKey}}>}
 */
export async function phoneSession(keyPair, desktopShareB64, qrSecret) {
    const peer = decodeKeyShare(desktopShareB64);
    // Throws on an encapsulation key that fails the FIPS 203 modulus check.
    const { cipherText, sharedSecret } = ml_kem1024.encapsulate(peer.kemPart);
    const point = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
    const ourRaw = concatBytes(point, cipherText);
    const ecdhSecret = await ecdhBits(keyPair.privateKey, peer.point);
    const keys = await deriveSessionKeys({
        ecdhSecret, kemSecret: sharedSecret, desktopShare: peer.raw, phoneShare: ourRaw, qrSecret,
    });
    return { phoneShare: bytesToBase64(ourRaw), keys };
}

/** Phone audio and phone control messages to the desktop. */
export const DIRECTION_PHONE_TO_DESKTOP = 'phone-to-desktop';
/** Desktop control messages (stop, pause, audio-settings...) to the phone. */
export const DIRECTION_DESKTOP_TO_PHONE = 'desktop-to-phone';

/**
 * Bytes of the QR secret K (256 bits, 43 base64url chars).
 *
 * K is a post-quantum safeguard on top of ML-KEM (like a WireGuard PSK): the
 * master key is HKDF(ECDH || ML-KEM, salt = label || K), so an attacker who
 * records a session today and later breaks both key-exchange halves still
 * needs K. It only helps while K stays secret, which is why the hybrid KEM
 * exists (a photographed QR or a synced browser history can leak K, see the
 * threat model). Grover's algorithm halves the effective strength of a
 * symmetric secret, so 16 bytes would only keep 64 bits against a quantum
 * attacker, while 32 bytes keep 128. Protocol 5 grew K from 16 to 32 bytes.
 */
export const QR_SECRET_BYTES = 32;
const QR_SECRET_RE = /^[A-Za-z0-9_-]{43}$/;

function toBase64Url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Fresh QR secret K, carried only in the QR URL fragment (`#ROOM:SECRET:K`).
 * The fragment never reaches the server, so the signaling relay cannot know
 * K, and K is mixed into every session key: a relay that swaps the public
 * keys ends up with keys that cannot decrypt anything. It is distinct from
 * SECRET because SECRET is sent to the server (X-Room-Secret).
 * Example: 'Zy9_-xWvUtSrQpOnMlKjIhGfEdCbA0123456789aBcD'
 * @returns {string}
 */
export function generateQrSecret() {
    return toBase64Url(crypto.getRandomValues(new Uint8Array(QR_SECRET_BYTES)));
}

/** Whether a string is a well-formed QR secret. */
export function isQrSecret(s) {
    return typeof s === 'string' && QR_SECRET_RE.test(s);
}

/** Decode a QR secret to its QR_SECRET_BYTES bytes; throws on a malformed one. */
export function decodeQrSecret(s) {
    if (!isQrSecret(s)) throw new Error('malformed QR secret');
    // Restore the '=' padding stripped by toBase64Url, computed from the
    // length so it stays right whatever QR_SECRET_BYTES is
    // (43 chars -> 1 '=', 22 chars -> 2 '=').
    const std = s.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// Version label bound into every HKDF salt/info (master, directions, rekey
// chain in remote-mic-rekey.js). v6 since the hybrid key schedule of
// protocol 6 (it stayed at v4 through protocol 5, which only grew K).
export const KDF_LABEL = 'ParakeetWeb-RemoteMic-v6';

function concatBytes(...parts) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
}

/**
 * Session master secret, as a non-extractable HKDF key. Callers normally go
 * through desktopSession / phoneSession.
 *
 *   ikm        = ECDH-P384 secret (48 B) || ML-KEM-1024 secret (32 B)
 *   transcript = SHA-256(desktopShare || phoneShare)       (1665 + 1665 B -> 32 B)
 *   master     = HKDF-SHA256(ikm,
 *                  salt = utf8('ParakeetWeb-RemoteMic-v6') || K,           (24 + 32 B)
 *                  info = utf8('ParakeetWeb-RemoteMic-v6|P384+MLKEM1024|master|') || transcript)
 *
 * Concatenating both secrets as HKDF input is the standard hybrid combiner
 * (as in TLS X25519MLKEM768): the output is secret if either input is.
 * Binding both full shares (points AND the KEM key / ciphertext) through the
 * transcript hash means a MITM who changes any byte of either share changes
 * master, and K means the two ends only agree when both read the same QR.
 * The shares are hashed rather than put in info raw because OpenSSL-backed
 * Web Crypto (Node) caps HKDF info at 1024 bytes; both are fixed-size, so the
 * concatenation is unambiguous. Order is by role (desktop first), on BOTH sides.
 *
 * @param {{ecdhSecret: Uint8Array, kemSecret: Uint8Array,
 *   desktopShare: Uint8Array, phoneShare: Uint8Array, qrSecret: string}} binding
 * @returns {Promise<CryptoKey>}
 */
export async function deriveMasterKey(binding) {
    const { ecdhSecret, kemSecret, desktopShare, phoneShare, qrSecret } = binding || {};
    const k = decodeQrSecret(qrSecret);
    const sized = (v, n) => ArrayBuffer.isView(v) && v.byteLength === n;
    if (!sized(ecdhSecret, ECDH_SECRET_BYTES) || !sized(kemSecret, KEM_SECRET_BYTES)
        || !sized(desktopShare, KEY_SHARE_BYTES) || !sized(phoneShare, KEY_SHARE_BYTES)) {
        throw new Error('deriveMasterKey: malformed binding');
    }
    const enc = new TextEncoder();
    const transcript = new Uint8Array(await crypto.subtle.digest('SHA-256', concatBytes(desktopShare, phoneShare)));
    const ikm = await crypto.subtle.importKey('raw', concatBytes(ecdhSecret, kemSecret), 'HKDF', false, ['deriveBits']);
    const master = await crypto.subtle.deriveBits(
        {
            name: 'HKDF',
            hash: 'SHA-256',
            salt: concatBytes(enc.encode(KDF_LABEL), k),
            info: concatBytes(enc.encode(`${KDF_LABEL}|${SUITE}|master|`), transcript),
        },
        ikm, 256,
    );
    return crypto.subtle.importKey('raw', master, 'HKDF', false, ['deriveKey', 'deriveBits']);
}

/**
 * Directional AES-GCM key of one key epoch:
 *   HKDF(master, salt = empty, info = utf8('ParakeetWeb-RemoteMic-v6|<direction>|<epoch>'))
 * Each side encrypts with its own direction and decrypts with the other, so a
 * frame reflected back to its sender never authenticates.
 *
 * @param {CryptoKey} master - from deriveMasterKey
 * @param {string} direction - DIRECTION_PHONE_TO_DESKTOP or DIRECTION_DESKTOP_TO_PHONE
 * @param {number} [epoch=0]
 * @returns {Promise<CryptoKey>}
 */
export function deriveDirectionKey(master, direction, epoch = 0) {
    return crypto.subtle.deriveKey(
        { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode(`${KDF_LABEL}|${direction}|${epoch}`) },
        master,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    );
}

/**
 * Both directional keys of a session (epoch 0) plus the master they came from.
 * @param {Object} binding - see deriveMasterKey
 * @returns {Promise<{master: CryptoKey, phoneToDesktop: CryptoKey, desktopToPhone: CryptoKey}>}
 */
export async function deriveSessionKeys(binding) {
    const master = await deriveMasterKey(binding);
    const [phoneToDesktop, desktopToPhone] = await Promise.all([
        deriveDirectionKey(master, DIRECTION_PHONE_TO_DESKTOP),
        deriveDirectionKey(master, DIRECTION_DESKTOP_TO_PHONE),
    ]);
    return { master, phoneToDesktop, desktopToPhone };
}

/**
 * Encrypt data with AES-GCM. Each call uses a fresh random IV.
 * @param {ArrayBuffer} data - Data to encrypt
 * @param {CryptoKey} sharedKey - AES direction key from deriveSessionKeys
 * @returns {Promise<ArrayBuffer>} [12 bytes IV][ciphertext + auth tag]
 */
export async function encrypt(data, sharedKey) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encryptedData = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        sharedKey,
        data
    );
    const result = new Uint8Array(12 + encryptedData.byteLength);
    result.set(iv, 0);
    result.set(new Uint8Array(encryptedData), 12);
    return result.buffer;
}

/**
 * Decrypt data with AES-GCM.
 * @param {ArrayBuffer} encryptedPackage - [12 bytes IV][ciphertext + auth tag]
 * @param {CryptoKey} sharedKey - AES direction key from deriveSessionKeys
 * @returns {Promise<ArrayBuffer>} Decrypted data
 */
export async function decrypt(encryptedPackage, sharedKey) {
    const data = new Uint8Array(encryptedPackage);
    const iv = data.slice(0, 12);
    const encryptedData = data.slice(12);
    return crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        sharedKey,
        encryptedData
    );
}
