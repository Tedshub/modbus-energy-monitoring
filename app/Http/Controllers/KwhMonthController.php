<?php

namespace App\Http\Controllers;

use App\Models\PowerMeterReading;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class KwhMonthController extends Controller
{
    /**
     * Display the monthly kWh consumption page with 12 cards (January to December).
     */
    public function index(Request $request)
    {
        // 1. Detect available years from DB
        $dbYears = PowerMeterReading::query()
            ->whereNotNull('recorded_at')
            ->selectRaw('DISTINCT YEAR(recorded_at) as yr')
            ->orderBy('yr', 'desc')
            ->pluck('yr')
            ->filter()
            ->map(fn ($y) => (int) $y)
            ->values()
            ->all();

        $currentYear = (int) Carbon::now()->year;
        $currentMonth = (int) Carbon::now()->month;

        // Ensure current year is in the list of available years
        if (! in_array($currentYear, $dbYears)) {
            $dbYears[] = $currentYear;
            rsort($dbYears);
        }

        // Determine selected year (defaults to requested year, or the first available DB year / current year)
        $requestedYear = $request->query('year');
        if ($requestedYear && is_numeric($requestedYear)) {
            $selectedYear = (int) $requestedYear;
        } else {
            $selectedYear = in_array($currentYear, $dbYears) ? $currentYear : ($dbYears[0] ?? $currentYear);
        }

        // 2. Query monthly telemetry grouped by month & device_name for the selected year
        $rawMonthly = PowerMeterReading::query()
            ->whereYear('recorded_at', $selectedYear)
            ->selectRaw('
                MONTH(recorded_at) as month,
                device_name,
                COUNT(*) as count,
                SUM(kw_total) as sum_kw,
                AVG(kw_total) as avg_kw,
                MAX(kw_total) as max_kw,
                MIN(kw_total) as min_kw,
                AVG((v_r + v_s + v_t) / 3) as avg_v,
                AVG((a_r + a_s + a_t) / 3) as avg_a,
                AVG(COALESCE((pf_r + pf_s + pf_t) / 3, pf_total)) as avg_pf
            ')
            ->groupBy('month', 'device_name')
            ->get();

        // Indonesian month names metadata
        $monthNames = [
            1 => ['name' => 'Januari',   'short' => 'Jan'],
            2 => ['name' => 'Februari',  'short' => 'Feb'],
            3 => ['name' => 'Maret',     'short' => 'Mar'],
            4 => ['name' => 'April',     'short' => 'Apr'],
            5 => ['name' => 'Mei',       'short' => 'Mei'],
            6 => ['name' => 'Juni',      'short' => 'Jun'],
            7 => ['name' => 'Juli',      'short' => 'Jul'],
            8 => ['name' => 'Agustus',   'short' => 'Agu'],
            9 => ['name' => 'September', 'short' => 'Sep'],
            10 => ['name' => 'Oktober',   'short' => 'Okt'],
            11 => ['name' => 'November',  'short' => 'Nov'],
            12 => ['name' => 'Desember',  'short' => 'Des'],
        ];

        // Group records by month number
        $grouped = $rawMonthly->groupBy('month');

        $cards = [];
        $annualTotalKwh = 0.0;
        $annualAcKwh = 0.0;
        $annualLvmdpKwh = 0.0;
        $annualReadings = 0;
        $maxMonthKwh = 0.0;
        $minNonZeroKwh = PHP_FLOAT_MAX;
        $peakMonthNum = null;
        $lowestMonthNum = null;
        $activeMonthsCount = 0;

        for ($m = 1; $m <= 12; $m++) {
            $monthData = $grouped->get($m, collect());

            $acItem = $monthData->first(fn ($i) => in_array($i->device_name, ['Panel B', 'Panel Distribusi AC']));
            $lvmdpItem = $monthData->first(fn ($i) => in_array($i->device_name, ['Panel A', 'Panel LVMDP']));

            $acKwh = $acItem ? (float) $acItem->sum_kw : 0.0;
            $lvmdpKwh = $lvmdpItem ? (float) $lvmdpItem->sum_kw : 0.0;
            $totalKwh = $acKwh + $lvmdpKwh;

            $acCount = $acItem ? (int) $acItem->count : 0;
            $lvmdpCount = $lvmdpItem ? (int) $lvmdpItem->count : 0;
            $totalCount = $acCount + $lvmdpCount;

            $acAvgKw = $acItem ? (float) $acItem->avg_kw : 0.0;
            $lvmdpAvgKw = $lvmdpItem ? (float) $lvmdpItem->avg_kw : 0.0;
            $avgKwCombined = $totalCount > 0 ? (($acKwh + $lvmdpKwh) / $totalCount) : 0.0;

            $maxKwCombined = max($acItem ? (float) $acItem->max_kw : 0.0, $lvmdpItem ? (float) $lvmdpItem->max_kw : 0.0);
            $minKwCombined = 0.0;
            if ($totalCount > 0) {
                $mins = array_filter([
                    $acItem ? (float) $acItem->min_kw : null,
                    $lvmdpItem ? (float) $lvmdpItem->min_kw : null,
                ], fn ($v) => $v !== null);
                $minKwCombined = count($mins) > 0 ? min($mins) : 0.0;
            }

            // Averages for telemetry summary
            $avgVoltage = 0.0;
            $avgCurrent = 0.0;
            $avgPf = 0.0;
            if ($totalCount > 0) {
                $vSum = ($acItem ? $acItem->avg_v * $acCount : 0) + ($lvmdpItem ? $lvmdpItem->avg_v * $lvmdpCount : 0);
                $aSum = ($acItem ? $acItem->avg_a * $acCount : 0) + ($lvmdpItem ? $lvmdpItem->avg_a * $lvmdpCount : 0);
                $pfSum = ($acItem ? $acItem->avg_pf * $acCount : 0) + ($lvmdpItem ? $lvmdpItem->avg_pf * $lvmdpCount : 0);
                $avgVoltage = $vSum / $totalCount;
                $avgCurrent = $aSum / $totalCount;
                $avgPf = $pfSum / $totalCount;
            }

            if ($totalKwh > $maxMonthKwh) {
                $maxMonthKwh = $totalKwh;
                $peakMonthNum = $m;
            }

            if ($totalKwh > 0 && $totalKwh < $minNonZeroKwh) {
                $minNonZeroKwh = $totalKwh;
                $lowestMonthNum = $m;
            }

            if ($totalCount > 0) {
                $activeMonthsCount++;
            }

            $annualTotalKwh += $totalKwh;
            $annualAcKwh += $acKwh;
            $annualLvmdpKwh += $lvmdpKwh;
            $annualReadings += $totalCount;

            $isCurrentMonth = ($selectedYear === $currentYear && $m === $currentMonth);

            $cards[] = [
                'month' => $m,
                'name' => $monthNames[$m]['name'],
                'short_name' => $monthNames[$m]['short'],
                'year' => $selectedYear,
                'is_current_month' => $isCurrentMonth,
                'total_kwh' => round($totalKwh, 3),
                'total_readings' => $totalCount,
                'avg_kw' => round($avgKwCombined, 3),
                'max_kw' => round($maxKwCombined, 3),
                'min_kw' => round($minKwCombined, 3),
                'avg_voltage' => round($avgVoltage, 2),
                'avg_current' => round($avgCurrent, 3),
                'avg_pf' => round($avgPf, 2),
                'has_data' => $totalCount > 0,
                'panels' => [
                    'ac' => [
                        'name' => 'Panel B',
                        'kwh' => round($acKwh, 3),
                        'count' => $acCount,
                        'avg_kw' => round($acAvgKw, 3),
                        'max_kw' => round($acItem ? (float) $acItem->max_kw : 0.0, 3),
                    ],
                    'lvmdp' => [
                        'name' => 'Panel A',
                        'kwh' => round($lvmdpKwh, 3),
                        'count' => $lvmdpCount,
                        'avg_kw' => round($lvmdpAvgKw, 3),
                        'max_kw' => round($lvmdpItem ? (float) $lvmdpItem->max_kw : 0.0, 3),
                    ],
                ],
            ];
        }

        $annualAvgMonthlyKwh = $activeMonthsCount > 0 ? ($annualTotalKwh / $activeMonthsCount) : 0.0;
        $peakMonthName = $peakMonthNum ? $monthNames[$peakMonthNum]['name'] : '—';
        $lowestMonthName = $lowestMonthNum ? $monthNames[$lowestMonthNum]['name'] : '—';

        $props = [
            'selectedYear' => $selectedYear,
            'availableYears' => $dbYears,
            'cards' => $cards,
            'summary' => [
                'annual_total_kwh' => round($annualTotalKwh, 3),
                'annual_ac_kwh' => round($annualAcKwh, 3),
                'annual_lvmdp_kwh' => round($annualLvmdpKwh, 3),
                'annual_avg_monthly_kwh' => round($annualAvgMonthlyKwh, 3),
                'annual_readings' => $annualReadings,
                'peak_month' => $peakMonthName,
                'peak_kwh' => round($maxMonthKwh, 3),
                'lowest_month' => $lowestMonthName,
                'lowest_kwh' => $minNonZeroKwh < PHP_FLOAT_MAX ? round($minNonZeroKwh, 3) : 0.0,
                'active_months' => $activeMonthsCount,
            ],
        ];

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                ...$props,
            ]);
        }

        return Inertia::render('KwhMonth', $props);
    }
}
