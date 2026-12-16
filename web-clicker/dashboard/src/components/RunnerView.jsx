import React, { useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { apiFetch } from '../api';

export function RunnerView({
  config,
  proxyReadiness,
  workflows,
  tasks,
  activeRuns,
  onRunFinished,
  onNavigateTab,
}) {
  const [engine, setEngine] = useState(config.engine || 'playwright');
  const [browserType, setBrowserType] = useState(config.browserType || 'chromium');
  const [deviceMix, setDeviceMix] = useState(config.deviceMix || 'desktop');
  const [interactionPacing, setInteractionPacing] = useState(config.interactionPacing || 'standard');
  const [dwellTimeMs, setDwellTimeMs] = useState(config.dwellTimeMs ?? 0);
  const [followInternalLinks, setFollowInternalLinks] = useState(config.followInternalLinks ?? 0);
  const [concurrency, setConcurrency] = useState(Math.min(config.concurrency || 5, 10));
  const [sessions, setSessions] = useState(Math.min(config.totalSessions || 20, 20));
  const [countriesStr, setCountriesStr] = useState((config.countries || ['US', 'IN']).join(','));
  const [proxyMode, setProxyMode] = useState(config.proxy?.mode || 'direct');
  const [inlineProxyHost, setInlineProxyHost] = useState('');
  const [inlineProxyPort, setInlineProxyPort] = useState(String(config.proxy?.port || 7777));
  const [kind, setKind] = useState(config.taskPath ? 'task' : 'workflow');
  const [file, setFile] = useState(workflows[0] || tasks[0] || '');
  const [targetUrl, setTargetUrl] = useState(config.vars?.targetUrl || 'https://example.com');
  const [headless, setHeadless] = useState(config.headless !== false);

  const [currentRun, setCurrentRun] = useState(activeRuns[0] || null);
  const [launching, setLaunching] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const terminalRef = useRef(null);

  useEffect(() => {
    const list = kind === 'workflow' ? workflows : tasks;
    if (list.length > 0 && !list.includes(file)) {
      setFile(list[0]);
    }
  }, [kind, workflows, tasks, file]);

  // Real-time SSE log stream
  useEffect(() => {
    if (!currentRun || currentRun.status !== 'running') return;
    const es = new EventSource(`/api/runs/${encodeURIComponent(currentRun.runId)}/stream`);
    es.addEventListener('init', (ev) => {
      try {
        setCurrentRun(JSON.parse(ev.data));
      } catch {}
    });
    es.addEventListener('log', (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        if (payload.run) setCurrentRun(payload.run);
      } catch {}
    });
    es.addEventListener('done', (ev) => {
      try {
        setCurrentRun(JSON.parse(ev.data));
      } catch {}
      es.close();
      onRunFinished();
    });
    es.onerror = () => {
      es.close();
    };
    return () => es.close();
  }, [currentRun?.runId, currentRun?.status, onRunFinished]);

  // Live elapsed timer
  useEffect(() => {
    if (!currentRun?.startedAt) {
      setElapsedSec(0);
      return;
    }
    const updateClock = () => {
      const endMs = currentRun.finishedAt ? Date.parse(currentRun.finishedAt) : Date.now();
      setElapsedSec(Math.max(0, (endMs - Date.parse(currentRun.startedAt)) / 1000));
    };
    updateClock();
    if (currentRun.status !== 'running') return;
    const timer = setInterval(updateClock, 500);
    return () => clearInterval(timer);
  }, [currentRun?.runId, currentRun?.status, currentRun?.startedAt, currentRun?.finishedAt]);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [currentRun?.logs?.length]);

  const gatewayReady = Boolean(proxyReadiness?.gatewayConfigured || inlineProxyHost.trim());
  const listReady = (proxyReadiness?.listCount || 0) > 0;
  const blockedByProxyPreflight =
    (proxyMode === 'gateway' && !gatewayReady) || (proxyMode === 'list' && !listReady);

  const applyPreset = (preset) => {
    setErrMsg('');
    if (preset === 'smoke') {
      setEngine('playwright');
      setBrowserType('chromium');
      setConcurrency(3);
      setSessions(5);
      setProxyMode('direct');
      setInteractionPacing('standard');
      setDeviceMix('desktop');
    } else if (preset === 'mixed') {
      setEngine('mixed');
      setBrowserType('chromium');
      setConcurrency(4);
      setSessions(10);
      setProxyMode('direct');
      setInteractionPacing('human');
      setDeviceMix('mixed');
    } else if (preset === 'dry10k') {
      setEngine('mixed');
      setConcurrency(8);
      setSessions(10000);
      setCountriesStr('US,IN');
    }
  };

  const start = async (dryRun) => {
    setErrMsg('');
    setLaunching(true);
    try {
      const countries = countriesStr
        .split(',')
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);

      const res = await apiFetch('/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engine,
          browserType: engine === 'playwright' ? browserType : 'chromium',
          deviceMix,
          interactionPacing,
          dwellTimeMs,
          followInternalLinks,
          concurrency,
          sessions: dryRun ? Math.max(sessions, config.totalSessions || 10000) : sessions,
          countries: countries.length > 0 ? countries : ['US', 'IN'],
          proxyMode,
          proxyHost: inlineProxyHost.trim() || undefined,
          proxyPort: inlineProxyHost.trim() ? Number(inlineProxyPort) || 7777 : undefined,
          workflowFile: kind === 'workflow' ? file : null,
          taskFile: kind === 'task' ? file : null,
          targetUrl,
          headless,
          dryRun,
        }),
      });
      setCurrentRun(res.run);
    } catch (e) {
      setErrMsg(e.message);
    } finally {
      setLaunching(false);
    }
  };

  const stop = async () => {
    if (!currentRun) return;
    try {
      const res = await apiFetch(`/api/runs/${encodeURIComponent(currentRun.runId)}`, {
        method: 'DELETE',
      });
      setCurrentRun(res.run);
      onRunFinished();
    } catch (e) {
      setErrMsg(e.message);
    }
  };

  const progressPct =
    currentRun && currentRun.sessionsRequested > 0
      ? Math.min(100, Math.round(((currentRun.completedCount || 0) / currentRun.sessionsRequested) * 100))
      : 0;

  return (
    <div className="grid-runner">
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Launch Execution</h2>
            <p className="panel-desc">Run live batches or preview 10k US/IN sessions</p>
          </div>
        </div>
        <div className="panel-body stack" style={{ gap: 12 }}>
          {/* Quick Presets */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn" style={{ height: 26, fontSize: 11 }} onClick={() => applyPreset('smoke')}>
              Smoke (5 • Direct)
            </button>
            <button type="button" className="btn" style={{ height: 26, fontSize: 11 }} onClick={() => applyPreset('mixed')}>
              Mixed QA (10 • Human)
            </button>
            <button type="button" className="btn" style={{ height: 26, fontSize: 11 }} onClick={() => applyPreset('dry10k')}>
              10k Geo Plan
            </button>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Engine</label>
              <select className="select" value={engine} onChange={(e) => setEngine(e.target.value)}>
                <option value="playwright">Playwright</option>
                <option value="puppeteer">Puppeteer</option>
                <option value="mixed">Mixed (Both)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Browser</label>
              <select
                className="select"
                value={engine === 'playwright' ? browserType : 'chromium'}
                disabled={engine !== 'playwright'}
                onChange={(e) => setBrowserType(e.target.value)}
              >
                <option value="chromium">Chromium</option>
                <option value="firefox">Firefox</option>
                <option value="webkit">WebKit</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Device Profiles</label>
              <select className="select" value={deviceMix} onChange={(e) => setDeviceMix(e.target.value)}>
                <option value="desktop">Desktop</option>
                <option value="mobile">Mobile</option>
                <option value="mixed">Mixed (Desktop + Mobile)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Interaction Pacing</label>
              <select className="select" value={interactionPacing} onChange={(e) => setInteractionPacing(e.target.value)}>
                <option value="standard">Standard (Fast)</option>
                <option value="human">Human-Paced QA</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Concurrency (1–25)</label>
              <input
                className="input num"
                type="number"
                min={1}
                max={25}
                value={concurrency}
                onChange={(e) => setConcurrency(Number(e.target.value) || 1)}
              />
            </div>
            <div className="field">
              <label className="field-label">Sessions</label>
              <input
                className="input num"
                type="number"
                min={1}
                max={10000}
                value={sessions}
                onChange={(e) => setSessions(Number(e.target.value) || 1)}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Dwell Pause (ms)</label>
              <input
                className="input num"
                type="number"
                min={0}
                max={30000}
                value={dwellTimeMs}
                onChange={(e) => setDwellTimeMs(Number(e.target.value) || 0)}
              />
            </div>
            <div className="field">
              <label className="field-label">Follow Internal Links (0–5)</label>
              <input
                className="input num"
                type="number"
                min={0}
                max={5}
                value={followInternalLinks}
                onChange={(e) => setFollowInternalLinks(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Countries</label>
              <input
                className="input mono"
                value={countriesStr}
                onChange={(e) => setCountriesStr(e.target.value)}
                placeholder="US,IN"
              />
            </div>
            <div className="field">
              <label className="field-label">Proxy Mode</label>
              <select className="select" value={proxyMode} onChange={(e) => setProxyMode(e.target.value)}>
                <option value="direct">Direct (Local No-Proxy)</option>
                <option value="gateway">
                  Gateway (10k IPs) {proxyReadiness?.gatewayConfigured ? '✓' : '— needs host'}
                </option>
                <option value="list">
                  Custom Proxy List ({proxyReadiness?.listCount || 0})
                </option>
              </select>
            </div>
          </div>

          {/* Preflight Check & Inline Override */}
          {proxyMode === 'gateway' && !proxyReadiness?.gatewayConfigured && (
            <div className="panel" style={{ padding: 10, background: 'var(--warn-bg)', borderColor: 'rgba(217, 119, 6, 0.35)' }}>
              <div style={{ fontSize: 11.5, color: 'var(--warn)', fontWeight: 500, marginBottom: 6 }}>
                Gateway Host is not configured in Settings or .env.
              </div>
              <div className="form-grid-2" style={{ marginBottom: 8 }}>
                <input
                  className="input mono"
                  style={{ height: 28, fontSize: 11 }}
                  value={inlineProxyHost}
                  onChange={(e) => setInlineProxyHost(e.target.value)}
                  placeholder="Override host (e.g. gate.provider.com)"
                />
                <input
                  className="input num"
                  style={{ height: 28, fontSize: 11 }}
                  value={inlineProxyPort}
                  onChange={(e) => setInlineProxyPort(e.target.value)}
                  placeholder="Port"
                />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn"
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => setProxyMode('direct')}
                >
                  Use Direct Mode
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => onNavigateTab?.('settings')}
                >
                  Open Gateway Settings
                </button>
              </div>
            </div>
          )}

          {proxyMode === 'list' && !listReady && (
            <div className="panel" style={{ padding: 10, background: 'var(--warn-bg)', borderColor: 'rgba(217, 119, 6, 0.35)' }}>
              <div style={{ fontSize: 11.5, color: 'var(--warn)', fontWeight: 500, marginBottom: 6 }}>
                proxies.txt currently has 0 active proxies.
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn"
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => setProxyMode('direct')}
                >
                  Use Direct Mode
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => onNavigateTab?.('workflows')}
                >
                  Add Proxies
                </button>
              </div>
            </div>
          )}

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label">Task Type</label>
              <select className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="workflow">JSON Workflow</option>
                <option value="task">JS Task Script</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">File</label>
              <select className="select" value={file} onChange={(e) => setFile(e.target.value)}>
                {(kind === 'workflow' ? workflows : tasks).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label">Target URL</label>
            <input
              className="input mono"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://example.com"
            />
          </div>

          <div className="switch-row">
            <span className="field-label">Headless Browsers</span>
            <button
              type="button"
              className={`switch-btn ${headless ? 'on' : ''}`}
              onClick={() => setHeadless(!headless)}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          {errMsg && <div className="banner err">{errMsg}</div>}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={launching || currentRun?.status === 'running' || blockedByProxyPreflight}
              onClick={() => start(false)}
            >
              <Play size={13} /> Run Batch
            </button>
            <button
              className="btn"
              disabled={launching || currentRun?.status === 'running' || blockedByProxyPreflight}
              onClick={() => start(true)}
            >
              Dry Run
            </button>
            {currentRun?.status === 'running' && (
              <button className="btn btn-danger" onClick={stop}>
                <Square size={13} /> Stop
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Output Console */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Live Execution Output</h2>
            <p className="panel-desc mono">
              {currentRun ? currentRun.commandLabel : 'Ready to stream stdout from web-clicker CLI'}
            </p>
          </div>
          {currentRun && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="mono num" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {elapsedSec.toFixed(1)}s
              </span>
              <span
                className={`status-pill ${
                  currentRun.status === 'completed'
                    ? 'ok'
                    : currentRun.status === 'running'
                      ? 'warn'
                      : 'err'
                }`}
              >
                <span className="dot" />
                {currentRun.status}
              </span>
            </div>
          )}
        </div>
        <div className="panel-body stack" style={{ gap: 12 }}>
          {currentRun && !currentRun.dryRun && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 6 }}>
                <span className="mono num">
                  Progress: {currentRun.completedCount || 0} / {currentRun.sessionsRequested} ({progressPct}%)
                </span>
                <span className="mono num" style={{ color: 'var(--text-secondary)' }}>
                  {currentRun.succeededCount || 0} ok • {currentRun.failedCount || 0} err
                </span>
              </div>
              <div className="meter-track">
                <div className="meter-ok" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}

          <div ref={terminalRef} className="terminal">
            {!currentRun ? (
              <span style={{ color: '#71717a' }}>
                Click &quot;Run Batch&quot; or &quot;Dry Run&quot; to stream real execution output here.
              </span>
            ) : (
              currentRun.logs.map((line, i) => (
                <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                  {line}
                </div>
              ))
            )}
          </div>

          {activeRuns.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Recent runs:</span>
              {activeRuns.slice(0, 6).map((r) => (
                <button
                  key={r.runId}
                  className={`btn ${currentRun?.runId === r.runId ? 'btn-primary' : ''}`}
                  style={{ height: 26, fontSize: 11 }}
                  onClick={() => setCurrentRun(r)}
                >
                  <span>
                    {new Date(r.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                    {r.engine} ({r.status})
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
