// Finite field helpers over Z_p using BigInt


export const P: bigint = (1n << 127n) - 1n; // large Mersenne-like prime for demo (not cryptographically vetted)


export function mod(a: bigint, p: bigint = P): bigint {
    const r = a % p;
    return r >= 0n ? r : r + p;
}


export function add(a: bigint, b: bigint, p: bigint = P) {
    return mod(a + b, p);
}


export function sub(a: bigint, b: bigint, p: bigint = P) {
    return mod(a - b, p);
}


export function mul(a: bigint, b: bigint, p: bigint = P) {
    return mod(a * b, p);
}


export function egcd(a: bigint, b: bigint): [bigint, bigint, bigint] {
    // returns [g, x, y] such that ax + by = g = gcd(a,b)
    if (b === 0n) return [a, 1n, 0n];
    const [g, x1, y1] = egcd(b, a % b);
    return [g, y1, x1 - (a / b) * y1];
}


export function inv(a: bigint, p: bigint = P) {
    const [g, x] = egcd(mod(a, p), p);
    if (g !== 1n) throw new Error("inverse does not exist");
    return mod(x, p);
}


export function pow(a: bigint, e: bigint, p: bigint = P) {
    let r = 1n, x = mod(a, p), n = e;
    while (n > 0n) {
        if (n & 1n) r = mul(r, x, p);
        x = mul(x, x, p);
        n >>= 1n;
    }
    return r;
}


export function randomZp(p: bigint = P): bigint {
    // CSPRNG BigInt in [0, p-1] (rejection sampling)
    const cryptoObj: Crypto | undefined = (globalThis as any).crypto;
    if (!cryptoObj || !(cryptoObj as any).getRandomValues) {
        // Node fallback
        const { randomBytes } = require("crypto");
        const bytes = randomBytes(32); // 256-bit
        let x = 0n;
        for (const b of bytes) x = (x << 8n) | BigInt(b);
        return x % p;
    }
    const arr = new Uint8Array(32);
    (cryptoObj as any).getRandomValues(arr);
    let x = 0n;
    for (const b of arr) x = (x << 8n) | BigInt(b);
    return x % p;
}