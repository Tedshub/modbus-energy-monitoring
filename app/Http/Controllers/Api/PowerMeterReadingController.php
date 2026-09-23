<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PowerMeterReading;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class PowerMeterReadingController extends Controller
{
    /**
     * Display a listing of recent power meter readings.
     */
    public function index(Request $request): JsonResponse
    {
        $limit = min((int) $request->query('limit', 50), 200);

        $readings = PowerMeterReading::query()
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

        // Helper to grab key case-insensitively
        $getVal = function (array $keys) use ($request) {
            foreach ($keys as $k) {
                if ($request->has($k) && $request->input($k) !== null && $request->input($k) !== '') {
                    return $request->input($k);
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
            'raw_data' => $payload,
            'recorded_at' => $recordedAt,
        ];

        // Validasi numeric untuk kolom telemetry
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

        $reading = PowerMeterReading::create([
            ...$validated,
            'raw_data' => $formatted['raw_data'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Power meter reading recorded successfully.',
            'data' => $reading,
        ], 201);
    }

    /**
     * Get the latest single power meter reading.
     */
    public function latest(): JsonResponse
    {
        $reading = PowerMeterReading::query()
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
}
