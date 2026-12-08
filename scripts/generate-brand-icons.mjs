import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = path.resolve('resources/brand/whizwheel-emblem.jpg');

function isOuterBlack(r, g, b) {
    return r <= 28 && g <= 28 && b <= 28;
}

async function floodFillOuterBlackToAlpha(inputPath) {
    const { data, info } = await sharp(inputPath)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    const { width, height, channels } = info;
    const total = width * height;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const enqueue = (idx) => {
        if (visited[idx]) return;
        const off = idx * channels;
        if (isOuterBlack(data[off], data[off + 1], data[off + 2])) {
            visited[idx] = 1;
            queue[tail++] = idx;
        }
    };

    for (let x = 0; x < width; x++) {
        enqueue(x);
        enqueue((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
        enqueue(y * width);
        enqueue(y * width + (width - 1));
    }

    while (head < tail) {
        const idx = queue[head++];
        const off = idx * channels;
        data[off + 3] = 0;

        const x = idx % width;
        const y = (idx - x) / width;

        if (x > 0) enqueue(idx - 1);
        if (x < width - 1) enqueue(idx + 1);
        if (y > 0) enqueue(idx - width);
        if (y < height - 1) enqueue(idx + width);
    }

    // Soften 1px anti-aliased fringe adjacent to keyed-out background
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const idx = y * width + x;
            if (visited[idx]) continue;
            const off = idx * channels;
            const lum = (data[off] + data[off + 1] + data[off + 2]) / 3;
            if (lum < 95) {
                const hasTransparentNeighbor =
                    visited[idx - 1] || visited[idx + 1] || visited[idx - width] || visited[idx + width];
                if (hasTransparentNeighbor) {
                    data[off + 3] = Math.round((lum / 95) * 255);
                }
            }
        }
    }

    const trimmed = await sharp(data, { raw: { width, height, channels } })
        .trim()
        .png()
        .toBuffer({ resolveWithObject: true });

    const pad = Math.max(4, Math.round(Math.max(trimmed.info.width, trimmed.info.height) * 0.02));
    return sharp(trimmed.data)
        .extend({
            top: pad,
            bottom: pad,
            left: pad,
            right: pad,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();
}

function buildIcoFromPngBuffers(entries) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(entries.length, 4);

    let offset = 6 + entries.length * 16;
    const dirBuffers = [];
    const payloadBuffers = [];

    for (const { size, buffer } of entries) {
        const dir = Buffer.alloc(16);
        dir.writeUInt8(size >= 256 ? 0 : size, 0);
        dir.writeUInt8(size >= 256 ? 0 : size, 1);
        dir.writeUInt8(0, 2);
        dir.writeUInt8(0, 3);
        dir.writeUInt16LE(1, 4);
        dir.writeUInt16LE(32, 6);
        dir.writeUInt32LE(buffer.length, 8);
        dir.writeUInt32LE(offset, 12);
        offset += buffer.length;
        dirBuffers.push(dir);
        payloadBuffers.push(buffer);
    }

    return Buffer.concat([header, ...dirBuffers, ...payloadBuffers]);
}

async function renderTransparentSquare(masterPng, size) {
    return sharp(masterPng)
        .resize(size, size, {
            fit: 'contain',
            kernel: sharp.kernel.lanczos3,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png({ compressionLevel: 9 })
        .toBuffer();
}

async function renderPaddedSquare(masterPng, size, padRatio, bg) {
    const inner = Math.round(size * (1 - padRatio * 2));
    const resized = await sharp(masterPng)
        .resize(inner, inner, {
            fit: 'contain',
            kernel: sharp.kernel.lanczos3,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();

    return sharp({
        create: {
            width: size,
            height: size,
            channels: 4,
            background: bg,
        },
    })
        .composite([{ input: resized, gravity: 'center' }])
        .png({ compressionLevel: 9 })
        .toBuffer();
}

async function main() {
    await fs.mkdir(path.resolve('public/icons'), { recursive: true });
    const masterPng = await floodFillOuterBlackToAlpha(SRC);

    const png16 = await renderTransparentSquare(masterPng, 16);
    const png32 = await renderTransparentSquare(masterPng, 32);
    const png48 = await renderTransparentSquare(masterPng, 48);
    const ico = buildIcoFromPngBuffers([
        { size: 16, buffer: png16 },
        { size: 32, buffer: png32 },
        { size: 48, buffer: png48 },
    ]);

    const appleTouch = await renderPaddedSquare(masterPng, 180, 0.12, { r: 255, g: 253, b: 248, alpha: 1 });
    const icon192 = await renderTransparentSquare(masterPng, 192);
    const icon512 = await renderTransparentSquare(masterPng, 512);
    const maskable512 = await renderPaddedSquare(masterPng, 512, 0.15, { r: 255, g: 253, b: 248, alpha: 1 });

    await Promise.all([
        fs.writeFile(path.resolve('public/favicon.ico'), ico),
        fs.writeFile(path.resolve('public/favicon-16x16.png'), png16),
        fs.writeFile(path.resolve('public/favicon-32x32.png'), png32),
        fs.writeFile(path.resolve('public/apple-touch-icon.png'), appleTouch),
        fs.writeFile(path.resolve('public/icons/icon-192x192.png'), icon192),
        fs.writeFile(path.resolve('public/icons/icon-512x512.png'), icon512),
        fs.writeFile(path.resolve('public/icons/icon-maskable-512x512.png'), maskable512),
    ]);

    const checkFiles = [
        'public/favicon-16x16.png',
        'public/favicon-32x32.png',
        'public/apple-touch-icon.png',
        'public/icons/icon-192x192.png',
        'public/icons/icon-512x512.png',
        'public/icons/icon-maskable-512x512.png',
    ];
    for (const f of checkFiles) {
        const meta = await sharp(path.resolve(f)).metadata();
        console.log(`${f}: ${meta.width}x${meta.height} (channels=${meta.channels})`);
    }
    const icoStat = await fs.stat(path.resolve('public/favicon.ico'));
    console.log(`public/favicon.ico: ${icoStat.size} bytes (16, 32, 48)`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
