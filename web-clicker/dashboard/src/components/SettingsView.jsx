import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { apiFetch } from '../api';

export function SettingsView({ config, workflows, tasks, onSaved }) {
  const [draft, setDraft] = useState(config);
  const [proxyPassword, setProxyPassword] = useState(config.proxy?.passwordPreview || '');
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    setDraft(config);
    setProxyPassword(config.proxy?.passwordPreview || '');
  }, [config]);

  const usW = Number(draft.countryWeights?.US ?? 0.5);
  const inW = Number(draft.countryWeights?.IN ?? 0.5);
  const usPercent = Math.round((usW / (usW + inW || 1)) * 100);

  const setRatio = (pct) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setDraft((prev) => ({
      ...prev,
      countryWeights: {
        ...prev.countryWeights,
        US: Number((clamped / 100).toFixed(2)),
        IN: Number(((100 - clamped) / 100).toFixed(2)),
      },
    }));
  };

  const toggleCountry = (cc) => {
    setDraft((prev) => {
      const exists = prev.countries.includes(cc);
      const next = exists ? prev.countries.filter((c) => c !== cc) : [...prev.countries, cc];
      return { ...prev, countries: next.length ? next : [cc] };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setBanner(null);
    try {
      const res = await apiFetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, proxyPassword }),
      });
      onSaved(res.config);
      setBanner({ type: 'ok', text: 'Saved configuration to web-clicker/config.json' });
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Configuration &amp; Behavior</h2>
          <p className="panel-desc">Changes persist directly to web-clicker/config.json</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          <Save size={13} /> {saving ? 'Saving...' : 'Save Config'}
        </button>
      </div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="grid-2">
        {/* Engine & Scale */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Runtime &amp; Geo Allocation</h3>
          </div>
          <div className="panel-body stack" style={{ gap: 14 }}>
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label">Engine</label>
                <select
                  className="select"
                  value={draft.engine}
                  onChange={(e) => {
                    const eng = e.target.value;
                    setDraft((p) => ({
                      ...p,
                      engine: eng,
                      browserType: eng === 'playwright' ? p.browserType : 'chromium',
                    }));
                  }}
                >
                  <option value="playwright">Playwright</option>
                  <option value="puppeteer">Puppeteer</option>
                  <option value="mixed">Mixed (Playwright + Puppeteer)</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Browser Type</label>
                <select
                  className="select"
                  value={draft.browserType}
                  disabled={draft.engine !== 'playwright'}
                  onChange={(e) => setDraft((p) => ({ ...p, browserType: e.target.value }))}
                >
                  <option value="chromium">Chromium</option>
                  <option value="firefox">Firefox</option>
                  <option value="webkit">WebKit</option>
                </select>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label">Isolation</label>
                <select
                  className="select"
                  value={draft.sessionIsolation}
                  onChange={(e) => setDraft((p) => ({ ...p, sessionIsolation: e.target.value }))}
                >
                  <option value="context">Per Context</option>
                  <option value="browser">Per Browser</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Concurrency</label>
                <input
                  className="input num"
                  type="number"
                  min={1}
                  max={100}
                  value={draft.concurrency}
                  onChange={(e) => setDraft((p) => ({ ...p, concurrency: Number(e.target.value) || 1 }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Total Sessions</label>
                <input
                  className="input num"
                  type="number"
                  min={1}
                  max={100000}
                  value={draft.totalSessions}
                  onChange={(e) => setDraft((p) => ({ ...p, totalSessions: Number(e.target.value) || 1 }))}
                />
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="field-label">Countries &amp; Ratio</span>
                <span className="mono num" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  US {usPercent}% / IN {100 - usPercent}%
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                {['US', 'IN'].map((cc) => {
                  const active = draft.countries.includes(cc);
                  return (
                    <button
                      key={cc}
                      type="button"
                      className={`btn ${active ? 'btn-primary' : ''}`}
                      onClick={() => toggleCountry(cc)}
                    >
                      {cc === 'US' ? 'United States (US)' : 'India (IN)'}
                    </button>
                  );
                })}
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={usPercent}
                onChange={(e) => setRatio(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            <div className="switch-row">
              <div>
                <div className="field-label" style={{ color: 'var(--text)' }}>Headless Browsers</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Disable to watch visible browser windows</div>
              </div>
              <button
                type="button"
                className={`switch-btn ${draft.headless ? 'on' : ''}`}
                onClick={() => setDraft((p) => ({ ...p, headless: !p.headless }))}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </div>
        </div>

        {/* Timeouts & Behavior */}
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Behavior, Timeouts &amp; Guardrails</h3>
          </div>
          <div className="panel-body stack" style={{ gap: 14 }}>
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label">Navigation Timeout (ms)</label>
                <input
                  className="input num"
                  type="number"
                  value={draft.navigationTimeoutMs}
                  onChange={(e) => setDraft((p) => ({ ...p, navigationTimeoutMs: Number(e.target.value) || 30000 }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Action Timeout (ms)</label>
                <input
                  className="input num"
                  type="number"
                  value={draft.actionTimeoutMs}
                  onChange={(e) => setDraft((p) => ({ ...p, actionTimeoutMs: Number(e.target.value) || 15000 }))}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label className="field-label">Max Retries</label>
                <input
                  className="input num"
                  type="number"
                  min={0}
                  max={10}
                  value={draft.maxRetries}
                  onChange={(e) => setDraft((p) => ({ ...p, maxRetries: Number(e.target.value) || 0 }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Retry Delay (ms)</label>
                <input
                  className="input num"
                  type="number"
                  min={0}
                  value={draft.retryDelayMs}
                  onChange={(e) => setDraft((p) => ({ ...p, retryDelayMs: Number(e.target.value) || 0 }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Stagger Start (ms)</label>
                <input
                  className="input num"
                  type="number"
                  min={0}
                  value={draft.staggerStartMs}
                  onChange={(e) => setDraft((p) => ({ ...p, staggerStartMs: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label">Default Target URL</label>
                <input
                  className="input mono"
                  value={draft.vars?.targetUrl || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, vars: { ...p.vars, targetUrl: e.target.value } }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Default Runnable</label>
                <select
                  className="select"
                  value={
                    draft.taskPath
                      ? `task:${draft.taskPath.replace(/^\.\/tasks\//, '')}`
                      : `wf:${(draft.workflowPath || './workflows/example-check.json').replace(/^\.\/workflows\//, '')}`
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v.startsWith('task:')) {
                      setDraft((p) => ({ ...p, taskPath: `./tasks/${v.slice(5)}`, workflowPath: null }));
                    } else {
                      setDraft((p) => ({ ...p, workflowPath: `./workflows/${v.slice(3)}`, taskPath: null }));
                    }
                  }}
                >
                  {workflows.map((w) => (
                    <option key={`wf:${w}`} value={`wf:${w}`}>
                      Workflow: {w}
                    </option>
                  ))}
                  {tasks.map((t) => (
                    <option key={`task:${t}`} value={`task:${t}`}>
                      JS Task: {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-4">
              <div className="field">
                <label className="field-label">Device Mix</label>
                <select
                  className="select"
                  value={draft.deviceMix || 'desktop'}
                  onChange={(e) => setDraft((p) => ({ ...p, deviceMix: e.target.value }))}
                >
                  <option value="desktop">Desktop</option>
                  <option value="mobile">Mobile</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Interaction Pacing</label>
                <select
                  className="select"
                  value={draft.interactionPacing || 'standard'}
                  onChange={(e) => setDraft((p) => ({ ...p, interactionPacing: e.target.value }))}
                >
                  <option value="standard">Standard</option>
                  <option value="human">Human-Paced QA</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label">Dwell Pause (ms)</label>
                <input
                  className="input num"
                  type="number"
                  min={0}
                  max={30000}
                  value={draft.dwellTimeMs ?? 0}
                  onChange={(e) => setDraft((p) => ({ ...p, dwellTimeMs: Number(e.target.value) || 0 }))}
                />
              </div>
              <div className="field">
                <label className="field-label">Follow Links</label>
                <input
                  className="input num"
                  type="number"
                  min={0}
                  max={5}
                  value={draft.followInternalLinks ?? 0}
                  onChange={(e) => setDraft((p) => ({ ...p, followInternalLinks: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="switch-row">
              <div>
                <div className="field-label" style={{ color: 'var(--text)' }}>Stop on CAPTCHA / Challenge Gate</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Flags session as blocked without bypassing gates</div>
              </div>
              <button
                type="button"
                className={`switch-btn ${draft.stopOnChallenge ? 'on' : ''}`}
                onClick={() => setDraft((p) => ({ ...p, stopOnChallenge: !p.stopOnChallenge }))}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="switch-row">
              <div>
                <div className="field-label" style={{ color: 'var(--text)' }}>Save Screenshots</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Persist PNG captures in web-clicker/screenshots</div>
              </div>
              <button
                type="button"
                className={`switch-btn ${draft.artifacts?.saveScreenshots ? 'on' : ''}`}
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    artifacts: { ...p.artifacts, saveScreenshots: !p.artifacts?.saveScreenshots },
                  }))
                }
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Proxy Gateway */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Proxy Gateway &amp; IP Rotation</h3>
            <p className="panel-desc">Configure rotating gateway credentials for 10,000+ US &amp; India session IPs</p>
          </div>
        </div>
        <div className="panel-body stack" style={{ gap: 12 }}>
          <div className="form-grid-4">
            <div className="field">
              <label className="field-label">Mode</label>
              <select
                className="select"
                value={draft.proxy.mode}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, mode: e.target.value } }))}
              >
                <option value="gateway">Gateway (10k Sessions)</option>
                <option value="list">Custom Proxy List</option>
                <option value="direct">Direct (No Proxy)</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Protocol</label>
              <select
                className="select"
                value={draft.proxy.protocol}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, protocol: e.target.value } }))}
              >
                <option value="http">HTTP</option>
                <option value="https">HTTPS</option>
                <option value="socks5">SOCKS5</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Gateway Host</label>
              <input
                className="input mono"
                value={draft.proxy.host}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, host: e.target.value } }))}
                placeholder="${PROXY_GATEWAY_HOST}"
              />
            </div>
            <div className="field">
              <label className="field-label">Port</label>
              <input
                className="input num"
                type="number"
                value={draft.proxy.port}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, port: Number(e.target.value) || 7777 } }))}
              />
            </div>
          </div>

          <div className="form-grid-4">
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label className="field-label">Username Template</label>
              <input
                className="input mono"
                value={draft.proxy.usernameTemplate}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, usernameTemplate: e.target.value } }))}
                placeholder="user-xxx-country-{countryLower}-session-{session}"
              />
            </div>
            <div className="field">
              <label className="field-label">Password / Env Ref</label>
              <input
                className="input mono"
                type="password"
                value={proxyPassword}
                onChange={(e) => setProxyPassword(e.target.value)}
                placeholder="${PROXY_GATEWAY_PASSWORD}"
              />
            </div>
            <div className="field">
              <label className="field-label">Session Seed</label>
              <input
                className="input num"
                type="number"
                value={draft.proxy.seed}
                onChange={(e) => setDraft((p) => ({ ...p, proxy: { ...p.proxy, seed: Number(e.target.value) || 2026 } }))}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
