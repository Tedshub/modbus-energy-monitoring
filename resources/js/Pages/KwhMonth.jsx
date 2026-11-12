import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useState, useMemo } from 'react';
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Zap,
    TrendingUp,
    Snowflake,
    Factory,
    Layers,
    Info,
    RefreshCw,
    Activity,
    Table,
    ArrowUpRight,
    Award,
    Clock,
    X,
    Filter,
    BarChart2,
} from 'lucide-react';

// Format helper with thousand separator
const fmtNum = (val, decimals = 3) => {
    if (val === null || val === undefined || isNaN(val)) return '0.00';
    const num = Number(val);
    return num.toLocaleString('id-ID', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
};

export default function KwhMonth({
    selectedYear,
    availableYears = [],
    cards = [],
    summary = {},
}) {
    // Panel filter state: 'all' | 'ac' | 'lvmdp'
    const [activePanelFilter, setActivePanelFilter] = useState('all');
    const [selectedMonthModal, setSelectedMonthModal] = useState(null);
    const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const currentActualYear = new Date().getFullYear();

    // Change year handler via Inertia router
    const handleYearChange = (year) => {
        setIsYearDropdownOpen(false);
        if (year === selectedYear) return;
        setIsRefreshing(true);
        router.get(
            route('kwh-month'),
            { year },
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsRefreshing(false),
            }
        );
    };

    // Calculate maximum kWh among active cards for dynamic progress bars
    const maxKwhInView = useMemo(() => {
        let max = 0;
        cards.forEach((c) => {
            let val = c.total_kwh;
            if (activePanelFilter === 'ac') val = c.panels?.ac?.kwh || 0;
            if (activePanelFilter === 'lvmdp') val = c.panels?.lvmdp?.kwh || 0;
            if (val > max) max = val;
        });
        return max > 0 ? max : 1;
    }, [cards, activePanelFilter]);

    // Active summary values depending on selected filter tab
    const filteredSummary = useMemo(() => {
        if (activePanelFilter === 'ac') {
            const activeCards = cards.filter((c) => (c.panels?.ac?.count || 0) > 0);
            const total = summary.annual_ac_kwh || 0;
            const avg = activeCards.length > 0 ? total / activeCards.length : 0;
            let peakM = '—';
            let peakVal = 0;
            cards.forEach((c) => {
                if ((c.panels?.ac?.kwh || 0) > peakVal) {
                    peakVal = c.panels.ac.kwh;
                    peakM = c.name;
                }
            });
            return {
                totalKwh: total,
                avgMonthlyKwh: avg,
                peakMonth: peakM,
                peakVal: peakVal,
                label: 'Panel Distribusi AC',
            };
        } else if (activePanelFilter === 'lvmdp') {
            const activeCards = cards.filter((c) => (c.panels?.lvmdp?.count || 0) > 0);
            const total = summary.annual_lvmdp_kwh || 0;
            const avg = activeCards.length > 0 ? total / activeCards.length : 0;
            let peakM = '—';
            let peakVal = 0;
            cards.forEach((c) => {
                if ((c.panels?.lvmdp?.kwh || 0) > peakVal) {
                    peakVal = c.panels.lvmdp.kwh;
                    peakM = c.name;
                }
            });
            return {
                totalKwh: total,
                avgMonthlyKwh: avg,
                peakMonth: peakM,
                peakVal: peakVal,
                label: 'Panel LVMDP',
            };
        }
        return {
            totalKwh: summary.annual_total_kwh || 0,
            avgMonthlyKwh: summary.annual_avg_monthly_kwh || 0,
            peakMonth: summary.peak_month || '—',
            peakVal: summary.peak_kwh || 0,
            label: 'Total Semua Panel',
        };
    }, [cards, summary, activePanelFilter]);

    // Generate month query string for Row Data redirect (e.g. 2026-05)
    const getMonthRowDataUrl = (monthNum) => {
        const padMonth = String(monthNum).padStart(2, '0');
        const monthFilter = `${selectedYear}-${padMonth}`;
        return `${route('row-data')}?search=${encodeURIComponent(monthFilter)}`;
    };

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-500/20">
                                <Zap className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold leading-tight text-slate-900 sm:text-2xl">
                                    Konsumsi Energi (kWh / Month)
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Rekapitulasi total pembacaan kWh bulanan dari Power Meter FORT FCN300-3E4Y
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Year Controller & Adjuster */}
                    <div className="flex flex-wrap items-center gap-2">
                        {/* Previous Year Button */}
                        <button
                            type="button"
                            onClick={() => handleYearChange(selectedYear - 1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition"
                            title={`Tahun Sebelumnya (${selectedYear - 1})`}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>

                        {/* Year Selector Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setIsYearDropdownOpen(!isYearDropdownOpen)}
                                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-bold text-slate-800 shadow-xs hover:border-slate-300 hover:bg-slate-50 transition"
                            >
                                <Calendar className="h-4 w-4 text-emerald-600" />
                                <span>Tahun {selectedYear}</span>
                                <span className="text-xs text-slate-400">▼</span>
                            </button>

                            {isYearDropdownOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setIsYearDropdownOpen(false)}
                                    />
                                    <div className="absolute right-0 z-50 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5 animate-in fade-in-50 zoom-in-95">
                                        <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Pilih Tahun
                                        </div>
                                        {availableYears.map((yr) => (
                                            <button
                                                key={yr}
                                                type="button"
                                                onClick={() => handleYearChange(yr)}
                                                className={`flex w-full items-center justify-between px-3.5 py-2 text-sm text-left transition ${
                                                    yr === selectedYear
                                                        ? 'bg-emerald-50 font-bold text-emerald-700'
                                                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                                }`}
                                            >
                                                <span>{yr}</span>
                                                {yr === currentActualYear && (
                                                    <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                                        Tahun Ini
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Next Year Button */}
                        <button
                            type="button"
                            onClick={() => handleYearChange(selectedYear + 1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 transition"
                            title={`Tahun Berikutnya (${selectedYear + 1})`}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>

                        {/* Quick Jump to Current Year if not on current year */}
                        {selectedYear !== currentActualYear && (
                            <button
                                type="button"
                                onClick={() => handleYearChange(currentActualYear)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition"
                            >
                                <span>Tahun Ini ({currentActualYear})</span>
                            </button>
                        )}

                        {/* Segarkan */}
                        <button
                            type="button"
                            onClick={() => handleYearChange(selectedYear)}
                            disabled={isRefreshing}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition disabled:opacity-50"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : 'text-slate-500'}`} />
                            <span className="hidden sm:inline">Segarkan</span>
                        </button>
                    </div>
                </div>
            }
        >
            <Head title={`kWh/Month ${selectedYear} — SICEKEL`} />

            <div className="py-6 sm:py-8">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">

                    {/* Explanatory Banner & Filter Switcher */}
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                        <div className="flex items-start sm:items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                                <Info className="h-4 w-4" />
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Halaman ini menampilkan <strong>12 kartu bulan (Januari – Desember)</strong> untuk Tahun <strong>{selectedYear}</strong>. Total kWh diakumulasi dari pembacaan <em>kW Total</em> sensor telemetri <em>Panel Distribusi AC</em> dan <em>Panel LVMDP</em>.
                            </p>
                        </div>

                        {/* Panel View Toggle */}
                        <div className="flex shrink-0 items-center rounded-xl bg-slate-100 p-1 border border-slate-200/60">
                            <button
                                type="button"
                                onClick={() => setActivePanelFilter('all')}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    activePanelFilter === 'all'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Layers className="h-3.5 w-3.5 text-slate-500" />
                                <span>Semua Panel (Total)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActivePanelFilter('ac')}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    activePanelFilter === 'ac'
                                        ? 'bg-white text-sky-700 shadow-xs'
                                        : 'text-slate-600 hover:text-sky-700'
                                }`}
                            >
                                <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                                <span>Panel AC</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActivePanelFilter('lvmdp')}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    activePanelFilter === 'lvmdp'
                                        ? 'bg-white text-indigo-700 shadow-xs'
                                        : 'text-slate-600 hover:text-indigo-700'
                                }`}
                            >
                                <Factory className="h-3.5 w-3.5 text-indigo-600" />
                                <span>Panel LVMDP</span>
                            </button>
                        </div>
                    </div>

                    {/* Annual Summary KPI Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {/* Total Consumption */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Total Konsumsi {selectedYear}
                                </span>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                    <Zap className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl tracking-tight break-words" title={`${fmtNum(filteredSummary.totalKwh, 2)} kWh`}>
                                    {fmtNum(filteredSummary.totalKwh, 2)}
                                </div>
                                <div className="text-xs font-bold text-emerald-600 mt-0.5">
                                    kWh
                                </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                                <span>{filteredSummary.label}</span>
                                <span>{summary.active_months || 0} bln terdata</span>
                            </div>
                        </div>

                        {/* Monthly Average */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Rata-Rata Bulanan
                                </span>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                    <TrendingUp className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl tracking-tight break-words" title={`${fmtNum(filteredSummary.avgMonthlyKwh, 2)} kWh / bulan`}>
                                    {fmtNum(filteredSummary.avgMonthlyKwh, 2)}
                                </div>
                                <div className="text-xs font-bold text-blue-600 mt-0.5">
                                    kWh / bulan
                                </div>
                            </div>
                            <div className="mt-3 text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                                Berdasarkan bulan aktif dalam {selectedYear}
                            </div>
                        </div>

                        {/* Peak Month */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Bulan Tertinggi
                                </span>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                                    <Award className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                                    {filteredSummary.peakMonth}
                                </div>
                                {filteredSummary.peakVal > 0 ? (
                                    <div className="mt-1">
                                        <div className="text-xs font-bold text-amber-800 break-words">
                                            {fmtNum(filteredSummary.peakVal, 1)}
                                        </div>
                                        <div className="text-[11px] font-bold text-amber-600">
                                            kWh
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-1 text-xs text-slate-400">—</div>
                                )}
                            </div>
                            <div className="mt-3 text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                                Konsumsi tertinggi pada tahun {selectedYear}
                            </div>
                        </div>

                        {/* Total Logged Readings */}
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:shadow-md">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Total Telemetri Log
                                </span>
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                                    <Activity className="h-4 w-4" />
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                                    {summary.annual_readings?.toLocaleString('id-ID') || 0}
                                </div>
                                <div className="text-xs font-semibold text-purple-600 mt-0.5">
                                    data log
                                </div>
                            </div>
                            <div className="mt-3 flex flex-col gap-0.5 text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                                <span className="text-sky-700 font-medium truncate">AC: {fmtNum(summary.annual_ac_kwh, 1)} kWh</span>
                                <span className="text-indigo-700 font-medium truncate">LVMDP: {fmtNum(summary.annual_lvmdp_kwh, 1)} kWh</span>
                            </div>
                        </div>
                    </div>

                    {/* 12 Cards Grid (Januari – Desember) */}
                    <div>
                        <div className="mb-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <BarChart2 className="h-5 w-5 text-slate-700" />
                                <h3 className="text-lg font-bold text-slate-900">
                                    12 Bulan Periode Tahun {selectedYear}
                                </h3>
                                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                    12 Card
                                </span>
                            </div>
                            <div className="text-xs text-slate-500">
                                Klik <span className="font-semibold text-slate-700">Lihat Detail</span> pada kartu untuk analisis data bulanan
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {cards.map((card) => {
                                // Determine value to display based on active panel filter
                                let displayKwh = card.total_kwh;
                                if (activePanelFilter === 'ac') displayKwh = card.panels?.ac?.kwh || 0;
                                if (activePanelFilter === 'lvmdp') displayKwh = card.panels?.lvmdp?.kwh || 0;

                                const percentOfPeak = maxKwhInView > 0 ? Math.min(100, Math.round((displayKwh / maxKwhInView) * 100)) : 0;
                                const isPeakMonth = card.has_data && card.total_kwh === summary.peak_kwh && summary.peak_kwh > 0;

                                return (
                                    <div
                                        key={card.month}
                                        className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                                            card.is_current_month
                                                ? 'border-emerald-500/80 ring-2 ring-emerald-500/20 shadow-xs'
                                                : isPeakMonth
                                                ? 'border-amber-400/80 shadow-xs'
                                                : card.has_data
                                                ? 'border-slate-200/80 hover:border-slate-300 shadow-xs'
                                                : 'border-slate-200/60 bg-slate-50/40 opacity-80'
                                        }`}
                                    >
                                        {/* Card Header: Month Name, Number & Status Badge */}
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-700">
                                                            {String(card.month).padStart(2, '0')}
                                                        </span>
                                                        <h4 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition">
                                                            {card.name}
                                                        </h4>
                                                    </div>
                                                    <div className="mt-1 text-[11px] text-slate-400">
                                                        {card.name} {selectedYear}
                                                    </div>
                                                </div>

                                                <div className="flex flex-col items-end gap-1">
                                                    {card.is_current_month && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                            Bulan Ini
                                                        </span>
                                                    )}
                                                    {isPeakMonth && (
                                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                                            <Award className="h-3 w-3" />
                                                            Tertinggi
                                                        </span>
                                                    )}
                                                    {!card.has_data && (
                                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                                                            Nir Data
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Primary Metric: Total kWh */}
                                            <div className="mt-4 rounded-xl bg-slate-50/80 p-3.5 border border-slate-100">
                                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                                    {activePanelFilter === 'all'
                                                        ? 'Total Pembacaan Energi'
                                                        : activePanelFilter === 'ac'
                                                        ? 'Energi Panel AC'
                                                        : 'Energi Panel LVMDP'}
                                                </div>
                                                <div className="mt-1.5">
                                                    <div className={`text-2xl font-black tracking-tight break-words ${
                                                        card.has_data ? 'text-slate-900' : 'text-slate-400'
                                                    }`} title={`${fmtNum(displayKwh, 2)} kWh`}>
                                                        {fmtNum(displayKwh, 2)}
                                                    </div>
                                                    <div className="text-xs font-bold text-emerald-600 mt-0.5">
                                                        kWh
                                                    </div>
                                                </div>

                                                {/* Mini comparative progress bar */}
                                                {card.has_data && (
                                                    <div className="mt-2">
                                                        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                                                            <span>Rasio Puncak</span>
                                                            <span>{percentOfPeak}%</span>
                                                        </div>
                                                        <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all duration-500 ${
                                                                    isPeakMonth
                                                                        ? 'bg-amber-500'
                                                                        : card.is_current_month
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-emerald-600'
                                                                }`}
                                                                style={{ width: `${percentOfPeak}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Breakdown Per Panel (AC & LVMDP) */}
                                            <div className="mt-3.5 space-y-2">
                                                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs rounded-lg px-2.5 py-1.5 bg-sky-50/60 border border-sky-100/80">
                                                    <div className="flex items-center gap-1.5">
                                                        <Snowflake className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                                                        <span className="font-medium text-sky-900">Panel AC:</span>
                                                    </div>
                                                    <div className="text-left sm:text-right font-mono">
                                                        <span className="font-bold text-sky-950">{fmtNum(card.panels?.ac?.kwh, 2)}</span>
                                                        <span className="text-[10px] font-semibold text-sky-700 ml-1">kWh</span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-xs rounded-lg px-2.5 py-1.5 bg-indigo-50/60 border border-indigo-100/80">
                                                    <div className="flex items-center gap-1.5">
                                                        <Factory className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                                        <span className="font-medium text-indigo-900">Panel LVMDP:</span>
                                                    </div>
                                                    <div className="text-left sm:text-right font-mono">
                                                        <span className="font-bold text-indigo-950">{fmtNum(card.panels?.lvmdp?.kwh, 2)}</span>
                                                        <span className="text-[10px] font-semibold text-indigo-700 ml-1">kWh</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Telemetry Stats (Avg kW, Peak kW, Count) */}
                                            <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                                                <div>
                                                    <span className="text-slate-400">Rata-Rata Daya:</span>
                                                    <p className="font-semibold text-slate-700">
                                                        {card.has_data ? `${fmtNum(card.avg_kw, 2)} kW` : '—'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400">Beban Puncak:</span>
                                                    <p className="font-semibold text-slate-700">
                                                        {card.has_data ? `${fmtNum(card.max_kw, 2)} kW` : '—'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card Footer: Detail Modal Trigger & Quick Link */}
                                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedMonthModal(card)}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 transition"
                                            >
                                                <span>Lihat Detail</span>
                                                <ArrowUpRight className="h-3.5 w-3.5" />
                                            </button>

                                            <Link
                                                href={getMonthRowDataUrl(card.month)}
                                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-700 transition"
                                                title={`Buka log data ${card.name} ${selectedYear} di Row Data`}
                                            >
                                                <Table className="h-3 w-3" />
                                                <span>{card.total_readings} data</span>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Bottom Quick Navigation & Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                                <Table className="h-5 w-5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-slate-900">
                                    Butuh Analisis Log Mentah Sensor?
                                </h4>
                                <p className="text-xs text-slate-500">
                                    Lihat riwayat pembacaan individual, filter per detik/menit, dan ekspor ke Excel atau PDF di halaman Row Data.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Link
                                href={route('dashboard')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition"
                            >
                                <Activity className="h-3.5 w-3.5 text-slate-500" />
                                <span>Buka Grafik Dashboard</span>
                            </Link>
                            <Link
                                href={route('row-data')}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition"
                            >
                                <Table className="h-3.5 w-3.5" />
                                <span>Buka Row Data</span>
                            </Link>
                        </div>
                    </div>

                </div>
            </div>

            {/* Month Detail Modal */}
            {selectedMonthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
                        onClick={() => setSelectedMonthModal(null)}
                    />

                    {/* Modal Content */}
                    <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl animate-in fade-in-50 zoom-in-95">
                        {/* Header */}
                        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 font-mono text-xs font-bold text-emerald-800">
                                        {String(selectedMonthModal.month).padStart(2, '0')}
                                    </span>
                                    <h3 className="text-xl font-bold text-slate-900">
                                        Rincian Konsumsi: {selectedMonthModal.name} {selectedYear}
                                    </h3>
                                </div>
                                <p className="mt-1 text-xs text-slate-500">
                                    Statistik akumulasi energi dan telemetri power meter bulanan
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedMonthModal(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="mt-5 space-y-5">
                            {/* Big Highlight Total */}
                            <div className="rounded-xl bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-slate-50 p-4 border border-emerald-500/20">
                                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                                    Total Konsumsi Bulan {selectedMonthModal.name}
                                </div>
                                <div className="mt-1.5">
                                    <div className="text-3xl font-black text-slate-900 tracking-tight break-words">
                                        {fmtNum(selectedMonthModal.total_kwh, 3)}
                                    </div>
                                    <div className="text-xs font-bold text-emerald-700 mt-0.5">
                                        kWh
                                    </div>
                                </div>
                                <div className="mt-3 flex items-center justify-between text-xs text-slate-600 border-t border-emerald-500/20 pt-2">
                                    <span>Total Data Terdata: <strong>{selectedMonthModal.total_readings} records</strong></span>
                                    <span>Rata-Rata Daya: <strong>{fmtNum(selectedMonthModal.avg_kw, 3)} kW</strong></span>
                                </div>
                            </div>

                            {/* Side-by-Side Panel Breakdown */}
                            <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                                    Kontribusi Masing-Masing Panel Listrik
                                </h4>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {/* Panel Distribusi AC */}
                                    <div className="rounded-xl border border-sky-200/80 bg-sky-50/40 p-3.5">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1.5">
                                                <Snowflake className="h-4 w-4 text-sky-600" />
                                                <span className="text-xs font-bold text-sky-900">
                                                    Panel Distribusi AC
                                                </span>
                                            </div>
                                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                                                Slave 1
                                            </span>
                                        </div>
                                        <div className="mt-2.5">
                                            <div className="text-xl font-bold text-sky-950 break-words">
                                                {fmtNum(selectedMonthModal.panels?.ac?.kwh, 3)}
                                            </div>
                                            <div className="text-xs font-semibold text-sky-700 mt-0.5">
                                                kWh
                                            </div>
                                        </div>
                                        <div className="mt-2 space-y-1 text-[11px] text-slate-600 border-t border-sky-100 pt-2">
                                            <div className="flex justify-between">
                                                <span>Daya Rata-Rata:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {fmtNum(selectedMonthModal.panels?.ac?.avg_kw, 3)} kW
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Daya Puncak:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {fmtNum(selectedMonthModal.panels?.ac?.max_kw, 3)} kW
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Jumlah Log:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {selectedMonthModal.panels?.ac?.count || 0} data
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Panel LVMDP */}
                                    <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-3.5">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-1.5">
                                                <Factory className="h-4 w-4 text-indigo-600" />
                                                <span className="text-xs font-bold text-indigo-900">
                                                    Panel LVMDP
                                                </span>
                                            </div>
                                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                                                Slave 2
                                            </span>
                                        </div>
                                        <div className="mt-2.5">
                                            <div className="text-xl font-bold text-indigo-950 break-words">
                                                {fmtNum(selectedMonthModal.panels?.lvmdp?.kwh, 3)}
                                            </div>
                                            <div className="text-xs font-semibold text-indigo-700 mt-0.5">
                                                kWh
                                            </div>
                                        </div>
                                        <div className="mt-2 space-y-1 text-[11px] text-slate-600 border-t border-indigo-100 pt-2">
                                            <div className="flex justify-between">
                                                <span>Daya Rata-Rata:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {fmtNum(selectedMonthModal.panels?.lvmdp?.avg_kw, 3)} kW
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Daya Puncak:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {fmtNum(selectedMonthModal.panels?.lvmdp?.max_kw, 3)} kW
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Jumlah Log:</span>
                                                <span className="font-semibold text-slate-800">
                                                    {selectedMonthModal.panels?.lvmdp?.count || 0} data
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Additional Telemetry Averages */}
                            {selectedMonthModal.has_data && (
                                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                                        Rata-Rata Parameter Elektrikal Bulanan
                                    </h4>
                                    <div className="grid grid-cols-3 gap-2 text-center">
                                        <div className="rounded-lg bg-white p-2 border border-slate-100 shadow-2xs">
                                            <span className="text-[10px] text-slate-400 uppercase">Tegangan Rata-Rata</span>
                                            <div className="mt-1 text-sm font-bold text-slate-800">
                                                {fmtNum(selectedMonthModal.avg_voltage, 1)} V
                                            </div>
                                        </div>
                                        <div className="rounded-lg bg-white p-2 border border-slate-100 shadow-2xs">
                                            <span className="text-[10px] text-slate-400 uppercase">Arus Rata-Rata</span>
                                            <div className="mt-1 text-sm font-bold text-slate-800">
                                                {fmtNum(selectedMonthModal.avg_current, 2)} A
                                            </div>
                                        </div>
                                        <div className="rounded-lg bg-white p-2 border border-slate-100 shadow-2xs">
                                            <span className="text-[10px] text-slate-400 uppercase">Power Factor (PF)</span>
                                            <div className="mt-1 text-sm font-bold text-slate-800">
                                                {fmtNum(selectedMonthModal.avg_pf, 3)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={() => setSelectedMonthModal(null)}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                            >
                                Tutup
                            </button>

                            <Link
                                href={getMonthRowDataUrl(selectedMonthModal.month)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition"
                            >
                                <Table className="h-3.5 w-3.5" />
                                <span>Buka Data {selectedMonthModal.name} di Row Data</span>
                                <ArrowUpRight className="h-3 w-3" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

