/**
 * Python 3 Sandboxed Execution Runner
 * Runs on Render inside Docker (python:3.11-slim + Node.js 22 LTS)
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const API_SECRET = process.env.API_SECRET || '';
const DEFAULT_TIMEOUT_SECONDS = 5;

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '2mb' }));

// Health Check
app.get(['/', '/health'], (req, res) => {
    exec('python3 --version', (err, stdout) => {
        const pyVer = stdout ? stdout.trim() : 'Python 3';
        res.json({
            status: 'healthy',
            service: 'Python 3 Sandboxed Execution Runner',
            interpreter: pyVer,
            defaultTimeoutSeconds: DEFAULT_TIMEOUT_SECONDS,
            authRequired: Boolean(API_SECRET)
        });
    });
});

// Authentication Guard (optional API_SECRET)
const authenticate = (req, res, next) => {
    if (!API_SECRET) return next();
    const clientKey = req.headers['x-api-key'] || req.query.api_key;
    if (clientKey === API_SECRET) return next();
    return res.status(401).json({
        error: 'Unauthorized. Invalid or missing x-api-key header.'
    });
};

/**
 * POST /execute
 * Body:
 * {
 *   "code": "print('Hello, Python!')",
 *   "stdin": "optional input string",
 *   "timeout": 5
 * }
 */
app.post('/execute', authenticate, async (req, res) => {
    const { code, stdin = '', timeout = DEFAULT_TIMEOUT_SECONDS } = req.body;

    if (!code || typeof code !== 'string') {
        return res.status(400).json({ error: 'Missing or invalid "code" parameter in request body.' });
    }

    const runId = 'py_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
    const tempDir = path.join(os.tmpdir(), runId);
    const scriptPath = path.join(tempDir, 'main.py');
    const stdinPath = path.join(tempDir, 'stdin.txt');

    try {
        // 1. Create isolated workspace
        fs.mkdirSync(tempDir, { recursive: true });
        fs.writeFileSync(scriptPath, code, 'utf8');
        fs.writeFileSync(stdinPath, stdin || '', 'utf8');

        // Grant read/exec permissions so sandbox user can execute
        try {
            fs.chmodSync(tempDir, 0o777);
            fs.chmodSync(scriptPath, 0o666);
            fs.chmodSync(stdinPath, 0o666);
        } catch (_) {}

        // 2. Optional syntax compilation pre-check: python3 -m py_compile main.py
        const syntaxResult = await new Promise((resolve) => {
            exec(`python3 -m py_compile "${scriptPath}"`, { timeout: 4000, cwd: tempDir }, (err, stdout, stderr) => {
                resolve({
                    valid: !err,
                    error: stderr || ''
                });
            });
        });

        if (!syntaxResult.valid) {
            return res.json({
                stdout: '',
                stderr: syntaxResult.error,
                compileError: syntaxResult.error,
                exitCode: 1,
                status: 'SYNTAX_ERROR',
                // Piston compatibility
                run: { stdout: '', stderr: syntaxResult.error, code: 1 },
                compile: { stderr: syntaxResult.error, code: 1 }
            });
        }

        // 3. Execute inside non-root sandbox with strict timeout
        const execTimeout = Math.min(Math.max(Number(timeout) || DEFAULT_TIMEOUT_SECONDS, 1), 15);
        const executeCmd = `su -s /bin/bash sandbox -c "timeout ${execTimeout}s python3 -u '${scriptPath}' < '${stdinPath}'"`;

        const runStartTime = Date.now();
        const runResult = await new Promise((resolve) => {
            exec(executeCmd, { timeout: (execTimeout + 2) * 1000, cwd: tempDir, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
                const isTimeout = err && (err.killed || err.signal === 'SIGTERM' || err.code === 124);
                resolve({
                    exitCode: isTimeout ? 124 : (err ? (err.code || 1) : 0),
                    stdout: stdout || '',
                    stderr: isTimeout ? `Time Limit Exceeded (${execTimeout} seconds)` : (stderr || ''),
                    timedOut: Boolean(isTimeout)
                });
            });
        });

        const executionDuration = Date.now() - runStartTime;

        return res.json({
            stdout: runResult.stdout,
            stderr: runResult.stderr,
            compileError: null,
            exitCode: runResult.exitCode,
            status: runResult.timedOut ? 'TIME_LIMIT_EXCEEDED' : (runResult.exitCode === 0 ? 'SUCCESS' : 'RUNTIME_ERROR'),
            executionTimeMs: executionDuration,
            // Piston compatibility
            run: {
                stdout: runResult.stdout,
                stderr: runResult.stderr,
                code: runResult.exitCode
            }
        });

    } catch (unexpectedError) {
        return res.status(500).json({
            error: 'Internal Runner Execution Failure: ' + unexpectedError.message,
            stdout: '',
            stderr: unexpectedError.message,
            exitCode: 1
        });
    } finally {
        // Cleanup workspace
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (_) {}
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Python 3 Runner] Service running on http://0.0.0.0:${PORT}`);
});
