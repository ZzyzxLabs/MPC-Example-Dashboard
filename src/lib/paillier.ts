import { generateRandomKeys, PublicKey, PrivateKey } from "paillier-bigint";


export type PaillierKeys = { publicKey: PublicKey; privateKey: PrivateKey };


export async function paillierKeygen(bitLength = 2048): Promise<PaillierKeys> {
    const { publicKey, privateKey } = await generateRandomKeys(bitLength);
    return { publicKey, privateKey };
}


export function paillierEncryptSalaries(publicKey: PublicKey, salaries: bigint[]): bigint[] {
    return salaries.map((s) => publicKey.encrypt(s));
}


export function paillierAddCiphertexts(publicKey: PublicKey, ciphertexts: bigint[]): bigint {
    // Homomorphic addition => multiply ciphertexts mod n^2
    return ciphertexts.reduce((acc, c) => publicKey.addition(acc, c), publicKey.encrypt(0n));
}


export function paillierDecryptSum(privateKey: PrivateKey, cSum: bigint): bigint {
    return privateKey.decrypt(cSum);
}