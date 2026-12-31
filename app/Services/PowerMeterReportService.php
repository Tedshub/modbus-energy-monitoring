<?php

namespace App\Services;

use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Color;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PowerMeterReportService
{
    /**
     * Maximum number of raw individual telemetry rows to render inside PDF tables.
     * Prevents DomPDF memory exhaustion / 504 timeouts on large datasets (e.g. >1000 rows).
     * Complete raw rows are always 100% exported in Excel (.xlsx) and CSV (.csv).
     */
    public const MAX_PDF_RAW_ROWS = 150;

    /**
     * Columns specification for reports.
     */
    protected array $columns = [
        'A' => ['key' => 'id', 'label' => 'ID', 'width' => 10, 'align' => 'center'],
        'B' => ['key' => 'recorded_at', 'label' => 'Waktu Catat', 'width' => 20, 'align' => 'center'],
        'C' => ['key' => 'device_name', 'label' => 'Perangkat', 'width' => 22, 'align' => 'left'],
        'D' => ['key' => 'slave_id', 'label' => 'Slave ID', 'width' => 12, 'align' => 'center'],
        'E' => ['key' => 'port', 'label' => 'Port', 'width' => 12, 'align' => 'center'],
        'F' => ['key' => 'v_r', 'label' => 'V_R (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'G' => ['key' => 'v_s', 'label' => 'V_S (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'H' => ['key' => 'v_t', 'label' => 'V_T (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'I' => ['key' => 'a_r', 'label' => 'A_R (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'J' => ['key' => 'a_s', 'label' => 'A_S (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'K' => ['key' => 'a_t', 'label' => 'A_T (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.0'],
        'L' => ['key' => 'kw_r', 'label' => 'kW_R', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'M' => ['key' => 'kw_s', 'label' => 'kW_S', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'N' => ['key' => 'kw_t', 'label' => 'kW_T', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'O' => ['key' => 'kw_total', 'label' => 'kW Total', 'width' => 14, 'align' => 'right', 'format' => '#,##0.00'],
        'P' => ['key' => 'kva_r', 'label' => 'kVA_R', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'Q' => ['key' => 'kva_s', 'label' => 'kVA_S', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'R' => ['key' => 'kva_t', 'label' => 'kVA_T', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'S' => ['key' => 'kva_total', 'label' => 'kVA Total', 'width' => 14, 'align' => 'right', 'format' => '#,##0.00'],
        'T' => ['key' => 'kvar_r', 'label' => 'kVAR_R', 'width' => 12, 'align' => 'right', 'format' => '#,##00.00'],
        'U' => ['key' => 'kvar_s', 'label' => 'kVAR_S', 'width' => 12, 'align' => 'right', 'format' => '#,##00.00'],
        'V' => ['key' => 'kvar_t', 'label' => 'kVAR_T', 'width' => 12, 'align' => 'right', 'format' => '#,##00.00'],
        'W' => ['key' => 'kvar_total', 'label' => 'kVAR Total', 'width' => 14, 'align' => 'right', 'format' => '#,##00.00'],
        'X' => ['key' => 'pf_r', 'label' => 'PF_R', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'Y' => ['key' => 'pf_s', 'label' => 'PF_S', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'Z' => ['key' => 'pf_t', 'label' => 'PF_T', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'AA' => ['key' => 'pf_total', 'label' => 'PF Total', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'AB' => ['key' => 'freq', 'label' => 'Freq (Hz)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
    ];

    /**
     * Generate and stream Excel (.xlsx) report using high-performance batch insertion.
     */
    public function exportExcel(string $panel, string $startDate, string $endDate, Collection $acData, Collection $lvmdpData): StreamedResponse
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $spreadsheet = new Spreadsheet;
        $spreadsheet->getProperties()
            ->setCreator('SICEKEL Dual Meter Telemetry')
            ->setLastModifiedBy('SICEKEL System')
            ->setTitle('Laporan Pembacaan Power Meter')
            ->setSubject('Laporan Data Telemetri Modbus RTU');

        $panelsToRender = [];
        if ($panel === 'ac' || $panel === 'both') {
            $panelsToRender[] = [
                'title' => 'Panel B',
                'data' => $acData,
                'accentColor' => '0284C7', // Sky-600
                'subColor' => 'E0F2FE',    // Sky-100
            ];
        }
        if ($panel === 'lvmdp' || $panel === 'both') {
            $panelsToRender[] = [
                'title' => 'Panel A',
                'data' => $lvmdpData,
                'accentColor' => '4F46E5', // Indigo-600
                'subColor' => 'EEF2FF',    // Indigo-100
            ];
        }

        foreach ($panelsToRender as $index => $panelConfig) {
            $sheet = $index === 0 ? $spreadsheet->getActiveSheet() : $spreadsheet->createSheet();
            $sheet->setTitle(substr($panelConfig['title'], 0, 31));

            $this->populateSheet($sheet, $panelConfig['title'], $panelConfig['accentColor'], $panelConfig['subColor'], $panelConfig['data'], $startDate, $endDate);
        }

        $spreadsheet->setActiveSheetIndex(0);

        $filename = $this->generateFilename($panel, $startDate, $endDate, 'xlsx');

        return new StreamedResponse(
            function () use ($spreadsheet) {
                $writer = new Xlsx($spreadsheet);
                $writer->save('php://output');
            },
            200,
            [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
                'Cache-Control' => 'max-age=0',
            ]
        );
    }

    /**
     * Populate a single worksheet in the Excel document using high-performance batch operations.
     */
    protected function populateSheet($sheet, string $title, string $accentColor, string $subColor, Collection $data, string $startDate, string $endDate): void
    {
        $sheet->setShowGridLines(true);

        // 1. Report Title Banner
        $sheet->setCellValue('A1', 'SICEKEL TELEMETRY DUAL METER - SISTEM MONITORING POWER METER');
        $sheet->mergeCells('A1:AB1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14)->setColor(new Color('FFFFFFFF'));
        $sheet->getStyle('A1')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF'.$accentColor);
        $sheet->getStyle('A1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension(1)->setRowHeight(32);

        // Subtitle
        $sheet->setCellValue('A2', "Laporan Data Pengukuran: {$title}");
        $sheet->mergeCells('A2:AB2');
        $sheet->getStyle('A2')->getFont()->setBold(true)->setSize(12)->setColor(new Color('FF1E293B'));
        $sheet->getStyle('A2')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF'.$subColor);
        $sheet->getStyle('A2')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension(2)->setRowHeight(24);

        // 2. Metadata Information Block
        $periodText = ($startDate === $endDate) ? $startDate : "{$startDate} s/d {$endDate}";

        $sheet->setCellValue('A4', 'Periode Waktu:');
        $sheet->setCellValue('B4', $periodText);
        $sheet->setCellValue('D4', 'Jumlah Baris Data:');
        $sheet->setCellValue('E4', $data->count().' Baris');
        $sheet->setCellValue('G4', 'Waktu Pengunduhan:');
        $sheet->setCellValue('H4', Carbon::now()->format('Y-m-d H:i:s').' WIB');

        $sheet->getStyle('A4:H4')->getFont()->setSize(10);
        $sheet->getStyle('A4')->getFont()->setBold(true);
        $sheet->getStyle('D4')->getFont()->setBold(true);
        $sheet->getStyle('G4')->getFont()->setBold(true);

        // 3. Super Headers (Category grouping) on Row 6
        $groups = [
            'A6:E6' => ['title' => 'IDENTITAS & WAKTU', 'color' => 'E2E8F0'],
            'F6:H6' => ['title' => 'TEGANGAN / VOLTAGE (V)', 'color' => 'BAE6FD'],
            'I6:K6' => ['title' => 'ARUS / CURRENT (A)', 'color' => 'FEF08A'],
            'L6:O6' => ['title' => 'DAYA AKTIF / ACTIVE POWER (kW)', 'color' => 'A7F3D0'],
            'P6:S6' => ['title' => 'DAYA SEMU / APPARENT (kVA)', 'color' => 'BFDBFE'],
            'T6:W6' => ['title' => 'DAYA REAKTIF / REACTIVE (kVAR)', 'color' => 'DDD6FE'],
            'X6:AA6' => ['title' => 'POWER FACTOR (Cos φ)', 'color' => '99F6E4'],
            'AB6:AB6' => ['title' => 'FREKUENSI', 'color' => 'FECDD3'],
        ];

        foreach ($groups as $range => $group) {
            $firstCell = explode(':', $range)[0];
            $sheet->setCellValue($firstCell, $group['title']);
            if (str_contains($range, ':')) {
                $sheet->mergeCells($range);
            }
            $sheet->getStyle($range)->getFont()->setBold(true)->setSize(9)->setColor(new Color('FF1E293B'));
            $sheet->getStyle($range)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF'.$group['color']);
            $sheet->getStyle($range)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        }
        $sheet->getRowDimension(6)->setRowHeight(22);

        // 4. Column Headers on Row 7
        foreach ($this->columns as $col => $meta) {
            $sheet->setCellValue($col.'7', $meta['label']);
            $sheet->getStyle($col.'7')->getFont()->setBold(true)->setSize(9)->setColor(new Color('FFFFFFFF'));
            $sheet->getStyle($col.'7')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF334155');
            $sheet->getStyle($col.'7')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
            $sheet->getColumnDimension($col)->setWidth($meta['width']);
        }
        $sheet->getRowDimension(7)->setRowHeight(24);

        if ($data->isEmpty()) {
            $sheet->setCellValue('A8', 'Tidak ada data telemetry yang ditemukan pada rentang waktu yang dipilih.');
            $sheet->mergeCells('A8:AB8');
            $sheet->getStyle('A8')->getFont()->setItalic(true)->setColor(new Color('FF64748B'));
            $sheet->getStyle('A8')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getRowDimension(8)->setRowHeight(26);

            return;
        }

        // 5. Populate Data Rows via fast 2D Array
        $rows = [];
        foreach ($data as $item) {
            $recAt = $item->recorded_at;
            $recAtStr = ($recAt instanceof \DateTimeInterface) ? $recAt->format('Y-m-d H:i:s') : (string) $recAt;

            $rows[] = [
                $item->id,
                $recAtStr,
                $item->device_name,
                $item->slave_id,
                $item->port,
                $item->v_r !== null ? (float) $item->v_r : null,
                $item->v_s !== null ? (float) $item->v_s : null,
                $item->v_t !== null ? (float) $item->v_t : null,
                $item->a_r !== null ? (float) $item->a_r : null,
                $item->a_s !== null ? (float) $item->a_s : null,
                $item->a_t !== null ? (float) $item->a_t : null,
                $item->kw_r !== null ? (float) $item->kw_r : null,
                $item->kw_s !== null ? (float) $item->kw_s : null,
                $item->kw_t !== null ? (float) $item->kw_t : null,
                $item->kw_total !== null ? (float) $item->kw_total : null,
                $item->kva_r !== null ? (float) $item->kva_r : null,
                $item->kva_s !== null ? (float) $item->kva_s : null,
                $item->kva_t !== null ? (float) $item->kva_t : null,
                $item->kva_total !== null ? (float) $item->kva_total : null,
                $item->kvar_r !== null ? (float) $item->kvar_r : null,
                $item->kvar_s !== null ? (float) $item->kvar_s : null,
                $item->kvar_t !== null ? (float) $item->kvar_t : null,
                $item->kvar_total !== null ? (float) $item->kvar_total : null,
                $item->pf_r !== null ? (float) $item->pf_r : null,
                $item->pf_s !== null ? (float) $item->pf_s : null,
                $item->pf_t !== null ? (float) $item->pf_t : null,
                $item->getAveragePf(),
                $item->freq !== null ? (float) $item->freq : null,
            ];
        }

        $sheet->fromArray($rows, null, 'A8');
        $lastRow = 7 + count($rows);

        // Batch Range Styling (Applies styles to entire column ranges at once, 100x faster than cell-by-cell)
        $sheet->getStyle("A8:E{$lastRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $sheet->getStyle("F8:AB{$lastRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

        $sheet->getStyle("F8:K{$lastRow}")->getNumberFormat()->setFormatCode('#,##0.0');
        $sheet->getStyle("L8:S{$lastRow}")->getNumberFormat()->setFormatCode('#,##0.00');
        $sheet->getStyle("T8:W{$lastRow}")->getNumberFormat()->setFormatCode('#,##00.00');
        $sheet->getStyle("X8:Z{$lastRow}")->getNumberFormat()->setFormatCode('#,##0.000');
        $sheet->getStyle("AA8:AA{$lastRow}")->getNumberFormat()->setFormatCode('#,##0.00');
        $sheet->getStyle("AB8:AB{$lastRow}")->getNumberFormat()->setFormatCode('#,##0.00');

        $sheet->getStyle('A6:AB7')->getBorders()->getAllBorders()->setBorderStyle(Border::BORDER_THIN)->getColor()->setARGB('FFE2E8F0');
        $sheet->getStyle('A7:AB7')->getBorders()->getBottom()->setBorderStyle(Border::BORDER_MEDIUM)->getColor()->setARGB('FF0F172A');

        $sheet->freezePane('A8');
    }

    /**
     * Generate and stream CSV report directly to output (Ultra-fast, lowest memory usage).
     */
    public function exportCsv(string $panel, string $startDate, string $endDate, Collection $acData, Collection $lvmdpData): StreamedResponse
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $filename = $this->generateFilename($panel, $startDate, $endDate, 'csv');

        return new StreamedResponse(
            function () use ($panel, $acData, $lvmdpData) {
                $handle = fopen('php://output', 'w');

                // UTF-8 BOM for proper Excel compatibility on Windows
                fprintf($handle, chr(0xEF).chr(0xBB).chr(0xBF));

                // Headers
                fputcsv($handle, array_values(array_map(fn ($c) => $c['label'], $this->columns)), ',', '"', '\\');

                $outputRows = function ($collection) use ($handle) {
                    foreach ($collection as $item) {
                        $recAt = $item->recorded_at;
                        $recAtStr = ($recAt instanceof \DateTimeInterface) ? $recAt->format('Y-m-d H:i:s') : (string) $recAt;

                        fputcsv($handle, [
                            $item->id,
                            $recAtStr,
                            $item->device_name,
                            $item->slave_id,
                            $item->port,
                            $item->v_r,
                            $item->v_s,
                            $item->v_t,
                            $item->a_r,
                            $item->a_s,
                            $item->a_t,
                            $item->kw_r,
                            $item->kw_s,
                            $item->kw_t,
                            $item->kw_total,
                            $item->kva_r,
                            $item->kva_s,
                            $item->kva_t,
                            $item->kva_total,
                            $item->kvar_r,
                            $item->kvar_s,
                            $item->kvar_t,
                            $item->kvar_total,
                            $item->pf_r,
                            $item->pf_s,
                            $item->pf_t,
                            ($avgPf = $item->getAveragePf()) !== null ? number_format((float) $avgPf, 2, '.', '') : null,
                            $item->freq,
                        ], ',', '"', '\\');
                    }
                };

                if ($panel === 'ac' || $panel === 'both') {
                    $outputRows($acData);
                }
                if ($panel === 'lvmdp' || $panel === 'both') {
                    $outputRows($lvmdpData);
                }

                fclose($handle);
            },
            200,
            [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
                'Cache-Control' => 'no-cache, no-store, must-revalidate',
                'Pragma' => 'no-cache',
                'Expires' => '0',
            ]
        );
    }

    /**
     * Generate and stream Executive PDF report.
     * Calculates comprehensive statistics over 100% of the data rows,
     * builds daily aggregation summaries, and caps raw table rows to MAX_PDF_RAW_ROWS
     * to ensure fast rendering (< 2s) without hitting PHP memory limit or timeouts.
     */
    public function exportPdf(string $panel, string $startDate, string $endDate, Collection $acData, Collection $lvmdpData)
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $periodText = ($startDate === $endDate) ? $startDate : "{$startDate} s/d {$endDate}";

        // Calculate comprehensive statistics for an entire dataset
        $calcStats = function (Collection $data) {
            if ($data->isEmpty()) {
                return null;
            }

            return [
                'total_records' => $data->count(),
                'avg_v_r' => round($data->avg('v_r'), 1),
                'avg_v_s' => round($data->avg('v_s'), 1),
                'avg_v_t' => round($data->avg('v_t'), 1),
                'max_kw_total' => round($data->max('kw_total'), 2),
                'avg_kw_total' => round($data->avg('kw_total'), 2),
                'sum_kw_total' => round($data->sum('kw_total'), 2),
                'avg_pf' => round($data->avg(fn ($item) => $item->getAveragePf()) ?? 0, 2),
                'avg_freq' => round($data->avg('freq'), 2),
                'first_time' => $data->first()?->recorded_at,
                'last_time' => $data->last()?->recorded_at,
            ];
        };

        // Calculate daily aggregation summary across the period
        $calcDailySummary = function (Collection $data) {
            if ($data->isEmpty()) {
                return collect();
            }

            return $data->groupBy(function ($item) {
                $rec = $item->recorded_at;

                return ($rec instanceof \DateTimeInterface) ? $rec->format('Y-m-d') : Carbon::parse($rec)->format('Y-m-d');
            })->map(function ($dayItems, $date) {
                return [
                    'date' => $date,
                    'count' => $dayItems->count(),
                    'avg_v' => round((($dayItems->avg('v_r') ?? 0) + ($dayItems->avg('v_s') ?? 0) + ($dayItems->avg('v_t') ?? 0)) / 3, 1),
                    'avg_a' => round((($dayItems->avg('a_r') ?? 0) + ($dayItems->avg('a_s') ?? 0) + ($dayItems->avg('a_t') ?? 0)) / 3, 2),
                    'avg_kw' => round($dayItems->avg('kw_total') ?? 0, 2),
                    'max_kw' => round($dayItems->max('kw_total') ?? 0, 2),
                    'sum_kw' => round($dayItems->sum('kw_total') ?? 0, 2),
                    'avg_pf' => round($dayItems->avg(fn ($item) => $item->getAveragePf()) ?? 0, 2),
                ];
            })->values();
        };

        $acStats = ($panel === 'ac' || $panel === 'both') ? $calcStats($acData) : null;
        $lvmdpStats = ($panel === 'lvmdp' || $panel === 'both') ? $calcStats($lvmdpData) : null;

        $acDailySummary = ($panel === 'ac' || $panel === 'both') ? $calcDailySummary($acData) : collect();
        $lvmdpDailySummary = ($panel === 'lvmdp' || $panel === 'both') ? $calcDailySummary($lvmdpData) : collect();

        $acTotalCount = $acData->count();
        $lvmdpTotalCount = $lvmdpData->count();

        $isAcTruncated = $acTotalCount > self::MAX_PDF_RAW_ROWS;
        $isLvmdpTruncated = $lvmdpTotalCount > self::MAX_PDF_RAW_ROWS;

        // Take latest MAX_PDF_RAW_ROWS for raw table presentation if truncated
        $acTableData = $isAcTruncated ? $acData->slice(-self::MAX_PDF_RAW_ROWS) : $acData;
        $lvmdpTableData = $isLvmdpTruncated ? $lvmdpData->slice(-self::MAX_PDF_RAW_ROWS) : $lvmdpData;

        $pdfData = [
            'panel' => $panel,
            'startDate' => $startDate,
            'endDate' => $endDate,
            'periodText' => $periodText,
            'printedAt' => Carbon::now()->format('d/m/Y H:i:s').' WIB',
            'acData' => $acTableData,
            'lvmdpData' => $lvmdpTableData,
            'acTotalCount' => $acTotalCount,
            'lvmdpTotalCount' => $lvmdpTotalCount,
            'isAcTruncated' => $isAcTruncated,
            'isLvmdpTruncated' => $isLvmdpTruncated,
            'maxPdfRows' => self::MAX_PDF_RAW_ROWS,
            'acStats' => $acStats,
            'lvmdpStats' => $lvmdpStats,
            'acDailySummary' => $acDailySummary,
            'lvmdpDailySummary' => $lvmdpDailySummary,
        ];

        $pdf = Pdf::loadView('reports.power_meter_pdf', $pdfData);
        $pdf->setPaper('a4', 'landscape');
        $pdf->setOption('isHtml5ParserEnabled', true);
        $pdf->setOption('isRemoteEnabled', true);

        $filename = $this->generateFilename($panel, $startDate, $endDate, 'pdf');

        return $pdf->download($filename);
    }

    /**
     * Generate standard file name based on panel and selected date range.
     */
    public function generateFilename(string $panel, string $startDate, string $endDate, string $extension): string
    {
        $panelLabel = match ($panel) {
            'ac' => 'Panel_B',
            'lvmdp' => 'Panel_A',
            default => 'Kedua_Panel',
        };

        $rangeLabel = ($startDate === $endDate)
            ? $startDate
            : "{$startDate}_sd_{$endDate}";

        return "Laporan_Telemetri_{$panelLabel}_{$rangeLabel}.{$extension}";
    }
}
