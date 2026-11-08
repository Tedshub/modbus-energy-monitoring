<?php

namespace App\Services;

use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PowerMeterReportService
{
    /**
     * Columns specification for reports.
     */
    protected array $columns = [
        'A' => ['key' => 'id', 'label' => 'ID', 'width' => 10, 'align' => 'center'],
        'B' => ['key' => 'recorded_at', 'label' => 'Waktu Catat', 'width' => 20, 'align' => 'center'],
        'C' => ['key' => 'device_name', 'label' => 'Perangkat', 'width' => 22, 'align' => 'left'],
        'D' => ['key' => 'slave_id', 'label' => 'Slave ID', 'width' => 12, 'align' => 'center'],
        'E' => ['key' => 'port', 'label' => 'Port', 'width' => 12, 'align' => 'center'],
        'F' => ['key' => 'v_r', 'label' => 'V_R (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'G' => ['key' => 'v_s', 'label' => 'V_S (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'H' => ['key' => 'v_t', 'label' => 'V_T (V)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'I' => ['key' => 'a_r', 'label' => 'A_R (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'J' => ['key' => 'a_s', 'label' => 'A_S (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'K' => ['key' => 'a_t', 'label' => 'A_T (A)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
        'L' => ['key' => 'kw_r', 'label' => 'kW_R', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'M' => ['key' => 'kw_s', 'label' => 'kW_S', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'N' => ['key' => 'kw_t', 'label' => 'kW_T', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'O' => ['key' => 'kw_total', 'label' => 'kW Total', 'width' => 14, 'align' => 'right', 'format' => '#,##0.000'],
        'P' => ['key' => 'kva_r', 'label' => 'kVA_R', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'Q' => ['key' => 'kva_s', 'label' => 'kVA_S', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'R' => ['key' => 'kva_t', 'label' => 'kVA_T', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'S' => ['key' => 'kva_total', 'label' => 'kVA Total', 'width' => 14, 'align' => 'right', 'format' => '#,##0.000'],
        'T' => ['key' => 'kvar_r', 'label' => 'kVAR_R', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'U' => ['key' => 'kvar_s', 'label' => 'kVAR_S', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'V' => ['key' => 'kvar_t', 'label' => 'kVAR_T', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'W' => ['key' => 'kvar_total', 'label' => 'kVAR Total', 'width' => 14, 'align' => 'right', 'format' => '#,##0.000'],
        'X' => ['key' => 'pf_r', 'label' => 'PF_R', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'Y' => ['key' => 'pf_s', 'label' => 'PF_S', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'Z' => ['key' => 'pf_t', 'label' => 'PF_T', 'width' => 10, 'align' => 'right', 'format' => '#,##0.000'],
        'AA' => ['key' => 'pf_total', 'label' => 'PF Total', 'width' => 12, 'align' => 'right', 'format' => '#,##0.000'],
        'AB' => ['key' => 'freq', 'label' => 'Freq (Hz)', 'width' => 12, 'align' => 'right', 'format' => '#,##0.00'],
    ];

    /**
     * Generate and stream Excel (.xlsx) report.
     */
    public function exportExcel(string $panel, string $startDate, string $endDate, Collection $acData, Collection $lvmdpData): StreamedResponse
    {
        $spreadsheet = new Spreadsheet();
        $spreadsheet->getProperties()
            ->setCreator('SICEKEL Dual Meter Telemetry')
            ->setLastModifiedBy('SICEKEL System')
            ->setTitle('Laporan Pembacaan Power Meter')
            ->setSubject('Laporan Data Telemetri Modbus RTU');

        $panelsToRender = [];
        if ($panel === 'ac' || $panel === 'both') {
            $panelsToRender[] = [
                'title' => 'Panel Distribusi AC',
                'data' => $acData,
                'accentColor' => '0284C7', // Sky-600
                'subColor' => 'E0F2FE',    // Sky-100
            ];
        }
        if ($panel === 'lvmdp' || $panel === 'both') {
            $panelsToRender[] = [
                'title' => 'Panel LVMDP',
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
     * Populate a single worksheet in the Excel document.
     */
    protected function populateSheet($sheet, string $title, string $accentColor, string $subColor, Collection $data, string $startDate, string $endDate): void
    {
        // 1. Report Title Banner
        $sheet->setCellValue('A1', 'SICEKEL TELEMETRY DUAL METER - SISTEM MONITORING POWER METER');
        $sheet->mergeCells('A1:AB1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(14)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFFFF'));
        $sheet->getStyle('A1')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF' . $accentColor);
        $sheet->getStyle('A1')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension(1)->setRowHeight(32);

        // Subtitle
        $sheet->setCellValue('A2', "Laporan Data Pengukuran: {$title}");
        $sheet->mergeCells('A2:AB2');
        $sheet->getStyle('A2')->getFont()->setBold(true)->setSize(12)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FF1E293B'));
        $sheet->getStyle('A2')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF' . $subColor);
        $sheet->getStyle('A2')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension(2)->setRowHeight(24);

        // 2. Metadata Information Block
        $periodText = ($startDate === $endDate) ? $startDate : "{$startDate} s/d {$endDate}";

        $sheet->setCellValue('A4', 'Periode Waktu:');
        $sheet->setCellValue('B4', $periodText);
        $sheet->setCellValue('D4', 'Jumlah Baris Data:');
        $sheet->setCellValue('E4', $data->count() . ' Baris');
        $sheet->setCellValue('G4', 'Waktu Pengunduhan:');
        $sheet->setCellValue('H4', Carbon::now()->format('Y-m-d H:i:s') . ' WIB');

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
            $sheet->getStyle($range)->getFont()->setBold(true)->setSize(9)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FF1E293B'));
            $sheet->getStyle($range)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF' . $group['color']);
            $sheet->getStyle($range)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
        }
        $sheet->getRowDimension(6)->setRowHeight(22);

        // 4. Column Headers on Row 7
        foreach ($this->columns as $col => $meta) {
            $sheet->setCellValue($col . '7', $meta['label']);
            $sheet->getStyle($col . '7')->getFont()->setBold(true)->setSize(9)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FFFFFFFF'));
            $sheet->getStyle($col . '7')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FF334155');
            $sheet->getStyle($col . '7')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER)->setVertical(Alignment::VERTICAL_CENTER);
            $sheet->getColumnDimension($col)->setWidth($meta['width']);
        }
        $sheet->getRowDimension(7)->setRowHeight(24);

        // 5. Populate Data Rows
        $currentRow = 8;
        foreach ($data as $item) {
            foreach ($this->columns as $col => $meta) {
                $val = $item->{$meta['key']} ?? null;
                $cell = $col . $currentRow;

                if ($meta['key'] === 'recorded_at' && $val) {
                    $sheet->setCellValue($cell, Carbon::parse($val)->format('Y-m-d H:i:s'));
                } elseif (is_numeric($val) && isset($meta['format'])) {
                    $sheet->setCellValue($cell, (float) $val);
                    $sheet->getStyle($cell)->getNumberFormat()->setFormatCode($meta['format']);
                } else {
                    $sheet->setCellValue($cell, $val ?? '-');
                }

                // Alignment
                $align = match ($meta['align']) {
                    'right' => Alignment::HORIZONTAL_RIGHT,
                    'center' => Alignment::HORIZONTAL_CENTER,
                    default => Alignment::HORIZONTAL_LEFT,
                };
                $sheet->getStyle($cell)->getAlignment()->setHorizontal($align)->setVertical(Alignment::VERTICAL_CENTER);
            }

            // Zebra striping
            if ($currentRow % 2 === 0) {
                $sheet->getStyle("A{$currentRow}:AB{$currentRow}")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FFF8FAFC');
            }
            $sheet->getRowDimension($currentRow)->setRowHeight(20);
            $currentRow++;
        }

        // If no data
        if ($data->isEmpty()) {
            $sheet->setCellValue('A8', 'Tidak ada data telemetry yang ditemukan pada rentang waktu yang dipilih.');
            $sheet->mergeCells('A8:AB8');
            $sheet->getStyle('A8')->getFont()->setItalic(true)->setColor(new \PhpOffice\PhpSpreadsheet\Style\Color('FF64748B'));
            $sheet->getStyle('A8')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getRowDimension(8)->setRowHeight(26);
            $currentRow = 9;
        }

        // Apply grid borders to table
        $lastRow = max(8, $currentRow - 1);
        $sheet->getStyle("A6:AB{$lastRow}")->getBorders()->getAllBorders()->setBorderStyle(Border::BORDER_THIN)->getColor()->setARGB('FFE2E8F0');
        $sheet->getStyle("A7:AB7")->getBorders()->getBottom()->setBorderStyle(Border::BORDER_MEDIUM)->getColor()->setARGB('FF0F172A');

        // Freeze panes so headers stay visible when scrolling
        $sheet->freezePane('A8');
    }

    /**
     * Generate and stream PDF report.
     */
    public function exportPdf(string $panel, string $startDate, string $endDate, Collection $acData, Collection $lvmdpData)
    {
        $periodText = ($startDate === $endDate) ? $startDate : "{$startDate} s/d {$endDate}";

        // Calculate basic statistics for AC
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
                'avg_pf' => round($data->avg('pf_total'), 3),
                'avg_freq' => round($data->avg('freq'), 2),
                'first_time' => $data->first()?->recorded_at,
                'last_time' => $data->last()?->recorded_at,
            ];
        };

        $acStats = ($panel === 'ac' || $panel === 'both') ? $calcStats($acData) : null;
        $lvmdpStats = ($panel === 'lvmdp' || $panel === 'both') ? $calcStats($lvmdpData) : null;

        $pdfData = [
            'panel' => $panel,
            'startDate' => $startDate,
            'endDate' => $endDate,
            'periodText' => $periodText,
            'printedAt' => Carbon::now()->format('d/m/Y H:i:s') . ' WIB',
            'acData' => $acData,
            'lvmdpData' => $lvmdpData,
            'acStats' => $acStats,
            'lvmdpStats' => $lvmdpStats,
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
            'ac' => 'Panel_AC',
            'lvmdp' => 'Panel_LVMDP',
            default => 'Kedua_Panel',
        };

        $rangeLabel = ($startDate === $endDate)
            ? $startDate
            : "{$startDate}_sd_{$endDate}";

        return "Laporan_Telemetri_{$panelLabel}_{$rangeLabel}.{$extension}";
    }
}
