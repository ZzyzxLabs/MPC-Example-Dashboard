export function ResultCard({ sum, avg }: { sum: string; avg: string }) {
  return (
    <section className="bg-gray-800/50 backdrop-blur rounded-xl border border-white/10 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Result</h2>
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg bg-gray-900/60 border border-white/10 p-4">
          <div className="text-sm text-gray-400">Sum</div>
          <div className="mt-1 text-2xl font-bold text-white tabular-nums">{sum}</div>
        </div>
        <div className="rounded-lg bg-gray-900/60 border border-white/10 p-4">
          <div className="text-sm text-gray-400">Average</div>
          <div className="mt-1 text-2xl font-bold text-white tabular-nums">{avg}</div>
        </div>
      </div>
    </section>
  );
}