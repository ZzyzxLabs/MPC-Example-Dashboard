// Fixed-point helpers (scale decimal salaries to integers)


export type Fixed = { value: bigint; scale: bigint };


export function toFixed(x: number, decimals = 2): Fixed {
    const scale = BigInt(10 ** decimals);
    return { value: BigInt(Math.round(x * Number(scale))), scale };
}


export function sumFixed(values: Fixed[]): Fixed {
    if (values.length === 0) return { value: 0n, scale: 1n };
    const scale = values[0].scale;
    const s = values.reduce((acc, v) => acc + v.value, 0n);
    return { value: s, scale };
}


export function avgFixed(values: Fixed[]): number {
    const s = sumFixed(values);
    return Number(s.value) / Number(s.scale) / values.length;
}


export function toNumber(f: Fixed): number {
    return Number(f.value) / Number(f.scale);
}