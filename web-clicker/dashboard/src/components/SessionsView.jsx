import React, { useEffect, useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';

export function SessionsView({
  records,
  runs,
  initialStatus = 'all',
  initialCountry = 'all',
  initialRunId = 'all',
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [countryFilter, setCountryFilter] = useState(initialCountry);
  const [engineFilter, setEngineFilter] = useState('all');
  const [runFilter, setRunFilter] = useState(initialRunId);
  const [selected, setSelected] = useState(null);

  useEffect(() => setStatusFilter(initialStatus), [initialStatus]);
  useEffect(() => setCountryFilter(initialCountry), [initialCountry]);
  useEffect(() => setRunFilter(initialRunId), [initialRunId]);

  const countries = useMemo(
    () => Array.from(new Set(records.map((r) => r.country))).sort(),
    [records]
  );
  const engines = useMemo(
    () => Array.from(new Set(records.map((r) => r.engine))).sort(),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (countryFilter !== 'all' && r.country !== countryFilter) return false;
      if (engineFilter !== 'all' && r.engine !== engineFilter) return false;
      if (runFilter !== 'all' && r.runId !== runFilter) return false;
      if (!q) return true;
      return (
        r.sessionId.toLowerCase().includes(q) ||
        r.proxyDisplay.toLowerCase().includes(q) ||
        r.url.toLowerCase().includes(q) ||
        (r.error || '').toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter, countryFilter, engineFilter, runFilter]);

  const reset = () => {
    setSearch('');
    setStatusFilter('all');
    setCountryFilter('all');
    setEngineFilter('all');
    setRunFilter('all');
  };

  const exportRecords = (format) => {
    if (filtered.length === 0) return;
    let content;
    let mime;
    const ext = format === 'csv' ? 'csv' : 'json';
    if (format === 'csv') {
      const headers = ['status', 'sessionId', 'country', 'timezoneId', 'proxyDisplay', 'engine', 'durationMs', 'url', 'error'];
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = filtered.map((r) => headers.map((h) => esc(r[h])).join(','));
      content = [headers.join(','), ...rows].join('\n');
      mime = 'text/csv;charset=utf-8';
    } else {
      content = JSON.stringify(filtered, null, 2);
      mime = 'application/json;charset=utf-8';
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `web-clicker-sessions-${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Sessions, IPs &amp; Failures</h2>
            <p className="panel-desc">
              Showing {filtered.length} of {records.length} latest sessions. Click any row to inspect full payload &amp; screenshots.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn" disabled={filtered.length === 0} onClick={() => exportRecords('csv')}>
              <Download size={12} /> CSV
            </button>
            <button className="btn" disabled={filtered.length === 0} onClick={() => exportRecords('json')}>
              <Download size={12} /> JSON
            </button>
            <button className="btn" onClick={reset}>
              Reset Filters
            </button>
          </div>
        </div>

        <div className="panel-body" style={{ borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', gap: 10 }}>
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by session ID, proxy IP, URL, or error..."
            />
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
              <option value="blocked">Blocked</option>
            </select>
            <select className="select" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)}>
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select className="select" value={engineFilter} onChange={(e) => setEngineFilter(e.target.value)}>
              <option value="all">All Engines</option>
              {engines.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
            <select className="select" value={runFilter} onChange={(e) => setRunFilter(e.target.value)}>
              <option value="all">All Runs ({runs.length})</option>
              {runs.map((r) => (
                <option key={r.runId} value={r.runId}>
                  {r.runId} ({r.totalSessions})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          {filtered.length === 0 ? (
            <div className="empty-state">No sessions match the current filters.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Session ID</th>
                  <th>Country</th>
                  <th>Proxy / IP</th>
                  <th>Engine</th>
                  <th>Duration</th>
                  <th>Target URL / Failure Reason</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 150).map((row) => (
                  <tr
                    key={row.id}
                    className="row-clickable"
                    onClick={() => setSelected(row)}
                  >
                    <td>
                      <span
                        className={`status-pill ${
                          row.status === 'success' ? 'ok' : row.status === 'blocked' ? 'warn' : 'err'
                        }`}
                      >
                        <span className="dot" />
                        {row.status}
                      </span>
                    </td>
                    <td className="mono">{row.sessionId}</td>
                    <td>
                      <span className="mono" style={{ fontWeight: 500 }}>{row.country}</span>
                      {row.timezoneId && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{row.timezoneId}</div>
                      )}
                    </td>
                    <td className="mono" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.proxyDisplay}
                    </td>
                    <td className="mono">{row.engine}</td>
                    <td className="mono num" style={{ whiteSpace: 'nowrap' }}>
                      {row.durationMs} ms
                    </td>
                    <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.error ? (
                        <span className="mono" style={{ color: 'var(--err)' }} title={row.error}>
                          {row.error}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)' }} title={row.url}>
                          {row.url || '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Slide-over Session Inspector Drawer */}
      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header">
              <div>
                <div className="mono" style={{ fontWeight: 600 }}>{selected.sessionId}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                  {selected.runId} • {selected.country} • {selected.engine}
                </div>
              </div>
              <button className="btn btn-icon" onClick={() => setSelected(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="drawer-body">
              <div className="form-grid-3">
                <div className="panel" style={{ padding: 10 }}>
                  <div className="kpi-label">Status</div>
                  <div className="mono" style={{ marginTop: 4, fontWeight: 600 }}>{selected.status}</div>
                </div>
                <div className="panel" style={{ padding: 10 }}>
                  <div className="kpi-label">Duration</div>
                  <div className="mono num" style={{ marginTop: 4 }}>{selected.durationMs} ms</div>
                </div>
                <div className="panel" style={{ padding: 10 }}>
                  <div className="kpi-label">Attempts</div>
                  <div className="mono num" style={{ marginTop: 4 }}>{selected.attempts}</div>
                </div>
              </div>

              <div className="panel" style={{ padding: 12 }}>
                <div className="kpi-label">Proxy / IP</div>
                <div className="mono" style={{ marginTop: 4, wordBreak: 'break-all' }}>{selected.proxyDisplay}</div>
              </div>

              {selected.error && (
                <div className="banner err mono" style={{ wordBreak: 'break-word' }}>
                  {selected.error}
                </div>
              )}

              {selected.screenshots && selected.screenshots.length > 0 && (
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>Captured Screenshots</div>
                  <div className="stack" style={{ gap: 10 }}>
                    {selected.screenshots.map((fileName) => (
                      <img
                        key={fileName}
                        src={`/api/screenshots/${encodeURIComponent(fileName)}`}
                        alt={fileName}
                        style={{
                          width: '100%',
                          borderRadius: 6,
                          border: '1px solid var(--border)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {selected.extracted && (
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>Extracted Output</div>
                  <pre className="code-block">{JSON.stringify(selected.extracted, null, 2)}</pre>
                </div>
              )}

              <div>
                <div className="field-label" style={{ marginBottom: 6 }}>Raw Telemetry Record</div>
                <pre className="code-block">{JSON.stringify(selected.raw, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
