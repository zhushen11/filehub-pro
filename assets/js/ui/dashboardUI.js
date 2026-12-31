/* ============================================================
   ui/dashboardUI.js · 运行状态仪表盘
   ------------------------------------------------------------
   只负责"把指标画出来"：
   - 指标来源：monitorService（延迟 / 在线）+ fileService（体积 / 分布）
   - 日志来源：logService
   Chart.js 采用懒初始化，避免在隐藏容器里创建导致尺寸为 0。
   ============================================================ */

import { $, escapeHtml, formatSize, formatDuration, formatClock } from '../utils.js';
import { state, on } from '../core/store.js';
import { LIMITS } from '../config.js';
import * as monitorService from '../services/monitorService.js';
import * as fileService from '../services/fileService.js';
import * as logService from '../services/logService.js';
import { roleLabel } from '../services/permission.js';
import { toast } from './toast.js';

let latencyChart = null;
let availabilityChart = null;
let typeChart = null;

const LOG_COLORS = {
  info: 'text-slate-300',
  ok: 'text-emerald-300',
  warn: 'text-amber-300',
  err: 'text-red-300',
  sys: 'text-indigo-300'
};

const CHART_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: { legend: { display: false } },
  scales: {
    y: {
      min: 0,
      max: 100,
      ticks: { stepSize: 25, color: '#64748b' },
      grid: { color: 'rgba(255,255,255,.05)' }
    },
    x: { display: false }
  }
};

function ensureCharts() {
  if (latencyChart || typeof Chart === 'undefined') return;

  const latencyCanvas = $('#chart-mem');
  if (latencyCanvas) {
    latencyChart = new Chart(latencyCanvas, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: '延迟 ms',
          data: [],
          borderColor: '#818cf8',
          borderWidth: 2,
          fill: true,
          backgroundColor: 'rgba(99,102,241,.15)',
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 5
        }]
      },
      options: {
        ...CHART_OPTIONS,
        scales: {
          ...CHART_OPTIONS.scales,
          y: { ...CHART_OPTIONS.scales.y, max: 1000, ticks: { color: '#64748b' } }
        }
      }
    });
  }

  const availabilityCanvas = $('#chart-cpu');
  if (availabilityCanvas) {
    availabilityChart = new Chart(availabilityCanvas, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: '可用性 %',
          data: [],
          borderColor: '#a78bfa',
          borderWidth: 2,
          fill: true,
          backgroundColor: 'rgba(167,139,250,.15)',
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5
        }]
      },
      options: CHART_OPTIONS
    });
  }

  const typeCanvas = $('#chart-type');
  if (typeCanvas) {
    typeChart = new Chart(typeCanvas, {
      type: 'doughnut',
      data: {
        labels: ['图片', '视频', '文本', '文档', '其他'],
        datasets: [{
          data: [0, 0, 0, 0, 0],
          backgroundColor: ['#818cf8', '#a78bfa', '#34d399', '#fbbf24', '#64748b'],
          borderWidth: 3,
          borderColor: 'rgba(15,23,42,.9)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1' } } }
      }
    });
  }
}

function redrawCharts() {
  const latency = monitorService.latencyData();
  const availability = monitorService.availabilityData();
  const labels = latency.map((_, i) => String(i));

  if (latencyChart) {
    latencyChart.data.labels = labels;
    latencyChart.data.datasets[0].data = latency;
    latencyChart.update('none');
  }
  if (availabilityChart) {
    availabilityChart.data.labels = labels;
    availabilityChart.data.datasets[0].data = availability;
    availabilityChart.update('none');
  }
  if (typeChart) {
    const dist = fileService.typeDistribution();
    typeChart.data.datasets[0].data = [dist.image, dist.video, dist.text, dist.doc, dist.other];
    typeChart.update('none');
  }
}

function renderMetrics() {
  const m = state.metrics;
  $('#dash-uptime').textContent = formatDuration(Date.now() - m.startedAt);

  $('#dash-mem').textContent = m.ready ? `${m.latency} ms` : (m.status === '正在连接…' ? '连接中' : '离线');
  $('#dash-mem-bar').style.width = `${m.ready ? Math.min(100, Math.max(8, 100 - m.latency / 10)) : 8}%`;

  $('#dash-cpu').textContent = m.status;
  $('#dash-cpu').className = 'text-xl xl:text-2xl font-bold mt-2 ' + (m.ready ? 'text-emerald-400' : 'text-red-400');
  $('#dash-cpu-bar').style.width = m.ready ? '100%' : '15%';

  const { totalSize } = fileService.stats();
  const percent = Math.min(100, Math.round((totalSize / LIMITS.storageQuota) * 100));
  $('#dash-disk').textContent = `${formatSize(totalSize)} / 1 GB`;
  $('#dash-disk-bar').style.width = `${percent}%`;

  $('#dash-net').textContent = m.ready ? `${m.latency} ms` : '-';
  $('#dash-req').textContent = m.requests;
  $('#dash-online').textContent = m.online;
  $('#dash-fcount').textContent = state.files.length;
  $('#dash-role').textContent = state.session ? roleLabel(state.session.role) : '游客';
  $('#dash-refresh').textContent = '更新于 ' + formatClock();
}

export function renderLogs() {
  const box = $('#log-list');
  if (!box) return;
  box.innerHTML = (state.logs || [])
    .map(
      (log) => `<div class="flex gap-2 leading-relaxed">
        <span class="text-slate-600 shrink-0">[${escapeHtml(log.t)}]</span>
        <span class="${LOG_COLORS[log.type] || LOG_COLORS.info} break-all">${escapeHtml(log.msg)}</span>
      </div>`
    )
    .join('');
  box.scrollTop = box.scrollHeight;
}

export function renderDashboard() {
  ensureCharts();
  renderMetrics();
  redrawCharts();
  renderLogs();
}

/** 每秒只更新运行时长，避免整块重绘 */
export function tickUptime() {
  const el = $('#dash-uptime');
  if (!el) return;
  el.textContent = formatDuration(Date.now() - state.metrics.startedAt);
}

export function initDashboardUI() {
  on('metrics:changed', () => {
    if (state.ui.view !== 'dashboard') return;
    renderMetrics();
    redrawCharts();
  });
  on('logs:changed', () => {
    if (state.ui.view !== 'dashboard') return;
    renderLogs();
  });
  on('files:changed', () => {
    if (state.ui.view !== 'dashboard') return;
    renderMetrics();
    redrawCharts();
  });

  const btnClear = $('#btn-clear-logs');
  if (btnClear) {
    btnClear.addEventListener('click', async () => {
      if (!window.confirm('确定要删除数据库中全部运行日志吗？此操作对所有用户生效，不可恢复。')) return;
      try {
        await logService.clearAll();
        toast('已清空全部运行日志', 'ok');
      } catch (err) {
        toast('清空失败：' + err.message, 'err');
      }
    });
  }
}