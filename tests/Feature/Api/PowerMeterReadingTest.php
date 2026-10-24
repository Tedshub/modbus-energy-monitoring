<?php

namespace Tests\Feature\Api;

use App\Models\PowerMeterReading;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PowerMeterReadingTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_store_power_meter_reading_with_modbus_register_keys(): void
    {
        $payload = [
            'device_name' => 'FORT FCN300-3E4Y',
            'slave_id' => 1,
            'port' => 'COM3',
            'timestamp' => '2026-09-24 10:15:00',
            'V_R' => 220.5,
            'V_S' => 221.2,
            'V_T' => 219.8,
            'A_R' => 5.432,
            'A_S' => 5.310,
            'A_T' => 5.401,
            'kW_Total' => 3.521,
            'kVA_Total' => 3.650,
            'kVAR_Total' => 0.950,
            'PF_Total' => 0.965,
            'Freq' => 50.02,
        ];

        $response = $this->postJson('/api/power-meter-readings', $payload);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Power meter reading recorded successfully.',
                'data' => [
                    'device_name' => 'FORT FCN300-3E4Y',
                    'slave_id' => 1,
                    'port' => 'COM3',
                    'v_r' => 220.5,
                    'v_s' => 221.2,
                    'v_t' => 219.8,
                    'a_r' => 5.432,
                    'kw_total' => 3.521,
                    'pf_total' => 0.965,
                    'freq' => 50.02,
                ],
            ]);

        $this->assertDatabaseHas('power_meter_readings', [
            'device_name' => 'FORT FCN300-3E4Y',
            'slave_id' => 1,
            'port' => 'COM3',
            'v_r' => 220.5,
            'kw_total' => 3.521,
        ]);
    }

    public function test_can_retrieve_power_meter_readings_index(): void
    {
        PowerMeterReading::create([
            'device_name' => 'FORT FCN300-3E4Y',
            'v_r' => 220.0,
            'kw_total' => 1.5,
            'recorded_at' => now(),
        ]);

        $response = $this->getJson('/api/power-meter-readings');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ])
            ->assertJsonCount(1, 'data');
    }

    public function test_can_retrieve_latest_power_meter_reading(): void
    {
        PowerMeterReading::create([
            'device_name' => 'OLD_METER',
            'v_r' => 210.0,
            'recorded_at' => now()->subMinutes(10),
        ]);

        PowerMeterReading::create([
            'device_name' => 'NEW_METER',
            'v_r' => 225.0,
            'recorded_at' => now(),
        ]);

        $response = $this->getJson('/api/power-meter-readings/latest');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'device_name' => 'NEW_METER',
                    'v_r' => 225.0,
                ],
            ]);
    }

    public function test_can_filter_readings_by_device_name_and_slave_id(): void
    {
        PowerMeterReading::create([
            'device_name' => 'Power Meter 1',
            'slave_id' => 1,
            'v_r' => 220.0,
            'recorded_at' => now()->subMinutes(2),
        ]);

        PowerMeterReading::create([
            'device_name' => 'Power Meter 2',
            'slave_id' => 2,
            'v_r' => 228.0,
            'recorded_at' => now()->subMinute(),
        ]);

        // Test filter index
        $resMeter1 = $this->getJson('/api/power-meter-readings?device_name=Power Meter 1');
        $resMeter1->assertStatus(200)->assertJsonCount(1, 'data');
        $this->assertEquals('Power Meter 1', $resMeter1->json('data.0.device_name'));

        // Test filter latest
        $resLatestMeter1 = $this->getJson('/api/power-meter-readings/latest?device_name=Power Meter 1');
        $resLatestMeter1->assertStatus(200);
        $this->assertEquals(220.0, $resLatestMeter1->json('data.v_r'));

        $resLatestMeter2 = $this->getJson('/api/power-meter-readings/latest?slave_id=2');
        $resLatestMeter2->assertStatus(200);
        $this->assertEquals(228.0, $resLatestMeter2->json('data.v_r'));
    }
}

