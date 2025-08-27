import nacl from "tweetnacl";
import { P, mod } from "./field";


// Derive a mask BigInt from a shared secret and session parameters using SHA-256
async function sha256Hex(msg: Uint8Array): Promise<string> {
    const digest = await crypto.subtle.digest("SHA-256", msg);
    const arr = new Uint8Array(digest);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}


function hexToBigInt(hex: string): bigint {
    return BigInt("0x" + hex);
}


export type Participant = { id: number; salary: bigint; publicKey: Uint8Array; secretKey: Uint8Array };


export function keypair(): { publicKey: Uint8Array; secretKey: Uint8Array } {
    const kp = nacl.box.keyPair();
    return { publicKey: kp.publicKey, secretKey: kp.secretKey };
}


export async function computeMaskedUpload(
    self: Participant,
    others: Participant[],
    sessionId: string,
    p: bigint = P
): Promise<bigint> {
    // value + sum(mask with j>i) - sum(mask with j<i)
    let masked = self.salary % p;
    for (const peer of others) {
        if (peer.id === self.id) continue;
        const shared = nacl.scalarMult(self.secretKey, peer.publicKey); // 32 bytes shared secret
        const orientLo = Math.min(self.id, peer.id);
        const orientHi = Math.max(self.id, peer.id);
        const concat = new Uint8Array(32 + sessionId.length + 8);
        concat.set(shared, 0);
        // session + ordered ids
        const enc = new TextEncoder();
        concat.set(enc.encode(sessionId), 32);
        const view = new DataView(concat.buffer);
        view.setUint32(concat.length - 8, orientLo);
        view.setUint32(concat.length - 4, orientHi);
        const h = await sha256Hex(concat);
        const mask = hexToBigInt(h) % p;
        if (self.id < peer.id) masked = mod(masked + mask, p);
        else masked = mod(masked - mask, p);
    }
    return masked;
}


export function aggregateMasked(values: bigint[], p: bigint = P): bigint {
    // Sum of masked uploads – pairwise masks cancel out
    let s = 0n;
    for (const v of values) s = mod(s + v, p);
    return s;
}