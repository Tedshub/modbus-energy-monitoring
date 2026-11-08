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
        $buildQuery = function (string $deviceName) use ($sort, $search) {
            $q = PowerMeterReading::query()
                ->where('device_name', $deviceName);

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

        // Panel Distribusi AC Readings
        $acReadings = $buildQuery('Panel Distribusi AC')->paginate($perPage, ['*'], 'ac_page')->withQueryString();

        // Panel LVMDP Readings
        $lvmdpReadings = $buildQuery('Panel LVMDP')->paginate($perPage, ['*'], 'lvmdp_page')->withQueryString();

        $acTotal = PowerMeterReading::where('device_name', 'Panel Distribusi AC')->count();
        $lvmdpTotal = PowerMeterReading::where('device_name', 'Panel LVMDP')->count();

        $props = [
            'acData' => $acReadings,
            'lvmdpData' => $lvmdpReadings,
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
     * Export telemetry report based on selected panel, date range, and format (excel or pdf).
     */
    public function export(Request $request, PowerMeterReportService $reportService)
    {
        $validated = $request->validate([
            'start_date' => 'required|date_format:Y-m-d',
            'end_date' => 'required|date_format:Y-m-d|after_or_equal:start_date',
            'panel' => 'nullable|in:ac,lvmdp,both',
            'format' => 'nullable|in:excel,pdf',
        ]);

        $panel = $validated['panel'] ?? 'ac';
        $format = $validated['format'] ?? 'excel';
        $startDate = $validated['start_date'];
        $endDate = $validated['end_date'];

        // Helper to query panel records strictly within required date range
        $getRecords = function (string $deviceName) use ($startDate, $endDate) {
            return PowerMeterReading::query()
                ->where('device_name', $deviceName)
                ->where('recorded_at', '>=', $startDate . ' 00:00:00')
                ->where('recorded_at', '<=', $endDate . ' 23:59:59')
                ->orderBy('recorded_at', 'asc')
                ->get();
        };

        $acData = ($panel === 'ac' || $panel === 'both') ? $getRecords('Panel Distribusi AC') : collect();
        $lvmdpData = ($panel === 'lvmdp' || $panel === 'both') ? $getRecords('Panel LVMDP') : collect();

        if ($format === 'pdf') {
            return $reportService->exportPdf($panel, $startDate, $endDate, $acData, $lvmdpData);
        }

        return $reportService->exportExcel($panel, $startDate, $endDate, $acData, $lvmdpData);
    }
}
