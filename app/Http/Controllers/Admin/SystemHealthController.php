<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\Store;
use App\Models\WebVitalMetric;
use App\Services\SystemDiagnosticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SystemHealthController extends Controller
{
    public function __construct(
        private readonly SystemDiagnosticsService $diagnostics
    ) {
    }

    public function index(Request $request): Response
    {
        $this->ensureSuperAdmin($request);

        $logFiles = $this->diagnostics->listLogFiles();
        $selectedFile = (string) ($request->query('log_file') ?: ($logFiles[0]['name'] ?? 'laravel.log'));
        $safeLogPath = $this->diagnostics->resolveSafeLogPath($selectedFile);
        $logEntries = $safeLogPath
            ? $this->diagnostics->parseLogFile(
                $safeLogPath,
                $request->query('level') ? (string) $request->query('level') : null,
                $request->query('search') ? (string) $request->query('search') : null
            )
            : [];

        return Inertia::render('Admin/System/Index', [
            'health' => $this->diagnostics->runAllProbes(false),
            'vitals_summary' => $this->diagnostics->getVitalsSummary(),
            'log_files' => $logFiles,
            'selected_log_file' => $selectedFile,
            'log_entries' => $logEntries,
            'audit_logs' => Schema::hasTable('admin_audit_logs')
                ? AdminAuditLog::query()->latest('created_at')->limit(100)->get()
                : [],
            'branches' => Schema::hasTable('stores')
                ? Store::orderBy('id')->get(['id', 'name', 'city', 'status', 'accepting_online_bookings', 'booking_pause_notice'])
                : [],
            'backups' => $this->diagnostics->listBackups(),
        ]);
    }

    public function runProbes(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        return response()->json($this->diagnostics->runAllProbes(true));
    }

    public function healHeartbeat(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $timestamp = now()->toIso8601String();
        Cache::put('system:scheduler_heartbeat', $timestamp, now()->addHours(24));

        AdminAuditLog::record(
            action: 'system.heal_heartbeat',
            after: ['heartbeat' => $timestamp]
        );

        return back()->with('success', 'Scheduler heartbeat pinged successfully.');
    }

    public function healCatalog(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        Artisan::call('db:seed', [
            '--class' => \Database\Seeders\ServiceItemSeeder::class,
            '--force' => true,
        ]);
        Cache::forget('public_branches_v1');

        AdminAuditLog::record(
            action: 'system.heal_catalog',
            after: ['seeder' => 'ServiceItemSeeder']
        );

        return back()->with('success', 'Live Honnavar & Murudeshwar services seeded.');
    }

    public function benchmarkSpeed(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        return response()->json([
            'benchmarks' => $this->diagnostics->benchmarkUrls(),
            'vitals_summary' => $this->diagnostics->getVitalsSummary(),
        ]);
    }

    public function downloadLog(Request $request): BinaryFileResponse
    {
        $this->ensureSuperAdmin($request);

        $filename = (string) $request->query('file', '');
        $safePath = $this->diagnostics->resolveSafeLogPath($filename);
        abort_if($safePath === null, 404, 'Log file not found.');

        return response()->download($safePath, basename($safePath));
    }

    public function clearLog(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $validated = $request->validate([
            'file' => ['required', 'string', 'max:120'],
        ]);

        $safePath = $this->diagnostics->resolveSafeLogPath($validated['file']);
        abort_if($safePath === null, 404, 'Log file not found.');

        $beforeSize = @filesize($safePath) ?: 0;
        file_put_contents($safePath, '');

        AdminAuditLog::record(
            action: 'system.log_cleared',
            before: ['file' => basename($safePath), 'size_bytes' => $beforeSize],
            after: ['file' => basename($safePath), 'size_bytes' => 0]
        );

        return back()->with('success', 'Cleared log file: ' . basename($safePath));
    }

    public function maintenanceAction(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $validated = $request->validate([
            'action' => ['required', 'in:clear_cache,retry_failed_jobs'],
        ]);

        if ($validated['action'] === 'clear_cache') {
            Artisan::call('cache:clear');
            Artisan::call('view:clear');
            Cache::forget('public_branches_v1');
            Cache::forget('active_promo_v1');
        } else {
            Artisan::call('queue:retry', ['id' => ['all']]);
        }

        AdminAuditLog::record(
            action: 'system.maintenance_' . $validated['action'],
            after: ['action' => $validated['action']]
        );

        return back()->with('success', 'Maintenance action completed: ' . $validated['action']);
    }

    public function toggleBranchBooking(Request $request, Store $store): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $validated = $request->validate([
            'accepting_online_bookings' => ['required', 'boolean'],
            'booking_pause_notice' => ['nullable', 'string', 'max:500'],
        ]);

        $before = [
            'accepting_online_bookings' => $store->accepting_online_bookings,
            'booking_pause_notice' => $store->booking_pause_notice,
        ];

        $store->update([
            'accepting_online_bookings' => (bool) $validated['accepting_online_bookings'],
            'booking_pause_notice' => $validated['booking_pause_notice'] ?? null,
        ]);

        AdminAuditLog::record(
            action: 'branch.online_booking_toggled',
            subject: $store,
            before: $before,
            after: [
                'accepting_online_bookings' => $store->accepting_online_bookings,
                'booking_pause_notice' => $store->booking_pause_notice,
            ],
            storeId: $store->id,
            branchName: $store->name
        );

        return back()->with('success', "{$store->name} online booking status updated.");
    }

    public function createBackup(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $filename = $this->diagnostics->createDatabaseBackup();

        AdminAuditLog::record(
            action: 'system.backup_created',
            after: ['file' => $filename]
        );

        return back()->with('success', "Backup created: {$filename}");
    }

    public function downloadBackup(Request $request): BinaryFileResponse
    {
        $this->ensureSuperAdmin($request);

        $filename = (string) $request->query('file', '');
        $safePath = $this->diagnostics->resolveSafeBackupPath($filename);
        abort_if($safePath === null, 404, 'Backup file not found.');

        return response()->download($safePath, basename($safePath));
    }

    /**
     * Token-protected external uptime monitor endpoint.
     */
    public function apiHealth(Request $request): JsonResponse
    {
        $expectedToken = (string) config('services.system_health.token', env('SYSTEM_HEALTH_TOKEN', ''));
        $providedToken = (string) ($request->bearerToken() ?: $request->header('X-Health-Token', ''));

        if ($expectedToken !== '' && ! hash_equals($expectedToken, $providedToken)) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }
        if ($expectedToken === '' && ! $request->user()?->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $report = $this->diagnostics->runAllProbes(false);
        $status = $report['overall_status'] === 'degraded' ? 503 : 200;

        return response()->json($report, $status);
    }

    /**
     * Public anonymous Core Web Vitals beacon ingestion.
     */
    public function recordVitals(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'path' => ['required', 'string', 'max:255'],
            'device_type' => ['required', 'in:mobile,desktop'],
            'connection_type' => ['nullable', 'string', 'max:30'],
            'lcp_ms' => ['nullable', 'numeric', 'min:0', 'max:120000'],
            'inp_ms' => ['nullable', 'numeric', 'min:0', 'max:60000'],
            'cls_score' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'ttfb_ms' => ['nullable', 'numeric', 'min:0', 'max:60000'],
        ]);

        WebVitalMetric::create([
            ...$validated,
            'recorded_at' => now(),
        ]);

        return response()->json(['ok' => true], 201);
    }

    private function ensureSuperAdmin(Request $request): void
    {
        abort_unless($request->user()?->isSuperAdmin(), 403, 'Superadmin access required.');
    }
}
