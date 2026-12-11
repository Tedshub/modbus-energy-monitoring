import ApplicationLogo from '@/Components/ApplicationLogo';
import { Head, Link } from '@inertiajs/react';
import { useState, useEffect, useCallback } from 'react';

// ─── Helper: format number or show fallback ─────────────────────────────────
const fmt = (val, decimals = 3) =>
    val !== null && val !== undefined && val !== ''
        ? parseFloat(val).toFixed(decimals)
        : '—';

// ─── Static meter meta (labels, filenames) ───────────────────────────────────
const METER_META = {
    1: { name: 'Panel A', deviceName: 'Panel A', excel: 'panel_a_data.xlsx', key: 'panel_a' },
    2: { name: 'Panel B', deviceName: 'Panel B', excel: 'panel_b_data.xlsx', key: 'panel_b' },
};

export default function Welcome({ auth, latestPanelPorts = {} }) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [selectedMeter, setSelectedMeter] = useState(1);
    const [panelPorts, setPanelPorts] = useState({
        panel_a: latestPanelPorts?.panel_a?.port || '—',
        panel_b: latestPanelPorts?.panel_b?.port || '—',
    });

    // ── Live telemetry state ──────────────────────────────────────────────────
    const [liveData, setLiveData]     = useState(null);   // raw API response
    const [isLoading, setIsLoading]   = useState(false);
    const [fetchError, setFetchError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);

    const meta = METER_META[selectedMeter];

    // ── Fetch latest reading for the selected panel ───────────────────────────
    const fetchLatest = useCallback(async () => {
        setIsLoading(true);
        setFetchError(null);
        try {
            const url = `/api/power-meter-readings/latest?device_name=${encodeURIComponent(meta.deviceName)}`;
            const res = await fetch(url, { headers: { Accept: 'application/json' } });
            if (res.status === 404) {
                setLiveData(null);
            } else if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            } else {
                const json = await res.json();
                setLiveData(json.data ?? null);
                if (json.data?.port) {
                    setPanelPorts((prev) => ({
                        ...prev,
                        [meta.key]: json.data.port,
                    }));
                }
                setLastUpdated(new Date());
            }
        } catch (err) {
            setFetchError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [meta.deviceName]);

    // ── On tab change: immediately fetch + reset old data ─────────────────────
    useEffect(() => {
        setLiveData(null);
        setFetchError(null);
        fetchLatest();
    }, [fetchLatest]);

    // ── Auto-refresh every 10 seconds ─────────────────────────────────────────
    useEffect(() => {
        const timer = setInterval(fetchLatest, 10_000);
        return () => clearInterval(timer);
    }, [fetchLatest]);

    // ── Derive display values (live or placeholder) ────────────────────────────
    const d = liveData ?? {};
    const currentMeter = {
        name:      meta.name,
        slave_id:  d.slave_id  ?? '—',
        port:      d.port      ?? panelPorts[meta.key] ?? '—',
        excel:     meta.excel,
        v_r:       fmt(d.v_r, 1),
        v_s:       fmt(d.v_s, 1),
        v_t:       fmt(d.v_t, 1),
        a_r:       fmt(d.a_r, 1),
        kw_total:  fmt(d.kw_total, 2),
        pf_total:  fmt(d.pf_total, 3),
        freq:      fmt(d.freq, 2),
        recorded_at: d.recorded_at ?? null,
    };

    return (
        <>
            <Head title="SICEKEL — Sistem Cerdas Kelistrikan & IoT Power Meter" />

            <div className="min-h-screen bg-slate-50 text-slate-800 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] antialiased selection:bg-sky-500 selection:text-white">
                {/* Navigation Header */}
                <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                        {/* Logo */}
                        <div className="flex items-center gap-6">
                            <Link href="/" className="transition hover:opacity-90">
                                <ApplicationLogo className="h-10 w-10" withText={true} />
                            </Link>
                        </div>

                        {/* Navigation Links & Auth Actions */}
                        <nav className="flex items-center gap-3">
                            {/* Desktop Nav Links */}
                            <div className="hidden lg:flex items-center gap-6 mr-3 text-xs font-semibold text-slate-600">
                                <a href="#telemetri" className="hover:text-slate-900 transition-colors">
                                    Telemetri
                                </a>
                                <a href="#fitur" className="hover:text-slate-900 transition-colors">
                                    Fitur Sistem
                                </a>
                                <a href="#arsitektur" className="hover:text-slate-900 transition-colors">
                                    Arsitektur IoT
                                </a>
                                <a href="#hardware" className="hover:text-slate-900 transition-colors">
                                    Hardware Meter
                                </a>
                            </div>

                            {/* Auth Button (always visible) */}
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition"
                                >
                                    <span>Buka Dashboard</span>
                                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                    </svg>
                                </Link>
                            ) : (
                                <Link
                                    href={route('login')}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition"
                                >
                                    <span>Masuk</span>
                                </Link>
                            )}

                            {/* Hamburger Button — Mobile Only */}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                aria-label="Toggle menu"
                                aria-expanded={mobileMenuOpen}
                            >
                                {mobileMenuOpen ? (
                                    /* X icon */
                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                ) : (
                                    /* Hamburger icon */
                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                )}
                            </button>
                        </nav>
                    </div>

                    {/* Mobile Dropdown Menu */}
                    {mobileMenuOpen && (
                        <div className="lg:hidden border-t border-slate-200/80 bg-white/95 backdrop-blur-md">
                            <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 flex flex-col gap-1">
                                <a
                                    href="#telemetri"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <svg className="h-4 w-4 text-sky-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                    Telemetri
                                </a>
                                <a
                                    href="#fitur"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <svg className="h-4 w-4 text-sky-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                                    </svg>
                                    Fitur Sistem
                                </a>
                                <a
                                    href="#arsitektur"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <svg className="h-4 w-4 text-sky-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                    </svg>
                                    Arsitektur IoT
                                </a>
                                <a
                                    href="#hardware"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                >
                                    <svg className="h-4 w-4 text-sky-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" />
                                    </svg>
                                    Hardware Meter
                                </a>
                            </div>
                        </div>
                    )}
                </header>

                <main>
                    {/* Hero Section */}
                    <section className="relative overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col items-center text-center">
                                {/* Top Tag */}
                                <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-800 mb-6 shadow-sm">
                                    <svg className="h-3.5 w-3.5 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                    </svg>
                                    <span>Platform IoT Monitoring Kelistrikan Cerdas &bull; FORT FCN300-3E4Y</span>
                                </div>

                                {/* Main Headline */}
                                <h1 className="max-w-4xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.15]">
                                    Akuisisi Data Daya 3-Phase Real-Time & Analisis Energi Presisi
                                </h1>

                                {/* Subtitle */}
                                <p className="mt-5 max-w-2xl text-base text-slate-600 sm:text-lg leading-relaxed">
                                    Integrasi mulus antara komunikasi industri <strong>Modbus RTU / RS485</strong>, mesin pencatat lokal berformat Excel, dan sinkronisasi otomatis ke cloud database untuk efisiensi kelistrikan tanpa henti.
                                </p>

                                {/* Action Buttons */}
                                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                                    {auth.user ? (
                                        <Link
                                            href={route('dashboard')}
                                            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 transition-all duration-200"
                                        >
                                            <span>Buka Dashboard Telemetri</span>
                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                            </svg>
                                        </Link>
                                    ) : (
                                        <>
                                            <Link
                                                href={route('login')}
                                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 transition-all duration-200"
                                            >
                                                <span>Masuk ke Sistem Operator</span>
                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                                </svg>
                                            </Link>
                                            {/* Fitur registrasi dinonaktifkan: Akun dibuat melalui seeder
                                            <Link
                                                href={route('register')}
                                                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 transition-all duration-200"
                                            >
                                                <span>Akses Sistem Sekarang</span>
                                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                                </svg>
                                            </Link>
                                            */}
                                        </>
                                    )}
                                </div>

                                {/* Spec Chips */}
                                <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 text-left max-w-4xl w-full">
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                            Protokol Serial
                                        </div>
                                        <div className="mt-1 font-bold text-slate-900 text-sm">
                                            Modbus RTU / RS485
                                        </div>
                                        <div className="text-[11px] text-slate-500">Baudrate 9600 bps</div>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                            Penyimpanan Ganda
                                        </div>
                                        <div className="mt-1 font-bold text-slate-900 text-sm">
                                            Excel (.xlsx) + Web DB
                                        </div>
                                        <div className="text-[11px] text-slate-500">Otomatis setiap 5 menit</div>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                            Hardware Target
                                        </div>
                                        <div className="mt-1 font-bold text-slate-900 text-sm">
                                            FORT FCN300-3E4Y
                                        </div>
                                        <div className="text-[11px] text-slate-500">Multi-Function 3-Phase</div>
                                    </div>
                                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                            RESTful API
                                        </div>
                                        <div className="mt-1 font-bold text-slate-900 text-sm">
                                            JSON HTTP/HTTPS
                                        </div>
                                        <div className="text-[11px] text-slate-500">Post Telemetry Endpoint</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Interactive Telemetry Preview Section */}
                    <section id="telemetri" className="py-12 bg-white border-y border-slate-200/80">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-wider text-sky-600">
                                        Telemetri Pengukuran Aktif (Dual Power Meter)
                                    </div>
                                    <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                        Snapshot Telemetri 2x Power Meter
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Data elektrikal 3-phase dibaca simultan melalui 2 converter USB-RS485 &amp; tersimpan ke 2 file Excel terpisah
                                    </p>
                                </div>

                                {/* Meter Switcher Tabs */}
                                <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMeter(1)}
                                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                                            selectedMeter === 1
                                                ? 'bg-white text-indigo-700 shadow-sm border border-slate-200/80'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <span className={`h-2 w-2 rounded-full ${selectedMeter === 1 ? 'bg-indigo-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                        <span>Panel A ({panelPorts.panel_a})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedMeter(2)}
                                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                                            selectedMeter === 2
                                                ? 'bg-white text-sky-700 shadow-sm border border-slate-200/80'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <span className={`h-2 w-2 rounded-full ${selectedMeter === 2 ? 'bg-sky-500 animate-pulse' : 'bg-slate-400'}`}></span>
                                        <span>Panel B ({panelPorts.panel_b})</span>
                                    </button>
                                </div>
                            </div>

                            {/* ── Status Bar: Loading / Error / Last-Updated ── */}
                            <div className="mb-3 flex items-center gap-3 text-xs">
                                {isLoading && (
                                    <span className="inline-flex items-center gap-1.5 text-sky-600 font-medium">
                                        <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                                        </svg>
                                        Memuat data...
                                    </span>
                                )}
                                {fetchError && !isLoading && (
                                    <span className="inline-flex items-center gap-1.5 text-rose-600 font-medium">
                                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                                        </svg>
                                        Gagal terhubung ke API — {fetchError}
                                    </span>
                                )}
                                {!isLoading && !fetchError && lastUpdated && (
                                    <span className="text-slate-500">
                                        ✓ Diperbarui: {lastUpdated.toLocaleTimeString('id-ID')}
                                        <span className="ml-2 text-slate-400">(auto-refresh 10s)</span>
                                    </span>
                                )}
                                {!isLoading && !fetchError && !liveData && (
                                    <span className="text-amber-600 font-medium">⚠ Belum ada data untuk {meta.name} — pastikan Python logger berjalan.</span>
                                )}
                            </div>

                            {/* Telemetry Dashboard Simulation Card */}
                            <div className="rounded-2xl border border-slate-200 bg-slate-900 text-white shadow-xl overflow-hidden">
                                {/* Card Header */}
                                <div className="flex flex-wrap items-center justify-between border-b border-slate-800 bg-slate-950/60 px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-3 w-3 gap-1.5">
                                            <span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
                                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
                                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
                                        </div>
                                        <span className="text-xs font-mono font-medium text-slate-300">
                                            {currentMeter.name} &bull; SLAVE_ID: {currentMeter.slave_id} &bull; PORT: {currentMeter.port}
                                        </span>
                                    </div>
                                    <div className="text-xs font-mono flex items-center gap-2">
                                        {liveData ? (
                                            <>
                                                <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                                                <span className="text-emerald-400">LIVE &bull; {currentMeter.recorded_at ? new Date(currentMeter.recorded_at).toLocaleString('id-ID') : ''}</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="inline-block h-2 w-2 rounded-full bg-slate-500"></span>
                                                <span className="text-slate-500">FILE: {currentMeter.excel}</span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Metrics Body */}
                                <div className="p-6 lg:p-8 space-y-6">
                                    {/* 3-Phase Voltage */}
                                    <div>
                                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
                                            <span>Tegangan 3-Phase (Voltage - V)</span>
                                            <span className="text-slate-500 font-mono text-[11px]">Normal: 220V &plusmn; 10%</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                <div className="text-xs text-slate-400 font-mono">Phase R (V_R)</div>
                                                <div className="mt-1 flex items-baseline gap-2">
                                                    <span className="text-2xl font-bold font-mono text-sky-400">{currentMeter.v_r}</span>
                                                    <span className="text-xs text-slate-400">Volt</span>
                                                </div>
                                                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="h-full bg-sky-400 rounded-full" style={{ width: '92%' }}></div>
                                                </div>
                                            </div>
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                <div className="text-xs text-slate-400 font-mono">Phase S (V_S)</div>
                                                <div className="mt-1 flex items-baseline gap-2">
                                                    <span className="text-2xl font-bold font-mono text-sky-400">{currentMeter.v_s}</span>
                                                    <span className="text-xs text-slate-400">Volt</span>
                                                </div>
                                                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="h-full bg-sky-400 rounded-full" style={{ width: '93%' }}></div>
                                                </div>
                                            </div>
                                            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                                <div className="text-xs text-slate-400 font-mono">Phase T (V_T)</div>
                                                <div className="mt-1 flex items-baseline gap-2">
                                                    <span className="text-2xl font-bold font-mono text-sky-400">{currentMeter.v_t}</span>
                                                    <span className="text-xs text-slate-400">Volt</span>
                                                </div>
                                                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                    <div className="h-full bg-sky-400 rounded-full" style={{ width: '91%' }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Current & Power Row */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                            <div className="text-xs text-slate-400 font-mono">Arus Phase R (A_R)</div>
                                            <div className="mt-1 flex items-baseline gap-1.5">
                                                <span className="text-xl font-bold font-mono text-emerald-400">{currentMeter.a_r}</span>
                                                <span className="text-xs text-slate-400">A</span>
                                            </div>
                                            <div className="mt-1 text-[11px] text-slate-500">{currentMeter.load}</div>
                                        </div>

                                        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                            <div className="text-xs text-slate-400 font-mono">Daya Aktif Total</div>
                                            <div className="mt-1 flex items-baseline gap-1.5">
                                                <span className="text-xl font-bold font-mono text-amber-400">{currentMeter.kw_total}</span>
                                                <span className="text-xs text-slate-400">kW</span>
                                            </div>
                                            <div className="mt-1 text-[11px] text-slate-500">kW_Total Terukur</div>
                                        </div>

                                        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                            <div className="text-xs text-slate-400 font-mono">Power Factor</div>
                                            <div className="mt-1 flex items-baseline gap-1.5">
                                                <span className="text-xl font-bold font-mono text-indigo-400">{currentMeter.pf_total}</span>
                                                <span className="text-xs text-slate-400">Cos &phi;</span>
                                            </div>
                                            <div className="mt-1 text-[11px] text-slate-500">Efisiensi Tinggi</div>
                                        </div>

                                        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                                            <div className="text-xs text-slate-400 font-mono">Frekuensi Grid</div>
                                            <div className="mt-1 flex items-baseline gap-1.5">
                                                <span className="text-xl font-bold font-mono text-teal-400">{currentMeter.freq}</span>
                                                <span className="text-xs text-slate-400">Hz</span>
                                            </div>
                                            <div className="mt-1 text-[11px] text-slate-500">Frekuensi Stabil</div>
                                        </div>
                                    </div>

                                    {/* Data Stream Pipeline Visual */}
                                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono">
                                        <div className="flex items-center gap-2 text-slate-300">
                                            <span className="h-2 w-2 rounded-full bg-sky-400"></span>
                                            <span>2x Power Meter FORT FCN300</span>
                                        </div>
                                        <span className="text-slate-600 hidden md:inline">&rarr;</span>
                                        <div className="flex items-center gap-2 text-slate-300">
                                            <span className="h-2 w-2 rounded-full bg-indigo-400"></span>
                                            <span>2x Modbus USB-to-RS485</span>
                                        </div>
                                        <span className="text-slate-600 hidden md:inline">&rarr;</span>
                                        <div className="flex items-center gap-2 text-slate-300">
                                            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
                                            <span>Python Multi-Engine</span>
                                        </div>
                                        <span className="text-slate-600 hidden md:inline">&rarr;</span>
                                        <div className="flex items-center gap-2 text-slate-300">
                                            <span className="h-2 w-2 rounded-full bg-amber-400"></span>
                                            <span>Dual Excel (.xlsx) + MySQL DB</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Grid */}
                    <section id="fitur" className="py-16 lg:py-24">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto">
                                <div className="text-xs font-bold uppercase tracking-wider text-sky-600">
                                    Keunggulan Platform
                                </div>
                                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                    Fitur Unggulan Sistem SICEKEL
                                </h2>
                                <p className="mt-3 text-slate-600 text-sm sm:text-base">
                                    Dirancang untuk keandalan industri, pemantauan panel kelistrikan otomatis, dan kemudahan audit data.
                                </p>
                            </div>

                            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {/* Feature 1 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 mb-4 border border-sky-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        Komunikasi Modbus RTU / RS485
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Mendukung auto-detect serial COM port, penyesuaian slave address, baud rate, dan toleransi retry otomatis untuk menjaga koneksi tetap andal.
                                    </p>
                                </div>

                                {/* Feature 2 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-4 border border-emerald-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        Arsitektur Dual-Storage
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Setiap siklus pembacaan otomatis disimpan ke file Excel (.xlsx) lokal dengan pemformatan rapi sekaligus dikirim ke database web app melalui HTTP POST.
                                    </p>
                                </div>

                                {/* Feature 3 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-4 border border-indigo-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        Metrik 3-Phase Komprehensif
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Merekam seluruh parameter kritis: Tegangan (V), Arus (A), Daya Aktif (kW), Daya Semu (kVA), Daya Reaktif (kVAR), Cos Phi, dan Frekuensi jaringan.
                                    </p>
                                </div>

                                {/* Feature 4 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-4 border border-amber-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2 1.5 3 3.5 3h9c2 0 3.5-1 3.5-3V7c0-2-1.5-3-3.5-3h-9C5.5 4 4 5 4 7z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 9h6m-6 4h6" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        REST API Terbuka
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Backend menyediakan endpoint JSON siap pakai untuk integrasi lanjutan ke SCADA, sistem dashboard, reporting PDF, dan notifikasi ambang batas.
                                    </p>
                                </div>

                                {/* Feature 5 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 mb-4 border border-teal-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        Non-Blocking Execution
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Jika koneksi internet atau server web app terputus sementara, proses pencatatan Modbus dan file Excel lokal tetap berjalan lancar tanpa mengalami crash.
                                    </p>
                                </div>

                                {/* Feature 6 */}
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 mb-4 border border-purple-100">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base">
                                        Integritas & Audit Trail
                                    </h3>
                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                                        Menyimpan raw payload JSON beserta metadata port dan slave ID untuk memastikan riwayat data dapat diverifikasi dan diaudit sewaktu-waktu.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Architecture & Flow Section */}
                    <section id="arsitektur" className="py-16 bg-slate-100/70 border-t border-slate-200">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="text-center max-w-2xl mx-auto mb-12">
                                <div className="text-xs font-bold uppercase tracking-wider text-sky-600">
                                    Alur Kerja IoT
                                </div>
                                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                    Arsitektur Integrasi End-to-End
                                </h2>
                                <p className="mt-3 text-slate-600 text-sm sm:text-base">
                                    Dari sensor di panel distribusi tegangan hingga dashboard analitik di web.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="text-xs font-bold text-sky-600 font-mono">01. AKUISISI DATA</div>
                                    <h4 className="mt-2 font-bold text-slate-900 text-sm">Power Meter FCN300</h4>
                                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                        Membaca voltase, arus, dan daya pada busbar panel 3-phase 4-kawat.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="text-xs font-bold text-indigo-600 font-mono">02. TRANSMISI SERIAL</div>
                                    <h4 className="mt-2 font-bold text-slate-900 text-sm">Kabel RS485 & Converter</h4>
                                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                        Transmisi diferensial half-duplex resistan noise elektromagnetik ke USB laptop/gateway.
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="text-xs font-bold text-emerald-600 font-mono">03. PEMROSESAN LOKAL</div>
                                    <h4 className="mt-2 font-bold text-slate-900 text-sm">Python Modbus Engine</h4>
                                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                        Dekoding register, penskalaan angka, dan penyimpanan berkala ke file Excel (.xlsx).
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="text-xs font-bold text-amber-600 font-mono">04. CLOUD DATABASE</div>
                                    <h4 className="mt-2 font-bold text-slate-900 text-sm">Sicekel WebApp API</h4>
                                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                                        Penyimpanan record ke MySQL database melalui HTTP POST untuk monitoring dan analitik.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Hardware Specifications */}
                    <section id="hardware" className="py-16 bg-white border-t border-slate-200">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-wider text-sky-600">
                                        Kompatibilitas Hardware
                                    </div>
                                    <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                        Power Meter FORT FCN300-3E4Y
                                    </h2>
                                    <p className="mt-3 text-slate-600 text-sm leading-relaxed">
                                        Power meter digital multi-fungsi dirancang khusus untuk pengukuran komprehensif pada panel distribusi industri, trafo gardu, dan gedung perkantoran.
                                    </p>

                                    <div className="mt-6 space-y-3">
                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                                <strong className="text-slate-900">Format Jaringan:</strong> 3-Phase 4-Wire (3P4W) atau 3-Phase 3-Wire (3P3W).
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                                <strong className="text-slate-900">Port Komunikasi:</strong> Terminal RS485 (Pin A+ &amp; Pin B-) Half-Duplex.
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                                <strong className="text-slate-900">Protokol:</strong> Modbus RTU, Function Code 0x03 (Holding Registers).
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3">
                                            <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                </svg>
                                            </div>
                                            <div className="text-xs text-slate-600">
                                                <strong className="text-slate-900">Konfigurasi Baudrate:</strong> 1200 / 2400 / 4800 / 9600 / 19200 bps.
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
                                    <div className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 mb-4">
                                        Contoh Konfigurasi config.py
                                    </div>
                                    <div className="rounded-xl bg-slate-900 p-4 text-xs font-mono text-slate-200 overflow-x-auto shadow-inner">
                                        <div className="text-slate-500"># Konfigurasi Modbus RTU</div>
                                        <div>SERIAL_PORT = <span className="text-emerald-400">"AUTO"</span></div>
                                        <div>BAUDRATE = <span className="text-sky-400">9600</span></div>
                                        <div>SLAVE_ID = <span className="text-sky-400">1</span></div>
                                        <div>READ_INTERVAL = <span className="text-sky-400">300</span> <span className="text-slate-500"># 5 menit</span></div>
                                        <div className="mt-2 text-slate-500"># Sinkronisasi ke Sicekel WebApp</div>
                                        <div>WEBAPP_API_ENABLED = <span className="text-amber-400">True</span></div>
                                        <div>WEBAPP_API_URL = <span className="text-emerald-400">"http://127.0.0.1:8000/api/power-meter-readings"</span></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Footer */}
                <footer className="border-t border-slate-200 bg-white py-8">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <ApplicationLogo className="h-8 w-8" withText={true} />
                        </div>
                        <div className="text-xs text-slate-500 text-center sm:text-right">
                            <p>SICEKEL &bull; Sistem Monitoring Cerdas Kelistrikan IoT</p>
                            <p className="mt-1 text-slate-400">Integrasi Modbus RTU / RS485 &bull; Power Meter FORT FCN300-3E4Y</p>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
