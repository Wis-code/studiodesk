import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const DONE_STATUSES = new Set(['done', 'approved', 'completed']);

function parseTaskDate(task) {
  const candidates = [
    task?.completedAt,
    task?.deadline,
    task?.updatedAt,
    task?.createdAt,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const d = typeof raw?.toDate === 'function' ? raw.toDate() : new Date(raw);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function buildMonthlySeries(tasks = [], selectedProjectId = 'all') {
  const now = new Date();
  const buckets = [];
  const bucketMap = new Map();

  for (let offset = 5; offset >= 0; offset -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const entry = {
      key,
      month: dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      fullMonth: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      completed: 0,
      open: 0,
      total: 0,
      rate: 0,
    };
    buckets.push(entry);
    bucketMap.set(key, entry);
  }

  const filtered = (tasks || []).filter((t) => {
    if (!t || t.archived) return false;
    if (selectedProjectId !== 'all' && t.projectId !== selectedProjectId) return false;
    return true;
  });

  for (const task of filtered) {
    const dt = parseTaskDate(task);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    bucket.total += 1;
    if (DONE_STATUSES.has(String(task.status || '').toLowerCase())) {
      bucket.completed += 1;
    } else {
      bucket.open += 1;
    }
  }

  for (const b of buckets) {
    b.rate = b.total > 0 ? Math.round((b.completed / b.total) * 100) : 0;
  }

  return buckets;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="recharts-custom-tooltip">
      <div className="recharts-tooltip-month">{row.fullMonth}</div>
      <div className="recharts-tooltip-row">
        <span>Completed</span>
        <strong className="accent-num">{row.completed}</strong>
      </div>
      <div className="recharts-tooltip-row">
        <span>Total Scheduled</span>
        <strong>{row.total}</strong>
      </div>
      <div className="recharts-tooltip-row">
        <span>Completion Rate</span>
        <strong>{row.rate}%</strong>
      </div>
    </div>
  );
}

export function TaskTrendsChart({ tasks = [], projects = [] }) {
  const [selectedProjectId, setSelectedProjectId] = useState('all');

  const data = useMemo(
    () => buildMonthlySeries(tasks, selectedProjectId),
    [tasks, selectedProjectId]
  );

  const summary = useMemo(() => {
    const completed = data.reduce((sum, item) => sum + item.completed, 0);
    const total = data.reduce((sum, item) => sum + item.total, 0);
    const avgRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const peak = data.reduce(
      (best, item) => (item.completed > best.completed ? item : best),
      data[0] || { month: '—', completed: 0 }
    );
    return { completed, total, avgRate, peak };
  }, [data]);

  const activeProjects = useMemo(
    () => (projects || []).filter((p) => !p.archived),
    [projects]
  );

  const hasAnyTasks = summary.total > 0;

  return (
    <div className="trends-widget">
      <div className="trends-head">
        <div>
          <span className="eyebrow">MONTHLY VELOCITY</span>
          <h3>PROJECT TASK COMPLETION TRENDS</h3>
        </div>
        <div className="trends-controls">
          <div className="trends-stats">
            <span className="trends-stat">
              <strong>{summary.completed}</strong> completed
            </span>
            <span className="trends-sep" aria-hidden="true">·</span>
            <span className="trends-stat">
              <strong>{summary.avgRate}%</strong> avg rate
            </span>
            <span className="trends-sep" aria-hidden="true">·</span>
            <span className="trends-stat">
              Peak <strong>{summary.peak.month}</strong>
            </span>
          </div>
          <label className="trends-filter-label">
            <span className="sr-only">Filter by project</span>
            <select
              className="trends-select"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              <option value="all">All Projects</option>
              {activeProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || 'Untitled Project'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {hasAnyTasks ? (
        <div className="trends-chart-canvas">
          <ResponsiveContainer width="100%" height={272}>
            <ComposedChart
              data={data}
              margin={{ top: 12, right: 12, left: -18, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#A0A0A0', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              />
              <Bar
                dataKey="total"
                name="Total Tasks"
                fill="rgba(255,255,255,0.10)"
                radius={[8, 8, 2, 2]}
                barSize={26}
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed Tasks"
                stroke="#00FF85"
                strokeWidth={2.5}
                fill="#00FF85"
                fillOpacity={0.14}
                dot={{ r: 4, fill: '#121212', stroke: '#00FF85', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#00FF85', stroke: '#121212', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="empty-state">
          No task completion data recorded for this selection yet.
        </div>
      )}

      <div className="trends-legend">
        <span>
          <i className="legend-swatch completed" />
          Completed tasks
        </span>
        <span>
          <i className="legend-swatch total" />
          Total monthly tasks
        </span>
      </div>
    </div>
  );
}

const roots = new WeakMap();

export function mountTaskTrendsChart(container, props) {
  if (!container) return;
  let root = roots.get(container);
  if (!root) {
    root = createRoot(container);
    roots.set(container, root);
  }
  root.render(React.createElement(TaskTrendsChart, props));
}
