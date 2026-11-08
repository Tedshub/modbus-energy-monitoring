<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Telemetri Power Meter — SICEKEL</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 10mm 10mm 12mm 10mm;
        }
        body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #1e293b;
            font-size: 8pt;
            line-height: 1.25;
            margin: 0;
            padding: 0;
        }
        .header {
            border-bottom: 2px solid #0284c7;
            padding-bottom: 8px;
            margin-bottom: 12px;
        }
        .brand-title {
            font-size: 14pt;
            font-weight: bold;
            color: #0f172a;
            margin: 0 0 2px 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .brand-sub {
            font-size: 8pt;
            color: #64748b;
            margin: 0;
        }
        .meta-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 4px;
            padding: 8px 12px;
            margin-bottom: 14px;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
        }
        .meta-table td {
            padding: 2px 6px;
            font-size: 8pt;
        }
        .meta-label {
            font-weight: bold;
            color: #475569;
            width: 14%;
        }
        .meta-value {
            color: #0f172a;
            width: 36%;
        }

        /* KPI Summary Cards */
        .kpi-row {
            width: 100%;
            margin-bottom: 12px;
            border-collapse: separate;
            border-spacing: 6px;
        }
        .kpi-card {
            background-color: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            padding: 6px 10px;
            text-align: center;
        }
        .kpi-title {
            font-size: 6.5pt;
            font-weight: bold;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 2px;
        }
        .kpi-val {
            font-size: 11pt;
            font-weight: bold;
            color: #0284c7;
        }

        /* Section Titles */
        .section-header {
            padding: 6px 10px;
            border-radius: 4px;
            margin: 14px 0 8px 0;
            color: #ffffff;
            font-weight: bold;
            font-size: 9.5pt;
        }
        .section-ac {
            background-color: #0284c7; /* Sky 600 */
        }
        .section-lvmdp {
            background-color: #4f46e5; /* Indigo 600 */
        }

        /* Data Tables */
        table.data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 7pt;
            margin-bottom: 15px;
        }
        table.data-table th, table.data-table td {
            border: 1px solid #cbd5e1;
            padding: 3px 4px;
            text-align: right;
            vertical-align: middle;
        }
        table.data-table th {
            font-weight: bold;
            color: #0f172a;
            background-color: #f1f5f9;
            text-align: center;
        }
        /* Group Header Row */
        .grp-id { background-color: #e2e8f0; color: #1e293b; }
        .grp-v { background-color: #bae6fd; color: #0369a1; }
        .grp-a { background-color: #fef08a; color: #854d0e; }
        .grp-kw { background-color: #a7f3d0; color: #065f46; }
        .grp-kva { background-color: #bfdbfe; color: #1e40af; }
        .grp-kvar { background-color: #ddd6fe; color: #5b21b6; }
        .grp-pf { background-color: #99f6e4; color: #115e59; }
        .grp-hz { background-color: #fecdd3; color: #9f1239; }

        table.data-table tr:nth-child(even) td {
            background-color: #f8fafc;
        }
        .text-center { text-align: center !important; }
        .text-left { text-align: left !important; }
        .text-right { text-align: right !important; }
        .font-bold { font-weight: bold; }

        .page-break {
            page-break-before: always;
        }

        .footer {
            position: fixed;
            bottom: 0px;
            left: 0px;
            right: 0px;
            font-size: 7pt;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
            padding-top: 4px;
            text-align: justify;
        }
        .footer-left { float: left; }
        .footer-right { float: right; }
    </style>
</head>
<body>

    <!-- Header Section -->
    <div class="header">
        <table style="width: 100%;">
            <tr>
                <td style="vertical-align: top;">
                    <div class="brand-title">SICEKEL Telemetry Dual Meter</div>
                    <div class="brand-sub">Laporan Pengukuran & Telemetri Daya Modbus RTU / RS-485</div>
                </td>
                <td style="text-align: right; vertical-align: top;">
                    <div style="font-size: 8pt; color: #64748b;">Waktu Cetak: <strong>{{ $printedAt }}</strong></div>
                    <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 2px;">Sistem Monitoring Energi Otomatis</div>
                </td>
            </tr>
        </table>
    </div>

    <!-- Metadata Box -->
    <div class="meta-box">
        <table class="meta-table">
            <tr>
                <td class="meta-label">Filter Panel:</td>
                <td class="meta-value">
                    @if($panel === 'both')
                        <strong>Kedua Panel (Panel Distribusi AC & Panel LVMDP)</strong>
                    @elseif($panel === 'ac')
                        <strong>Panel Distribusi AC (COM3)</strong>
                    @else
                        <strong>Panel LVMDP (COM)</strong>
                    @endif
                </td>
                <td class="meta-label">Periode Data:</td>
                <td class="meta-value"><strong>{{ $periodText }}</strong></td>
            </tr>
            <tr>
                <td class="meta-label">Total Data AC:</td>
                <td class="meta-value">{{ $acData->count() }} baris tercatat</td>
                <td class="meta-label">Total Data LVMDP:</td>
                <td class="meta-value">{{ $lvmdpData->count() }} baris tercatat</td>
            </tr>
        </table>
    </div>

    @php
        $formatNum = function($val, $dec = 2) {
            return is_numeric($val) ? number_format((float)$val, $dec, '.', ',') : '-';
        };
    @endphp

    {{-- ==================== TABEL PANEL AC ==================== --}}
    @if($panel === 'ac' || $panel === 'both')
        <div class="section-header section-ac">
            Panel Distribusi AC (Slave ID: 1 &bull; Modbus Port COM3) — {{ $acData->count() }} Baris
        </div>

        @if($acStats)
            <table class="kpi-row">
                <tr>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Rata-rata Tegangan (V)</div>
                        <div class="kpi-val" style="color: #0284c7;">
                            {{ $acStats['avg_v_r'] }} / {{ $acStats['avg_v_s'] }} / {{ $acStats['avg_v_t'] }} V
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Beban Daya Rata-rata</div>
                        <div class="kpi-val" style="color: #059669;">
                            {{ $acStats['avg_kw_total'] }} kW
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Beban Daya Puncak</div>
                        <div class="kpi-val" style="color: #d97706;">
                            {{ $acStats['max_kw_total'] }} kW
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Power Factor (Cos φ)</div>
                        <div class="kpi-val" style="color: #0d9488;">
                            {{ $acStats['avg_pf'] }}
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Frekuensi Rata-rata</div>
                        <div class="kpi-val" style="color: #e11d48;">
                            {{ $acStats['avg_freq'] }} Hz
                        </div>
                    </td>
                </tr>
            </table>
        @endif

        <table class="data-table">
            <thead>
                <tr>
                    <th colspan="2" class="grp-id">IDENTITAS & WAKTU</th>
                    <th colspan="3" class="grp-v">TEGANGAN (V)</th>
                    <th colspan="3" class="grp-a">ARUS (A)</th>
                    <th colspan="4" class="grp-kw">DAYA AKTIF (kW)</th>
                    <th colspan="2" class="grp-kva">SEMU & REAKTIF</th>
                    <th colspan="2" class="grp-pf">FAKTOR DAYA & FREQ</th>
                </tr>
                <tr>
                    <th style="width: 5%;">#ID</th>
                    <th style="width: 13%;">Waktu Catat</th>
                    <th style="width: 6%;">V_R</th>
                    <th style="width: 6%;">V_S</th>
                    <th style="width: 6%;">V_T</th>
                    <th style="width: 6%;">A_R</th>
                    <th style="width: 6%;">A_S</th>
                    <th style="width: 6%;">A_T</th>
                    <th style="width: 6%;">kW_R</th>
                    <th style="width: 6%;">kW_S</th>
                    <th style="width: 6%;">kW_T</th>
                    <th style="width: 7%; font-weight: bold; background-color: #d1fae5;">kW Tot</th>
                    <th style="width: 7%;">kVA Tot</th>
                    <th style="width: 7%;">kVAR Tot</th>
                    <th style="width: 6%;">PF Tot</th>
                    <th style="width: 6%;">Freq (Hz)</th>
                </tr>
            </thead>
            <tbody>
                @forelse($acData as $row)
                    <tr>
                        <td class="text-center font-bold">{{ $row->id }}</td>
                        <td class="text-center">{{ \Carbon\Carbon::parse($row->recorded_at)->format('d/m/Y H:i:s') }}</td>
                        <td>{{ $formatNum($row->v_r, 1) }}</td>
                        <td>{{ $formatNum($row->v_s, 1) }}</td>
                        <td>{{ $formatNum($row->v_t, 1) }}</td>
                        <td>{{ $formatNum($row->a_r, 2) }}</td>
                        <td>{{ $formatNum($row->a_s, 2) }}</td>
                        <td>{{ $formatNum($row->a_t, 2) }}</td>
                        <td>{{ $formatNum($row->kw_r, 2) }}</td>
                        <td>{{ $formatNum($row->kw_s, 2) }}</td>
                        <td>{{ $formatNum($row->kw_t, 2) }}</td>
                        <td class="font-bold" style="background-color: #ecfdf5;">{{ $formatNum($row->kw_total, 2) }}</td>
                        <td>{{ $formatNum($row->kva_total, 2) }}</td>
                        <td>{{ $formatNum($row->kvar_total, 2) }}</td>
                        <td>{{ $formatNum($row->pf_total, 3) }}</td>
                        <td>{{ $formatNum($row->freq, 1) }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="16" class="text-center" style="padding: 14px; color: #94a3b8;">
                            Tidak ada data untuk Panel Distribusi AC pada rentang waktu yang dipilih.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    @endif

    {{-- Page break if both panels are requested --}}
    @if($panel === 'both')
        <div class="page-break"></div>
    @endif

    {{-- ==================== TABEL PANEL LVMDP ==================== --}}
    @if($panel === 'lvmdp' || $panel === 'both')
        <div class="section-header section-lvmdp">
            Panel LVMDP (Low Voltage Main Distribution Panel) — {{ $lvmdpData->count() }} Baris
        </div>

        @if($lvmdpStats)
            <table class="kpi-row">
                <tr>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Rata-rata Tegangan (V)</div>
                        <div class="kpi-val" style="color: #4f46e5;">
                            {{ $lvmdpStats['avg_v_r'] }} / {{ $lvmdpStats['avg_v_s'] }} / {{ $lvmdpStats['avg_v_t'] }} V
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Beban Daya Rata-rata</div>
                        <div class="kpi-val" style="color: #059669;">
                            {{ $lvmdpStats['avg_kw_total'] }} kW
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Beban Daya Puncak</div>
                        <div class="kpi-val" style="color: #d97706;">
                            {{ $lvmdpStats['max_kw_total'] }} kW
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Power Factor (Cos φ)</div>
                        <div class="kpi-val" style="color: #0d9488;">
                            {{ $lvmdpStats['avg_pf'] }}
                        </div>
                    </td>
                    <td class="kpi-card" style="width: 20%;">
                        <div class="kpi-title">Frekuensi Rata-rata</div>
                        <div class="kpi-val" style="color: #e11d48;">
                            {{ $lvmdpStats['avg_freq'] }} Hz
                        </div>
                    </td>
                </tr>
            </table>
        @endif

        <table class="data-table">
            <thead>
                <tr>
                    <th colspan="2" class="grp-id">IDENTITAS & WAKTU</th>
                    <th colspan="3" class="grp-v">TEGANGAN (V)</th>
                    <th colspan="3" class="grp-a">ARUS (A)</th>
                    <th colspan="4" class="grp-kw">DAYA AKTIF (kW)</th>
                    <th colspan="2" class="grp-kva">SEMU & REAKTIF</th>
                    <th colspan="2" class="grp-pf">FAKTOR DAYA & FREQ</th>
                </tr>
                <tr>
                    <th style="width: 5%;">#ID</th>
                    <th style="width: 13%;">Waktu Catat</th>
                    <th style="width: 6%;">V_R</th>
                    <th style="width: 6%;">V_S</th>
                    <th style="width: 6%;">V_T</th>
                    <th style="width: 6%;">A_R</th>
                    <th style="width: 6%;">A_S</th>
                    <th style="width: 6%;">A_T</th>
                    <th style="width: 6%;">kW_R</th>
                    <th style="width: 6%;">kW_S</th>
                    <th style="width: 6%;">kW_T</th>
                    <th style="width: 7%; font-weight: bold; background-color: #d1fae5;">kW Tot</th>
                    <th style="width: 7%;">kVA Tot</th>
                    <th style="width: 7%;">kVAR Tot</th>
                    <th style="width: 6%;">PF Tot</th>
                    <th style="width: 6%;">Freq (Hz)</th>
                </tr>
            </thead>
            <tbody>
                @forelse($lvmdpData as $row)
                    <tr>
                        <td class="text-center font-bold">{{ $row->id }}</td>
                        <td class="text-center">{{ \Carbon\Carbon::parse($row->recorded_at)->format('d/m/Y H:i:s') }}</td>
                        <td>{{ $formatNum($row->v_r, 1) }}</td>
                        <td>{{ $formatNum($row->v_s, 1) }}</td>
                        <td>{{ $formatNum($row->v_t, 1) }}</td>
                        <td>{{ $formatNum($row->a_r, 2) }}</td>
                        <td>{{ $formatNum($row->a_s, 2) }}</td>
                        <td>{{ $formatNum($row->a_t, 2) }}</td>
                        <td>{{ $formatNum($row->kw_r, 2) }}</td>
                        <td>{{ $formatNum($row->kw_s, 2) }}</td>
                        <td>{{ $formatNum($row->kw_t, 2) }}</td>
                        <td class="font-bold" style="background-color: #ecfdf5;">{{ $formatNum($row->kw_total, 2) }}</td>
                        <td>{{ $formatNum($row->kva_total, 2) }}</td>
                        <td>{{ $formatNum($row->kvar_total, 2) }}</td>
                        <td>{{ $formatNum($row->pf_total, 3) }}</td>
                        <td>{{ $formatNum($row->freq, 1) }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="16" class="text-center" style="padding: 14px; color: #94a3b8;">
                            Tidak ada data untuk Panel LVMDP pada rentang waktu yang dipilih.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    @endif

</body>
</html>
