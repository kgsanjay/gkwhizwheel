<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminAuditLog;
use App\Models\ClientErrorLog;
use App\Models\IntegrationLog;
use App\Models\ScheduledTaskRun;
use App\Models\SecurityLog;
use App\Models\SlowQueryLog;
use App\Models\Store;
use App\Models\WebVitalMetric;
use App\Notifications\Messages\WhatsAppMessage;
use App\Services\PhonePeService;
use App\Services\SystemDiagnosticsService;
use App\Services\WhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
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

        $activeSessions = [];
        if (Schema::hasTable('sessions')) {
            $activeSessions = DB::table('sessions')
                ->leftJoin('users', 'sessions.user_id', '=', 'users.id')
                ->select([
                    'sessions.id',
                    'sessions.user_id',
                    'sessions.ip_address',
                    'sessions.user_agent',
                    'sessions.last_activity',
                    'users.name as user_name',
                    'users.email as user_email',
                    'users.role as user_role',
                ])
                ->orderByDesc('sessions.last_activity')
                ->limit(50)
                ->get()
                ->map(static fn ($s): array => [
                    'id' => (string) $s->id,
                    'user_id' => $s->user_id ? (int) $s->user_id : null,
                    'user_name' => $s->user_name ?: 'Guest Session',
                    'user_email' => $s->user_email,
                    'role' => $s->user_role ?: 'guest',
                    'ip_address' => $s->ip_address,
                    'user_agent' => $s->user_agent,
                    'last_activity_iso' => date('c', (int) $s->last_activity),
                    'is_current' => (string) $s->id === $request->session()->getId(),
                ])
                ->all();
        }

        $cachedBench = $this->diagnostics->getCachedBenchmarks();

        return Inertia::render('Admin/System/Index', [
            'health' => $this->diagnostics->runAllProbes(false),
            'vitals_summary' => $this->diagnostics->getVitalsSummary(),
            'benchmarks' => $cachedBench['benchmarks'] ?? [],
            'log_files' => $logFiles,
            'selected_log_file' => $selectedFile,
            'log_entries' => Inertia::optional(fn () => $logEntries),
            'audit_logs' => Inertia::optional(fn () => Schema::hasTable('admin_audit_logs')
                ? AdminAuditLog::query()->latest('created_at')->limit(100)->get()
                : []),
            'integration_logs' => Schema::hasTable('integration_logs')
                ? IntegrationLog::query()->latest('created_at')->limit(100)->get()
                : [],
            'security_logs' => Schema::hasTable('security_logs')
                ? SecurityLog::query()->latest('created_at')->limit(100)->get()
                : [],
            'active_sessions' => $activeSessions,
            'slow_queries' => Schema::hasTable('slow_query_logs')
                ? SlowQueryLog::query()->latest('created_at')->limit(100)->get()
                : [],
            'table_stats' => $this->diagnostics->getDatabaseTableStats(),
            'client_errors' => Schema::hasTable('client_error_logs')
                ? ClientErrorLog::query()->orderByDesc('last_seen_at')->limit(100)->get()
                : [],
            'scheduled_task_runs' => Schema::hasTable('scheduled_task_runs')
                ? ScheduledTaskRun::query()->latest('ran_at')->limit(30)->get()
                : [],
            'branches' => Inertia::optional(fn () => Schema::hasTable('stores')
                ? Store::orderBy('id')->get(['id', 'name', 'city', 'status', 'accepting_online_bookings', 'booking_pause_notice'])
                : []),
            'backups' => Inertia::optional(fn () => $this->diagnostics->listBackups()),
        ]);
    }

    public function runProbes(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        $online = $request->boolean('full', true) || $request->boolean('online', true);

        return response()->json($this->diagnostics->runAllProbes($online));
    }

    public function healHeartbeat(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $timestamp = now()->toIso8601String();
        Cache::put('system:scheduler_heartbeat', $timestamp, now()->addHours(24));
        if (Schema::hasTable('site_settings')) {
            \App\Models\SiteSetting::updateOrCreate(
                ['key' => 'scheduler_last_heartbeat_at'],
                ['value' => $timestamp, 'group' => 'system']
            );
            Cache::forget('site_settings_all');
        }
        ScheduledTaskRun::record(
            command: 'system:scheduler-heartbeat',
            status: 'success',
            output: 'Manual heartbeat ping from /admin/system',
            durationMs: 0
        );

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

    public function healVapid(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $exitCode = Artisan::call('whizwheel:vapid-keys');
        if ($exitCode !== 0) {
            return back()->with('error', 'Unable to generate VAPID keys: ' . trim(Artisan::output()));
        }

        Artisan::call('config:clear');

        AdminAuditLog::record(
            action: 'system.heal_vapid',
            after: ['command' => 'whizwheel:vapid-keys']
        );

        return back()->with('success', 'Web Push VAPID keys generated and saved to .env.');
    }

    public function benchmarkSpeed(Request $request): JsonResponse
    {
        $this->ensureSuperAdmin($request);

        return response()->json([
            'benchmarks' => $this->diagnostics->benchmarkUrls($request->user()),
            'vitals_summary' => $this->diagnostics->getVitalsSummary(),
        ]);
    }

    public function pruneVitals(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        if (Schema::hasTable('web_vitals_metrics')) {
            WebVitalMetric::query()->delete();
        }

        AdminAuditLog::record(
            action: 'system.vitals_pruned',
            after: ['pruned_at' => now()->toIso8601String()]
        );

        return back()->with('success', 'Stale Web Vitals samples cleared.');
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
     * Token-protected HTTP cron trigger for shared hosting / UptimeRobot.
     */
    public function cronTick(Request $request): JsonResponse
    {
        $expectedToken = (string) config('app.cron_token', '');
        $providedToken = (string) ($request->query('token') ?: $request->header('X-Cron-Token', ''));

        if ($expectedToken === '' || $providedToken === '' || ! hash_equals($expectedToken, $providedToken)) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        Artisan::call('schedule:run');

        return response()->json([
            'status' => 'ok',
            'ran_at' => now()->toIso8601String(),
        ]);
    }

    /**
     * Public anonymous Core Web Vitals beacon ingestion.
     */
    public function recordVitals(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'path' => ['required', 'string', 'max:255'],
            'device_type' => ['required', 'in:mobile,tablet,desktop'],
            'viewport' => ['nullable', 'string', 'max:24'],
            'connection_type' => ['nullable', 'string', 'max:30'],
            'effective_type' => ['nullable', 'string', 'max:30'],
            'lcp_ms' => ['nullable', 'numeric', 'min:0', 'max:120000'],
            'inp_ms' => ['nullable', 'numeric', 'min:0', 'max:60000'],
            'cls_score' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'cls' => ['nullable', 'numeric', 'min:0', 'max:50'],
            'ttfb_ms' => ['nullable', 'numeric', 'min:0', 'max:60000'],
        ]);

        WebVitalMetric::create([
            'path' => $validated['path'],
            'device_type' => $validated['device_type'],
            'viewport' => $validated['viewport'] ?? null,
            'source' => 'rum',
            'connection_type' => $validated['connection_type'] ?? $validated['effective_type'] ?? null,
            'lcp_ms' => $validated['lcp_ms'] ?? null,
            'inp_ms' => $validated['inp_ms'] ?? null,
            'cls_score' => $validated['cls_score'] ?? $validated['cls'] ?? null,
            'ttfb_ms' => $validated['ttfb_ms'] ?? null,
            'recorded_at' => now(),
        ]);

        return response()->json(['ok' => true], 201);
    }

    /**
     * Re-verify a PhonePe transaction status from an integration log row.
     */
    public function reverifyPhonePe(Request $request, IntegrationLog $log, PhonePeService $phonePeService): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        if (! $log->reference_id) {
            return back()->with('error', 'No transaction reference ID on this log entry.');
        }

        $result = $phonePeService->checkPaymentStatus($log->reference_id);
        AdminAuditLog::record(
            action: 'system.phonepe_reverify',
            after: ['reference_id' => $log->reference_id, 'state' => $result['state'] ?? 'UNKNOWN', 'verified' => $result['verified'] ?? false]
        );

        return back()->with('success', "PhonePe status for {$log->reference_id}: " . ($result['state'] ?? 'UNKNOWN'));
    }

    /**
     * Retry a failed WhatsApp template dispatch from an integration log row.
     */
    public function retryWhatsApp(Request $request, IntegrationLog $log, WhatsAppService $whatsAppService): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $payload = is_array($log->payload) ? $log->payload : [];
        $phone = (string) ($payload['to'] ?? $log->reference_id ?? '');
        $template = (string) ($payload['template'] ?? '');
        $parameters = is_array($payload['parameters'] ?? null) ? $payload['parameters'] : [];

        if ($phone === '' || $template === '') {
            return back()->with('error', 'Missing recipient phone or template in log payload to retry.');
        }

        try {
            $msg = WhatsAppMessage::create($template)->withParameters($parameters);
            $whatsAppService->sendMessage($phone, $msg);

            AdminAuditLog::record(
                action: 'system.whatsapp_retry',
                after: ['phone' => $phone, 'template' => $template]
            );

            return back()->with('success', "WhatsApp template '{$template}' retried to {$phone}.");
        } catch (\Throwable $e) {
            return back()->with('error', 'WhatsApp retry failed: ' . $e->getMessage());
        }
    }

    /**
     * Revoke an active database session.
     */
    public function revokeSession(Request $request, string $sessionId): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        if ($sessionId === $request->session()->getId()) {
            return back()->with('error', 'Cannot revoke your own active session.');
        }

        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('id', $sessionId)->delete();
        }

        SecurityLog::record(
            eventType: 'session_revoked',
            userId: $request->user()?->id,
            identifier: $sessionId,
            details: ['revoked_by' => $request->user()?->email]
        );
        AdminAuditLog::record(action: 'system.session_revoked', after: ['session_id' => $sessionId]);

        return back()->with('success', 'Session revoked.');
    }

    /**
     * Clear MPIN / login lockout for a security log entry.
     */
    public function clearLockout(Request $request, SecurityLog $log): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        if ($log->user_id) {
            \App\Models\User::where('id', $log->user_id)->update([
                'mpin_attempts' => 0,
                'mpin_locked_until' => null,
            ]);
        }
        if ($log->identifier) {
            RateLimiter::clear('login.account:' . \Illuminate\Support\Str::transliterate(\Illuminate\Support\Str::lower($log->identifier)));
        }

        $log->forceFill(['resolved_at' => now()])->save();
        AdminAuditLog::record(action: 'system.lockout_cleared', after: ['security_log_id' => $log->id, 'identifier' => $log->identifier]);

        return back()->with('success', 'Lockout cleared.');
    }

    /**
     * Mark a grouped Laravel log signature as resolved.
     */
    public function resolveLogSignature(Request $request): RedirectResponse
    {
        $this->ensureSuperAdmin($request);

        $validated = $request->validate([
            'signature' => ['required', 'string', 'max:64'],
        ]);

        $resolved = (array) Cache::get('system:resolved_log_signatures', []);
        if (! in_array($validated['signature'], $resolved, true)) {
            $resolved[] = $validated['signature'];
            Cache::put('system:resolved_log_signatures', array_slice($resolved, -500), now()->addDays(30));
        }

        return back()->with('success', 'Log group marked as resolved.');
    }

    /**
     * Public frontend JS & PWA crash collector (rate-limited & deduplicated).
     */
    public function recordClientError(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:500'],
            'stack' => ['nullable', 'string', 'max:5000'],
            'url' => ['nullable', 'string', 'max:500'],
        ]);

        if (! Schema::hasTable('client_error_logs')) {
            return response()->json(['ok' => true], 202);
        }

        $existing = ClientErrorLog::query()
            ->where('message', $validated['message'])
            ->where('url', $validated['url'] ?? null)
            ->where('last_seen_at', '>=', now()->subDay())
            ->first();

        if ($existing) {
            $existing->increment('occurrences');
            $existing->forceFill(['last_seen_at' => now()])->save();
        } else {
            ClientErrorLog::create([
                'message' => $validated['message'],
                'stack' => $validated['stack'] ?? null,
                'url' => $validated['url'] ?? null,
                'user_agent' => $request->userAgent() ? mb_substr((string) $request->userAgent(), 0, 500) : null,
                'user_id' => $request->user()?->id,
                'ip_address' => $request->ip(),
                'occurrences' => 1,
                'last_seen_at' => now(),
                'created_at' => now(),
            ]);
        }

        return response()->json(['ok' => true], 201);
    }

    private function ensureSuperAdmin(Request $request): void
    {
        abort_unless($request->user()?->isSuperAdmin(), 403, 'Superadmin access required.');
    }
}
