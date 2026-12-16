import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';

const STEP_TYPES = [
  'goto',
  'waitForSelector',
  'wait',
  'click',
  'fill',
  'type',
  'press',
  'select',
  'hover',
  'scroll',
  'extract',
  'assertText',
  'assertUrl',
  'screenshot',
];

export function ProxiesWorkflowsView({ workflows, tasks, onRefreshOverview }) {
  // Proxies
  const [proxyFile, setProxyFile] = useState('proxies.txt');
  const [proxies, setProxies] = useState([]);
  const [newProxyLine, setNewProxyLine] = useState('');
  const [newProxyCountry, setNewProxyCountry] = useState('US');
  const [checks, setChecks] = useState([]);
  const [checking, setChecking] = useState(false);

  // Workflows & JS Tasks
  const [editorMode, setEditorMode] = useState('workflow'); // 'workflow' | 'task'
  const [selectedWf, setSelectedWf] = useState(workflows[0] || '');
  const [newWfName, setNewWfName] = useState('');
  const [workflow, setWorkflow] = useState({ name: '', vars: {}, steps: [] });
  const [rawJsonMode, setRawJsonMode] = useState(false);
  const [rawJsonText, setRawJsonText] = useState('');

  const [selectedTask, setSelectedTask] = useState(tasks[0] || '');
  const [newTaskName, setNewTaskName] = useState('');
  const [taskCode, setTaskCode] = useState('');

  const [banner, setBanner] = useState(null);

  const loadProxies = useCallback(async () => {
    try {
      const res = await apiFetch('/api/proxies');
      setProxyFile(res.fileName || 'proxies.txt');
      setProxies(res.entries || []);
    } catch {}
  }, []);

  const loadWf = useCallback(async (name) => {
    if (!name) return;
    try {
      const res = await apiFetch(`/api/workflows/${encodeURIComponent(name)}`);
      setWorkflow(res.workflow);
      setRawJsonText(JSON.stringify(res.workflow, null, 2));
    } catch {}
  }, []);

  const loadTask = useCallback(async (name) => {
    if (!name) return;
    try {
      const res = await apiFetch(`/api/tasks/${encodeURIComponent(name)}`);
      setTaskCode(res.code || '');
    } catch {}
  }, []);

  useEffect(() => {
    loadProxies();
  }, [loadProxies]);

  useEffect(() => {
    if (selectedWf) loadWf(selectedWf);
  }, [selectedWf, loadWf]);

  useEffect(() => {
    if (selectedTask) loadTask(selectedTask);
  }, [selectedTask, loadTask]);

  const addProxy = async () => {
    setBanner(null);
    try {
      const res = await apiFetch('/api/proxies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ line: newProxyLine, country: newProxyCountry }),
      });
      setProxies(res.entries || []);
      setNewProxyLine('');
      setBanner({ type: 'ok', text: 'Added proxy entry.' });
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    }
  };

  const deleteProxy = async (index) => {
    setBanner(null);
    try {
      const res = await apiFetch(`/api/proxies/${index}`, { method: 'DELETE' });
      setProxies(res.entries || []);
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    }
  };

  const runProxyCheck = async () => {
    setChecking(true);
    setBanner(null);
    try {
      const res = await apiFetch('/api/proxies/check', { method: 'POST' });
      setChecks(res.checks || []);
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    } finally {
      setChecking(false);
    }
  };

  const updateStep = (idx, patch) => {
    setWorkflow((prev) => {
      const steps = [...prev.steps];
      steps[idx] = { ...steps[idx], ...patch };
      const updated = { ...prev, steps };
      setRawJsonText(JSON.stringify(updated, null, 2));
      return updated;
    });
  };

  const moveStep = (idx, delta) => {
    setWorkflow((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.steps.length) return prev;
      const steps = [...prev.steps];
      [steps[idx], steps[target]] = [steps[target], steps[idx]];
      const updated = { ...prev, steps };
      setRawJsonText(JSON.stringify(updated, null, 2));
      return updated;
    });
  };

  const removeStep = (idx) => {
    setWorkflow((prev) => {
      const updated = { ...prev, steps: prev.steps.filter((_, i) => i !== idx) };
      setRawJsonText(JSON.stringify(updated, null, 2));
      return updated;
    });
  };

  const addStep = () => {
    setWorkflow((prev) => {
      const updated = { ...prev, steps: [...(prev.steps || []), { type: 'click', selector: 'a' }] };
      setRawJsonText(JSON.stringify(updated, null, 2));
      return updated;
    });
  };

  const saveWorkflow = async (asName) => {
    setBanner(null);
    let wfPayload = workflow;
    if (rawJsonMode) {
      try {
        wfPayload = JSON.parse(rawJsonText);
        setWorkflow(wfPayload);
      } catch {
        setBanner({ type: 'err', text: 'Invalid JSON in raw workflow editor.' });
        return;
      }
    }
    const targetName = (asName || selectedWf || 'custom-workflow.json').trim();
    try {
      const res = await apiFetch(`/api/workflows/${encodeURIComponent(targetName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: targetName, workflow: wfPayload }),
      });
      setSelectedWf(res.name);
      setNewWfName('');
      setBanner({ type: 'ok', text: `Saved workflow "${res.name}"` });
      onRefreshOverview();
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    }
  };

  const saveTask = async (asName) => {
    setBanner(null);
    const targetName = (asName || selectedTask || 'custom-task.js').trim();
    try {
      const res = await apiFetch(`/api/tasks/${encodeURIComponent(targetName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: targetName, code: taskCode }),
      });
      setSelectedTask(res.name);
      setNewTaskName('');
      setBanner({ type: 'ok', text: `Saved JS task "${res.name}"` });
      onRefreshOverview();
    } catch (e) {
      setBanner({ type: 'err', text: e.message });
    }
  };

  return (
    <div className="stack">
      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="grid-workflows">
        {/* Custom Proxy Pool */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Proxy List ({proxyFile})</h3>
              <p className="panel-desc">Manage US &amp; India entries or run live TCP/CONNECT test</p>
            </div>
            <button className="btn" disabled={checking} onClick={runProxyCheck}>
              {checking ? 'Testing...' : 'Test Proxies'}
            </button>
          </div>
          <div className="panel-body stack" style={{ gap: 12 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input mono"
                value={newProxyLine}
                onChange={(e) => setNewProxyLine(e.target.value)}
                placeholder="http://user:pass@1.2.3.4:8080"
              />
              <select
                className="select"
                style={{ width: 72 }}
                value={newProxyCountry}
                onChange={(e) => setNewProxyCountry(e.target.value)}
              >
                <option value="US">US</option>
                <option value="IN">IN</option>
              </select>
              <button className="btn btn-primary btn-icon" disabled={!newProxyLine.trim()} onClick={addProxy}>
                <Plus size={14} />
              </button>
            </div>

            {checks.length > 0 && (
              <div className="panel" style={{ padding: 10, background: 'var(--surface-subtle)' }}>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Live Connectivity Check</div>
                <div className="stack" style={{ gap: 4 }}>
                  {checks.map((c, idx) => (
                    <div key={idx} className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                      <span>
                        {c.label} ({c.country})
                      </span>
                      <span style={{ color: c.ok ? 'var(--ok)' : 'var(--err)' }}>
                        {c.ok ? `${c.latencyMs}ms` : c.error}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {proxies.length === 0 ? (
              <div className="empty-state">
                No entries in {proxyFile}. Add proxies above or configure gateway mode in Settings.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Proxy</th>
                      <th>Geo</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proxies.map((entry) => (
                      <tr key={entry.index}>
                        <td className="mono" style={{ wordBreak: 'break-all' }}>{entry.display}</td>
                        <td className="mono">{entry.country}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn btn-icon" onClick={() => deleteProxy(entry.index)}>
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Workflow & Task Editor */}
        <div className="panel">
          <div className="panel-header">
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn ${editorMode === 'workflow' ? 'btn-primary' : ''}`}
                onClick={() => setEditorMode('workflow')}
              >
                JSON Workflows
              </button>
              <button
                className={`btn ${editorMode === 'task' ? 'btn-primary' : ''}`}
                onClick={() => setEditorMode('task')}
              >
                JS Task Scripts
              </button>
            </div>
            {editorMode === 'workflow' ? (
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn" onClick={() => setRawJsonMode(!rawJsonMode)}>
                  {rawJsonMode ? 'Visual Editor' : 'Raw JSON'}
                </button>
                <button className="btn btn-primary" onClick={() => saveWorkflow()}>
                  <Save size={13} /> Save Workflow
                </button>
              </div>
            ) : (
              <button className="btn btn-primary" onClick={() => saveTask()}>
                <Save size={13} /> Save Task Script
              </button>
            )}
          </div>

          {editorMode === 'workflow' ? (
            <div className="panel-body stack" style={{ gap: 14 }}>
              <div className="form-grid-3">
                <div className="field">
                  <label className="field-label">File</label>
                  <select className="select" value={selectedWf} onChange={(e) => setSelectedWf(e.target.value)}>
                    {workflows.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Workflow Name</label>
                  <input
                    className="input"
                    value={workflow.name || ''}
                    onChange={(e) => setWorkflow((p) => ({ ...p, name: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="field-label">Save As New File</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      value={newWfName}
                      onChange={(e) => setNewWfName(e.target.value)}
                      placeholder="new-flow.json"
                    />
                    <button
                      className="btn"
                      disabled={!newWfName.trim()}
                      onClick={() => saveWorkflow(newWfName)}
                    >
                      Create
                    </button>
                  </div>
                </div>
              </div>

              {rawJsonMode ? (
                <textarea
                  className="textarea"
                  rows={16}
                  value={rawJsonText}
                  onChange={(e) => setRawJsonText(e.target.value)}
                />
              ) : (
                <div className="stack" style={{ gap: 10 }}>
                  {(workflow.steps || []).map((step, idx) => (
                    <div key={idx} className="panel" style={{ padding: 12, background: 'var(--surface-subtle)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            #{idx + 1}
                          </span>
                          <select
                            className="select mono"
                            style={{ width: 150, height: 28 }}
                            value={step.type}
                            onChange={(e) => updateStep(idx, { type: e.target.value })}
                          >
                            {STEP_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-icon" style={{ height: 26, width: 26 }} onClick={() => moveStep(idx, -1)}>
                            <ArrowUp size={12} />
                          </button>
                          <button className="btn btn-icon" style={{ height: 26, width: 26 }} onClick={() => moveStep(idx, 1)}>
                            <ArrowDown size={12} />
                          </button>
                          <button className="btn btn-icon btn-danger" style={{ height: 26, width: 26 }} onClick={() => removeStep(idx)}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div className="form-grid-2">
                        {step.type === 'goto' && (
                          <input
                            className="input mono"
                            style={{ gridColumn: 'span 2' }}
                            value={step.url || ''}
                            onChange={(e) => updateStep(idx, { url: e.target.value })}
                            placeholder="URL (e.g. {{vars.targetUrl}})"
                          />
                        )}
                        {['waitForSelector', 'click', 'fill', 'type', 'select', 'hover', 'extract', 'assertText'].includes(step.type) && (
                          <input
                            className="input mono"
                            value={step.selector || ''}
                            onChange={(e) => updateStep(idx, { selector: e.target.value })}
                            placeholder="CSS selector"
                          />
                        )}
                        {['fill', 'type', 'select'].includes(step.type) && (
                          <input
                            className="input"
                            value={step.value ?? step.text ?? ''}
                            onChange={(e) =>
                              updateStep(idx, step.type === 'type' ? { text: e.target.value } : { value: e.target.value })
                            }
                            placeholder="Value or {{session.country}}"
                          />
                        )}
                        {step.type === 'press' && (
                          <input
                            className="input mono"
                            value={step.key || ''}
                            onChange={(e) => updateStep(idx, { key: e.target.value })}
                            placeholder="Key (e.g. Enter)"
                          />
                        )}
                        {step.type === 'wait' && (
                          <input
                            className="input num"
                            type="number"
                            value={step.ms ?? 500}
                            onChange={(e) => updateStep(idx, { ms: Number(e.target.value) || 0 })}
                            placeholder="Milliseconds"
                          />
                        )}
                        {step.type === 'scroll' && (
                          <input
                            className="input num"
                            type="number"
                            value={step.y ?? 400}
                            onChange={(e) => updateStep(idx, { y: Number(e.target.value) || 0 })}
                            placeholder="Scroll Y px"
                          />
                        )}
                        {step.type === 'extract' && (
                          <input
                            className="input mono"
                            value={step.name || ''}
                            onChange={(e) => updateStep(idx, { name: e.target.value })}
                            placeholder="Output key"
                          />
                        )}
                        {['assertText', 'assertUrl'].includes(step.type) && (
                          <input
                            className="input"
                            value={step.contains || ''}
                            onChange={(e) => updateStep(idx, { contains: e.target.value })}
                            placeholder="Expected substring"
                          />
                        )}
                        {step.type === 'screenshot' && (
                          <input
                            className="input"
                            value={step.label || ''}
                            onChange={(e) => updateStep(idx, { label: e.target.value })}
                            placeholder="Screenshot label"
                          />
                        )}
                      </div>
                    </div>
                  ))}
                  <button className="btn" onClick={addStep}>
                    <Plus size={13} /> Add Step
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="panel-body stack" style={{ gap: 12 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label className="field-label">Task Script</label>
                  <select className="select" value={selectedTask} onChange={(e) => setSelectedTask(e.target.value)}>
                    {tasks.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Save As New Task</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="input"
                      value={newTaskName}
                      onChange={(e) => setNewTaskName(e.target.value)}
                      placeholder="custom-task.js"
                    />
                    <button className="btn" disabled={!newTaskName.trim()} onClick={() => saveTask(newTaskName)}>
                      Create
                    </button>
                  </div>
                </div>
              </div>
              <textarea
                className="textarea"
                rows={18}
                value={taskCode}
                onChange={(e) => setTaskCode(e.target.value)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
