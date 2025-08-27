import { P, add, sub, mod, randomZp } from "./field";


// 2-server additive sharing for a single value (salary)
export function share2(value: bigint, p: bigint = P) {
    const r = randomZp(p);
    return { x: r, y: mod(value - r, p) };
}


export function aggregate2(shares: { x: bigint; y: bigint }[], p: bigint = P) {
    const X = shares.reduce((acc, s) => mod(acc + s.x, p), 0n);
    const Y = shares.reduce((acc, s) => mod(acc + s.y, p), 0n);
    return mod(X + Y, p);
}


// m-server additive sharing (m >= 2)
export function shareM(value: bigint, m: number, p: bigint = P): bigint[] {
    if (m < 2) throw new Error("m must be >= 2");
    const parts: bigint[] = [];
    let sum = 0n;
    for (let i = 0; i < m - 1; i++) {
        const r = randomZp(p);
        parts.push(r);
        sum = mod(sum + r, p);
    }
    parts.push(mod(value - sum, p));
    return parts; // length m, sum(parts) = value (mod p)
}


export function aggregateM(serverShares: bigint[][], p: bigint = P) {
    // serverShares[j] = list of shares received by server j from all participants
    const m = serverShares.length;
    const serverSums = serverShares.map((list) => list.reduce((acc, v) => mod(acc + v, p), 0n));
    const total = serverSums.reduce((acc, v) => mod(acc + v, p), 0n);
    return total;
}