<?php

namespace App\Http\Controllers;

use App\Models\PowerMeterReading;
use App\Services\PowerMeterReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RowDataController extends Controller
{
    /**
     * Display the Row Data page with readings for AC and LVMDP panels.
     */
    public function index(Request $request)
    {
        $perPage = (int) $request->query('per_page', 25);
        if (! in_array($perPage, [25, 50, 100, 500])) {
            $perPage = 25;
        }

        $sort = strtolower($request->query('sort', 'desc')) === 'asc' ? 'asc' : 'desc';
        $activePanel = $request->query('panel', 'ac');
        if (! in_array($activePanel, ['ac', 'lvmdp', 'both'])) {
            $activePanel = 'ac';
        }

        $search = $request->query('search', '');

        // Query builder helper for each panel
        $buildQuery = function (array|string $deviceNames) use ($sort, $search) {
            $q = PowerMeterReading::query()
                ->whereIn('device_name', (array) $deviceNames);

            if (! empty($search)) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('port', 'like', "%{$search}%")
                        ->orWhere('slave_id', 'like', "%{$search}%")
                        ->orWhere('recorded_at', 'like', "%{$search}%")
                        ->orWhere('id', 'like', "%{$search}%");
                });
            }

            return $q->orderBy('recorded_at', $sort)
                ->orderBy('id', $sort);
        };

        // Panel B Readings (sebelumnya Panel Distribusi AC)
        $acReadings = $buildQuery(['Panel B', 'Panel Distribusi AC'])->paginate($perPage, ['*'], 'ac_page')->withQueryString();

        // Panel A Readings (sebelumnya Panel LVMDP)
        $lvmdpReadings = $buildQuery(['Panel A', 'Panel LVMDP'])->paginate($perPage, ['*'], 'lvmdp_page')->withQueryString();

        // Gabungan Panel A & Panel B (terurut sesuai waktu pembacaan)
        $bothReadings = $buildQuery(['Panel A', 'Panel LVMDP', 'Panel B', 'Panel Distribusi AC'])->paginate($perPage, ['*'], 'both_page')->withQueryString();

        $acTotal = PowerMeterReading::whereIn('device_name', ['Panel B', 'Panel Distribusi AC'])->count();
        $lvmdpTotal = PowerMeterReading::whereIn('device_name', ['Panel A', 'Panel LVMDP'])->count();

        $latestAc = PowerMeterReading::whereIn('device_name', ['Panel B', 'Panel Distribusi AC'])
            ->latest('recorded_at')
            ->latest('id')
            ->first(['port', 'slave_id']);

        $latestLvmdp = PowerMeterReading::whereIn('device_name', ['Panel A', 'Panel LVMDP'])
            ->latest('recorded_at')
            ->latest('id')
            ->first(['port', 'slave_id']);

        $props = [
            'acData' => $acReadings,
            'lvmdpData' => $lvmdpReadings,
            'bothData' => $bothReadings,
            'panelMeta' => [
                'ac' => [
                    'port' => $latestAc?->port ?: '—',
                    'slave_id' => $latestAc?->slave_id ?? 1,
                ],
                'lvmdp' => [
                    'port' => $latestLvmdp?->port ?: '—',
                    'slave_id' => $latestLvmdp?->slave_id ?? 1,
                ],
            ],
            'counts' => [
                'ac' => $acTotal,
                'lvmdp' => $lvmdpTotal,
                'total' => $acTotal + $lvmdpTotal,
            ],
            'filters' => [
                'per_page' => $perPage,
                'sort' => $sort,
                'panel' => $activePanel,
                'search' => $search,
            ],
        ];

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                ...$props,
            ]);
        }

        return Inertia::render('RowData', $props);
    }

    /**
     * Export telemetry report based on selected panel, date range, and format (excel, pdf, or csv).
     */
    public function export(Request $request, PowerMeterReportService $reportService)
    {
        @ini_set('memory_limit', '512M');
        @set_time_limit(300);

        $validated = $request->validate([
            'start_date' => 'required|date_format:Y-m-d',
            'end_date' => 'required|date_format:Y-m-d|after_or_equal:start_date',
            'panel' => 'nullable|in:ac,lvmdp,both',
            'format' => 'nullable|in:excel,pdf,csv',
        ]);

        $panel = $validated['panel'] ?? 'ac';
        $format = $validated['format'] ?? 'excel';
        $startDate = $validated['start_date'];
        $endDate = $validated['end_date'];

        // Only select required telemetry columns, omitting heavy raw_data JSON for memory efficiency
        $columns = [
            'id', 'recorded_at', 'device_name', 'slave_id', 'port',
            'v_r', 'v_s', 'v_t',
            'a_r', 'a_s', 'a_t',
            'kw_r', 'kw_s', 'kw_t', 'kw_total',
            'kva_r', 'kva_s', 'kva_t', 'kva_total',
            'kvar_r', 'kvar_s', 'kvar_t', 'kvar_total',
            'pf_r', 'pf_s', 'pf_t', 'pf_total',
            'freq',
        ];

        // Helper to query panel records strictly within required date range
        $getRecords = function (array|string $deviceNames) use ($startDate, $endDate, $columns) {
            return PowerMeterReading::query()
                ->select($columns)
                ->whereIn('device_name', (array) $deviceNames)
                ->where('recorded_at', '>=', $startDate . ' 00:00:00')
                ->where('recorded_at', '<=', $endDate . ' 23:59:59')
                ->orderBy('recorded_at', 'asc')
                ->get();
        };

        $acData = ($panel === 'ac' || $panel === 'both') ? $getRecords(['Panel B', 'Panel Distribusi AC']) : collect();
        $lvmdpData = ($panel === 'lvmdp' || $panel === 'both') ? $getRecords(['Panel A', 'Panel LVMDP']) : collect();

        if ($format === 'pdf') {
            return $reportService->exportPdf($panel, $startDate, $endDate, $acData, $lvmdpData);
        }

        if ($format === 'csv') {
            return $reportService->exportCsv($panel, $startDate, $endDate, $acData, $lvmdpData);
        }

        return $reportService->exportExcel($panel, $startDate, $endDate, $acData, $lvmdpData);
    }
}
