<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class DeviceStatus extends Model
{
    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'device_statuses';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'is_online',
        'device_name',
        'last_heartbeat_at',
        'last_sync_at',
        'ip_address',
    ];

    /**
     * Heartbeat timeout threshold in seconds.
     * If no heartbeat received within this duration, device is considered offline.
     */
    public const HEARTBEAT_TIMEOUT_SECONDS = 15;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_online' => 'boolean',
            'last_heartbeat_at' => 'datetime',
            'last_sync_at' => 'datetime',
        ];
    }

    /**
     * Appends calculated attributes.
     */
    protected $appends = [
        'seconds_since_last_heartbeat',
    ];

    /**
     * Calculate seconds elapsed since last heartbeat.
     */
    public function getSecondsSinceLastHeartbeatAttribute(): ?int
    {
        if (! $this->last_heartbeat_at) {
            return null;
        }

        return (int) abs(Carbon::now()->getTimestamp() - $this->last_heartbeat_at->getTimestamp());
    }

    /**
     * Determine if device is actively online based on both boolean flag and timestamp.
     */
    public function isActuallyOnline(): bool
    {
        if (! $this->is_online || ! $this->last_heartbeat_at) {
            return false;
        }

        $secondsElapsed = (int) abs(Carbon::now()->getTimestamp() - $this->last_heartbeat_at->getTimestamp());

        return $secondsElapsed <= self::HEARTBEAT_TIMEOUT_SECONDS;
    }

    /**
     * Get the singleton device status record (always ID = 1).
     */
    public static function current(): self
    {
        return self::firstOrCreate(
            ['id' => 1],
            [
                'is_online' => false,
                'device_name' => 'FORT FCN300-3E4Y',
            ]
        );
    }

    /**
     * Update heartbeat signal (sets is_online = true).
     */
    public static function recordHeartbeat(?string $deviceName = null, ?string $ip = null): self
    {
        $status = self::current();
        $status->is_online = true;
        $status->last_heartbeat_at = Carbon::now();

        if ($deviceName) {
            $status->device_name = $deviceName;
        }
        if ($ip) {
            $status->ip_address = $ip;
        }

        $status->save();

        return $status;
    }

    /**
     * Record device offline (sets is_online = false).
     */
    public static function recordOffline(): self
    {
        $status = self::current();
        $status->is_online = false;
        $status->save();

        return $status;
    }

    /**
     * Record successful sync timestamp.
     */
    public static function recordSync(): self
    {
        $status = self::current();
        $status->last_sync_at = Carbon::now();
        $status->save();

        return $status;
    }
}
