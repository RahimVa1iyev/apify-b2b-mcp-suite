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
let initInstructionsOk = false;

proc.stdout.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        if (msg.id === 1) {
            const instr = msg.result?.instructions || '';
            initInstructionsOk = instr.length > 100;
            console.log(`✅ MCP initialize instructions length: ${instr.length} chars`);
            proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
            proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
        } else if (msg.id === 2) {
            const tools = msg.result?.tools || [];
            if (tools.length !== 4) {
                console.error(`❌ Expected 4 tools, got ${tools.length}`);
                proc.kill();
                return;
            }
            for (const t of tools) {
                const a = t.annotations || {};
                if (a.readOnlyHint !== true || a.destructiveHint !== false || a.idempotentHint !== true || a.openWorldHint !== true) {
                    console.error(`❌ Invalid annotations on ${t.name}:`, a);
                    proc.kill();
                    return;
                }
                if (!t.outputSchema || !t.outputSchema.properties?.items) {
                    console.error(`❌ Missing outputSchema on ${t.name}`);
                    proc.kill();
                    return;
                }
                if (t.inputSchema?.additionalProperties !== false) {
                    console.error(`❌ Missing additionalProperties:false on ${t.name}`);
                    proc.kill();
                    return;
                }
                for (const [k, prop] of Object.entries(t.inputSchema?.properties || {})) {
                    if (!prop.description) {
                        console.error(`❌ Missing description for ${t.name}.${k}`);
                        proc.kill();
                        return;
                    }
                }
            }
            console.log(`✅ Tokenless MCP tools/list passed ALL TDQS/annotations/outputSchema checks (4/4):`, tools.map((t) => t.name));
            passed = initInstructionsOk;
            proc.kill();
        }
    }
});

proc.stderr.on('data', (d) => process.stderr.write(d));

proc.on('close', () => {
    process.exit(passed ? 0 : 1);
});

proc.stdin.write(
    JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
            protocolVersion: '2025-06-18',
            capabilities: {},
            clientInfo: { name: 'glama-tdqs-verifier', version: '1.0.0' },
        },
    }) + '\n'
);
