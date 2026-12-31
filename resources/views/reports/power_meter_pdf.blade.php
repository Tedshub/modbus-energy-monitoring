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
            margin-bottom: 12px;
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
            margin-bottom: 10px;
            border-collapse: separate;
            border-spacing: 5px;
        }
        .kpi-card {
            background-color: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            padding: 5px 8px;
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
            font-size: 10.5pt;
            font-weight: bold;
            color: #0284c7;
        }

        /* Section Titles */
        .section-header {
            padding: 6px 10px;
            border-radius: 4px;
            margin: 12px 0 6px 0;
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
        .sub-heading {
            font-size: 8pt;
            font-weight: bold;
            color: #334155;
            margin: 8px 0 4px 0;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .notice-box {
            background-color: #f0fdf4;
            border: 1px solid #bbf7d0;
            border-radius: 4px;
            padding: 5px 8px;
            margin: 6px 0 8px 0;
            font-size: 7pt;
            color: #166534;
            line-height: 1.35;
        }

        /* Data Tables */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 7pt;
            margin-bottom: 12px;
        }
        .data-table th, .data-table td {
            border: 1px solid #cbd5e1;
            padding: 3px 4px;
            text-align: right;
        }
        .data-table th {
            font-weight: bold;
            text-align: center;
            background-color: #f1f5f9;
            color: #334155;
            font-size: 6.5pt;
        }
        .data-table thead tr:first-child th {
            font-size: 7pt;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .data-table tbody tr:nth-child(even) {
            background-color: #f8fafc;
        }

        /* Group Headers */
        .grp-id { background-color: #e2e8f0 !important; color: #1e293b !important; }
        .grp-v { background-color: #e0f2fe !important; color: #0369a1 !important; }
        .grp-a { background-color: #fef9c3 !important; color: #854d0e !important; }
        .grp-kw { background-color: #d1fae5 !important; color: #065f46 !important; }
        .grp-kva { background-color: #ede9fe !important; color: #5b21b6 !important; }
        .grp-pf { background-color: #ccfbf1 !important; color: #115e59 !important; }

        .text-center { text-align: center !important; }
        .text-left { text-align: left !important; }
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
                        <strong>Kedua Panel (Panel A & Panel B)</strong>
                    @elseif($panel === 'ac')
                        <strong>Panel B (COM3)</strong>
                    @else
                        <strong>Panel A (COM8)</strong>
                    @endif
                </td>
                <td class="meta-label">Periode Data:</td>
                <td class="meta-value"><strong>{{ $periodText }}</strong></td>
            </tr>
            <tr>
                <td class="meta-label">Total Data Panel B:</td>
                <td class="meta-value"><strong>{{ number_format($acTotalCount ?? $acData->count(), 0, '.', ',') }}</strong> baris tercatat</td>
                <td class="meta-label">Total Data Panel A:</td>
                <td class="meta-value"><strong>{{ number_format($lvmdpTotalCount ?? $lvmdpData->count(), 0, '.', ',') }}</strong> baris tercatat</td>
            </tr>
        </table>
    </div>

    @php
        $formatNum = function($val, $dec = 2) {
            return is_numeric($val) ? number_format((float)$val, $dec, '.', ',') : '-';
        };
        $formatKvar = function($val) {
            if (!is_numeric($val)) return '-';
            $num = (float)$val;
            $sign = $num < 0 ? '-' : '';
            $absFormatted = number_format(abs($num), 2, '.', ',');
            return abs($num) < 10 ? ($sign . '0' . $absFormatted) : ($sign . $absFormatted);
        };
    @endphp

    {{-- ==================== TABEL PANEL B ==================== --}}
    @if($panel === 'ac' || $panel === 'both')
        <div class="section-header section-ac">
            Panel B (Slave ID: 1 &bull; Modbus Port COM3) — {{ number_format($acTotalCount ?? $acData->count(), 0, '.', ',') }} Baris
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
                            {{ $formatNum($acStats['avg_pf'], 2) }}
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

        {{-- Ringkasan Agregasi Harian (Bila data spans multiple days) --}}
        @if(isset($acDailySummary) && $acDailySummary->isNotEmpty() && $acDailySummary->count() > 1)
            <div class="sub-heading">Ringkasan Agregasi Harian (Panel B)</div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th class="grp-id" style="width: 14%;">Tanggal</th>
                        <th class="grp-id" style="width: 10%;">Jml Sampel</th>
                        <th class="grp-v" style="width: 14%;">Rata-rata Tegangan</th>
                        <th class="grp-a" style="width: 14%;">Rata-rata Arus</th>
                        <th class="grp-kw" style="width: 16%;">Daya Rata-rata (kW)</th>
                        <th class="grp-kw" style="width: 16%;">Daya Puncak (kW)</th>
                        <th class="grp-pf" style="width: 16%;">Power Factor (Cos φ)</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($acDailySummary as $day)
                        <tr>
                            <td class="text-center font-bold">{{ \Carbon\Carbon::parse($day['date'])->translatedFormat('d/m/Y') }}</td>
                            <td class="text-center">{{ number_format($day['count'], 0, '.', ',') }}</td>
                            <td>{{ $formatNum($day['avg_v'], 1) }} V</td>
                            <td>{{ $formatNum($day['avg_a'], 1) }} A</td>
                            <td class="font-bold">{{ $formatNum($day['avg_kw'], 2) }} kW</td>
                            <td>{{ $formatNum($day['max_kw'], 2) }} kW</td>
                            <td class="text-center">{{ $formatNum($day['avg_pf'], 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif

        @if(!empty($isAcTruncated))
            <div class="notice-box">
                <strong>Catatan Efisiensi:</strong> Dokumen PDF ini menyajikan statistik komprehensif & ringkasan harian dari seluruh <strong>{{ number_format($acTotalCount, 0, '.', ',') }}</strong> baris data. Tabel sampel log di bawah menampilkan <strong>{{ $maxPdfRows }} baris data terbaru</strong> demi kecepatan render. Untuk mengolah seluruh <strong>{{ number_format($acTotalCount, 0, '.', ',') }}</strong> baris data mentah secara lengkap, silakan unduh format <strong>Excel (.xlsx)</strong> atau <strong>CSV</strong>.
            </div>
        @endif

        <div class="sub-heading">Sampel Rincian Telemetri Mentah (Panel B)</div>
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
                        <td>{{ $formatNum($row->a_r, 1) }}</td>
                        <td>{{ $formatNum($row->a_s, 1) }}</td>
                        <td>{{ $formatNum($row->a_t, 1) }}</td>
                        <td>{{ $formatNum($row->kw_r, 2) }}</td>
                        <td>{{ $formatNum($row->kw_s, 2) }}</td>
                        <td>{{ $formatNum($row->kw_t, 2) }}</td>
                        <td class="font-bold" style="background-color: #ecfdf5;">{{ $formatNum($row->kw_total, 2) }}</td>
                        <td>{{ $formatNum($row->kva_total, 2) }}</td>
                        <td>{{ $formatKvar($row->kvar_total) }}</td>
                        <td>{{ $formatNum($row->getAveragePf(), 2) }}</td>
                        <td>{{ $formatNum($row->freq, 2) }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="16" class="text-center" style="padding: 14px; color: #94a3b8;">
                            Tidak ada data untuk Panel B pada rentang waktu yang dipilih.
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

    {{-- ==================== TABEL PANEL A ==================== --}}
    @if($panel === 'lvmdp' || $panel === 'both')
        <div class="section-header section-lvmdp">
            Panel A (Slave ID: 2 &bull; Modbus Port COM8) — {{ number_format($lvmdpTotalCount ?? $lvmdpData->count(), 0, '.', ',') }} Baris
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
                            {{ $formatNum($lvmdpStats['avg_pf'], 2) }}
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

        {{-- Ringkasan Agregasi Harian (Bila data spans multiple days) --}}
        @if(isset($lvmdpDailySummary) && $lvmdpDailySummary->isNotEmpty() && $lvmdpDailySummary->count() > 1)
            <div class="sub-heading">Ringkasan Agregasi Harian (Panel A)</div>
            <table class="data-table">
                <thead>
                    <tr>
                        <th class="grp-id" style="width: 14%;">Tanggal</th>
                        <th class="grp-id" style="width: 10%;">Jml Sampel</th>
                        <th class="grp-v" style="width: 14%;">Rata-rata Tegangan</th>
                        <th class="grp-a" style="width: 14%;">Rata-rata Arus</th>
                        <th class="grp-kw" style="width: 16%;">Daya Rata-rata (kW)</th>
                        <th class="grp-kw" style="width: 16%;">Daya Puncak (kW)</th>
                        <th class="grp-pf" style="width: 16%;">Power Factor (Cos φ)</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($lvmdpDailySummary as $day)
                        <tr>
                            <td class="text-center font-bold">{{ \Carbon\Carbon::parse($day['date'])->translatedFormat('d/m/Y') }}</td>
                            <td class="text-center">{{ number_format($day['count'], 0, '.', ',') }}</td>
                            <td>{{ $formatNum($day['avg_v'], 1) }} V</td>
                            <td>{{ $formatNum($day['avg_a'], 1) }} A</td>
                            <td class="font-bold">{{ $formatNum($day['avg_kw'], 2) }} kW</td>
                            <td>{{ $formatNum($day['max_kw'], 2) }} kW</td>
                            <td class="text-center">{{ $formatNum($day['avg_pf'], 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif

        @if(!empty($isLvmdpTruncated))
            <div class="notice-box">
                <strong>Catatan Efisiensi:</strong> Dokumen PDF ini menyajikan statistik komprehensif & ringkasan harian dari seluruh <strong>{{ number_format($lvmdpTotalCount, 0, '.', ',') }}</strong> baris data. Tabel sampel log di bawah menampilkan <strong>{{ $maxPdfRows }} baris data terbaru</strong> demi kecepatan render. Untuk mengolah seluruh <strong>{{ number_format($lvmdpTotalCount, 0, '.', ',') }}</strong> baris data mentah secara lengkap, silakan unduh format <strong>Excel (.xlsx)</strong> atau <strong>CSV</strong>.
            </div>
        @endif

        <div class="sub-heading">Sampel Rincian Telemetri Mentah (Panel A)</div>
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
                        <td>{{ $formatNum($row->a_r, 1) }}</td>
                        <td>{{ $formatNum($row->a_s, 1) }}</td>
                        <td>{{ $formatNum($row->a_t, 1) }}</td>
                        <td>{{ $formatNum($row->kw_r, 2) }}</td>
                        <td>{{ $formatNum($row->kw_s, 2) }}</td>
                        <td>{{ $formatNum($row->kw_t, 2) }}</td>
                        <td class="font-bold" style="background-color: #ecfdf5;">{{ $formatNum($row->kw_total, 2) }}</td>
                        <td>{{ $formatNum($row->kva_total, 2) }}</td>
                        <td>{{ $formatKvar($row->kvar_total) }}</td>
                        <td>{{ $formatNum($row->getAveragePf(), 2) }}</td>
                        <td>{{ $formatNum($row->freq, 2) }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="16" class="text-center" style="padding: 14px; color: #94a3b8;">
                            Tidak ada data untuk Panel A pada rentang waktu yang dipilih.
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    @endif

</body>
</html>
