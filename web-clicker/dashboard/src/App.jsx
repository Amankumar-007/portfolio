import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Lock, Moon, Play, RefreshCw, Server, Sliders, Sun, Workflow } from 'lucide-react';
import { apiFetch, loginWithToken, logoutSession } from './api';
import { OverviewView } from './components/OverviewView';
import { SessionsView } from './components/SessionsView';
import { RunnerView } from './components/RunnerView';
import { SettingsView } from './components/SettingsView';
import { ProxiesWorkflowsView } from './components/ProxiesWorkflowsView';

const THEME_KEY = 'web_clicker_theme';

export function App() {
  const [theme, setTheme] = useState(() => window.localStorage.getItem(THEME_KEY) || 'light');
  const [source, setSource] = useState('all');
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [drillFilter, setDrillFilter] = useState({ status: 'all', country: 'all', runId: 'all' });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const loadOverview = useCallback(async () => {
    setErrorMsg('');
    try {
      const json = await apiFetch(`/api/overview?source=${encodeURIComponent(source)}`);
      setAuthRequired(false);
      setData(json);
    } catch (e) {
      if (e.authRequired) {
        setAuthRequired(true);
      }
      setErrorMsg(e.message);
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(loadOverview, 6000);
    return () => clearInterval(id);
  }, [autoRefresh, loadOverview]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await loginWithToken(tokenInput.trim());
      setTokenInput('');
      await loadOverview();
    } catch (err) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  };

  const handleLock = async () => {
    await logoutSession().catch(() => {});
    setData(null);
    setAuthRequired(true);
  };

  const handleDrillDown = (filter) => {
    setDrillFilter({
      status: filter.status || 'all',
      country: filter.country || 'all',
      runId: filter.runId || 'all',
    });
    setTab('sessions');
  };

  if (authRequired) {
    return (
      <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center', padding: 24 }}>
        <form onSubmit={handleUnlock} className="panel" style={{ width: '100%', maxWidth: 380 }}>
          <div className="panel-header">
            <h2 className="panel-title">Dashboard Token Required</h2>
          </div>
          <div className="panel-body stack" style={{ gap: 12 }}>
            <input
              type="password"
              className="input mono"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Enter DASHBOARD_TOKEN"
              required
            />
            {errorMsg && <div className="banner err">{errorMsg}</div>}
            <button type="submit" className="btn btn-primary">
              Unlock
            </button>
          </div>
        </form>
      </div>
    );
  }

  const hasLiveRunning = data?.activeRuns?.some((r) => r.status === 'running');

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" />
            <span>web-clicker</span>
            {hasLiveRunning && (
              <span className="status-pill ok">
                <span className="dot" /> running
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ width: 200, height: 30 }}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <option value="all">
                All Reports ({(data?.sourcesAvailable?.webClickerReports || 0) + (data?.sourcesAvailable?.puppeteerMetrics || 0)})
              </option>
              <option value="web-clicker">
                web-clicker ({data?.sourcesAvailable?.webClickerReports || 0})
              </option>
              <option value="puppeteer-automation">
                puppeteer-automation ({data?.sourcesAvailable?.puppeteerMetrics || 0})
              </option>
            </select>

            <button
              className={`btn ${autoRefresh ? 'btn-primary' : ''}`}
              style={{ height: 30 }}
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              Auto: {autoRefresh ? 'On' : 'Off'}
            </button>

            <button className="btn" style={{ height: 30 }} onClick={loadOverview}>
              <RefreshCw size={12} /> Refresh
            </button>

            {data?.tokenProtected && (
              <button className="btn btn-icon" title="Lock dashboard" onClick={handleLock}>
                <Lock size={13} />
              </button>
            )}

            <button
              className="btn btn-icon"
              title="Toggle theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
            </button>
          </div>
        </div>

        <nav className="nav-tabs">
          <button className={`nav-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            <Activity size={13} /> Overview
          </button>
          <button className={`nav-tab ${tab === 'sessions' ? 'active' : ''}`} onClick={() => setTab('sessions')}>
            <Server size={13} /> Sessions &amp; Failures
          </button>
          <button className={`nav-tab ${tab === 'runner' ? 'active' : ''}`} onClick={() => setTab('runner')}>
            <Play size={13} /> Live Runner
          </button>
          <button className={`nav-tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
            <Sliders size={13} /> Settings
          </button>
          <button className={`nav-tab ${tab === 'workflows' ? 'active' : ''}`} onClick={() => setTab('workflows')}>
            <Workflow size={13} /> Proxies &amp; Workflows
          </button>
        </nav>
      </header>

      <main className="main-content">
        {loading && !data ? (
          <div className="empty-state">Loading telemetry...</div>
        ) : errorMsg && !data ? (
          <div className="banner err">
            <span>{errorMsg}</span>
            <button className="btn" onClick={loadOverview}>Retry</button>
          </div>
        ) : (
          data && (
            <>
              {tab === 'overview' && <OverviewView data={data} onDrillDown={handleDrillDown} />}
              {tab === 'sessions' && (
                <SessionsView
                  records={data.records}
                  runs={data.runs}
                  initialStatus={drillFilter.status}
                  initialCountry={drillFilter.country}
                  initialRunId={drillFilter.runId}
                />
              )}
              {tab === 'runner' && (
                <RunnerView
                  config={data.config}
                  proxyReadiness={data.proxyReadiness}
                  workflows={data.workflows}
                  tasks={data.tasks}
                  activeRuns={data.activeRuns}
                  onRunFinished={loadOverview}
                  onNavigateTab={setTab}
                />
              )}
              {tab === 'settings' && (
                <SettingsView
                  config={data.config}
                  workflows={data.workflows}
                  tasks={data.tasks}
                  onSaved={(updated) => setData((p) => (p ? { ...p, config: updated } : p))}
                />
              )}
              {tab === 'workflows' && (
                <ProxiesWorkflowsView
                  workflows={data.workflows}
                  tasks={data.tasks}
                  onRefreshOverview={loadOverview}
                />
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
export default App;
