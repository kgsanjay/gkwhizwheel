<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\ImageOptimizerService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

class OptimizeImagesCommand extends Command
{
    protected $signature = 'whizwheel:optimize-images {--force : Re-encode existing WebP files even if already present}';

    protected $description = 'Batch-convert static & uploaded JPG/PNG images to compressed WebP and update DB image paths';

    public function handle(ImageOptimizerService $optimizer): int
    {
        $converted = 0;
        $skipped = 0;
        $dbUpdated = 0;
        $force = (bool) $this->option('force');

        $roots = [
            public_path('images'),
            storage_path('app/public'),
        ];

        foreach ($roots as $root) {
            if (! is_dir($root)) {
                continue;
            }

            $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root));
            foreach ($iterator as $file) {
                if (! $file->isFile()) {
                    continue;
                }

                $path = $file->getPathname();
                $normalized = str_replace('\\', '/', $path);

                // Skip favicons & PWA manifest icons (must remain PNG)
                if (str_contains($normalized, '/favicon/') || str_contains($normalized, '/icons/')) {
                    continue;
                }

                $ext = strtolower($file->getExtension());
                if (! in_array($ext, ['jpg', 'jpeg', 'png'], true)) {
                    continue;
                }

                $webpPath = preg_replace('/\.(jpe?g|png)$/i', '.webp', $path);
                if (! is_string($webpPath)) {
                    continue;
                }

                if (! $force && is_file($webpPath) && filemtime($webpPath) >= filemtime($path)) {
                    $skipped++;
                    continue;
                }

                $maxWidth = (str_contains($normalized, '/places/') || str_contains($normalized, '/explore/') || str_contains($normalized, '/banners/'))
                    ? 1200
                    : 800;

                if ($optimizer->convertFileToWebp($path, $webpPath, $maxWidth, 80)) {
                    $converted++;
                }
            }
        }

        // Update DB image paths to .webp when the converted .webp file exists on disk
        $targets = [
            ['table' => 'bikes', 'column' => 'primary_image_path'],
            ['table' => 'bike_models', 'column' => 'primary_image_path'],
            ['table' => 'bike_images', 'column' => 'image_path'],
            ['table' => 'service_items', 'column' => 'image_url'],
            ['table' => 'service_item_images', 'column' => 'image_path'],
        ];

        foreach ($targets as $target) {
            $table = $target['table'];
            $col = $target['column'];
            if (! Schema::hasTable($table) || ! Schema::hasColumn($table, $col)) {
                continue;
            }

            $rows = DB::table($table)
                ->whereNotNull($col)
                ->where(function ($q) use ($col): void {
                    $q->where($col, 'like', '%.jpg')
                        ->orWhere($col, 'like', '%.jpeg')
                        ->orWhere($col, 'like', '%.png');
                })
                ->get(['id', $col]);

            foreach ($rows as $row) {
                $oldVal = (string) $row->{$col};
                $newVal = preg_replace('/\.(jpe?g|png)$/i', '.webp', $oldVal);
                if (! is_string($newVal) || $newVal === $oldVal) {
                    continue;
                }

                $diskFile = str_starts_with($newVal, '/images/')
                    ? public_path(ltrim($newVal, '/'))
                    : storage_path('app/public/'.ltrim($newVal, '/'));

                if (is_file($diskFile)) {
                    DB::table($table)->where('id', $row->id)->update([$col => $newVal]);
                    $dbUpdated++;
                }
            }
        }

        $this->info("WebP optimization complete: converted={$converted}, skipped={$skipped}, db_updated={$dbUpdated}");

        return self::SUCCESS;
    }
}
