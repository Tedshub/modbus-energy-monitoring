<?php

namespace Tests\Feature\Api;

use App\Models\DeviceStatus;
use App\Models\PowerMeterReading;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DeviceStatusAndSyncTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_retrieve_initial_device_status_as_offline(): void
    {
        $response = $this->getJson('/api/device-status');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => 1,
                    'is_online' => 0,
                    'status_label' => 'OFFLINE',
                ],
            ]);
    }

    public function test_heartbeat_updates_device_status_to_online(): void
    {
        $response = $this->postJson('/api/device-status/heartbeat', [
            'device_name' => 'FORT FCN300-3E4Y (Test)',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => 1,
                    'is_online' => 1,
                    'status_label' => 'ONLINE',
                    'device_name' => 'FORT FCN300-3E4Y (Test)',
                ],
            ]);

        $this->assertDatabaseHas('device_statuses', [
            'id' => 1,
            'is_online' => 1,
        ]);
        $this->assertEquals(1, DeviceStatus::count(), 'Table must always retain exactly 1 row');
    }

    public function test_offline_explicit_call_marks_device_offline(): void
    {
        // First set to online
        $this->postJson('/api/device-status/heartbeat');

        // Then mark offline
        $response = $this->postJson('/api/device-status/offline');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => 1,
                    'is_online' => 0,
                    'status_label' => 'OFFLINE',
                ],
            ]);

        $this->assertDatabaseHas('device_statuses', [
            'id' => 1,
            'is_online' => 0,
        ]);
        $this->assertEquals(1, DeviceStatus::count(), 'Table must always retain exactly 1 row');
    }

    public function test_device_auto_marks_offline_when_heartbeat_times_out(): void
    {
        // Simulate heartbeat 30 seconds ago
        $status = DeviceStatus::current();
        $status->is_online = true;
        $status->last_heartbeat_at = Carbon::now()->subSeconds(30);
        $status->save();

        $response = $this->getJson('/api/device-status');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => 1,
                    'is_online' => 0,
                    'status_label' => 'OFFLINE',
                ],
            ]);
    }

    public function test_batch_sync_multiple_offline_readings(): void
    {
        $payload = [
            'readings' => [
                [
                    'timestamp' => '2026-09-24 12:00:00',
                    'V_R' => 220.1,
                    'V_S' => 220.2,
                    'V_T' => 220.3,
                    'A_R' => 5.1,
                    'kW_Total' => 3.2,
                ],
                [
                    'timestamp' => '2026-09-24 12:05:00',
                    'V_R' => 221.0,
                    'V_S' => 221.1,
                    'V_T' => 221.2,
                    'A_R' => 5.2,
                    'kW_Total' => 3.3,
                ],
            ],
        ];

        $response = $this->postJson('/api/power-meter-readings/sync', $payload);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'synced_count' => 2,
            ]);

        $this->assertEquals(2, PowerMeterReading::count());

        // Verify last_sync_at was recorded
        $deviceStatus = DeviceStatus::current();
        $this->assertNotNull($deviceStatus->last_sync_at);
    }
}
