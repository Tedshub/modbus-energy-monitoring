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
    Download,
    FileSpreadsheet,
    FileText,
    Calendar,
} from 'lucide-react';

// Format helper
const fmt = (val, decimals = 3) => {
    if (val === null || val === undefined || val === '') return '—';
    const num = parseFloat(val);
    return isNaN(num) ? '—' : num.toFixed(decimals);
};

// Average PF from 3 phases (PF_R, PF_S, PF_T)
const calcAvgPf = (row) => {
    const phases = [row.pf_r, row.pf_s, row.pf_t]
        .map((v) => (v !== null && v !== undefined && v !== '' ? parseFloat(v) : NaN))
        .filter((v) => !isNaN(v));
    if (phases.length === 0) return row.pf_total;
    return phases.reduce((sum, v) => sum + v, 0) / phases.length;
};

// Format helper for kVAR (2-digit zero-padded integer + 2 decimals, e.g. 06.27)
const fmtKvar = (val) => {
    if (val === null || val === undefined || val === '') return '—';
    const num = parseFloat(val);
    if (isNaN(num)) return '—';
    const sign = num < 0 ? '-' : '';
    return `${sign}${Math.abs(num).toFixed(2).padStart(5, '0')}`;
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

export default function RowData({ acData, lvmdpData, bothData, counts, filters, panelMeta = {} }) {
    const lvmdpPort = panelMeta?.lvmdp?.port || lvmdpData?.data?.[0]?.port || '—';
    const lvmdpSlave = panelMeta?.lvmdp?.slave_id ?? lvmdpData?.data?.[0]?.slave_id ?? 1;
    const acPort = panelMeta?.ac?.port || acData?.data?.[0]?.port || '—';
    const acSlave = panelMeta?.ac?.slave_id ?? acData?.data?.[0]?.slave_id ?? 1;

    const [activePanel, setActivePanel] = useState(filters?.panel || 'both');
    const [perPage, setPerPage] = useState(filters?.per_page || 25);
    const [sort, setSort] = useState(filters?.sort || 'desc');
    const [search, setSearch] = useState(filters?.search || '');
    const [selectedRawJson, setSelectedRawJson] = useState(null);
    const [copied, setCopied] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Export Modal States
    const getTodayYmd = () => {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    };

    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
    const [exportPanel, setExportPanel] = useState(filters?.panel || 'both');
    const [exportFormat, setExportFormat] = useState('excel'); // 'excel' or 'pdf'
    const [exportStartDate, setExportStartDate] = useState(getTodayYmd());
    const [exportEndDate, setExportEndDate] = useState(getTodayYmd());
    const [activeDatePreset, setActiveDatePreset] = useState('today');
    const [isExporting, setIsExporting] = useState(false);

    // Quick Date Presets for Export
    const applyDatePreset = (preset) => {
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const toYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

        setActiveDatePreset(preset);

        if (preset === 'today') {
            const todayStr = toYMD(now);
            setExportStartDate(todayStr);
            setExportEndDate(todayStr);
        } else if (preset === '7days') {
            const past = new Date();
            past.setDate(past.getDate() - 7);
            setExportStartDate(toYMD(past));
            setExportEndDate(toYMD(now));
        } else if (preset === '30days') {
            const past = new Date();
            past.setDate(past.getDate() - 30);
            setExportStartDate(toYMD(past));
            setExportEndDate(toYMD(now));
        } else if (preset === 'thisMonth') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            setExportStartDate(toYMD(startOfMonth));
            setExportEndDate(toYMD(now));
        }
    };

    // Dynamic filename based on panel, date range, and format
    const previewFilename = useMemo(() => {
        const panelLabel = exportPanel === 'ac' ? 'Panel_B' : (exportPanel === 'lvmdp' ? 'Panel_A' : 'Kedua_Panel');
        const ext = exportFormat === 'excel' ? 'xlsx' : (exportFormat === 'csv' ? 'csv' : 'pdf');
        let rangeLabel = '';
        if (exportStartDate && exportEndDate) {
            rangeLabel = exportStartDate === exportEndDate ? exportStartDate : `${exportStartDate}_sd_${exportEndDate}`;
        } else if (exportStartDate) {
            rangeLabel = `Mulai_${exportStartDate}`;
        } else if (exportEndDate) {
            rangeLabel = `Sampai_${exportEndDate}`;
        } else {
            rangeLabel = 'Periode_Laporan';
        }
        return `Laporan_Telemetri_${panelLabel}_${rangeLabel}.${ext}`;
    }, [exportPanel, exportStartDate, exportEndDate, exportFormat]);

    // Download Report Trigger Handler
    const handleDownloadReport = () => {
        if (!exportStartDate || !exportEndDate) {
            return;
        }

        setIsExporting(true);
        const query = new URLSearchParams({
            panel: exportPanel,
            format: exportFormat,
            start_date: exportStartDate,
            end_date: exportEndDate,
        });

        const exportUrl = `${route('row-data.export')}?${query.toString()}`;

        // Create invisible anchor to trigger direct file download
        const link = document.createElement('a');
        link.href = exportUrl;
        link.setAttribute('download', previewFilename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Tutup modal konfigurasi unduh dan buka modal himbauan proses
        setIsExportModalOpen(false);
        setIsExporting(false);
        setIsNoticeModalOpen(true);
    };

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
        applyFilters({ search, ac_page: 1, lvmdp_page: 1, both_page: 1 });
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
        const isBoth = panelKey === 'both';

        return (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all">
                {/* Table Header Top Bar */}
                <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b px-6 py-4 ${
                    isBoth
                        ? 'bg-slate-100/70 border-slate-200'
                        : isAC
                        ? 'bg-sky-50/50 border-sky-100'
                        : 'bg-indigo-50/50 border-indigo-100'
                }`}>
                    <div className="flex items-center gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            isBoth
                                ? 'bg-slate-800 text-white'
                                : isAC
                                ? 'bg-sky-600 text-white'
                                : 'bg-indigo-600 text-white'
                        } shadow-xs shrink-0`}>
                            {isBoth ? <Layers className="h-5 w-5" /> : isAC ? <Snowflake className="h-5 w-5" /> : <Factory className="h-5 w-5" />}
                        </span>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                                    {meta.title}
                                </h3>
                                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                                    isBoth
                                        ? 'bg-slate-200/80 text-slate-800 border-slate-300'
                                        : isAC
                                        ? 'bg-sky-100 text-sky-800 border-sky-200'
                                        : 'bg-indigo-100 text-indigo-800 border-indigo-200'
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
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-100">{fmt(row.a_r, 1)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-100">{fmt(row.a_s, 1)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-amber-800 border-r border-slate-200">{fmt(row.a_t, 1)}</td>

                                        {/* kW */}
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_r, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_s, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-emerald-800 border-r border-slate-100">{fmt(row.kw_t, 2)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-emerald-900 bg-emerald-50/30 border-r border-slate-200">
                                            {fmt(row.kw_total, 2)}
                                        </td>

                                        {/* kVA */}
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_r, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_s, 2)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-blue-800 border-r border-slate-100">{fmt(row.kva_t, 2)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-blue-900 bg-blue-50/30 border-r border-slate-200">
                                            {fmt(row.kva_total, 2)}
                                        </td>

                                        {/* kVAR */}
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmtKvar(row.kvar_r)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmtKvar(row.kvar_s)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-violet-800 border-r border-slate-100">{fmtKvar(row.kvar_t)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-violet-900 bg-violet-50/30 border-r border-slate-200">
                                            {fmtKvar(row.kvar_total)}
                                        </td>

                                        {/* PF */}
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_r, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_s, 3)}</td>
                                        <td className="px-3 py-2.5 text-right font-mono text-teal-800 border-r border-slate-100">{fmt(row.pf_t, 3)}</td>
                                        <td className="px-3.5 py-2.5 text-right font-mono font-bold text-teal-900 bg-teal-50/30 border-r border-slate-200">
                                            {fmt(calcAvgPf(row), 2)}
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
                        <h2 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-slate-900">
                            Row Data Pembacaan Power Meter
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Tabel inspeksi seluruh kolom data telemetri mentah (raw data) untuk Panel B & Panel A
                        </p>
                    </div>

                    {/* Quick Stats Badges — responsive grid on mobile, flex on desktop */}
                    <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 text-xs">
                        <div className="rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3.5 py-2 text-center sm:text-left shadow-xs">
                            <span className="block sm:inline text-slate-400 text-[10px] sm:text-xs">Basis Data: </span>
                            <strong className="text-slate-900 font-bold block sm:inline text-xs sm:text-sm">{counts?.total || 0}</strong>
                            <span className="text-slate-400 text-[10px] sm:hidden"> baris</span>
                        </div>
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 sm:px-3.5 py-2 text-indigo-800 text-center sm:text-left shadow-xs">
                            <span className="block sm:inline text-[10px] sm:text-xs">Panel A: </span>
                            <strong className="font-bold block sm:inline text-xs sm:text-sm">{counts?.lvmdp || 0}</strong>
                        </div>
                        <div className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 sm:px-3.5 py-2 text-sky-800 text-center sm:text-left shadow-xs">
                            <span className="block sm:inline text-[10px] sm:text-xs">Panel B: </span>
                            <strong className="font-bold block sm:inline text-xs sm:text-sm">{counts?.ac || 0}</strong>
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Row Data Power Meter — SICEKEL" />

            <div className="py-5 sm:py-8 bg-slate-50/70 min-h-screen">
                <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">

                    {/* CONTROL BAR: Slider Button, Limit Options, Sort, & Search */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs space-y-4">
                        <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
                            {/* PANEL FILTER BUTTONS: Pemisah Tampilan Tabel Panel A, Panel B, atau Gabungan */}
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center w-full xl:w-auto">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 shrink-0">
                                    <Sliders className="h-3.5 w-3.5 text-slate-500" />
                                    <span>Panel:</span>
                                </span>

                                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                                    {/* Button 1: Panel A */}
                                    <button
                                        type="button"
                                        onClick={() => handlePanelChange('lvmdp')}
                                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all shadow-xs ${
                                            activePanel === 'lvmdp'
                                                ? 'border-indigo-600 bg-indigo-600 text-white shadow-indigo-600/20'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                                        }`}
                                    >
                                        <Factory className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">Panel A ({lvmdpPort})</span>
                                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                                            activePanel === 'lvmdp' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                        }`}>
                                            {counts?.lvmdp || 0}
                                        </span>
                                    </button>

                                    {/* Button 2: Panel B */}
                                    <button
                                        type="button"
                                        onClick={() => handlePanelChange('ac')}
                                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all shadow-xs ${
                                            activePanel === 'ac'
                                                ? 'border-sky-600 bg-sky-600 text-white shadow-sky-600/20'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/60 hover:text-sky-700'
                                        }`}
                                    >
                                        <Snowflake className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">Panel B ({acPort})</span>
                                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                                            activePanel === 'ac' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                        }`}>
                                            {counts?.ac || 0}
                                        </span>
                                    </button>

                                    {/* Button 3: Keduanya (Gabungan) */}
                                    <button
                                        type="button"
                                        onClick={() => handlePanelChange('both')}
                                        className={`col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all shadow-xs ${
                                            activePanel === 'both'
                                                ? 'border-slate-900 bg-slate-900 text-white shadow-slate-900/20'
                                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                                        }`}
                                    >
                                        <Layers className="h-3.5 w-3.5 shrink-0" />
                                        <span>Keduanya</span>
                                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shrink-0 ${
                                            activePanel === 'both' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                        }`}>
                                            {counts?.total || 0}
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {/* RIGHT ACTION CONTROLS: Sort, Refresh, & Download Report */}
                            <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
                                <button
                                    type="button"
                                    onClick={handleToggleSort}
                                    className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition shadow-xs flex-1 sm:flex-initial ${
                                        sort === 'desc'
                                            ? 'border-sky-300 bg-sky-50 text-sky-800'
                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                    title="Klik untuk mengubah urutan antara Terbaru atau Terlama"
                                >
                                    {sort === 'desc' ? (
                                        <ArrowDownWideNarrow className="h-4 w-4 text-sky-600 shrink-0" />
                                    ) : (
                                        <ArrowUpNarrowWide className="h-4 w-4 text-slate-500 shrink-0" />
                                    )}
                                    <span>{sort === 'desc' ? 'Terbaru' : 'Terlama'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyFilters({})}
                                    disabled={isRefreshing}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
                                    title="Segarkan data tabel"
                                >
                                    <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-sky-600' : 'text-slate-500'}`} />
                                    <span className="hidden sm:inline">Segarkan</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setIsExportModalOpen(true)}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition flex-1 sm:flex-initial"
                                    title="Download laporan telemetri dalam format Excel (.xlsx) atau PDF (.pdf)"
                                >
                                    <Download className="h-4 w-4 text-emerald-100 shrink-0" />
                                    <span>Download Laporan</span>
                                </button>
                            </div>
                        </div>

                        {/* ROW COUNT SELECTOR (25, 50, 100, 500) & SEARCH */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-100 pt-3.5">
                            {/* Pilihan Limit Data per Halaman */}
                            <div className="flex items-center justify-between sm:justify-start gap-2 text-xs font-semibold">
                                <span className="text-slate-400 uppercase tracking-wider text-[11px] shrink-0">Baris:</span>
                                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/70">
                                    {[25, 50, 100, 500].map((num) => (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => handlePerPageChange(num)}
                                            className={`rounded-lg px-2.5 sm:px-3 py-1 text-xs font-bold transition-all ${
                                                perPage === num
                                                    ? 'bg-slate-900 text-white shadow-xs'
                                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                            }`}
                                        >
                                            {num}
                                        </button>
                                    ))}
                                </div>
                                <span className="text-slate-400 text-xs hidden md:inline">per halaman</span>
                            </div>

                            {/* Search Form */}
                            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-xs">
                                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari ID, tanggal, port..."
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-8 py-2 sm:py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 transition"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            applyFilters({ search: '' });
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </form>
                        </div>
                    </div>

                    {/* TABEL SESUAI PILIHAN PANEL */}
                    {activePanel === 'lvmdp' && (
                        <div className="space-y-2">
                            {renderTable('lvmdp', lvmdpData, {
                                title: 'Panel A',
                                slaveId: lvmdpSlave,
                                port: lvmdpPort,
                            })}
                        </div>
                    )}

                    {activePanel === 'ac' && (
                        <div className="space-y-2">
                            {renderTable('ac', acData, {
                                title: 'Panel B',
                                slaveId: acSlave,
                                port: acPort,
                            })}
                        </div>
                    )}

                    {activePanel === 'both' && (
                        <div className="space-y-2">
                            {renderTable('both', bothData, {
                                title: 'Panel A & Panel B (Gabungan)',
                                slaveId: `${lvmdpSlave} / ${acSlave}`,
                                port: `${lvmdpPort} & ${acPort}`,
                            })}
                        </div>
                    )}

                    {/* MODAL POPUP: INSPECT RAW DATA (JSON) */}
                    {selectedRawJson && (
                        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
                            <div className="relative w-full max-w-2xl max-h-[92vh] sm:max-h-[85vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
                                {/* Mobile drag handle bar */}
                                <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 shrink-0" />

                                {/* Modal Header */}
                                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6 sm:py-4 shrink-0">
                                    <div>
                                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                            Inspeksi Raw Data JSON — #{selectedRawJson.id}
                                        </h3>
                                        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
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
                                <div className="p-4 sm:p-6 overflow-y-auto flex-1">
                                    <div className="relative">
                                        <pre className="max-h-72 sm:max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-400 shadow-inner">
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

                                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-400">
                                        <span className="flex items-center gap-1">
                                            <Info className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <span>Payload Modbus RTU yang dikirimkan oleh telemetry bridge.</span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedRawJson(null)}
                                            className="w-full sm:w-auto rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition text-center"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* MODAL POPUP: DOWNLOAD LAPORAN BERDASARKAN RENTANG WAKTU */}
                    {isExportModalOpen && (
                        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
                            <div className="relative w-full max-w-lg md:max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
                                {/* Mobile drag handle bar */}
                                <div className="sm:hidden mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 shrink-0" />

                                {/* Modal Header */}
                                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-6 sm:py-4 shrink-0">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs shrink-0">
                                            <Download className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                                                Download Laporan Telemetri
                                            </h3>
                                            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                                                Pilih tabel panel, rentang tanggal, dan format berkas laporan
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setIsExportModalOpen(false)}
                                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                {/* Modal Body — scrollable on all screen sizes */}
                                <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto overscroll-contain flex-1">
                                    {/* 1. PILIHAN TABEL / PANEL */}
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                                            <Sliders className="h-3.5 w-3.5 text-slate-500" />
                                            <span>1. Pilihan Tabel / Panel Telemetri</span>
                                        </label>
                                        <div className="grid grid-cols-3 gap-2 w-full">
                                            <button
                                                type="button"
                                                onClick={() => setExportPanel('lvmdp')}
                                                className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border px-2 sm:px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold transition-all ${
                                                    exportPanel === 'lvmdp'
                                                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                                                }`}
                                            >
                                                <Factory className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">Panel A</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setExportPanel('ac')}
                                                className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border px-2 sm:px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold transition-all ${
                                                    exportPanel === 'ac'
                                                        ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/60 hover:text-sky-700'
                                                }`}
                                            >
                                                <Snowflake className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">Panel B</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setExportPanel('both')}
                                                className={`flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl border px-2 sm:px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-bold transition-all ${
                                                    exportPanel === 'both'
                                                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                                                }`}
                                            >
                                                <Layers className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">Keduanya</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* 2. PILIHAN RENTANG TANGGAL */}
                                    <div>
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-2">
                                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                                                <span>2. Rentang Tanggal</span>
                                            </label>
                                            <span className="text-[10px] sm:text-[11px] text-slate-400">
                                                (Pilih rentang tanggal laporan)
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                                            <div>
                                                <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                    Dari Tanggal (Mulai):
                                                </span>
                                                <div className="relative">
                                                    <input
                                                        type="date"
                                                        value={exportStartDate}
                                                        onChange={(e) => {
                                                            setExportStartDate(e.target.value);
                                                            setActiveDatePreset('');
                                                        }}
                                                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 transition"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                    Sampai Tanggal (Selesai):
                                                </span>
                                                <div className="relative">
                                                    <input
                                                        type="date"
                                                        value={exportEndDate}
                                                        onChange={(e) => {
                                                            setExportEndDate(e.target.value);
                                                            setActiveDatePreset('');
                                                        }}
                                                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 transition"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Quick preset buttons */}
                                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                                                Preset:
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => applyDatePreset('today')}
                                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                                                    activeDatePreset === 'today'
                                                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                Hari Ini
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => applyDatePreset('7days')}
                                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                                                    activeDatePreset === '7days'
                                                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                7 Hari
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => applyDatePreset('30days')}
                                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                                                    activeDatePreset === '30days'
                                                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                30 Hari
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => applyDatePreset('thisMonth')}
                                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                                                    activeDatePreset === 'thisMonth'
                                                        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                Bulan Ini
                                            </button>
                                        </div>
                                    </div>

                                    {/* 3. FORMAT FILE LAPORAN (EXCEL | CSV | PDF) */}
                                    <div>
                                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                                            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" />
                                            <span>3. Format Berkas Laporan</span>
                                        </label>
                                        <div className="grid grid-cols-3 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setExportFormat('excel')}
                                                className={`flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 text-xs font-bold border transition ${
                                                    exportFormat === 'excel'
                                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <FileSpreadsheet className="h-4 w-4 shrink-0" />
                                                <span>Excel (.xlsx)</span>
                                                <span className={`text-[10px] font-normal ${exportFormat === 'excel' ? 'text-emerald-100' : 'text-slate-400'}`}>Semua Baris</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setExportFormat('csv')}
                                                className={`flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 text-xs font-bold border transition ${
                                                    exportFormat === 'csv'
                                                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <FileText className="h-4 w-4 shrink-0" />
                                                <span>CSV (.csv)</span>
                                                <span className={`text-[10px] font-normal ${exportFormat === 'csv' ? 'text-teal-100' : 'text-slate-400'}`}>Terkencang</span>
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => setExportFormat('pdf')}
                                                className={`flex flex-col items-center justify-center gap-1 rounded-xl p-2.5 text-xs font-bold border transition ${
                                                    exportFormat === 'pdf'
                                                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <FileText className="h-4 w-4 shrink-0" />
                                                <span>PDF (.pdf)</span>
                                                <span className={`text-[10px] font-normal ${exportFormat === 'pdf' ? 'text-rose-100' : 'text-slate-400'}`}>Ringkasan</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Info / Ringkasan Pilihan */}
                                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-3.5 flex items-start gap-2.5 sm:gap-3">
                                        <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                                        <div className="text-xs text-slate-600 space-y-1 w-full min-w-0">
                                            <p className="leading-relaxed">
                                                <strong>Ringkasan:</strong> Mengunduh data{' '}
                                                <span className="font-semibold text-slate-900">
                                                    {exportPanel === 'both' ? 'Kedua Panel' : (exportPanel === 'ac' ? 'Panel B' : 'Panel A')}
                                                </span>{' '}
                                                dalam format{' '}
                                                <span className={`font-bold ${
                                                    exportFormat === 'excel' ? 'text-emerald-700' : (exportFormat === 'csv' ? 'text-teal-700' : 'text-rose-700')
                                                }`}>
                                                    {exportFormat === 'excel' ? 'Excel (.xlsx) — Semua Baris Data' : (exportFormat === 'csv' ? 'CSV (.csv) — Sangat Cepat & Semua Baris' : 'PDF (.pdf) — Ringkasan Eksekutif & Sampel Data')}
                                                </span>.
                                            </p>
                                            <p className="text-[11px] text-slate-500">
                                                Rentang: {exportStartDate && exportEndDate ? (exportStartDate === exportEndDate ? exportStartDate : `${exportStartDate} s/d ${exportEndDate}`) : 'Rentang tanggal wajib ditentukan'}
                                            </p>
                                            <div className="pt-1 w-full">
                                                <span className="block w-full break-all text-[11px] font-mono text-slate-800 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                                                    <span className="text-slate-400 font-sans font-semibold mr-1">Berkas:</span>
                                                    <strong className="text-slate-900">{previewFilename}</strong>
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Modal Footer / Tombol Download — Responsive Stack on Mobile */}
                                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-6 sm:py-4 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setIsExportModalOpen(false)}
                                        disabled={isExporting}
                                        className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 transition disabled:opacity-50 text-center"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDownloadReport}
                                        disabled={isExporting || !exportStartDate || !exportEndDate}
                                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                                            exportFormat === 'excel'
                                                ? 'bg-emerald-600 hover:bg-emerald-700'
                                                : (exportFormat === 'csv' ? 'bg-teal-600 hover:bg-teal-700' : 'bg-rose-600 hover:bg-rose-700')
                                        }`}
                                    >
                                        {isExporting ? (
                                            <>
                                                <RefreshCw className="h-4 w-4 animate-spin text-white shrink-0" />
                                                <span>Menyiapkan Berkas...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Download className="h-4 w-4 shrink-0" />
                                                <span>Unduh Laporan ({exportFormat === 'excel' ? 'Excel' : (exportFormat === 'csv' ? 'CSV' : 'PDF')})</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Modal Himbauan Proses Pengunduhan */}
                    {isNoticeModalOpen && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                            {/* Backdrop */}
                            <div
                                className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
                                onClick={() => setIsNoticeModalOpen(false)}
                            />

                            {/* Modal Card */}
                            <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl text-center animate-in fade-in-50 zoom-in-95">
                                {/* Processing Spinner Icon */}
                                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 ring-8 ring-sky-50/60">
                                    <RefreshCw className="h-7 w-7 animate-spin" />
                                </div>

                                <h3 className="text-lg font-bold text-slate-900">
                                    Memproses Unduhan Laporan
                                </h3>

                                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 font-medium">
                                    Laporan anda kami proses, mohon jangan tutup tampilan ini sampai file berhasil di download
                                </p>

                                {previewFilename && (
                                    <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/80 text-xs font-mono text-slate-700 truncate">
                                        <span className="text-slate-400 font-sans mr-1">Berkas:</span>
                                        <strong className="text-slate-900">{previewFilename}</strong>
                                    </div>
                                )}

                                <div className="mt-6 border-t border-slate-100 pt-5">
                                    <p className="text-xs text-slate-500 mb-3.5">
                                        Sudah menerima file? Silahkan klik
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setIsNoticeModalOpen(false)}
                                        className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-slate-800 transition active:scale-95"
                                    >
                                        Tutup
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </AuthenticatedLayout>
    );
}
