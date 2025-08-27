"use client";
import { useState } from "react";

type Row = { id: number; name: string; salary: number };

export function ParticipantsEditor({
  value,
  onChange
}: {
  value: Row[];
  onChange: (rows: Row[]) => void;
}) {
  const [seed, setSeed] = useState(123);

  function addRow() {
    onChange([...value, { id: value.length, name: `User ${value.length + 1}`, salary: 50 + value.length * 5 }]);
  }
  function removeLast() {
    onChange(value.slice(0, -1));
  }
  function update(i: number, field: keyof Row, newVal: string | number) {
    const next = value.map((r, idx) => (idx === i ? { ...r, [field]: field === "salary" ? Number(newVal) : newVal } : r));
    onChange(next);
  }
  function randomize() {
    let x = seed;
    const next = value.map((r) => {
      x = (1664525 * x + 1013904223) % 0xffffffff; // LCG demo
      const sal = Math.round(40 + (x / 0xffffffff) * 120);
      return { ...r, salary: sal };
    });
    setSeed((s) => s + 1);
    onChange(next);
  }

  return (
    <section className="bg-gray-800/50 backdrop-blur rounded-xl border border-white/10 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">Participants</h2>
        <div className="flex items-center gap-2">
          <button className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-3 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" onClick={addRow}>Add</button>
          <button className="inline-flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg px-3 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" onClick={removeLast} disabled={value.length === 0}>Remove</button>
          <button className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" onClick={randomize} disabled={value.length === 0}>Randomize</button>
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border border-white/10">
        <table className="min-w-full divide-y divide-white/10">
          <thead className="bg-white/5">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-300">#</th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-300">Name</th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-300">Salary</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {value.map((r, i) => (
              <tr key={r.id} className="odd:bg-white/[0.02] hover:bg-white/[0.04] transition-colors">
                <td className="px-3 py-2 text-sm text-gray-300">{i + 1}</td>
                <td className="px-3 py-2">
                  <input className="w-full bg-gray-900 border border-white/10 rounded-md px-3 py-1.5 text-gray-200 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={r.name} onChange={(e) => update(i, "name", e.target.value)} />
                </td>
                <td className="px-3 py-2">
                  <input className="w-full bg-gray-900 border border-white/10 rounded-md px-3 py-1.5 text-gray-200 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none" type="number" value={r.salary} onChange={(e) => update(i, "salary", e.target.value)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}