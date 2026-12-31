import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useMemo } from 'react';
import { Lightbulb, CheckCircle2, AlertTriangle } from 'lucide-react';

// Register Chart.js components
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const METRIC_CONFIGS = {
    kw: {
        label: 'Daya Aktif',
        unit: 'kW',
        decimals: 3,
        description: 'Rata-rata konsumsi energi listrik aktif total',
    },
    voltage: {
        label: 'Tegangan',
        unit: 'V',
        decimals: 1,
        description: 'Rata-rata tegangan 3-phase (R, S, T)',
    },
    current: {
        label: 'Arus',
        unit: 'A',
        decimals: 2,
        description: 'Rata-rata arus beban 3-phase (R, S, T)',
    },
    pf: {
        label: 'Power Factor',
        unit: '',
        decimals: 2,
        description: 'Faktor daya rata-rata (Cos φ)',
    },
};

export default function PowerMeterChartCard({
    panelData,
    selectedMetric = 'kw',
    onMetricChange,
    isLoading = false,
}) {
    if (!panelData) {
        return (
            <div className="flex h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="text-center text-slate-400">
                    <svg className="mx-auto h-8 w-8 animate-spin text-slate-400" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <p className="mt-2 text-xs font-semibold">Memuat data grafik...</p>
                </div>
            </div>
        );
    }

    const { meta, labels, full_labels, series, summary } = panelData;
    const metricConfig = METRIC_CONFIGS[selectedMetric] || METRIC_CONFIGS.kw;
    const currentSeries = series?.[selectedMetric] ?? [];

    // Warna tema khusus per panel
    const isAC = meta.device_name === 'Panel B' || meta.device_name?.includes('AC');
    const primaryColor = isAC ? '#0284c7' : '#6366f1'; // Sky-600 vs Indigo-500
    const primaryBgColor = isAC ? 'rgba(2, 132, 199, 0.08)' : 'rgba(99, 102, 241, 0.08)';
    const borderColor = isAC ? 'border-sky-100 hover:border-sky-300' : 'border-indigo-100 hover:border-indigo-300';
    const tagBgColor = isAC ? 'bg-sky-50 text-sky-700 border-sky-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200';

    // Rata-rata saat ini untuk metrik terpilih
    const currentMetricAverage = useMemo(() => {
        switch (selectedMetric) {
            case 'voltage':
                return summary?.avg_voltage?.toFixed(1) ?? '—';
            case 'current':
                return summary?.avg_current?.toFixed(2) ?? '—';
            case 'pf':
                return summary?.avg_pf?.toFixed(2) ?? '—';
            case 'kw':
            default:
                return summary?.avg_kw?.toFixed(3) ?? '—';
        }
    }, [selectedMetric, summary]);

    // Konfigurasi Chart Data
    const chartData = useMemo(() => {
        return {
            labels: labels ?? [],
            datasets: [
                {
                    label: `Rata-Rata ${metricConfig.label} (${metricConfig.unit || 'Cos φ'})`,
                    data: currentSeries,
                    borderColor: primaryColor,
                    backgroundColor: (context) => {
                        const ctx = context.chart.ctx;
                        const gradient = ctx.createLinearGradient(0, 0, 0, 320);
                        gradient.addColorStop(0, isAC ? 'rgba(2, 132, 199, 0.28)' : 'rgba(99, 102, 241, 0.28)');
                        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
                        return gradient;
                    },
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.35,
                    pointRadius: (ctx) => {
                        const count = currentSeries.length;
                        if (count > 35) return 1.5;
                        if (count > 20) return 2.5;
                        return 3.5;
                    },
                    pointHoverRadius: 6,
                    pointBackgroundColor: primaryColor,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    spanGaps: true,
                },
            ],
        };
    }, [labels, currentSeries, metricConfig, primaryColor, isAC]);

    // Konfigurasi Chart Options
    const chartOptions = useMemo(() => {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    display: false,
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    titleColor: '#f8fafc',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(148, 163, 184, 0.2)',
                    borderWidth: 1,
                    padding: 12,
                    boxPadding: 6,
                    usePointStyle: true,
                    callbacks: {
                        title: (tooltipItems) => {
                            const idx = tooltipItems[0]?.dataIndex;
                            if (full_labels && full_labels[idx]) {
                                return full_labels[idx];
                            }
                            return tooltipItems[0]?.label || '';
                        },
                        label: (context) => {
                            const val = context.raw;
                            if (val === null || val === undefined) {
                                return ' Tidak ada pembacaan';
                            }
                            const formatted = parseFloat(val).toFixed(metricConfig.decimals);
                            const unitText = metricConfig.unit ? ` ${metricConfig.unit}` : '';
                            return ` Rata-rata: ${formatted}${unitText}`;
                        },
                        afterLabel: (context) => {
                            const idx = context.dataIndex;
                            const count = series?.counts?.[idx];
                            if (count !== undefined && count > 0) {
                                return ` Jumlah data sampel: ${count} pembacaan`;
                            }
                            return '';
                        },
                    },
                },
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(241, 245, 249, 0.9)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#64748b',
                        font: {
                            size: 11,
                            weight: 500,
                        },
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 12,
                    },
                },
                y: {
                    grid: {
                        color: 'rgba(241, 245, 249, 0.9)',
                        drawBorder: false,
                    },
                    ticks: {
                        color: '#64748b',
                        font: {
                            size: 11,
                            weight: 500,
                        },
                        callback: (val) => {
                            return `${val} ${metricConfig.unit}`;
                        },
                    },
                    beginAtZero: false,
                },
            },
        };
    }, [full_labels, metricConfig, series?.counts]);

    return (
        <div className={`relative flex flex-col rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 ${borderColor}`}>
            {/* Header Card: Nama Panel, Port, & Slave ID */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className={`inline-block h-3 w-3 rounded-full ${isAC ? 'bg-sky-500' : 'bg-indigo-500'} ring-4 ${isAC ? 'ring-sky-100' : 'ring-indigo-100'}`}></span>
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">
                            {meta.name}
                        </h3>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                        Slave ID: <strong className="text-slate-700">{meta.slave_id}</strong> &bull; Port: <strong className="text-slate-700">{meta.port}</strong> &bull; Hardware: <strong className="text-slate-700">FORT FCN300-3E4Y</strong>
                    </p>
                </div>

                {/* Metric Quick Toggles */}
                {onMetricChange && (
                    <div className="overflow-x-auto pb-0.5 sm:overflow-visible">
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold min-w-max">
                        <button
                            type="button"
                            onClick={() => onMetricChange('kw')}
                            className={`rounded-lg px-2.5 py-1 transition-all ${
                                selectedMetric === 'kw'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            kW (Daya)
                        </button>
                        <button
                            type="button"
                            onClick={() => onMetricChange('voltage')}
                            className={`rounded-lg px-2.5 py-1 transition-all ${
                                selectedMetric === 'voltage'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Volt (V)
                        </button>
                        <button
                            type="button"
                            onClick={() => onMetricChange('current')}
                            className={`rounded-lg px-2.5 py-1 transition-all ${
                                selectedMetric === 'current'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Ampere (A)
                        </button>
                        <button
                            type="button"
                            onClick={() => onMetricChange('pf')}
                            className={`rounded-lg px-2.5 py-1 transition-all ${
                                selectedMetric === 'pf'
                                    ? 'bg-white text-slate-900 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Cos φ
                        </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Metric Summary Mini Cards */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Rata-Rata {metricConfig.label}
                    </div>
                    <div className="mt-0.5 text-base font-extrabold text-slate-900">
                        {currentMetricAverage} <span className="text-xs font-normal text-slate-500">{metricConfig.unit}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">Nilai acuan utama</div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Puncak Tertinggi (Max kW)
                    </div>
                    <div className="mt-0.5 text-base font-extrabold text-rose-600">
                        {summary?.max_kw?.toFixed(3) ?? '—'} <span className="text-xs font-normal text-slate-500">kW</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">Beban puncak periode</div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Titik Minimum (Min kW)
                    </div>
                    <div className="mt-0.5 text-base font-extrabold text-emerald-600">
                        {summary?.min_kw?.toFixed(3) ?? '—'} <span className="text-xs font-normal text-slate-500">kW</span>
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">Beban dasar (baseline)</div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Power Factor Rata-Rata
                    </div>
                    <div className="mt-0.5 text-base font-extrabold text-slate-800">
                        {summary?.avg_pf?.toFixed(2) ?? '—'}
                    </div>
                    <div className={`mt-0.5 text-[10px] font-semibold truncate flex items-center gap-1 ${summary?.avg_pf >= 0.85 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {summary?.avg_pf >= 0.85 ? (
                            <>
                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                <span>Efisiensi Baik</span>
                            </>
                        ) : (
                            <>
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span>Perlu Koreksi</span>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Area Grafik Chart.js */}
            <div className="relative mt-5 h-72 w-full">
                {isLoading && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-xs transition-opacity">
                        <div className="flex items-center gap-2 rounded-xl bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-white shadow-md">
                            <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                            </svg>
                            <span>Memperbarui grafik...</span>
                        </div>
                    </div>
                )}
                <Line data={chartData} options={chartOptions} />
            </div>

            {/* Footer Grafik: Keterangan Data Acuan */}
            <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <em>Acuan: Nilai rata-rata dari seluruh pembacaan sensor pada interval waktu bersangkutan.</em>
                </span>
                <span>
                    Total: <strong className="text-slate-600">{summary?.total_readings ?? 0}</strong> rekaman data
                </span>
            </div>
        </div>
    );
}
