<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeviceStatus;
use App\Models\PowerMeterReading;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class PowerMeterReadingController extends Controller
{
    /**
     * Display a listing of recent power meter readings.
     */
    public function index(Request $request): JsonResponse
    {
        $limit = min((int) $request->query('limit', 50), 500);

        $query = PowerMeterReading::query();

        if ($request->has('device_name') && filled($request->query('device_name'))) {
            $dev = $request->query('device_name');
            if ($dev === 'Panel A') {
                $query->whereIn('device_name', ['Panel A', 'Panel LVMDP']);
            } elseif ($dev === 'Panel B') {
                $query->whereIn('device_name', ['Panel B', 'Panel Distribusi AC']);
            } else {
                $query->where('device_name', $dev);
            }
        }

        if ($request->has('slave_id') && filled($request->query('slave_id'))) {
            $query->where('slave_id', (int) $request->query('slave_id'));
        }

        $readings = $query
            ->latest('recorded_at')
            ->latest('id')
            ->paginate($limit);

        return response()->json([
            'success' => true,
            'data' => $readings->items(),
            'meta' => [
                'current_page' => $readings->currentPage(),
                'per_page' => $readings->perPage(),
                'total' => $readings->total(),
                'last_page' => $readings->lastPage(),
            ],
        ]);
    }

    /**
     * Store a newly created power meter reading in storage.
     */
    public function store(Request $request): JsonResponse
    {
        $payload = $request->all();
        $formatted = $this->formatReading($payload);

        $reading = PowerMeterReading::create([
            ...$formatted['attributes'],
            'raw_data' => $payload,
        ]);

        // Record last successful sync timestamp
        DeviceStatus::recordSync();

        return response()->json([
            'success' => true,
            'message' => 'Power meter reading recorded successfully.',
            'data' => $reading,
        ], 201);
    }

    /**
     * Batch synchronize multiple offline-buffered readings.
     *
     * Menggunakan logika "skip jika sudah ada" berdasarkan kombinasi unik
     * (device_name, slave_id, recorded_at) untuk mencegah duplikasi data
     * saat sync diulang (misalnya karena gagal di tengah jalan atau race condition).
     */
    public function sync(Request $request): JsonResponse
    {
        // Support array directly or wrapped in "readings" / "data"
        $items = $request->input('readings')
            ?? $request->input('data')
            ?? ($request->isJson() && is_array($request->json()->all()) && array_is_list($request->json()->all()) ? $request->json()->all() : null);

        if (empty($items) || ! is_array($items)) {
            return response()->json([
                'success' => false,
                'message' => 'No readings payload provided for sync.',
            ], 422);
        }

        $created  = [];
        $skipped  = 0;

        DB::transaction(function () use ($items, &$created, &$skipped) {
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }

                $formatted = $this->formatReading($item);
                $attrs     = $formatted['attributes'];

                // Cek apakah kombinasi (device_name + slave_id + recorded_at) sudah ada.
                // Jika sudah ada → lewati (skip) untuk mencegah duplikasi.
                $exists = PowerMeterReading::where('device_name', $attrs['device_name'])
                    ->where('slave_id', $attrs['slave_id'])
                    ->where('recorded_at', $attrs['recorded_at'])
                    ->exists();

                if ($exists) {
                    $skipped++;
                    continue;
                }

                $reading = PowerMeterReading::create([
                    ...$attrs,
                    'raw_data' => $item,
                ]);

                $created[] = [
                    'id'          => $reading->id,
                    'timestamp'   => $item['timestamp'] ?? $item['Timestamp'] ?? $reading->recorded_at?->format('Y-m-d H:i:s'),
                    'recorded_at' => $reading->recorded_at?->format('Y-m-d H:i:s'),
                ];
            }
        });

        // Record last sync
        DeviceStatus::recordSync();

        return response()->json([
            'success'       => true,
            'message'       => 'Successfully synchronized ' . count($created) . ' reading(s).' . ($skipped > 0 ? " ({$skipped} duplicate(s) skipped)" : ''),
            'synced_count'  => count($created),
            'skipped_count' => $skipped,
            'synced_items'  => $created,
        ], 200);
    }


    /**
     * Get the latest single power meter reading.
     */
    public function latest(Request $request): JsonResponse
    {
        $query = PowerMeterReading::query();

        if ($request->has('device_name') && filled($request->query('device_name'))) {
            $dev = $request->query('device_name');
            if ($dev === 'Panel A') {
                $query->whereIn('device_name', ['Panel A', 'Panel LVMDP']);
            } elseif ($dev === 'Panel B') {
                $query->whereIn('device_name', ['Panel B', 'Panel Distribusi AC']);
            } else {
                $query->where('device_name', $dev);
            }
        }

        if ($request->has('slave_id') && filled($request->query('slave_id'))) {
            $query->where('slave_id', (int) $request->query('slave_id'));
        }

        $reading = $query
            ->latest('recorded_at')
            ->latest('id')
            ->first();

        if (! $reading) {
            return response()->json([
                'success' => false,
                'message' => 'No power meter readings found.',
                'data' => null,
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $reading,
        ]);
    }

    /**
     * Get aggregated average power meter telemetry for charts (Day, Week, Month, Year).
     */
    public function analytics(Request $request): JsonResponse
    {
        $period = $request->query('period', 'day');
        if (! in_array($period, ['day', 'week', 'month', 'year'])) {
            $period = 'day';
        }

        $panelsMeta = [
            'ac' => [
                'name' => 'Panel B',
                'device_name' => 'Panel B',
                'device_names' => ['Panel B', 'Panel Distribusi AC'],
                'slave_id' => 1,
                'port' => 'COM3',
                'color' => '#0284c7', // Sky-600
                'badge' => 'COM Kecil (Panel B)',
            ],
            'lvmdp' => [
                'name' => 'Panel A',
                'device_name' => 'Panel A',
                'device_names' => ['Panel A', 'Panel LVMDP'],
                'slave_id' => 2,
                'port' => 'COM8',
                'color' => '#6366f1', // Indigo-500
                'badge' => 'COM Besar (Panel A)',
            ],
        ];

        $now = Carbon::now();
        $slots = [];
        $startDate = null;
        $endDate = $now->copy();

        switch ($period) {
            case 'day':
                // 24 Jam Terakhir: Slot per 1 jam
                $startDate = $now->copy()->subHours(23)->startOfHour();
                for ($h = 0; $h < 24; $h++) {
                    $slotStart = $startDate->copy()->addHours($h);
                    $key = $slotStart->format('Y-m-d H:00');
                    $slots[$key] = [
                        'label' => $slotStart->format('H:00'),
                        'full_label' => $slotStart->format('d M, H:00') . ' - ' . $slotStart->copy()->addHour()->format('H:00'),
                        'start' => $slotStart,
                        'end' => $slotStart->copy()->endOfHour(),
                    ];
                }
                $periodTitle = 'Data Rata-Rata Per Jam (24 Jam Terakhir)';
                break;

            case 'week':
                // 7 Hari Terakhir: Slot per hari
                $startDate = $now->copy()->subDays(6)->startOfDay();
                for ($d = 0; $d < 7; $d++) {
                    $slotStart = $startDate->copy()->addDays($d);
                    $key = $slotStart->format('Y-m-d');
                    $slots[$key] = [
                        'label' => $slotStart->translatedFormat('D, d M'),
                        'full_label' => $slotStart->translatedFormat('l, d F Y'),
                        'start' => $slotStart,
                        'end' => $slotStart->copy()->endOfDay(),
                    ];
                }
                $periodTitle = 'Data Rata-Rata Per Hari (7 Hari Terakhir)';
                break;

            case 'month':
                // 30 Hari Terakhir: Slot per hari
                $startDate = $now->copy()->subDays(29)->startOfDay();
                for ($d = 0; $d < 30; $d++) {
                    $slotStart = $startDate->copy()->addDays($d);
                    $key = $slotStart->format('Y-m-d');
                    $slots[$key] = [
                        'label' => $slotStart->format('d M'),
                        'full_label' => $slotStart->translatedFormat('l, d F Y'),
                        'start' => $slotStart,
                        'end' => $slotStart->copy()->endOfDay(),
                    ];
                }
                $periodTitle = 'Data Rata-Rata Per Hari (30 Hari Terakhir)';
                break;

            case 'year':
                // 12 Bulan Terakhir: Slot per bulan
                $startDate = $now->copy()->subMonths(11)->startOfMonth();
                for ($m = 0; $m < 12; $m++) {
                    $slotStart = $startDate->copy()->addMonths($m);
                    $key = $slotStart->format('Y-m');
                    $slots[$key] = [
                        'label' => $slotStart->translatedFormat('M Y'),
                        'full_label' => $slotStart->translatedFormat('F Y'),
                        'start' => $slotStart,
                        'end' => $slotStart->copy()->endOfMonth(),
                    ];
                }
                $periodTitle = 'Data Rata-Rata Per Bulan (12 Bulan Terakhir)';
                break;
        }

        $resultPanels = [];

        foreach ($panelsMeta as $panelKey => $meta) {
            // Ambil port & slave_id terbaru dari pembacaan terakhir panel ini
            $latestPanelRow = PowerMeterReading::query()
                ->whereIn('device_name', $meta['device_names'])
                ->latest('recorded_at')
                ->latest('id')
                ->first(['port', 'slave_id']);

            if ($latestPanelRow) {
                $meta['port'] = $latestPanelRow->port ?: '—';
                $meta['slave_id'] = $latestPanelRow->slave_id ?? $meta['slave_id'];
                $meta['badge'] = "{$meta['port']} ({$meta['name']})";
            } else {
                $meta['port'] = '—';
            }

            $readings = PowerMeterReading::query()
                ->whereIn('device_name', $meta['device_names'] ?? [$meta['device_name']])
                ->whereBetween('recorded_at', [$startDate, $endDate])
                ->get([
                    'id',
                    'v_r', 'v_s', 'v_t',
                    'a_r', 'a_s', 'a_t',
                    'kw_r', 'kw_s', 'kw_t', 'kw_total',
                    'kva_total', 'kvar_total', 'pf_total', 'freq',
                    'recorded_at',
                ]);

            $labels = [];
            $fullLabels = [];
            $avgKwSeries = [];
            $avgVSeries = [];
            $avgASeries = [];
            $avgPfSeries = [];
            $countsSeries = [];

            $slotBuckets = [];
            foreach ($slots as $k => $slotInfo) {
                $slotBuckets[$k] = [];
            }

            foreach ($readings as $reading) {
                if (! $reading->recorded_at) {
                    continue;
                }
                $rec = Carbon::parse($reading->recorded_at);

                switch ($period) {
                    case 'day':
                        $k = $rec->format('Y-m-d H:00');
                        break;
                    case 'week':
                    case 'month':
                        $k = $rec->format('Y-m-d');
                        break;
                    case 'year':
                        $k = $rec->format('Y-m');
                        break;
                }

                if (isset($slotBuckets[$k])) {
                    $slotBuckets[$k][] = $reading;
                }
            }

            foreach ($slots as $k => $slotInfo) {
                $labels[] = $slotInfo['label'];
                $fullLabels[] = $slotInfo['full_label'];
                $items = $slotBuckets[$k];
                $count = count($items);
                $countsSeries[] = $count;

                if ($count > 0) {
                    $sumKw = 0;
                    $sumV = 0;
                    $sumA = 0;
                    $sumPf = 0;

                    foreach ($items as $item) {
                        $sumKw += (float) ($item->kw_total ?? 0);
                        $avgVItem = (($item->v_r ?? 0) + ($item->v_s ?? 0) + ($item->v_t ?? 0)) / 3;
                        $sumV += $avgVItem;
                        $avgAItem = (($item->a_r ?? 0) + ($item->a_s ?? 0) + ($item->a_t ?? 0)) / 3;
                        $sumA += $avgAItem;
                        $sumPf += (float) ($item->pf_total ?? 0);
                    }

                    $avgKwSeries[] = round($sumKw / $count, 3);
                    $avgVSeries[] = round($sumV / $count, 2);
                    $avgASeries[] = round($sumA / $count, 3);
                    $avgPfSeries[] = round($sumPf / $count, 3);
                } else {
                    $avgKwSeries[] = null;
                    $avgVSeries[] = null;
                    $avgASeries[] = null;
                    $avgPfSeries[] = null;
                }
            }

            $nonNullKw = array_values(array_filter($avgKwSeries, fn ($val) => $val !== null));
            $nonNullV = array_values(array_filter($avgVSeries, fn ($val) => $val !== null));
            $nonNullA = array_values(array_filter($avgASeries, fn ($val) => $val !== null));
            $nonNullPf = array_values(array_filter($avgPfSeries, fn ($val) => $val !== null));

            $overallAvgKw = count($nonNullKw) > 0 ? round(array_sum($nonNullKw) / count($nonNullKw), 3) : 0;
            $maxKw = count($nonNullKw) > 0 ? round(max($nonNullKw), 3) : 0;
            $minKw = count($nonNullKw) > 0 ? round(min($nonNullKw), 3) : 0;
            $overallAvgV = count($nonNullV) > 0 ? round(array_sum($nonNullV) / count($nonNullV), 2) : 0;
            $overallAvgA = count($nonNullA) > 0 ? round(array_sum($nonNullA) / count($nonNullA), 3) : 0;
            $overallAvgPf = count($nonNullPf) > 0 ? round(array_sum($nonNullPf) / count($nonNullPf), 3) : 0;

            $resultPanels[$panelKey] = [
                'meta' => $meta,
                'labels' => $labels,
                'full_labels' => $fullLabels,
                'series' => [
                    'kw' => $avgKwSeries,
                    'voltage' => $avgVSeries,
                    'current' => $avgASeries,
                    'pf' => $avgPfSeries,
                    'counts' => $countsSeries,
                ],
                'summary' => [
                    'avg_kw' => $overallAvgKw,
                    'max_kw' => $maxKw,
                    'min_kw' => $minKw,
                    'avg_voltage' => $overallAvgV,
                    'avg_current' => $overallAvgA,
                    'avg_pf' => $overallAvgPf,
                    'total_readings' => $readings->count(),
                ],
            ];
        }

        return response()->json([
            'success' => true,
            'period' => $period,
            'period_title' => $periodTitle,
            'panels' => $resultPanels,
        ]);
    }

    /**
     * Normalize, validate, and format reading payload.
     */
    private function formatReading(array $payload): array
    {
        $getVal = function (array $keys) use ($payload) {
            foreach ($keys as $k) {
                if (array_key_exists($k, $payload) && $payload[$k] !== null && $payload[$k] !== '') {
                    return $payload[$k];
                }
            }

            return null;
        };

        $recordedAtRaw = $getVal(['recorded_at', 'timestamp', 'Timestamp']);
        $recordedAt = null;
        if ($recordedAtRaw) {
            try {
                $recordedAt = Carbon::parse($recordedAtRaw);
            } catch (\Throwable) {
                $recordedAt = now();
            }
        } else {
            $recordedAt = now();
        }

        $formatted = [
            'v_r' => $getVal(['v_r', 'V_R']),
            'v_s' => $getVal(['v_s', 'V_S']),
            'v_t' => $getVal(['v_t', 'V_T']),
            'a_r' => $getVal(['a_r', 'A_R']),
            'a_s' => $getVal(['a_s', 'A_S']),
            'a_t' => $getVal(['a_t', 'A_T']),
            'kw_r' => $getVal(['kw_r', 'kW_R', 'KW_R']),
            'kw_s' => $getVal(['kw_s', 'kW_S', 'KW_S']),
            'kw_t' => $getVal(['kw_t', 'kW_T', 'KW_T']),
            'kw_total' => $getVal(['kw_total', 'kW_Total', 'KW_TOTAL']),
            'kva_r' => $getVal(['kva_r', 'kVA_R', 'KVA_R']),
            'kva_s' => $getVal(['kva_s', 'kVA_S', 'KVA_S']),
            'kva_t' => $getVal(['kva_t', 'kVA_T', 'KVA_T']),
            'kva_total' => $getVal(['kva_total', 'kVA_Total', 'KVA_TOTAL']),
            'kvar_r' => $getVal(['kvar_r', 'kVAR_R', 'KVAR_R']),
            'kvar_s' => $getVal(['kvar_s', 'kVAR_S', 'KVAR_S']),
            'kvar_t' => $getVal(['kvar_t', 'kVAR_T', 'KVAR_T']),
            'kvar_total' => $getVal(['kvar_total', 'kVAR_Total', 'KVAR_TOTAL']),
            'pf_r' => $getVal(['pf_r', 'PF_R']),
            'pf_s' => $getVal(['pf_s', 'PF_S']),
            'pf_t' => $getVal(['pf_t', 'PF_T']),
            'pf_total' => $getVal(['pf_total', 'PF_Total', 'PF_TOTAL']),
            'freq' => $getVal(['freq', 'Freq', 'FREQ']),
            'device_name' => $getVal(['device_name', 'device', 'Device']) ?? 'FORT FCN300-3E4Y',
            'slave_id' => $getVal(['slave_id', 'slave', 'Slave_ID']) ?? 1,
            'port' => $getVal(['port', 'Port']),
            'recorded_at' => $recordedAt,
        ];

        $validated = validator($formatted, [
            'v_r' => 'nullable|numeric',
            'v_s' => 'nullable|numeric',
            'v_t' => 'nullable|numeric',
            'a_r' => 'nullable|numeric',
            'a_s' => 'nullable|numeric',
            'a_t' => 'nullable|numeric',
            'kw_r' => 'nullable|numeric',
            'kw_s' => 'nullable|numeric',
            'kw_t' => 'nullable|numeric',
            'kw_total' => 'nullable|numeric',
            'kva_r' => 'nullable|numeric',
            'kva_s' => 'nullable|numeric',
            'kva_t' => 'nullable|numeric',
            'kva_total' => 'nullable|numeric',
            'kvar_r' => 'nullable|numeric',
            'kvar_s' => 'nullable|numeric',
            'kvar_t' => 'nullable|numeric',
            'kvar_total' => 'nullable|numeric',
            'pf_r' => 'nullable|numeric',
            'pf_s' => 'nullable|numeric',
            'pf_t' => 'nullable|numeric',
            'pf_total' => 'nullable|numeric',
            'freq' => 'nullable|numeric',
            'device_name' => 'nullable|string|max:100',
            'slave_id' => 'nullable|integer',
            'port' => 'nullable|string|max:50',
            'recorded_at' => 'nullable|date',
        ])->validate();

        return [
            'attributes' => $validated,
        ];
    }
}
