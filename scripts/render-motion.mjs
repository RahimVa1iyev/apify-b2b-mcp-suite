#!/usr/bin/env node
/**
 * Zero-dependency Motion-as-Code renderer (Node.js 24 native WebSocket + Headless Chrome CDP + ffmpeg).
 * Renders media-studio/scene.html into:
 *   - assets/mcp-motion-demo.mp4 (1280x720, 30fps, H.264, Reddit & LinkedIn native ready)
 *   - assets/mcp-motion-demo.gif (960x540, 18fps, 2-pass palettegen, Dev.to & GitHub ready)
 *   - assets/preview-s*.png (optional keyframe inspection when --previews is passed)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CHROME_PATH =
    process.env.CHROME_PATH ||
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SCENE_FILE = path.join(ROOT, 'media-studio', 'scene.html');
const ASSETS_DIR = path.join(ROOT, 'assets');
const OUT_MP4 = path.join(ASSETS_DIR, 'mcp-motion-demo.mp4');
const OUT_GIF = path.join(ASSETS_DIR, 'mcp-motion-demo.gif');

function resolveFfmpeg() {
    const candidates = [
        process.env.FFMPEG_PATH,
        path.resolve(ROOT, '..', 'portfolio-ops', 'node_modules', 'ffmpeg-static', 'ffmpeg'),
        'ffmpeg',
    ].filter(Boolean);
    for (const bin of candidates) {
        const check = spawnSync(bin, ['-version'], { stdio: 'pipe' });
        if (check.status === 0) return bin;
    }
    throw new Error('No working ffmpeg binary found. Install ffmpeg-static in ../portfolio-ops or fix Homebrew ffmpeg.');
}

const DURATION_SEC = 12.5;
const FPS = 30;
const TOTAL_FRAMES = Math.round(DURATION_SEC * FPS);
const SAVE_PREVIEWS = process.argv.includes('--previews');

function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
}

async function launchChrome(port) {
    const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-motion-chrome-'));
    const proc = spawn(
        CHROME_PATH,
        [
            '--headless=new',
            `--remote-debugging-port=${port}`,
            `--user-data-dir=${userDataDir}`,
            '--window-size=1280,720',
            '--force-device-scale-factor=1',
            '--hide-scrollbars',
            '--disable-gpu',
            '--no-first-run',
            '--no-default-browser-check',
            'about:blank',
        ],
        { stdio: 'ignore' }
    );

    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
        try {
            const res = await fetch(`http://127.0.0.1:${port}/json/list`);
            const targets = await res.json();
            const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
            if (page) {
                wsUrl = page.webSocketDebuggerUrl;
                break;
            }
        } catch {
            // wait
        }
        await sleep(150);
    }
    if (!wsUrl) {
        proc.kill('SIGKILL');
        throw new Error('Could not connect to Headless Chrome DevTools.');
    }
    return { proc, wsUrl, userDataDir };
}

class CDPClient {
    constructor(wsUrl) {
        this.ws = new WebSocket(wsUrl);
        this.nextId = 1;
        this.pending = new Map();
        this.ready = new Promise((resolve, reject) => {
            this.ws.addEventListener('open', resolve);
            this.ws.addEventListener('error', reject);
        });
        this.ws.addEventListener('message', (ev) => {
            const msg = JSON.parse(ev.data.toString());
            if (msg.id && this.pending.has(msg.id)) {
                const { resolve, reject } = this.pending.get(msg.id);
                this.pending.delete(msg.id);
                if (msg.error) reject(new Error(msg.error.message));
                else resolve(msg.result);
            }
        });
    }

    async send(method, params = {}) {
        await this.ready;
        const id = this.nextId++;
        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject });
            this.ws.send(JSON.stringify({ id, method, params }));
        });
    }

    close() {
        this.ws.close();
    }
}

async function main() {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
    const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-motion-frames-'));
    const port = 9300 + Math.floor(Math.random() * 500);

    console.log(`🎬 Launching Headless Chrome & rendering ${TOTAL_FRAMES} deterministic frames (${FPS}fps, ${DURATION_SEC}s)...`);
    const { proc, wsUrl, userDataDir } = await launchChrome(port);
    const cdp = new CDPClient(wsUrl);

    try {
        await cdp.send('Page.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: 1280,
            height: 720,
            deviceScaleFactor: 1,
            mobile: false,
        });
        await cdp.send('Page.navigate', { url: pathToFileURL(SCENE_FILE).href });
        await sleep(500);

        const previewTimes = new Map([
            [Math.round(1.4 * FPS), 'preview-s1-hook.png'],
            [Math.round(5.4 * FPS), 'preview-s2-agent.png'],
            [Math.round(8.2 * FPS), 'preview-s3-pipeline.png'],
            [Math.round(11.3 * FPS), 'preview-s4-outro.png'],
        ]);

        for (let i = 0; i < TOTAL_FRAMES; i++) {
            const t = i / FPS;
            await cdp.send('Runtime.evaluate', {
                expression: `window.renderAt(${t.toFixed(4)})`,
                awaitPromise: false,
            });
            const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
            const buf = Buffer.from(data, 'base64');
            const framePath = path.join(framesDir, `frame_${String(i).padStart(4, '0')}.png`);
            fs.writeFileSync(framePath, buf);

            if (SAVE_PREVIEWS && previewTimes.has(i)) {
                fs.writeFileSync(path.join(ASSETS_DIR, previewTimes.get(i)), buf);
            }
            if ((i + 1) % 75 === 0 || i === TOTAL_FRAMES - 1) {
                console.log(`   rendered ${i + 1}/${TOTAL_FRAMES} frames`);
            }
        }

        const FFMPEG_BIN = resolveFfmpeg();
        console.log(`🎞️ Encoding 1280x720 H.264 MP4 via ${path.basename(FFMPEG_BIN)}...`);
        const mp4Res = spawnSync(
            FFMPEG_BIN,
            [
                '-y',
                '-framerate', String(FPS),
                '-i', path.join(framesDir, 'frame_%04d.png'),
                '-c:v', 'libx264',
                '-pix_fmt', 'yuv420p',
                '-crf', '18',
                '-preset', 'medium',
                '-movflags', '+faststart',
                OUT_MP4,
            ],
            { stdio: 'pipe' }
        );
        if (mp4Res.status !== 0) {
            throw new Error(`ffmpeg MP4 failed: ${mp4Res.stderr.toString()}`);
        }

        console.log('🖼️ Encoding palette-optimized GIF via ffmpeg...');
        const palettePath = path.join(framesDir, 'palette.png');
        const palRes = spawnSync(
            FFMPEG_BIN,
            [
                '-y',
                '-framerate', String(FPS),
                '-i', path.join(framesDir, 'frame_%04d.png'),
                '-vf', 'fps=16,scale=860:-1:flags=lanczos,palettegen=max_colors=192:stats_mode=diff',
                palettePath,
            ],
            { stdio: 'pipe' }
        );
        if (palRes.status !== 0) {
            throw new Error(`ffmpeg palette failed: ${palRes.stderr.toString()}`);
        }

        const gifRes = spawnSync(
            FFMPEG_BIN,
            [
                '-y',
                '-framerate', String(FPS),
                '-i', path.join(framesDir, 'frame_%04d.png'),
                '-i', palettePath,
                '-lavfi', 'fps=16,scale=860:-1:flags=lanczos [x]; [x][1:v] paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
                OUT_GIF,
            ],
            { stdio: 'pipe' }
        );
        if (gifRes.status !== 0) {
            throw new Error(`ffmpeg GIF failed: ${gifRes.stderr.toString()}`);
        }

        const mp4Size = (fs.statSync(OUT_MP4).size / 1024).toFixed(0);
        const gifSize = (fs.statSync(OUT_GIF).size / 1024).toFixed(0);
        console.log(`✅ Done!`);
        console.log(`   MP4: ${OUT_MP4} (${mp4Size} KB)`);
        console.log(`   GIF: ${OUT_GIF} (${gifSize} KB)`);
    } finally {
        cdp.close();
        proc.kill('SIGTERM');
        fs.rmSync(framesDir, { recursive: true, force: true });
        fs.rmSync(userDataDir, { recursive: true, force: true });
    }
}

main().catch((err) => {
    console.error('❌ Render failed:', err.message);
    process.exit(1);
});
