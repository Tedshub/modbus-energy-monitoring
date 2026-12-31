<?php

namespace App\Models;

use Database\Factories\PowerMeterReadingFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PowerMeterReading extends Model
{
    /** @use HasFactory<PowerMeterReadingFactory> */
    use HasFactory;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'power_meter_readings';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'v_r',
        'v_s',
        'v_t',
        'a_r',
        'a_s',
        'a_t',
        'kw_r',
        'kw_s',
        'kw_t',
        'kw_total',
        'kva_r',
        'kva_s',
        'kva_t',
        'kva_total',
        'kvar_r',
        'kvar_s',
        'kvar_t',
        'kvar_total',
        'pf_r',
        'pf_s',
        'pf_t',
        'pf_total',
        'freq',
        'device_name',
        'slave_id',
        'port',
        'raw_data',
        'recorded_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'v_r' => 'float',
            'v_s' => 'float',
            'v_t' => 'float',
            'a_r' => 'float',
            'a_s' => 'float',
            'a_t' => 'float',
            'kw_r' => 'float',
            'kw_s' => 'float',
            'kw_t' => 'float',
            'kw_total' => 'float',
            'kva_r' => 'float',
            'kva_s' => 'float',
            'kva_t' => 'float',
            'kva_total' => 'float',
            'kvar_r' => 'float',
            'kvar_s' => 'float',
            'kvar_t' => 'float',
            'kvar_total' => 'float',
            'pf_r' => 'float',
            'pf_s' => 'float',
            'pf_t' => 'float',
            'pf_total' => 'float',
            'freq' => 'float',
            'slave_id' => 'integer',
            'raw_data' => 'array',
            'recorded_at' => 'datetime:Y-m-d H:i:s',
        ];
    }

    /**
     * Calculate average Power Factor from the 3 phases (PF_R, PF_S, PF_T).
     */
    public function getAveragePf(): ?float
    {
        $phases = array_values(array_filter(
            [$this->pf_r, $this->pf_s, $this->pf_t],
            fn ($v) => $v !== null && $v !== ''
        ));

        if (count($phases) === 0) {
            return $this->pf_total !== null ? (float) $this->pf_total : null;
        }

        return array_sum(array_map('floatval', $phases)) / count($phases);
    }

    /**
     * Prepare a date for array / JSON serialization.
     */
    protected function serializeDate(\DateTimeInterface $date): string
    {
        return $date->format('Y-m-d H:i:s');
    }
}
