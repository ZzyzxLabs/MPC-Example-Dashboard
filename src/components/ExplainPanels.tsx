"use client";
import { useState } from "react";
import type { Additive2Explain, AdditiveMExplain, SecureAggExplain, ShamirExplain, PaillierExplain, ParticipantRow } from "../lib/explain";

export type ExplainData = {
  a2?: Additive2Explain;
  am?: AdditiveMExplain;
  mask?: SecureAggExplain;
  sss?: ShamirExplain;
  he?: PaillierExplain;
};

export function ExplainPanels({ data }: { data: ExplainData }) {
  const [open, setOpen] = useState<string | null>("a2");

  function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
    const active = open === id;
    return (
      <section className="rounded-xl border border-white/10 overflow-hidden">
        <button onClick={() => setOpen(active ? null : id)} className="w-full flex items-center justify-between bg-white/5 px-4 py-3 hover:bg-white/10 transition-colors">
          <span className="text-sm font-semibold text-white">{title}</span>
          <span className="text-xs text-gray-400">{active ? "Hide" : "Show"}</span>
        </button>
        {active && <div className="p-4 bg-gray-900/40 overflow-x-auto">{children}</div>}
      </section>
    );
  }

  return (
    <div className="space-y-4 break-words">
      {data.a2 && (
        <Section id="a2" title="Additive Sharing (2 servers) – Step-by-step">
          <ol className="space-y-3 text-sm text-gray-200">
            {data.a2.perParticipant.map((p) => (
              <li key={p.id} className="rounded-lg bg-white/5 p-3 border border-white/10">
                <div className="font-medium text-white">{p.name}</div>
                <div className="mt-1 text-gray-300 break-all font-mono tabular-nums">salary = {p.salary.toString()}</div>
                <div className="text-gray-400 break-all font-mono tabular-nums">r = {p.r.toString()}</div>
                <div className="text-gray-400 break-all">shareA = r, shareB = (salary - r) mod p</div>
              </li>
            ))}
            <li className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Server A</div>
              <div className="text-gray-300 break-all font-mono tabular-nums">Sum shares: {data.a2.serverA.sum.toString()}</div>
            </li>
            <li className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Server B</div>
              <div className="text-gray-300 break-all font-mono tabular-nums">Sum shares: {data.a2.serverB.sum.toString()}</div>
            </li>
            <li className="rounded-lg bg-emerald-600/20 p-3 border border-emerald-500/30">
              <div className="font-medium text-emerald-300">Reconstructed total</div>
              <div className="text-emerald-200">(A + B) mod p = {data.a2.total.toString()}</div>
            </li>
          </ol>
        </Section>
      )}

      {data.am && (
        <Section id="am" title={`Additive Sharing (m=${data.am.m} servers) – Distribute and sum`}>
          <div className="grid gap-3 text-sm text-gray-200">
            {data.am.perParticipant.map((p) => (
              <div key={p.id} className="rounded-lg bg-white/5 p-3 border border-white/10">
                <div className="font-medium text-white">{p.name}</div>
                <div className="mt-1 text-gray-300 break-all font-mono tabular-nums">parts: [{p.parts.map((x) => x.toString()).join(", ")}]</div>
              </div>
            ))}
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 overflow-x-auto">
              {data.am.perServer.map((s) => (
                <div key={s.j} className="rounded-lg bg-white/5 p-3 border border-white/10">
                  <div className="font-medium text-white">Server {s.j + 1}</div>
                  <div className="text-gray-300 break-all font-mono tabular-nums">sum = {s.sum.toString()}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-emerald-600/20 p-3 border border-emerald-500/30">
              <div className="font-medium text-emerald-300">Reconstructed total</div>
              <div className="text-emerald-200">sum of server sums mod p = {data.am.total.toString()}</div>
            </div>
          </div>
        </Section>
      )}

      {data.mask && (
        <Section id="mask" title="Secure Aggregation (pairwise masks) – Who adds/subtracts what?">
          <div className="text-sm text-gray-200 space-y-3">
            <div className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Session</div>
              <div className="text-gray-300">id: {data.mask.sessionId}</div>
            </div>
            <div className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Pairwise masks</div>
              <ul className="mt-1 space-y-1">
                {data.mask.pairwiseMasks.map((m, idx) => (
                  <li key={idx} className="text-gray-300 break-all font-mono tabular-nums">({m.i + 1}, {m.j + 1}) mask = {m.mask.toString()} – added by i, subtracted by j</li>
                ))}
              </ul>
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {data.mask.maskedUploads.map((u) => (
                <div key={u.id} className="rounded-lg bg-white/5 p-3 border border-white/10">
                  <div className="font-medium text-white">{u.name}</div>
                  <div className="text-gray-300 break-all font-mono tabular-nums">masked upload = {u.masked.toString()}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-emerald-600/20 p-3 border border-emerald-500/30">
              <div className="font-medium text-emerald-300">Aggregated total</div>
              <div className="text-emerald-200">sum(masked uploads) mod p = {data.mask.total.toString()}</div>
            </div>
          </div>
        </Section>
      )}

      {data.sss && (
        <Section id="sss" title={`Shamir Secret Sharing (t=${data.sss.t} of n=${data.sss.n}) – Split, distribute, reconstruct`}>
          <div className="text-sm text-gray-200 space-y-3">
            <div className="grid gap-3">
              {data.sss.perParticipant.map((pp) => (
                <div key={pp.id} className="rounded-lg bg-white/5 p-3 border border-white/10">
                  <div className="font-medium text-white">{pp.name}</div>
                  <div className="text-gray-300 break-words">coeffs: [{pp.coeffs.map((c) => c.toString()).join(", ")}]</div>
                  <div className="text-gray-400">shares: [{pp.shares.map((s) => `(${s.x.toString()}, ${s.y.toString()})`).join(", ")}]</div>
                </div>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {data.sss.perServer.map((s) => (
                <div key={s.j} className="rounded-lg bg-white/5 p-3 border border-white/10">
                  <div className="font-medium text-white">Server {s.j + 1}</div>
                  <div className="text-gray-300 break-all font-mono tabular-nums">x = {s.x.toString()}</div>
                  <div className="text-gray-300 break-all font-mono tabular-nums">sum y = {s.ySum.toString()}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-emerald-600/20 p-3 border border-emerald-500/30">
              <div className="font-medium text-emerald-300">Reconstruction</div>
              <div className="text-emerald-200">using servers [{data.sss.reconstruct.usingServers.map((i)=> i+1).join(", ")}] → total = {data.sss.reconstruct.recoveredTotal.toString()}</div>
            </div>
          </div>
        </Section>
      )}

      {data.he && (
        <Section id="he" title={`Paillier (bitLength=${data.he.bitLength}) – Encrypt, add, decrypt`}>
          <div className="text-sm text-gray-200 space-y-3">
            <div className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Ciphertexts</div>
              <ul className="mt-1 space-y-1">
                {data.he.ciphertexts.map((c, i) => (
                  <li key={i} className="text-gray-300 break-words">ct[{i}] = {c}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg bg-white/5 p-3 border border-white/10">
              <div className="font-medium text-white">Homomorphic sum</div>
              <div className="text-gray-300 break-all font-mono tabular-nums">cSum = {data.he.cSum}</div>
            </div>
            <div className="rounded-lg bg-emerald-600/20 p-3 border border-emerald-500/30">
              <div className="font-medium text-emerald-300">Decrypted total</div>
              <div className="text-emerald-200 break-all font-mono tabular-nums">= {data.he.total.toString()}</div>
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
