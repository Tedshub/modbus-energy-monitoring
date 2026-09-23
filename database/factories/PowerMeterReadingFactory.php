<?php

namespace Database\Factories;

use App\Models\PowerMeterReading;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PowerMeterReading>
 */
class PowerMeterReadingFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'v_r' => fake()->randomFloat(2, 215, 230),
            'v_s' => fake()->randomFloat(2, 215, 230),
            'v_t' => fake()->randomFloat(2, 215, 230),
            'a_r' => fake()->randomFloat(3, 1, 10),
            'a_s' => fake()->randomFloat(3, 1, 10),
            'a_t' => fake()->randomFloat(3, 1, 10),
            'kw_total' => fake()->randomFloat(3, 1, 5),
            'kva_total' => fake()->randomFloat(3, 1, 6),
            'kvar_total' => fake()->randomFloat(3, 0.5, 2),
            'pf_total' => fake()->randomFloat(3, 0.85, 0.99),
            'freq' => fake()->randomFloat(2, 49.8, 50.2),
            'device_name' => 'FORT FCN300-3E4Y',
            'slave_id' => 1,
            'port' => 'COM3',
            'recorded_at' => now(),
        ];
    }
}
