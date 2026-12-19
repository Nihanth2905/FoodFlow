export function BatchTotals({ stats }) {
  return <div className="totals">
    <div><span>Consumed</span><strong>{stats.consumed}</strong></div>
    <div><span>Wasted</span><strong>{stats.wasted}</strong></div>
    <div><span>Waste rate</span><strong>{stats.wastePercentage}%</strong></div>
  </div>;
}

export default function WasteAnalytics({ stats }) {
  return <>
    <section className="panel report">
      <h2>Completed batches</h2>
      <BatchTotals stats={stats} />
      <p>Waste rate = wasted batches divided by all completed batches. Each batch counts once.</p>
    </section>
    <section className="panel report">
      <h2>Waste by category</h2>
      {!stats.completed && <p>Complete a batch to see your category breakdown.</p>}
      {stats.categories.map(row => <div key={row.category} className="chartRow">
        <div><b>{row.category}</b><strong>{row.wastePercentage}%</strong></div>
        <div className="track" aria-hidden="true"><span style={{ width: row.wastePercentage + '%' }} /></div>
        <small>{row.wasted} wasted · {row.consumed} consumed · {row.completed} completed batches</small>
      </div>)}
    </section>
  </>;
}
