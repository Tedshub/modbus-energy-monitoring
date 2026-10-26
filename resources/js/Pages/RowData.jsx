import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useState, useMemo } from 'react';
import {
    Table,
    Sliders,
    ArrowDownWideNarrow,
    ArrowUpNarrowWide,
    Search,
    RefreshCw,
    Copy,
    Check,
    X,
    Eye,
    ChevronLeft,
    ChevronRight,
    Snowflake,
    Factory,
    Layers,
    Info,
    Database,
} from 'lucide-react';

// Format helper
const fmt = (val, decimals = 3) => {
    if (val === null || val === undefined || val === '') return '—';
    const num = parseFloat(val);
    return isNaN(num) ? '—' : num.toFixed(decimals);
};

// Date formatter: menampilkan waktu aktual sesuai database/sensor tanpa tergeser timezone browser
const fmtDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
        // Hapus penanda 'T', milidetik, dan 'Z' (UTC Zulu) agar timestamp lokal database tidak ditambah/dikurang timezone
        const s = String(dateStr).replace('T', ' ').replace(/\..*$/, '').replace(/Z$/, '').trim();
        const parts = s.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
        if (parts) {
            const [, y, m, d, hh, mm, ss] = parts;
            return `${d}/${m}/${y}, ${hh}.${mm}.${ss}`;
        }
        return s;
    } catch {
        return dateStr;
    }
};

export default function RowData({ acData, lvmdpData, counts, filters }) {
    const [activePanel, setActivePanel] = useState(filters?.panel || 'ac');
    const [perPage, setPerPage] = useState(filters?.per_page || 25);
    const [sort, setSort] = useState(filters?.sort || 'desc');
    const [search, setSearch] = useState(filters?.search || '');
    const [selectedRawJson, setSelectedRawJson] = useState(null);
    const [copied, setCopied] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Filter/pagination reload handler
    const applyFilters = (newParams) => {
        setIsRefreshing(true);
        const params = {
            panel: activePanel,
            per_page: perPage,
            sort: sort,
            search: search,
            ...newParams,
        };

        router.get(route('row-data'), params, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsRefreshing(false),
        });
    };

    // Toggle sort between Terbaru (desc) and Terlama (asc)
    const handleToggleSort = () => {
        const nextSort = sort === 'desc' ? 'asc' : 'desc';
        setSort(nextSort);
        applyFilters({ sort: nextSort });
    };

    // Change rows per page
    const handlePerPageChange = (val) => {
        setPerPage(val);
        applyFilters({ per_page: val, ac_page: 1, lvmdp_page: 1 });
    };

    // Search submit
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ search, ac_page: 1, lvmdp_page: 1 });
    };

    // Switch Panel via Slider
    const handlePanelChange = (panelKey) => {
        setActivePanel(panelKey);
        applyFilters({ panel: panelKey });
    };

    // Copy JSON to clipboard
    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Render Table for a specific panel
    const renderTable = (panelKey, paginator, meta) => {
        const rows = paginator?.data || [];
        const isAC = panelKey === 'ac';

        return (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all">
                {/* Table Header Top Bar */}
                <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b px-6 py-4 ${
                    isAC ? 'bg-sky-50/50 border-sky-100' : 'bg-indigo-50/50 border-indigo-100'
                }`}>
                    <div className="flex items-center gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            isAC ? 'bg-sky-600 text-white' : 'bg-indigo-600 text-white'
                        } shadow-xs`}>
                            {isAC ? <Snowflake className="h-5 w-5" /> : <Factory className="h-5 w-5" />}
                        </span>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                                    {meta.title}
                                </h3>
                                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                                    isAC ? 'bg-sky-100 text-sky-800 border-sky-200' : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                }`}>
                                    Slave ID: {meta.slaveId} &bull; {meta.port}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Menampilkan baris {paginator?.from || 0} – {paginator?.to || 0} dari total{' '}
                                <strong className="text-slate-700">{paginator?.total || 0}</strong> baris data mentah
                            </p>
                        </div>
                    </div>
                </div>

                {/* Table Data View */}
                <div className="overflow-x-auto relative">
                    <table className="w-full border-collapse text-left text-xs whitespace-nowrap">
                        <thead>
                            {/* Super Header / Column Groups */}
                            <tr className="bg-slate-100/90 text-[10px] font-extrabold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                                <th colSpan={5} className="px-4 py-2 text-center border-r border-slate-200 bg-slate-100">
                                    Identitas & Waktu
                                </th>
                                <th colSpan={3} className="px-4 py-2 text-center border-r border-slate-200 bg-sky-100/70 text-sky-900">
                                    Tegangan / Voltage (V)
                                </th>
                                <th colSpan={3} className="px-4 py-2 text-center border-r border-slate-200 bg-amber-100/70 text-amber-900">
                                    Arus / Current (A)
                                </th>
                                <th colSpan={4} className="px-4 py-2 text-center border-r border-slate-200 bg-emerald-100/70 text-emerald-900">
                                    Daya Aktif / Active Power (kW)
                                </th>
                                <th colSpan={4} className="px-4 py-2 text-center border-r border-slate-200 bg-blue-100/70 text-blue-900">
                                    Daya Semu / Apparent (kVA)
                                </th>
                                <th colSpan={4} className="px-4 py-2 text-center border-r border-slate-200 bg-violet-100/70 text-violet-900">
                                    Daya Reaktif / Reactive (kVAR)
                                </th>
                                <th colSpan={4} className="px-4 py-2 text-center border-r border-slate-200 bg-teal-100/70 text-teal-900">
                                    Power Factor (Cos φ)
                                </th>
                                <th colSpan={1} className="px-4 py-2 text-center border-r border-slate-200 bg-rose-100/70 text-rose-900">
                                    Frekuensi
                                </th>
                                <th colSpan={3} className="px-4 py-2 text-center bg-slate-100">
                                    Metadata & Log
                                </th>
                            </tr>

                            {/* Specific Column Names */}
                            <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 border-b border-slate-200">
                                {/* Identitas & Waktu */}
                                <th className="sticky left-0 z-20 bg-slate-50 px-3.5 py-3 border-r border-slate-200">
                                    #ID
                                </th>
                                <th className="px-3.5 py-3 border-r border-slate-200">
                                    Waktu Catat (recorded_at)
                                </th>
                                <th className="px-3 py-3 border-r border-slate-200">
                                    Perangkat (device_name)
                                </th>
                                <th className="px-2.5 py-3 text-center border-r border-slate-200">
                                    Slave
                                </th>
                                <th className="px-2.5 py-3 text-center border-r border-slate-200">
                                    Port
                                </th>

                                {/* Tegangan */}
                                <th className="px-3 py-3 text-right bg-sky-50/40 text-sky-950 border-r border-slate-100">V_R</th>
                                <th className="px-3 py-3 text-right bg-sky-50/40 text-sky-950 border-r border-slate-100">V_S</th>
                                <th className="px-3 py-3 text-right bg-sky-50/40 text-sky-950 border-r border-slate-200">V_T</th>

                                {/* Arus */}
                                <th className="px-3 py-3 text-right bg-amber-50/40 text-amber-950 border-r border-slate-100">A_R</th>
                                <th className="px-3 py-3 text-right bg-amber-50/40 text-amber-950 border-r border-slate-100">A_S</th>
                                <th className="px-3 py-3 text-right bg-amber-50/40 text-amber-950 border-r border-slate-200">A_T</th>

                                {/* kW */}
                                <th className="px-3 py-3 text-right bg-emerald-50/40 text-emerald-950 border-r border-slate-100">kW_R</th>
                                <th className="px-3 py-3 text-right bg-emerald-50/40 text-emerald-950 border-r border-slate-100">kW_S</th>
                                <th className="px-3 py-3 text-right bg-emerald-50/40 text-emerald-950 border-r border-slate-100">kW_T</th>
                                <th className="px-3.5 py-3 text-right font-extrabold bg-emerald-100/60 text-emerald-950 border-r border-slate-200">kW Total</th>

                                {/* kVA */}
                                <th className="px-3 py-3 text-right bg-blue-50/40 text-blue-950 border-r border-slate-100">kVA_R</th>
                                <th className="px-3 py-3 text-right bg-blue-50/40 text-blue-950 border-r border-slate-100">kVA_S</th>
                                <th className="px-3 py-3 text-right bg-blue-50/40 text-blue-950 border-r border-slate-100">kVA_T</th>
                                <th className="px-3.5 py-3 text-right font-extrabold bg-blue-100/60 text-blue-950 border-r border-slate-200">kVA Total</th>

                                {/* kVAR */}
                                <th className="px-3 py-3 text-right bg-violet-50/40 text-violet-950 border-r border-slate-100">kVAR_R</th>
                                <th className="px-3 py-3 text-right bg-violet-50/40 text-violet-950 border-r border-slate-100">kVAR_S</th>
                                <th className="px-3 py-3 text-right bg-violet-50/40 text-violet-950 border-r border-slate-100">kVAR_T</th>
                                <th className="px-3.5 py-3 text-right font-extrabold bg-violet-100/60 text-violet-950 border-r border-slate-200">kVAR Total</th>

                                {/* PF */}
                                <th className="px-3 py-3 text-right bg-teal-50/40 text-teal-950 border-r border-slate-100">PF_R</th>
                                <th className="px-3 py-3 text-right bg-teal-50/40 text-teal-950 border-r border-slate-100">PF_S</th>
                                <th className="px-3 py-3 text-right bg-teal-50/40 text-teal-950 border-r border-slate-100">PF_T</th>
                                <th className="px-3.5 py-3 text-right font-extrabold bg-teal-100/60 text-teal-950 border-r border-slate-200">PF Total</th>

                                {/* Freq */}
                                <th className="px-3 py-3 text-right bg-rose-50/40 text-rose-950 border-r border-slate-200">Freq (Hz)</th>

                                {/* Metadata */}
                                <th className="px-3 py-3 text-center border-r border-slate-100">Raw Data (JSON)</th>
                                <th className="px-3.5 py-3 border-r border-slate-100">Created At</th>
                                <th className="px-3.5 py-3">Updated At</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={30} className="px-6 py-12 text-center text-slate-400">
                                        <Database className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                                        <p className="text-sm font-semibold text-slate-600">Tidak ada baris data ditemukan.</p>
                                        <p className="text-xs text-slate-400 mt-1">Coba sesuaikan pencarian atau filter Anda.</p>
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                                        {/* #ID */}
                                        <td className="sticky left-0 z-10 bg-white font-bold text-slate-900 px-3.5 py-2.5 border-r border-slate-200 shadow-2xs">
                                            #{row.id}
                                        </td>

                                        {/* Waktu Catat */}
                                        <td className="px-3.5 py-2.5 text-slate-800 border-r border-slate-100 font-semibold">
                                            {fmtDate(row.recorded_at)}
                                        </td>

                                        {/* Device Name */}
                                        <td className="px-3 py-2.5 text-slate-600 border-r border-slate-100">
                                            {row.device_name || '—'}
                                        </td>

                                        {/* Slave ID */}
                                        <td className="px-2.5 py-2.5 text-center text-slate-700 font-bold border-r border-slate-100">
                                            <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                                                {row.slave_id ?? '—'}
                                            </span>
                                        </td>

                                        {/* Port */}
                                        <td className="px-2.5 py-2.5 text-center text-slate-600 border-r border-slate-200">
                                            {row.port || '—'}
                                        </td>

                                        {/* Tegangan */}
                                        <td className="px-3 py-2.5 text-right font-mono text-sky-800 border-r border-slate-100">{fmt(row.v_r, 1)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-sky-800 border-r border-slate-100">{fmt(row.v_s, 1)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-sky-800 border-r border-slate-200">{fmt(row.v_t, 1)}</td>

                                        {/* Arus */}
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-100">{fmt(row.a_r, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-100">{fmt(row.a_s, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-200">{fmt(row.a_t, 2)}</td>

                                        {/* kW */}
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_r, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_s, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_t, 3)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-emerald-900 bg-emerald-50/30 border-r border-slate-200">
                                            {fmt(row.kw_total, 3)}
                                        </td>

                                        {/* kVA */}
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_r, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_s, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_t, 3)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-blue-900 bg-blue-50/30 border-r border-slate-200">
                                            {fmt(row.kva_total, 3)}
                                        </td>

                                        {/* kVAR */}
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmt(row.kvar_r, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmt(row.kvar_s, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmt(row.kvar_t, 3)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-violet-900 bg-violet-50/30 border-r border-slate-200">
                                            {fmt(row.kvar_total, 3)}
                                        </td>

                                        {/* PF */}
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_r, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_s, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_t, 3)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-teal-900 bg-teal-50/30 border-r border-slate-200">
                                            {fmt(row.pf_total, 3)}
                                        </td>

                                        {/* Freq */}
                                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-rose-800 border-r border-slate-200">
                                            {fmt(row.freq, 2)}
                                        </td>

                                        {/* Raw Data JSON */}
                                        <td className="px-3 py-2.5 text-center border-r border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedRawJson(row)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 transition"
                                            >
                                                <Eye className="h-3 w-3" />
                                                <span>Lihat JSON</span>
                                            </button>
                                        </td>

                                        {/* Created At & Updated At */}
                                        <td className="px-3.5 py-2.5 text-[11px] text-slate-500 border-r border-slate-100">
                                            {fmtDate(row.created_at)}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-[11px] text-slate-400">
                                            {fmtDate(row.updated_at)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {paginator && paginator.last_page > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200 px-6 py-3.5 bg-slate-50/70">
                        <div className="text-xs text-slate-500">
                            Halaman <strong>{paginator.current_page}</strong> dari <strong>{paginator.last_page}</strong> ({paginator.total} total baris)
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-1">
                            {paginator.links?.map((link, idx) => {
                                const isPrev = link.label.includes('Previous') || link.label.includes('&laquo;');
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;');
                                const label = isPrev ? 'Sebelumnya' : isNext ? 'Selanjutnya' : link.label;

                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        disabled={!link.url}
                                        onClick={() => {
                                            if (link.url) {
                                                setIsRefreshing(true);
                                                router.get(link.url, {}, {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                    onFinish: () => setIsRefreshing(false),
                                                });
                                            }
                                        }}
                                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                                            link.active
                                                ? 'bg-slate-900 text-white shadow-xs'
                                                : link.url
                                                ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                                                : 'text-slate-300 cursor-not-allowed'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <AuthenticatedLayout
            stickyHeader
            header={
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-600">
                            <span>SICEKEL Telemetry Dual Meter</span>
                            <span>&bull;</span>
                            <span className="text-slate-400">Modbus RTU / RS-485</span>
                        </div>
                        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                            Row Data Pembacaan Power Meter
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Tabel inspeksi seluruh kolom data telemetri mentah (raw data) untuk Panel Distribusi AC & Panel LVMDP
                        </p>
                    </div>

                    {/* Quick Stats Badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-xs">
                            <span className="text-slate-400">Total Basis Data: </span>
                            <strong className="text-slate-900 font-bold">{counts?.total || 0} baris</strong>
                        </div>
                        <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-sky-800 shadow-xs">
                            <span>AC: </span>
                            <strong className="font-bold">{counts?.ac || 0}</strong>
                        </div>
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-indigo-800 shadow-xs">
                            <span>LVMDP: </span>
                            <strong className="font-bold">{counts?.lvmdp || 0}</strong>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Row Data Power Meter — SICEKEL" />

            <div className="py-8 bg-slate-50/70 min-h-screen">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">

                    {/* CONTROL BAR: Slider Button, Limit Options, Sort, & Search */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 sm:p-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            {/* SLIDER BUTTON: Pemisah Tampilan Tabel AC vs LVMDP */}
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <Sliders className="h-3.5 w-3.5 text-slate-500" />
                                    <span>Panel:</span>
                                </span>

                                {/* Slider — scrollable on small screens */}
                                <div className="overflow-x-auto pb-0.5">
                                    <div className="relative inline-flex items-stretch rounded-2xl bg-slate-100 p-1.5 shadow-inner border border-slate-200/80 min-w-max">
                                        {/* Slider Highlight */}
                                        <div
                                            className={`absolute inset-y-1.5 transition-all duration-300 ease-out rounded-xl shadow-xs ${
                                                activePanel === 'ac'
                                                    ? 'left-1.5 w-[calc(33.33%-6px)] bg-sky-600'
                                                    : activePanel === 'lvmdp'
                                                    ? 'left-[calc(33.33%+1px)] w-[calc(33.33%-2px)] bg-indigo-600'
                                                    : 'left-[calc(66.66%+2px)] w-[calc(33.33%-8px)] bg-slate-900'
                                            }`}
                                        />

                                        {/* Tab 1: Panel AC */}
                                        <button
                                            type="button"
                                            onClick={() => handlePanelChange('ac')}
                                            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors duration-200 flex-1 min-w-[130px] sm:min-w-[155px] ${
                                                activePanel === 'ac' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <Snowflake className="h-3.5 w-3.5 shrink-0" />
                                            <span>Panel AC (COM3)</span>
                                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                                                activePanel === 'ac' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                            }`}>
                                                {counts?.ac || 0}
                                            </span>
                                        </button>

                                        {/* Tab 2: Panel LVMDP */}
                                        <button
                                            type="button"
                                            onClick={() => handlePanelChange('lvmdp')}
                                            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors duration-200 flex-1 min-w-[130px] sm:min-w-[155px] ${
                                                activePanel === 'lvmdp' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <Factory className="h-3.5 w-3.5 shrink-0" />
                                            <span>Panel LVMDP</span>
                                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                                                activePanel === 'lvmdp' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                            }`}>
                                                {counts?.lvmdp || 0}
                                            </span>
                                        </button>

                                        {/* Tab 3: Kedua Tabel */}
                                        <button
                                            type="button"
                                            onClick={() => handlePanelChange('both')}
                                            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors duration-200 flex-1 min-w-[110px] ${
                                                activePanel === 'both' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <Layers className="h-3.5 w-3.5 shrink-0" />
                                            <span>Keduanya</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* SORT BY DATA TERBARU TOGGLE */}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleToggleSort}
                                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition shadow-xs ${
                                        sort === 'desc'
                                            ? 'border-sky-300 bg-sky-50 text-sky-800'
                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                    title="Klik untuk mengubah urutan antara Terbaru (Terbaru ke Terlama) atau Terlama"
                                >
                                    {sort === 'desc' ? (
                                        <ArrowDownWideNarrow className="h-4 w-4 text-sky-600" />
                                    ) : (
                                        <ArrowUpNarrowWide className="h-4 w-4 text-slate-500" />
                                    )}
                                    <span>
                                        Urutan: <strong>{sort === 'desc' ? 'Data Terbaru' : 'Data Terlama'}</strong>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyFilters({})}
                                    disabled={isRefreshing}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
                                >
                                    <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-sky-600' : 'text-slate-500'}`} />
                                    <span className="hidden sm:inline">Segarkan</span>
                                </button>
                            </div>
                        </div>

                        {/* ROW COUNT SELECTOR (25, 50, 100, 500) & SEARCH */}
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                            {/* Pilihan Limit Data per Halaman */}
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                                <span className="text-slate-400 uppercase tracking-wider text-[11px]">Baris:</span>
                                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70">
                                    {[25, 50, 100, 500].map((num) => (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => handlePerPageChange(num)}
                                            className={`rounded-lg px-3 py-1 text-xs font-bold transition-all ${
                                                perPage === num
                                                    ? 'bg-slate-900 text-white shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                            }`}
                                        >
                                            {num}
                                        </button>
                                    ))}
                                </div>
                                <span className="text-slate-400 text-xs hidden sm:inline">per halaman</span>
                            </div>

                            {/* Search Form */}
                            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-xs">
                                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari ID, tanggal, port..."
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 transition"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            applyFilters({ search: '' });
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </form>
                        </div>
                    </div>

                    {/* TABEL SESUAI SLIDER BUTTON */}
                    {(activePanel === 'ac' || activePanel === 'both') && (
                        <div className="space-y-2">
                            {activePanel === 'both' && (
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
                                    <Snowflake className="h-4 w-4" />
                                    <span>Tabel 1: Panel Distribusi AC (COM3 &bull; Slave 1)</span>
                                </div>
                            )}
                            {renderTable('ac', acData, {
                                title: 'Panel Distribusi AC',
                                slaveId: 1,
                                port: 'COM3 (Beban AC)',
                            })}
                        </div>
                    )}

                    {(activePanel === 'lvmdp' || activePanel === 'both') && (
                        <div className="space-y-2">
                            {activePanel === 'both' && (
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 pt-4">
                                    <Factory className="h-4 w-4" />
                                    <span>Tabel 2: Panel LVMDP (COM8 &bull; Slave 2)</span>
                                </div>
                            )}
                            {renderTable('lvmdp', lvmdpData, {
                                title: 'Panel LVMDP',
                                slaveId: 2,
                                port: 'COM8 (Main Intake)',
                            })}
                        </div>
                    )}

                    {/* MODAL POPUP: INSPECT RAW DATA (JSON) */}
                    {selectedRawJson && (
                        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200 sm:items-center sm:p-4">
                            <div className="relative w-full max-w-2xl overflow-hidden rounded-t-2xl bg-white shadow-2xl border border-slate-200 sm:rounded-2xl">
                                {/* Modal Header */}
                                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            Inspeksi Raw Data JSON — Rekaman #{selectedRawJson.id}
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {selectedRawJson.device_name} &bull; Waktu: {fmtDate(selectedRawJson.recorded_at)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedRawJson(null)}
                                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                {/* Modal JSON Body */}
                                <div className="p-6">
                                    <div className="relative">
                                        <pre className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-400 shadow-inner">
                                            {JSON.stringify(selectedRawJson.raw_data || selectedRawJson, null, 2)}
                                        </pre>

                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(JSON.stringify(selectedRawJson.raw_data || selectedRawJson, null, 2))}
                                            className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition"
                                        >
                                            {copied ? (
                                                <>
                                                    <Check className="h-3 w-3 text-emerald-400" />
                                                    <span className="text-emerald-400">Tersalin!</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="h-3 w-3" />
                                                    <span>Salin JSON</span>
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                                        <span className="flex items-center gap-1">
                                            <Info className="h-3.5 w-3.5 text-slate-400" />
                                            <span>Payload Modbus RTU yang dikirimkan oleh telemetry bridge.</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedRawJson(null)}
                                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
