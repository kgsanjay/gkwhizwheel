<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Minishlink\WebPush\VAPID;

class GenerateVapidKeysCommand extends Command
{
    protected $signature = 'whizwheel:vapid-keys {--force : Overwrite existing VAPID keys in .env}';

    protected $description = 'Generate VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT in .env if missing';

    public function handle(): int
    {
        $envPath = base_path('.env');
        if (! is_file($envPath)) {
            $this->error('.env file not found.');
            return self::FAILURE;
        }

        $content = (string) file_get_contents($envPath);
        $force = (bool) $this->option('force');

        $hasPublic = preg_match('/^VAPID_PUBLIC_KEY=.+/m', $content) === 1;
        $hasPrivate = preg_match('/^VAPID_PRIVATE_KEY=.+/m', $content) === 1;
        $hasSubject = preg_match('/^VAPID_SUBJECT=.+/m', $content) === 1;

        if ($hasPublic && $hasPrivate && $hasSubject && ! $force) {
            $this->info('VAPID keys already exist in .env (use --force to regenerate).');
            return self::SUCCESS;
        }

        $keys = VAPID::createVapidKeys();
        $subject = 'mailto:' . (string) config('mail.from.address', 'support@whizwheels.in');

        if (! $hasPublic || $force) {
            $content = $this->upsertEnvKey($content, 'VAPID_PUBLIC_KEY', $keys['publicKey']);
        }
        if (! $hasPrivate || $force) {
            $content = $this->upsertEnvKey($content, 'VAPID_PRIVATE_KEY', $keys['privateKey']);
        }
        if (! $hasSubject || $force) {
            $content = $this->upsertEnvKey($content, 'VAPID_SUBJECT', $subject);
        }

        file_put_contents($envPath, $content);
        $this->info('VAPID keys generated and saved to .env.');

        return self::SUCCESS;
    }

    private function upsertEnvKey(string $content, string $key, string $value): string
    {
        $line = "{$key}=\"{$value}\"";
        if (preg_match("/^{$key}=.*$/m", $content) === 1) {
            return (string) preg_replace("/^{$key}=.*$/m", $line, $content);
        }

        return rtrim($content) . PHP_EOL . $line . PHP_EOL;
    }
}
