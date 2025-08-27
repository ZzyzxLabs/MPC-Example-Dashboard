import { P, mod, randomZp, inv } from "./field";
import type { Share } from "./shamir";
import { shamirReconstruct } from "./shamir";
import nacl from "tweetnacl";

export type ParticipantRow = { id: number; name: string; salary: number };

function toBigInt(n: number) { return BigInt(Math.round(n)); }

// ---------- Additive sharing (2 servers) ----------
export type Additive2Explain = {
  perParticipant: Array<{ id: number; name: string; salary: bigint; r: bigint; shareA: bigint; shareB: bigint }>;
  serverA: { shares: bigint[]; sum: bigint };
  serverB: { shares: bigint[]; sum: bigint };
  total: bigint;
};

export function explainAdditive2(rows: ParticipantRow[], p: bigint = P): Additive2Explain {
  const perParticipant = rows.map((r) => {
    const salary = toBigInt(r.salary);
    const rand = randomZp(p);
    const x = rand;
    const y = mod(salary - rand, p);
    return { id: r.id, name: r.name, salary, r: rand, shareA: x, shareB: y };
  });
  const serverA = {
    shares: perParticipant.map((x) => x.shareA),
    sum: perParticipant.reduce((acc, x) => mod(acc + x.shareA, p), 0n),
  };
  const serverB = {
    shares: perParticipant.map((x) => x.shareB),
    sum: perParticipant.reduce((acc, x) => mod(acc + x.shareB, p), 0n),
  };
  const total = mod(serverA.sum + serverB.sum, p);
  return { perParticipant, serverA, serverB, total };
}

// ---------- Additive sharing (m servers) ----------
export type AdditiveMExplain = {
  m: number;
  perParticipant: Array<{ id: number; name: string; salary: bigint; parts: bigint[] }>;
  perServer: Array<{ j: number; shares: bigint[]; sum: bigint }>;
  total: bigint;
};

export function explainAdditiveM(rows: ParticipantRow[], m: number, p: bigint = P): AdditiveMExplain {
  const mm = Math.max(2, m);
  const perParticipant = rows.map((r) => {
    const salary = toBigInt(r.salary);
    const parts: bigint[] = [];
    let s = 0n;
    for (let j = 0; j < mm - 1; j++) {
      const rd = randomZp(p);
      parts.push(rd);
      s = mod(s + rd, p);
    }
    parts.push(mod(salary - s, p));
    return { id: r.id, name: r.name, salary, parts };
  });
  const perServer = Array.from({ length: mm }, (_, j) => {
    const shares = perParticipant.map((pp) => pp.parts[j]);
    const sum = shares.reduce((acc, v) => mod(acc + v, p), 0n);
    return { j, shares, sum };
  });
  const total = perServer.reduce((acc, srv) => mod(acc + srv.sum, p), 0n);
  return { m: mm, perParticipant, perServer, total };
}

// ---------- Secure Aggregation (pairwise masks) ----------
export type SecureAggExplain = {
  sessionId: string;
  keys: Array<{ id: number; name: string; publicKey: Uint8Array; secretKey: Uint8Array }>;
  pairwiseMasks: Array<{ i: number; j: number; mask: bigint; signForI: "+" | "-" }>; // For i<j, signForI is "+" and for j it's "-"
  maskedUploads: Array<{ id: number; name: string; masked: bigint }>;
  total: bigint;
};

async function sha256Hex(msg: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", msg);
  const arr = new Uint8Array(digest);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBigInt(hex: string): bigint { return BigInt("0x" + hex); }

export async function explainSecureAgg(rows: ParticipantRow[], sessionId: string, p: bigint = P): Promise<SecureAggExplain> {
  const keys = rows.map((r, idx) => {
    const kp = nacl.box.keyPair();
    return { id: idx, name: r.name, publicKey: kp.publicKey, secretKey: kp.secretKey };
  });
  const pairwiseMasks: SecureAggExplain["pairwiseMasks"] = [];
  // compute masks for all pairs i<j
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const shared = nacl.scalarMult(keys[i].secretKey, keys[j].publicKey);
      const enc = new TextEncoder();
      const sess = enc.encode(sessionId);
      const concat = new Uint8Array(shared.length + sess.length + 8);
      concat.set(shared, 0);
      concat.set(sess, shared.length);
      const view = new DataView(concat.buffer);
      view.setUint32(concat.length - 8, i);
      view.setUint32(concat.length - 4, j);
      const h = await sha256Hex(concat);
      const mask = hexToBigInt(h) % p;
      pairwiseMasks.push({ i, j, mask, signForI: "+" });
    }
  }
  // masked uploads
  const maskedUploads = keys.map((k) => {
    let masked = toBigInt(rows[k.id].salary) % p;
    for (const m of pairwiseMasks) {
      if (m.i === k.id) masked = mod(masked + m.mask, p);
      if (m.j === k.id) masked = mod(masked - m.mask, p);
    }
    return { id: k.id, name: rows[k.id].name, masked };
  });
  const total = maskedUploads.reduce((acc, v) => mod(acc + v.masked, p), 0n);
  return { sessionId, keys: keys.map(({ secretKey, ...rest }) => rest as any), pairwiseMasks, maskedUploads, total } as SecureAggExplain;
}

// ---------- Shamir Secret Sharing (t-of-n) ----------
export type ShamirExplain = {
  n: number;
  t: number;
  perParticipant: Array<{ id: number; name: string; coeffs: bigint[]; shares: Share[] }>;
  perServer: Array<{ j: number; x: bigint; ySum: bigint }>;
  reconstruct: { usingServers: number[]; recoveredTotal: bigint };
};

export function explainShamir(rows: ParticipantRow[], n: number, t: number, p: bigint = P): ShamirExplain {
  const nn = Math.max(n, 2);
  const tt = Math.max(2, Math.min(t, nn));
  const perParticipant = rows.map((r) => {
    const coeffs: bigint[] = [mod(toBigInt(r.salary), p)];
    for (let i = 1; i < tt; i++) coeffs.push(randomZp(p));
    const shares: Share[] = [];
    for (let i = 1; i <= nn; i++) {
      const x = BigInt(i);
      let y = 0n, pow = 1n;
      for (const a of coeffs) {
        y = mod(y + a * pow, p);
        pow = mod(pow * x, p);
      }
      shares.push({ x, y });
    }
    return { id: r.id, name: r.name, coeffs, shares };
  });
  // Sum across participants per server index
  const perServer = Array.from({ length: nn }, (_, j) => {
    const x = perParticipant[0].shares[j].x;
    const ySum = perParticipant.reduce((acc, pp) => mod(acc + pp.shares[j].y, p), 0n);
    return { j, x, ySum };
  });
  // reconstruct using first t servers
  const usingServers = Array.from({ length: tt }, (_, i) => i);
  const recoveredTotal = shamirReconstruct(usingServers.map((j) => ({ x: perServer[j].x, y: perServer[j].ySum })), p);
  return { n: nn, t: tt, perParticipant, perServer, reconstruct: { usingServers, recoveredTotal } };
}

// ---------- Paillier ----------
import { paillierKeygen, paillierEncryptSalaries, paillierAddCiphertexts, paillierDecryptSum } from "./paillier";
export type PaillierExplain = {
  bitLength: number;
  ciphertexts: string[]; // hex strings truncated for display
  cSum: string;
  total: bigint;
};

function toHexBigint(x: bigint, max = 32): string {
  const s = x.toString(16);
  if (s.length <= max) return "0x" + s;
  return "0x" + s.slice(0, max) + "…";
}

export async function explainPaillier(rows: ParticipantRow[], bitLength = 1024): Promise<PaillierExplain> {
  const { publicKey, privateKey } = await paillierKeygen(bitLength);
  const cts = paillierEncryptSalaries(publicKey, rows.map((r) => toBigInt(r.salary)));
  const cSum = paillierAddCiphertexts(publicKey, cts);
  const total = paillierDecryptSum(privateKey, cSum);
  return {
    bitLength,
    ciphertexts: cts.map((c) => toHexBigint(c)),
    cSum: toHexBigint(cSum),
    total,
  };
}
