<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DeviceStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeviceStatusController extends Controller
{
    /**
     * Get the current device status.
     */
    public function show(): JsonResponse
    {
        $status = DeviceStatus::current();

        // Check if heartbeat timed out while database flag is still online
        $actuallyOnline = $status->isActuallyOnline();
        if ($status->is_online && ! $actuallyOnline) {
            $status->is_online = false;
            $status->save();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $status->id,
                'is_online' => $actuallyOnline ? 1 : 0,
                'status_label' => $actuallyOnline ? 'ONLINE' : 'OFFLINE',
                'device_name' => $status->device_name,
                'last_heartbeat_at' => $status->last_heartbeat_at?->toIso8601String(),
                'seconds_since_last_heartbeat' => $status->seconds_since_last_heartbeat,
                'last_sync_at' => $status->last_sync_at?->toIso8601String(),
                'updated_at' => $status->updated_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Receive periodic heartbeat ping from Python app.
     */
    public function heartbeat(Request $request): JsonResponse
    {
        $deviceName = $request->input('device_name', 'FORT FCN300-3E4Y');
        $status = DeviceStatus::recordHeartbeat($deviceName, $request->ip());

        return response()->json([
            'success' => true,
            'message' => 'Heartbeat received successfully.',
            'data' => [
                'id' => $status->id,
                'is_online' => 1,
                'status_label' => 'ONLINE',
                'device_name' => $status->device_name,
                'last_heartbeat_at' => $status->last_heartbeat_at?->toIso8601String(),
                'updated_at' => $status->updated_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Explicitly record device shutdown/offline status.
     */
    public function offline(): JsonResponse
    {
        $status = DeviceStatus::recordOffline();

        return response()->json([
            'success' => true,
            'message' => 'Device status updated to offline.',
            'data' => [
                'id' => $status->id,
                'is_online' => 0,
                'status_label' => 'OFFLINE',
                'device_name' => $status->device_name,
                'last_heartbeat_at' => $status->last_heartbeat_at?->toIso8601String(),
                'updated_at' => $status->updated_at?->toIso8601String(),
            ],
        ]);
    }
}
