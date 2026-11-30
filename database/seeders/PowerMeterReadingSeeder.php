<?php

namespace Database\Seeders;

use App\Models\DeviceStatus;
use App\Models\PowerMeterReading;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class PowerMeterReadingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Konfigurasi 2 panel listrik sesuai arsitektur dual power meter SICEKEL
        $panels = [
            [
                'device_name' => 'Panel B',
                'slave_id'    => 1,
                'port'        => 'COM3',
                'base_v'      => 221.5,
                'v_jitter'    => 2.0,
                'base_a'      => 6.2,
                'a_jitter'    => 1.5,
                'pf_min'      => 0.93,
                'pf_max'      => 0.97,
            ],
            [
                'device_name' => 'Panel A',
                'slave_id'    => 2,
                'port'        => 'COM8',
                'base_v'      => 228.0,
                'v_jitter'    => 2.0,
                'base_a'      => 24.5,
                'a_jitter'    => 4.0,
                'pf_min'      => 0.94,
                'pf_max'      => 0.99,
            ],
        ];

        $now = Carbon::now();
        $records = [];

        // Helper untuk generate 1 pembacaan realistis
        $generateReading = function (array $panel, Carbon $timestamp, float $loadMultiplier = 1.0) {
            $vR = round($panel['base_v'] + (mt_rand(-100, 100) / 100 * $panel['v_jitter']), 1);
            $vS = round($panel['base_v'] + (mt_rand(-100, 100) / 100 * $panel['v_jitter']), 1);
            $vT = round($panel['base_v'] + (mt_rand(-100, 100) / 100 * $panel['v_jitter']), 1);

            $aR = round(max(0.5, ($panel['base_a'] + (mt_rand(-100, 100) / 100 * $panel['a_jitter'])) * $loadMultiplier), 1);
            $aS = round(max(0.5, ($panel['base_a'] + (mt_rand(-100, 100) / 100 * $panel['a_jitter'])) * $loadMultiplier), 1);
            $aT = round(max(0.5, ($panel['base_a'] + (mt_rand(-100, 100) / 100 * $panel['a_jitter'])) * $loadMultiplier), 1);

            $pfR = round(mt_rand((int) ($panel['pf_min'] * 1000), (int) ($panel['pf_max'] * 1000)) / 1000, 3);
            $pfS = round(mt_rand((int) ($panel['pf_min'] * 1000), (int) ($panel['pf_max'] * 1000)) / 1000, 3);
            $pfT = round(mt_rand((int) ($panel['pf_min'] * 1000), (int) ($panel['pf_max'] * 1000)) / 1000, 3);
            $pfTotal = round(($pfR + $pfS + $pfT) / 3, 3);

            $kvaR = round(($vR * $aR) / 1000, 2);
            $kvaS = round(($vS * $aS) / 1000, 2);
            $kvaT = round(($vT * $aT) / 1000, 2);
            $kvaTotal = round($kvaR + $kvaS + $kvaT, 2);

            $kwR = round($kvaR * $pfR, 2);
            $kwS = round($kvaS * $pfS, 2);
            $kwT = round($kvaT * $pfT, 2);
            $kwTotal = round($kwR + $kwS + $kwT, 2);

            $kvarR = round(sqrt(max(0, ($kvaR ** 2) - ($kwR ** 2))), 2);
            $kvarS = round(sqrt(max(0, ($kvaS ** 2) - ($kwS ** 2))), 2);
            $kvarT = round(sqrt(max(0, ($kvaT ** 2) - ($kwT ** 2))), 2);
            $kvarTotal = round($kvarR + $kvarS + $kvarT, 2);

            $freq = round(50.0 + (mt_rand(-12, 12) / 100), 2);

            $rawData = [
                'Timestamp'  => $timestamp->format('Y-m-d H:i:s'),
                'V_R'        => $vR,
                'V_S'        => $vS,
                'V_T'        => $vT,
                'A_R'        => $aR,
                'A_S'        => $aS,
                'A_T'        => $aT,
                'kW_R'       => $kwR,
                'kW_S'       => $kwS,
                'kW_T'       => $kwT,
                'kW_Total'   => $kwTotal,
                'kVA_R'      => $kvaR,
                'kVA_S'      => $kvaS,
                'kVA_T'      => $kvaT,
                'kVA_Total'  => $kvaTotal,
                'kVAR_R'     => $kvarR,
                'kVAR_S'     => $kvarS,
                'kVAR_T'     => $kvarT,
                'kVAR_Total' => $kvarTotal,
                'PF_R'       => $pfR,
                'PF_S'       => $pfS,
                'PF_T'       => $pfT,
                'PF_Total'   => $pfTotal,
                'Freq'       => $freq,
                'device_name' => $panel['device_name'],
                'slave_id'    => $panel['slave_id'],
                'port'        => $panel['port'],
            ];

            return [
                'v_r'         => $vR,
                'v_s'         => $vS,
                'v_t'         => $vT,
                'a_r'         => $aR,
                'a_s'         => $aS,
                'a_t'         => $aT,
                'kw_r'        => $kwR,
                'kw_s'        => $kwS,
                'kw_t'        => $kwT,
                'kw_total'    => $kwTotal,
                'kva_r'       => $kvaR,
                'kva_s'       => $kvaS,
                'kva_t'       => $kvaT,
                'kva_total'   => $kvaTotal,
                'kvar_r'      => $kvarR,
                'kvar_s'      => $kvarS,
                'kvar_t'      => $kvarT,
                'kvar_total'  => $kvarTotal,
                'pf_r'        => $pfR,
                'pf_s'        => $pfS,
                'pf_t'        => $pfT,
                'pf_total'    => $pfTotal,
                'freq'        => $freq,
                'device_name' => $panel['device_name'],
                'slave_id'    => $panel['slave_id'],
                'port'        => $panel['port'],
                'raw_data'    => json_encode($rawData),
                'recorded_at' => $timestamp->toDateTimeString(),
                'created_at'  => $timestamp->toDateTimeString(),
                'updated_at'  => $timestamp->toDateTimeString(),
            ];
        };

        foreach ($panels as $panel) {
            // 1. Data 24 Jam Terakhir (per 30 menit) -> untuk filter "Per Hari"
            for ($h = 47; $h >= 0; $h--) {
                $t = $now->copy()->subMinutes($h * 30)->subSeconds(rand(0, 30));
                // Jam kerja (08:00 - 17:00) beban lebih tinggi
                $hour = (int) $t->format('H');
                $isWorkHour = ($hour >= 8 && $hour <= 17);
                $loadMult = $isWorkHour ? (1.0 + (mt_rand(10, 30) / 100)) : (0.65 + (mt_rand(-10, 10) / 100));
                $records[] = $generateReading($panel, $t, $loadMult);
            }

            // 2. Data 30 Hari Terakhir (3 titik per hari di jam 09:00, 14:00, 20:00) -> untuk filter "Per Minggu" & "Per Bulan"
            for ($d = 29; $d >= 1; $d--) {
                foreach ([9, 14, 20] as $hour) {
                    $t = $now->copy()->subDays($d)->setTime($hour, rand(5, 50), rand(0, 59));
                    $isWeekend = $t->isWeekend();
                    $loadMult = $isWeekend ? 0.6 : ($hour === 20 ? 0.75 : 1.15);
                    $records[] = $generateReading($panel, $t, $loadMult);
                }
            }

            // 3. Data 12 Bulan Terakhir (3 titik per bulan) -> untuk filter "Per Tahun"
            for ($m = 11; $m >= 1; $m--) {
                foreach ([5, 15, 25] as $day) {
                    $t = $now->copy()->subMonths($m)->setDay(min($day, 28))->setTime(11, rand(0, 59), 0);
                    $loadMult = 0.95 + (mt_rand(-15, 25) / 100);
                    $records[] = $generateReading($panel, $t, $loadMult);
                }
            }
        }

        // Insert dalam batch agar cepat dan efisien
        foreach (array_chunk($records, 100) as $chunk) {
            PowerMeterReading::insert($chunk);
        }

        // Update status perangkat agar sinkron dan online
        if (class_exists(DeviceStatus::class)) {
            DeviceStatus::recordHeartbeat('Panel B', '192.168.1.92');
            DeviceStatus::recordSync();
        }
    }
}
