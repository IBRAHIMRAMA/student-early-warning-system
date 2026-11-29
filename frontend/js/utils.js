export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPercent(probability, decimals = 1) {
  const num = Number(probability || 0) * 100;
  return `${num.toFixed(decimals)}%`;
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getRiskColors(riskLevel) {
  if (riskLevel === 'High') {
    return {
      badge: 'bg-rose-100 text-rose-700 border border-rose-200',
      hex: '#E11D48',
    };
  }
  if (riskLevel === 'Moderate') {
    return {
      badge: 'bg-amber-100 text-amber-700 border border-amber-200',
      hex: '#D97706',
    };
  }
  return {
    badge: 'bg-teal-50 text-teal-700 border border-teal-200',
    hex: '#0D9488',
  };
}

export function getRiskBadgeHtml(riskLevel, labelOverride = null) {
  const { badge } = getRiskColors(riskLevel);
  const label = labelOverride || riskLevel || 'Low';
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge}">${escapeHtml(label)}</span>`;
}

export function destroyChart(chartInstance) {
  if (chartInstance && typeof chartInstance.destroy === 'function') {
    chartInstance.destroy();
  }
}

export function createSemiCircleGauge(canvas, existingChart, probability, riskLevel) {
  destroyChart(existingChart);
  const clamped = Math.max(0, Math.min(1, Number(probability || 0)));
  const percent = Number((clamped * 100).toFixed(1));
  const { hex } = getRiskColors(riskLevel);

  return new window.Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Risk Probability', 'Remaining'],
      datasets: [
        {
          data: [percent, Number((100 - percent).toFixed(1))],
          backgroundColor: [hex, '#E2E8F0'],
          borderWidth: 0,
          hoverOffset: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      rotation: -90,
      circumference: 180,
      cutout: '76%',
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false },
      },
    },
  });
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    const str = String(cell ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
