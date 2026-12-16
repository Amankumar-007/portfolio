import React, { useState } from 'react';

function formatDuration(ms) {
  if (!ms || ms <= 0) return '0 ms';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function OverviewView({ data, onDrillDown }) {
  const { kpis, runs, byCountry, byEngine, topErrors, proxyStats, config } = data;
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const recentRuns = runs.slice(0, 20).reverse();
  const maxSessions = Math.max(1, ...recentRuns.map((r) => r.totalSessions));
  const countryList = Object.entries(byCountry).sort((a, b) => b[1].total - a[1].total);
  const engineList = Object.entries(byEngine).sort((a, b) => b[1].total - a[1].total);

  return (
    <div className="stack">
      {/* KPI Hairline Strip */}
      <div className="kpi-strip">
        <div className="kpi-cell">
          <span className="kpi-label">Sessions Recorded</span>
          <span className="kpi-value num">{kpis.totalSessions.toLocaleString()}</span>
          <span className="kpi-sub">{kpis.totalRuns} report file{kpis.totalRuns === 1 ? '' : 's'}</span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-label">Success Rate</span>
          <span className="kpi-value num" style={{ color: kpis.totalSessions ? 'var(--ok)' : 'var(--text)' }}>
            {kpis.successRatePct}%
          </span>
          <span className="kpi-sub">{kpis.succeeded.toLocaleString()} passed</span>
        </div>

        <div className="kpi-cell clickable" onClick={() => onDrillDown({ status: 'failure' })}>
          <span className="kpi-label">Failures / Blocked</span>
          <span
            className="kpi-value num"
            style={{ color: kpis.failed + kpis.blocked > 0 ? 'var(--err)' : 'var(--text)' }}
          >
            {(kpis.failed + kpis.blocked).toLocaleString()}
          </span>
          <span className="kpi-sub">
            {kpis.failed} fail • {kpis.blocked} blocked
          </span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-label">Latency (Avg / P95)</span>
          <span className="kpi-value num">{formatDuration(kpis.avgDurationMs)}</span>
          <span className="kpi-sub">P95 {formatDuration(kpis.p95DurationMs)}</span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-label">US / India Split</span>
          <span className="kpi-value num">
            {kpis.usSessions} / {kpis.inSessions}
          </span>
          <span className="kpi-sub">
            Config: {config.countries.join(', ')} ({config.totalSessions.toLocaleString()} planned)
          </span>
        </div>

        <div className="kpi-cell">
          <span className="kpi-label">Proxy Endpoints</span>
          <span className="kpi-value num">{kpis.distinctProxies}</span>
          <span className="kpi-sub">Mode: {config.proxy.mode}</span>
        </div>
      </div>

      {/* Run History Timeline */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Run Execution History</h2>
            <p className="panel-desc">
              Real execution reports on disk. Click a bar to filter sessions from that run.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span className="dot" style={{ color: 'var(--ok)' }} /> Pass
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span className="dot" style={{ color: 'var(--warn)' }} /> Blocked
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span className="dot" style={{ color: 'var(--err)' }} /> Fail
            </span>
          </div>
        </div>
        <div className="panel-body">
          {recentRuns.length === 0 ? (
            <div className="empty-state">
              No execution reports found for the selected source yet. Launch a run from Live Runner to populate real metrics.
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  height: 190,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 6,
                  paddingTop: 20,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                {recentRuns.map((run, idx) => {
                  const barH = Math.max(6, Math.round((run.totalSessions / maxSessions) * 155));
                  const okH = run.totalSessions ? Math.round((run.succeeded / run.totalSessions) * barH) : 0;
                  const blkH = run.totalSessions ? Math.round((run.blocked / run.totalSessions) * barH) : 0;
                  const failH = Math.max(0, barH - okH - blkH);
                  const isHovered = hoveredIdx === idx;

                  return (
                    <div
                      key={run.runId}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => onDrillDown({ runId: run.runId })}
                      style={{
                        flex: 1,
                        minWidth: 12,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        position: 'relative',
                        cursor: 'pointer',
                      }}
                    >
                      {isHovered && (
                        <div
                          className="panel"
                          style={{
                            position: 'absolute',
                            bottom: barH + 10,
                            zIndex: 20,
                            padding: '8px 10px',
                            width: 210,
                            fontSize: 11,
                            pointerEvents: 'none',
                          }}
                        >
                          <div className="mono" style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {run.runId}
                          </div>
                          <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>
                            {new Date(run.createdAt).toLocaleString()} • {run.source}
                          </div>
                          <div className="mono num" style={{ display: 'flex', gap: 8 }}>
                            <span style={{ color: 'var(--ok)' }}>OK:{run.succeeded}</span>
                            <span style={{ color: 'var(--warn)' }}>BLK:{run.blocked}</span>
                            <span style={{ color: 'var(--err)' }}>FAIL:{run.failed}</span>
                          </div>
                          <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                            Avg {formatDuration(run.avgDurationMs)}
                          </div>
                        </div>
                      )}

                      <div
                        style={{
                          width: '100%',
                          maxWidth: 30,
                          height: barH,
                          borderRadius: '3px 3px 0 0',
                          overflow: 'hidden',
                          display: 'flex',
                          flexDirection: 'column-reverse',
                          outline: isHovered ? '1px solid var(--text)' : 'none',
                        }}
                      >
                        {okH > 0 && <div style={{ height: okH, background: 'var(--ok)' }} />}
                        {blkH > 0 && <div style={{ height: blkH, background: 'var(--warn)' }} />}
                        {failH > 0 && <div style={{ height: failH, background: 'var(--err)' }} />}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                className="mono"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 6,
                  fontSize: 11,
                  color: 'var(--text-muted)',
                }}
              >
                <span>{recentRuns[0]?.runId}</span>
                <span>{recentRuns[recentRuns.length - 1]?.runId}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Run History Table */}
      {runs.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recorded Runs Ledger</h2>
              <p className="panel-desc">Click any run to inspect individual sessions and failures</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Run ID</th>
                  <th>Timestamp</th>
                  <th>Source</th>
                  <th>Mode</th>
                  <th>Pass / Total</th>
                  <th>Success %</th>
                  <th style={{ textAlign: 'right' }}>Avg / P95</th>
                </tr>
              </thead>
              <tbody>
                {runs.slice(0, 12).map((r) => (
                  <tr key={r.runId} className="row-clickable" onClick={() => onDrillDown({ runId: r.runId })}>
                    <td className="mono">{r.runId}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="mono">{r.source}</td>
                    <td className="mono">{r.proxyMode}</td>
                    <td className="mono num">
                      {r.succeeded}/{r.totalSessions}
                      {r.failed + r.blocked > 0 && (
                        <span style={{ color: 'var(--err)' }}> ({r.failed + r.blocked} err)</span>
                      )}
                    </td>
                    <td className="mono num">{r.successRatePct}%</td>
                    <td className="mono num" style={{ textAlign: 'right' }}>
                      {formatDuration(r.avgDurationMs)} / {formatDuration(r.p95DurationMs)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Country & Engine Distribution */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Country Distribution</h2>
              <p className="panel-desc">Click any region to inspect its sessions</p>
            </div>
          </div>
          <div className="panel-body stack" style={{ gap: 12 }}>
            {countryList.length === 0 ? (
              <div className="empty-state">No country telemetry recorded yet.</div>
            ) : (
              countryList.map(([cc, b]) => {
                const okPct = b.total ? Math.round((b.success / b.total) * 100) : 0;
                const warnPct = b.total ? Math.round((b.blocked / b.total) * 100) : 0;
                const errPct = Math.max(0, 100 - okPct - warnPct);
                return (
                  <div
                    key={cc}
                    onClick={() => onDrillDown({ country: cc })}
                    style={{ cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontWeight: 500 }}>
                        <span className="mono">{cc}</span>{' '}
                        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                          ({b.total.toLocaleString()} sessions)
                        </span>
                      </span>
                      <span className="mono num" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {okPct}% ok • {formatDuration(b.avgDurationMs)}
                      </span>
                    </div>
                    <div className="meter-track">
                      <div className="meter-ok" style={{ width: `${okPct}%` }} />
                      <div className="meter-warn" style={{ width: `${warnPct}%` }} />
                      <div className="meter-err" style={{ width: `${errPct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Engine Breakdown</h2>
              <p className="panel-desc">Playwright, Puppeteer, and legacy run comparisons</p>
            </div>
          </div>
          <div className="panel-body stack" style={{ gap: 12 }}>
            {engineList.length === 0 ? (
              <div className="empty-state">No engine telemetry recorded yet.</div>
            ) : (
              engineList.map(([engine, b]) => {
                const okPct = b.total ? Math.round((b.success / b.total) * 100) : 0;
                const errPct = Math.max(0, 100 - okPct);
                return (
                  <div key={engine}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="mono" style={{ fontWeight: 500 }}>
                        {engine}
                      </span>
                      <span className="mono num" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {b.success}/{b.total} passed • {formatDuration(b.avgDurationMs)}
                      </span>
                    </div>
                    <div className="meter-track">
                      <div className="meter-ok" style={{ width: `${okPct}%` }} />
                      <div className="meter-err" style={{ width: `${errPct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Failures & Proxy Hosts */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Failure &amp; Challenge Diagnostics</h2>
              <p className="panel-desc">Observed error signatures sorted by frequency</p>
            </div>
          </div>
          <div className="table-wrap">
            {topErrors.length === 0 ? (
              <div className="empty-state">No failures or challenge blocks recorded.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Error Message</th>
                    <th>Geo</th>
                    <th style={{ textAlign: 'right' }}>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {topErrors.map((err, i) => (
                    <tr key={i}>
                      <td className="mono" style={{ color: 'var(--err)', wordBreak: 'break-word' }}>
                        {err.message}
                      </td>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {err.countries.join(', ')}
                      </td>
                      <td className="mono num" style={{ textAlign: 'right', fontWeight: 600 }}>
                        {err.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Observed Proxy / Endpoint Health</h2>
              <p className="panel-desc">Success rate and average latency per endpoint</p>
            </div>
          </div>
          <div className="table-wrap">
            {proxyStats.length === 0 ? (
              <div className="empty-state">No proxy endpoints recorded yet.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Endpoint</th>
                    <th>Geo</th>
                    <th>Pass / Total</th>
                    <th style={{ textAlign: 'right' }}>Avg Latency</th>
                  </tr>
                </thead>
                <tbody>
                  {proxyStats.slice(0, 15).map((p, idx) => (
                    <tr key={idx}>
                      <td className="mono">{p.proxyHost}</td>
                      <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                        {p.countries.join(', ')}
                      </td>
                      <td className="mono num">
                        {p.success}/{p.total}
                        {p.failure + p.blocked > 0 && (
                          <span style={{ color: 'var(--err)' }}> ({p.failure + p.blocked} err)</span>
                        )}
                      </td>
                      <td className="mono num" style={{ textAlign: 'right' }}>
                        {formatDuration(p.avgDurationMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
