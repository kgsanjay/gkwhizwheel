<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageOptimizerService
{
    /**
     * Store an uploaded image file as a resized, compressed WebP on the target disk.
     * Falls back to standard Laravel storage if GD/WebP encoding is unavailable.
     */
    public function storeAsWebp(
        UploadedFile $file,
        string $directory,
        string $disk = 'public',
        int $maxWidth = 1000,
        int $quality = 80
    ): string {
        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            return $file->store($directory, $disk);
        }

        try {
            $raw = @file_get_contents($file->getRealPath());
            if ($raw === false) {
                return $file->store($directory, $disk);
            }

            $webpBinary = $this->encodeWebpBinary($raw, $maxWidth, $quality);
            if ($webpBinary === null) {
                return $file->store($directory, $disk);
            }

            $dir = trim($directory, '/');
            $filename = Str::random(40).'.webp';
            $relativePath = $dir !== '' ? "{$dir}/{$filename}" : $filename;

            Storage::disk($disk)->put($relativePath, $webpBinary);

            return $relativePath;
        } catch (\Throwable) {
            return $file->store($directory, $disk);
        }
    }

    /**
     * Convert an existing local image file to a resized WebP file on disk.
     */
    public function convertFileToWebp(
        string $sourcePath,
        string $destPath,
        int $maxWidth = 800,
        int $quality = 80
    ): bool {
        if (! is_file($sourcePath) || ! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            return false;
        }

        $raw = @file_get_contents($sourcePath);
        if ($raw === false) {
            return false;
        }

        $webpBinary = $this->encodeWebpBinary($raw, $maxWidth, $quality);
        if ($webpBinary === null) {
            return false;
        }

        $destDir = dirname($destPath);
        if (! is_dir($destDir)) {
            @mkdir($destDir, 0755, true);
        }

        return @file_put_contents($destPath, $webpBinary) !== false;
    }

    private function encodeWebpBinary(string $raw, int $maxWidth, int $quality): ?string
    {
        $image = @imagecreatefromstring($raw);
        if ($image === false) {
            return null;
        }

        $width = imagesx($image);
        $height = imagesy($image);

        if ($width > $maxWidth && $width > 0 && $height > 0) {
            $newHeight = max(1, (int) round(($height * $maxWidth) / $width));
            $resized = imagescale($image, $maxWidth, $newHeight, IMG_BICUBIC);
            if ($resized !== false) {
                imagedestroy($image);
                $image = $resized;
            }
        }

        if (function_exists('imagepalettetotruecolor')) {
            @imagepalettetotruecolor($image);
        }
        imagealphablending($image, true);
        imagesavealpha($image, true);

        ob_start();
        $ok = @imagewebp($image, null, $quality);
        $binary = ob_get_clean();
        imagedestroy($image);

        if (! $ok || ! is_string($binary) || $binary === '') {
            return null;
        }

        return $binary;
    }
}
