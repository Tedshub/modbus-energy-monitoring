import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PowerMeterChartCard from '@/Components/PowerMeterChartCard';
import { Head, Link } from '@inertiajs/react';
import { useState, useEffect, useCallback } from 'react';
import {
    Clock,
    CalendarDays,
    CalendarRange,
    BarChart3,
    Zap,
    Snowflake,
    Factory,
    TrendingUp,
    Plug,
    Gauge,
    Activity,
    Info,
    RefreshCw,
    ExternalLink,
    AlertTriangle,
    Table,
} from 'lucide-react';

const PERIOD_OPTIONS = [
    { key: 'day',   label: 'Per Hari',   sub: '24 Jam Terakhir',  icon: Clock },
    { key: 'week',  label: 'Per Minggu', sub: '7 Hari Terakhir',   icon: CalendarDays },
    { key: 'month', label: 'Per Bulan',  sub: '30 Hari Terakhir',  icon: CalendarRange },
    { key: 'year',  label: 'Per Tahun',  sub: '12 Bulan Terakhir', icon: BarChart3 },
];

export default function Dashboard() {
    const [period, setPeriod] = useState('day');
    const [selectedMetric, setSelectedMetric] = useState('kw');
    const [analyticsData, setAnalyticsData] = useState(null);
    const [deviceStatus, setDeviceStatus] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [autoRefresh, setAutoRefresh] = useState(false);

    // Fetch Analytics data from backend
    const fetchAnalytics = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/power-meter-readings/analytics?period=${period}`, {
                headers: { Accept: 'application/json' },
            });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: Gagal memuat data analitik`);
            }
            const json = await res.json();
            if (json.success) {
                setAnalyticsData(json);
                setLastUpdated(new Date());
            } else {
                throw new Error(json.message || 'Format data tidak valid');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [period]);

    // Fetch Device Status
    const fetchDeviceStatus = useCallback(async () => {
        try {
            const res = await fetch('/api/device-status', {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const json = await res.json();
                setDeviceStatus(json.data || null);
            }
        } catch {
            // Ignore background heartbeat fetch failure
        }
    }, []);

    // Initial load & trigger on period change
    useEffect(() => {
        fetchAnalytics();
        fetchDeviceStatus();
    }, [fetchAnalytics, fetchDeviceStatus]);

    // Auto-refresh interval (if enabled)
    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(() => {
            fetchAnalytics();
            fetchDeviceStatus();
        }, 30_000);
        return () => clearInterval(interval);
    }, [autoRefresh, fetchAnalytics, fetchDeviceStatus]);

    const panels = analyticsData?.panels || {};
    const acPanel = panels.ac;
    const lvmdpPanel = panels.lvmdp;

    // Combined summary calculations
    const totalAvgKw = ((acPanel?.summary?.avg_kw || 0) + (lvmdpPanel?.summary?.avg_kw || 0)).toFixed(2);
    const combinedReadings = (acPanel?.summary?.total_readings || 0) + (lvmdpPanel?.summary?.total_readings || 0);

    return (
        <AuthenticatedLayout
            stickyHeader
            header={
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-600">
                            <span>SICEKEL Telemetry Analytics</span>
                            <span>&bull;</span>
                            <span className="text-slate-400">Modbus RTU / RS485 Dual Meter</span>
                        </div>
                        <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
                            Grafik Pembacaan Power Meter
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                            {analyticsData?.period_title || 'Visualisasi tren nilai rata-rata konsumsi daya per periode'}
                        </p>
                    </div>

                    {/* Period Switcher — scrollable on mobile */}
                    <div className="overflow-x-auto pb-0.5 md:overflow-visible">
                        <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs min-w-max">
                            {PERIOD_OPTIONS.map((opt) => {
                                const isActive = period === opt.key;
                                const IconComponent = opt.icon;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => setPeriod(opt.key)}
                                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-150 ${
                                            isActive
                                                ? 'bg-slate-900 text-white shadow-sm ring-1 ring-slate-900/10'
                                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <IconComponent className="h-3.5 w-3.5" />
                                        <span>{opt.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard Grafik Power Meter — SICEKEL" />

            <div className="py-8 bg-slate-50/70 min-h-screen">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">

                    {/* Top Control & Notification Bar */}
                    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 sm:px-5">
                        {/* Status Devices & Refresh Info */}
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                            {/* Device Online/Offline status */}
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-2.5 w-2.5">
                                    <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${deviceStatus?.is_online ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                                    <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${deviceStatus?.is_online ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                                </span>
                                <span className="font-semibold text-slate-700">
                                    Status IoT: <strong className={deviceStatus?.is_online ? 'text-emerald-700' : 'text-rose-700'}>{deviceStatus?.status_label || (deviceStatus?.is_online ? 'ONLINE' : 'OFFLINE')}</strong>
                                </span>
                            </div>

                            <span className="hidden sm:inline text-slate-300">|</span>

                            {/* Last updated timestamp */}
                            {lastUpdated && (
                                <span className="text-slate-500">
                                    Pembaruan: <strong className="text-slate-700">{lastUpdated.toLocaleTimeString('id-ID')}</strong>
                                </span>
                            )}

                            {/* Acuan Rata-rata Indicator */}
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 border border-amber-200/80">
                                <Info className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                <span>Acuan Data: <strong>Angka Rata-Rata (Average)</strong></span>
                            </span>
                        </div>

                        {/* Action Buttons: Auto-refresh toggle & Manual Refresh */}
                        <div className="flex flex-wrap items-center gap-2">
                            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={autoRefresh}
                                    onChange={(e) => setAutoRefresh(e.target.checked)}
                                    className="rounded border-slate-300 text-sky-600 shadow-xs focus:ring-sky-500 h-4 w-4"
                                />
                                <span className="hidden sm:inline">Auto-refresh (30s)</span>
                            </label>

                            <button
                                type="button"
                                onClick={() => {
                                    fetchAnalytics();
                                    fetchDeviceStatus();
                                }}
                                disabled={isLoading}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition disabled:opacity-50"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-sky-600' : 'text-slate-500'}`} />
                                <span>{isLoading ? 'Memuat...' : 'Segarkan'}</span>
                            </button>

                            <Link
                                href={route('kwh-month')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition"
                            >
                                <Zap className="h-3.5 w-3.5 text-emerald-600" />
                                <span>kWh/Month</span>
                            </Link>

                            <Link
                                href={route('row-data')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 transition"
                            >
                                <Table className="h-3.5 w-3.5 text-slate-500" />
                                <span>Row Data</span>
                            </Link>
                        </div>
                    </div>

                    {/* Error Banner */}
                    {error && (
                        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-800 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
                                <span><strong>Error:</strong> {error}</span>
                            </div>
                            <button
                                type="button"
                                onClick={fetchAnalytics}
                                className="font-bold underline hover:text-rose-900"
                            >
                                Coba lagi
                            </button>
                        </div>
                    )}

                    {/* Top KPI Cards Overview */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Total Active Power (Combined) */}
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Daya Aktif Rata-Rata</span>
                                <span className="rounded-lg bg-sky-50 p-2 text-sky-600">
                                    <Zap className="h-4 w-4" />
                                </span>
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-3xl font-extrabold text-slate-900">{totalAvgKw}</span>
                                <span className="text-sm font-semibold text-slate-500">kW</span>
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                                <span>AC ({acPanel?.summary?.avg_kw || 0} kW)</span>
                                <span>+</span>
                                <span>LVMDP ({lvmdpPanel?.summary?.avg_kw || 0} kW)</span>
                            </div>
                        </div>

                        {/* Panel AC Average */}
                        <div className="rounded-2xl border border-sky-200/90 bg-sky-50/40 p-5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-sky-700">Rata-Rata Panel Distribusi AC</span>
                                <span className="rounded-lg bg-sky-100 p-2 text-sky-700">
                                    <Snowflake className="h-4 w-4" />
                                </span>
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-3xl font-extrabold text-sky-950">
                                    {acPanel?.summary?.avg_kw?.toFixed(3) || '—'}
                                </span>
                                <span className="text-sm font-semibold text-sky-700">kW</span>
                            </div>
                            <div className="mt-1 text-xs text-sky-700">
                                Tegangan: <strong>{acPanel?.summary?.avg_voltage?.toFixed(1) || '—'} V</strong> &bull; Arus: <strong>{acPanel?.summary?.avg_current?.toFixed(2) || '—'} A</strong>
                            </div>
                        </div>

                        {/* Panel LVMDP Average */}
                        <div className="rounded-2xl border border-indigo-200/90 bg-indigo-50/40 p-5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Rata-Rata Panel LVMDP</span>
                                <span className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
                                    <Factory className="h-4 w-4" />
                                </span>
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-3xl font-extrabold text-indigo-950">
                                    {lvmdpPanel?.summary?.avg_kw?.toFixed(3) || '—'}
                                </span>
                                <span className="text-sm font-semibold text-indigo-700">kW</span>
                            </div>
                            <div className="mt-1 text-xs text-indigo-700">
                                Tegangan: <strong>{lvmdpPanel?.summary?.avg_voltage?.toFixed(1) || '—'} V</strong> &bull; Arus: <strong>{lvmdpPanel?.summary?.avg_current?.toFixed(2) || '—'} A</strong>
                            </div>
                        </div>

                        {/* System Power Factor Average */}
                        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Sampel Data Teranalisis</span>
                                <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                                    <TrendingUp className="h-4 w-4" />
                                </span>
                            </div>
                            <div className="mt-3 flex items-baseline gap-2">
                                <span className="text-3xl font-extrabold text-slate-900">{combinedReadings}</span>
                                <span className="text-sm font-semibold text-slate-500">titik</span>
                            </div>
                            <div className="mt-1 text-xs text-emerald-700 font-medium">
                                Cos φ AC: {acPanel?.summary?.avg_pf?.toFixed(3) || '—'} &bull; LVMDP: {lvmdpPanel?.summary?.avg_pf?.toFixed(3) || '—'}
                            </div>
                        </div>
                    </div>

                    {/* DUA GRAFIK TERPISAH (Panel Distribusi AC & Panel LVMDP) */}
                    <div>
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                                    Grafik Terpisah Berdasarkan Panel Listrik
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Data rata-rata disajikan terpisah antara Panel Distribusi AC dan Panel LVMDP.
                                </p>
                            </div>

                            {/* Global Parameter Selector — scrollable on mobile */}
                            <div className="overflow-x-auto pb-0.5 sm:overflow-visible">
                                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold min-w-max">
                                    <span className="px-2 text-slate-400 text-[11px] uppercase tracking-wider hidden sm:inline">Parameter:</span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMetric('kw')}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                                            selectedMetric === 'kw' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <Zap className="h-3.5 w-3.5" />
                                        <span>Daya (kW)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMetric('voltage')}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                                            selectedMetric === 'voltage' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <Plug className="h-3.5 w-3.5" />
                                        <span>Tegangan (V)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMetric('current')}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                                            selectedMetric === 'current' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <Gauge className="h-3.5 w-3.5" />
                                        <span>Arus (A)</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMetric('pf')}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${
                                            selectedMetric === 'pf' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <Activity className="h-3.5 w-3.5" />
                                        <span>Cos φ</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Grid 2 Kolom untuk 2 Grafik Terpisah */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {/* Grafik 1: Panel Distribusi AC */}
                            <PowerMeterChartCard
                                panelData={acPanel}
                                selectedMetric={selectedMetric}
                                onMetricChange={setSelectedMetric}
                                isLoading={isLoading}
                            />

                            {/* Grafik 2: Panel LVMDP */}
                            <PowerMeterChartCard
                                panelData={lvmdpPanel}
                                selectedMetric={selectedMetric}
                                onMetricChange={setSelectedMetric}
                                isLoading={isLoading}
                            />
                        </div>
                    </div>

                    {/* Ringkasan Tabel Analisis & Komparasi Rata-Rata */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                        <div className="border-b border-slate-100 px-6 py-4">
                            <h4 className="text-sm font-bold text-slate-900">
                                Ringkasan Analitik & Komparasi Nilai Rata-Rata
                            </h4>
                            <p className="text-xs text-slate-500">
                                Rangkuman angka acuan rata-rata pada periode <strong>{analyticsData?.period_title || period}</strong>
                            </p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs whitespace-nowrap">
                                <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3">Identitas Panel</th>
                                        <th className="px-4 py-3">Port & Slave</th>
                                        <th className="px-4 py-3">Rata-Rata Daya (kW)</th>
                                        <th className="px-4 py-3">Puncak (Max kW)</th>
                                        <th className="px-4 py-3">Minimum (Min kW)</th>
                                        <th className="px-4 py-3">Tegangan Rata-Rata</th>
                                        <th className="px-4 py-3">Arus Rata-Rata</th>
                                        <th className="px-4 py-3">Cos φ Rata-Rata</th>
                                        <th className="px-6 py-3">Total Rekaman</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                                    {/* Row 1: Panel Distribusi AC */}
                                    <tr className="hover:bg-slate-50/50 transition">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <span className="h-2.5 w-2.5 rounded-full bg-sky-500"></span>
                                                <strong className="text-slate-900 font-semibold">{acPanel?.meta?.name || 'Panel Distribusi AC'}</strong>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-slate-500">
                                            {acPanel?.meta?.port || 'COM3'} (Slave {acPanel?.meta?.slave_id || 1})
                                        </td>
                                        <td className="px-4 py-4 font-bold text-slate-900">
                                            {acPanel?.summary?.avg_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-rose-600">
                                            {acPanel?.summary?.max_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-emerald-600">
                                            {acPanel?.summary?.min_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4">
                                            {acPanel?.summary?.avg_voltage?.toFixed(1) || '—'} V
                                        </td>
                                        <td className="px-4 py-4">
                                            {acPanel?.summary?.avg_current?.toFixed(2) || '—'} A
                                        </td>
                                        <td className="px-4 py-4">
                                            {acPanel?.summary?.avg_pf?.toFixed(3) || '—'}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {acPanel?.summary?.total_readings || 0} baris
                                        </td>
                                    </tr>

                                    {/* Row 2: Panel LVMDP */}
                                    <tr className="hover:bg-slate-50/50 transition">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500"></span>
                                                <strong className="text-slate-900 font-semibold">{lvmdpPanel?.meta?.name || 'Panel LVMDP'}</strong>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-slate-500">
                                            {lvmdpPanel?.meta?.port || 'COM8'} (Slave {lvmdpPanel?.meta?.slave_id || 2})
                                        </td>
                                        <td className="px-4 py-4 font-bold text-slate-900">
                                            {lvmdpPanel?.summary?.avg_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-rose-600">
                                            {lvmdpPanel?.summary?.max_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4 font-semibold text-emerald-600">
                                            {lvmdpPanel?.summary?.min_kw?.toFixed(3) || '—'} kW
                                        </td>
                                        <td className="px-4 py-4">
                                            {lvmdpPanel?.summary?.avg_voltage?.toFixed(1) || '—'} V
                                        </td>
                                        <td className="px-4 py-4">
                                            {lvmdpPanel?.summary?.avg_current?.toFixed(2) || '—'} A
                                        </td>
                                        <td className="px-4 py-4">
                                            {lvmdpPanel?.summary?.avg_pf?.toFixed(3) || '—'}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {lvmdpPanel?.summary?.total_readings || 0} baris
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
