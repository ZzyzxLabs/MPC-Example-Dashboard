"use client";
import { useMemo, useState } from "react";
import { ParticipantsEditor } from "../components/ParticipantsEditor";
import { ResultCard } from "../components/Result";
import { P, mod } from "../lib/field";
import { share2, aggregate2, shareM, aggregateM } from "../lib/additive";
import { shamirSplit, sssAggregateSum } from "../lib/shamir";
import { keypair, computeMaskedUpload, aggregateMasked } from "../lib/secureAgg";
import { paillierKeygen, paillierEncryptSalaries, paillierAddCiphertexts, paillierDecryptSum } from "../lib/paillier";
import { ExplainPanels, type ExplainData } from "../components/ExplainPanels";
import { explainAdditive2, explainAdditiveM, explainSecureAgg, explainShamir, explainPaillier, type ParticipantRow } from "../lib/explain";

function toBigInt(n: number) { return BigInt(Math.round(n)); }

export default function Page() {
  const [rows, setRows] = useState([{ id: 0, name: "Alice", salary: 50 }, { id: 1, name: "Bob", salary: 80 }, { id: 2, name: "Carol", salary: 100 }]);
  const [mServers, setMServers] = useState(3);
  const [threshold, setThreshold] = useState(2);
  const [pStr, setPStr] = useState(P.toString());
  const p = useMemo(() => BigInt(pStr), [pStr]);

  const [explain, setExplain] = useState<ExplainData>({});

  async function runAdditive2() {
    const shares = rows.map((r) => share2(toBigInt(r.salary), p));
    const sum = aggregate2(shares, p);
    setExplain({ a2: explainAdditive2(rows as ParticipantRow[], p) });
    return sum;
  }

  async function runAdditiveM() {
    const m = Math.max(2, mServers);
    const perServer: bigint[][] = Array.from({ length: m }, () => []);
    for (const r of rows) {
      const parts = shareM(toBigInt(r.salary), m, p);
      parts.forEach((v, j) => perServer[j].push(v));
    }
    const sum = aggregateM(perServer, p);
    setExplain({ am: explainAdditiveM(rows as ParticipantRow[], m, p) });
    return sum;
  }

  async function runSecureAgg() {
    const participants = rows.map((r, i) => ({ id: i, salary: toBigInt(r.salary), ...keypair() }));
    const sessionId = "demo-session-001";
    const masked: bigint[] = [];
    for (const self of participants) {
      const value = await computeMaskedUpload(self, participants, sessionId, p);
      masked.push(value);
    }
    const sum = aggregateMasked(masked, p);
    setExplain({ mask: await explainSecureAgg(rows as ParticipantRow[], sessionId, p) });
    return sum;
  }

  async function runShamir() {
    const n = Math.max(mServers, 2);
    const t = Math.max(2, Math.min(threshold, n));
    const participantShares = rows.map((r) => shamirSplit(toBigInt(r.salary), n, t, p));
    const sum = sssAggregateSum(participantShares, t, p);
    setExplain({ sss: explainShamir(rows as ParticipantRow[], n, t, p) });
    return sum;
  }

  async function runPaillier() {
    const { publicKey, privateKey } = await paillierKeygen(1024); // 2048 in production
    const cts = paillierEncryptSalaries(publicKey, rows.map((r) => toBigInt(r.salary)));
    const cSum = paillierAddCiphertexts(publicKey, cts);
    const sum = paillierDecryptSum(privateKey, cSum);
    setExplain({ he: await explainPaillier(rows as ParticipantRow[], 1024) });
    return sum;
  }

  const [sumStr, setSumStr] = useState("0");
  const [avgStr, setAvgStr] = useState("0");

  async function run(kind: "a2"|"am"|"mask"|"sss"|"he") {
    let sum: bigint = 0n;
    if (kind === "a2") sum = await runAdditive2();
    if (kind === "am") sum = await runAdditiveM();
    if (kind === "mask") sum = await runSecureAgg();
    if (kind === "sss") sum = await runShamir();
    if (kind === "he") sum = await runPaillier();
    const avg = Number(sum) / rows.length;
    setSumStr(sum.toString());
    setAvgStr(avg.toFixed(2));
  }

  return (
    <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-10">
      <header className="text-center mb-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-300">Demo • In-browser MPC</span>
        <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-white">MPC Average</h1>
        <p className="mt-2 text-base sm:text-lg text-gray-400">Multi-scheme dashboard for privacy-preserving sum and average.</p>
      </header>

      <section className="bg-gray-800/40 backdrop-blur rounded-2xl border border-white/10 p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/20">
        <div className="grid md:grid-cols-3 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-gray-300">Prime modulus p</span>
            <input className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-gray-200 focus:ring-2 focus:ring-sky-500 focus:outline-none" value={pStr} onChange={(e) => setPStr(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-gray-300">m servers (for Additive m / Shamir n)</span>
            <input className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-gray-200 focus:ring-2 focus:ring-sky-500 focus:outline-none" type="number" min={2} value={mServers} onChange={(e) => setMServers(parseInt(e.target.value || "2"))} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-gray-300">threshold t (for Shamir)</span>
            <input className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-gray-200 focus:ring-2 focus:ring-sky-500 focus:outline-none" type="number" min={2} value={threshold} onChange={(e) => setThreshold(parseInt(e.target.value || "2"))} />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-gray-950" onClick={() => run("a2")}>
            Additive (2 servers)
          </button>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-gray-950" onClick={() => run("am")}>
            Additive (m servers)
          </button>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-gray-950" onClick={() => run("mask")}>
            Secure Aggregation
          </button>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-gray-950" onClick={() => run("sss")}>
            Threshold MPC (Shamir)
          </button>
          <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium px-4 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-gray-950" onClick={() => run("he")}>
            Homomorphic (Paillier)
          </button>
        </div>

        <ParticipantsEditor value={rows} onChange={setRows} />
        <ResultCard sum={sumStr} avg={avgStr} />
        <ExplainPanels data={explain} />

        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="font-semibold text-white">Notes</div>
          <ul className="list-disc list-inside mt-2 space-y-2 text-gray-300">
            <li>Additive sharing assumes non-colluding servers to preserve privacy.</li>
            <li>Secure aggregation relies on pairwise masks; this demo does not handle dropouts.</li>
            <li>Shamir pipeline preserves a t-of-n threshold on the total sum; any t servers can reconstruct.</li>
            <li>Paillier is additively homomorphic; use ≥2048-bit keys in real-world deployments.</li>
            <li>For decimal salaries, extend with fixed-point scaling (see <code>lib/fixedpoint.ts</code>).</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
