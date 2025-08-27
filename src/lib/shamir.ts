import { P, add, mul, mod, randomZp, inv } from "./field";


// Shamir Secret Sharing over Z_p
export type Share = { x: bigint; y: bigint };


export function shamirSplit(secret: bigint, n: number, t: number, p: bigint = P): Share[] {
    if (!(1 <= t && t <= n)) throw new Error("invalid threshold");
    // polynomial: f(x) = a0 + a1*x + ... + a_{t-1} * x^{t-1}
    const coeffs: bigint[] = [mod(secret, p)];
    for (let i = 1; i < t; i++) coeffs.push(randomZp(p));
    const shares: Share[] = [];
    for (let i = 1; i <= n; i++) {
        let x = BigInt(i);
        let y = 0n;
        let pow = 1n;
        for (const a of coeffs) {
            y = mod(y + a * pow, p);
            pow = mod(pow * x, p);
        }
        shares.push({ x, y });
    }
    return shares;
}


export function shamirReconstruct(shares: Share[], p: bigint = P): bigint {
    // Lagrange interpolation at x=0
    let secret = 0n;
    for (let i = 0; i < shares.length; i++) {
        const { x: xi, y: yi } = shares[i];
        let num = 1n, den = 1n;
        for (let j = 0; j < shares.length; j++) {
            if (i === j) continue;
            const xj = shares[j].x;
            num = mod(num * mod(0n - xj, p), p); // (0 - xj)
            den = mod(den * mod(xi - xj, p), p);
        }
        const li = mod(num * inv(den, p), p); // L_i(0)
        secret = mod(secret + mod(yi * li, p), p);
    }
    return secret;
}


// Sum-preserving SSS pipeline for salaries:
// Each participant splits their salary with t-of-n SSS, distributes shares to n servers.
// Server j sums all y_j, becoming one share of the TOTAL sum. Any t servers can reconstruct.
export function sssAggregateSum(participantShares: Share[][], t: number, p: bigint = P): bigint {
    if (participantShares.length === 0) return 0n;
    const n = participantShares[0].length; // shares per participant (== number of servers)
    // Sum per server index
    const serverShares: Share[] = [];
    for (let j = 0; j < n; j++) {
        let sumY = 0n;
        const x = participantShares[0][j].x; // same x across participants
        for (const shares of participantShares) {
            sumY = mod(sumY + shares[j].y, p);
        }
        serverShares.push({ x, y: sumY });
    }
}