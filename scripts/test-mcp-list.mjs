import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, '..', 'src', 'index.mjs');

const proc = spawn(process.execPath, [serverPath], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, APIFY_TOKEN: '' }, // Explicitly verify tools/list works WITHOUT any token!
});

let buffer = '';
let passed = false;

proc.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        if (msg.id === 1) {
            // Send initialized notification then tools/list
            proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
            proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
        } else if (msg.id === 2) {
            const tools = msg.result?.tools || [];
            console.log(`✅ Tokenless MCP tools/list returned ${tools.length} tools:`, tools.map((t) => t.name));
            if (tools.length === 4) passed = true;
            proc.kill();
        }
    }
});

proc.stderr.on('data', (d) => process.stderr.write(d));

proc.on('close', () => {
    process.exit(passed ? 0 : 1);
});

// Send MCP initialize
proc.stdin.write(
    JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'glama-inspector-sim', version: '1.0.0' },
        },
    }) + '\n'
);
