/**
 * C & C++ Sandboxed Execution Runner
 * Runs on Render inside Docker (Ubuntu 22.04 + GCC 11/13 + Node.js 22 LTS)
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec, execFile } = require('child_process');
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
    exec('gcc --version', (err, stdout) => {
        const gccVer = stdout ? stdout.split('\n')[0] : 'GCC';
        res.json({
            status: 'healthy',
            service: 'C/C++ Sandboxed Execution Runner',
            compiler: gccVer,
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
 *   "code": "#include <stdio.h>\nint main(){ printf(\"Hello\"); return 0; }",
 *   "stdin": "optional input string",
 *   "language": "c" | "cpp",
 *   "timeout": 5
 * }
 */
app.post('/execute', authenticate, async (req, res) => {
    const { code, stdin = '', language = 'c', timeout = DEFAULT_TIMEOUT_SECONDS } = req.body;

    if (!code || typeof code !== 'string') {
        return res.status(400).json({ error: 'Missing or invalid "code" parameter in request body.' });
    }

    const runId = 'c_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
    const tempDir = path.join(os.tmpdir(), runId);

    const isCpp = (language === 'cpp' || language === 'c++');
    const sourceFileName = isCpp ? 'main.cpp' : 'main.c';
    const sourcePath = path.join(tempDir, sourceFileName);
    const binPath = path.join(tempDir, 'main');
    const stdinPath = path.join(tempDir, 'stdin.txt');

    try {
        // 1. Create workspace owned by sandbox user
        fs.mkdirSync(tempDir, { recursive: true });
        fs.writeFileSync(sourcePath, code, 'utf8');
        fs.writeFileSync(stdinPath, stdin || '', 'utf8');

        // Grant read/exec permissions so sandbox user can compile and run
        try {
            fs.chmodSync(tempDir, 0o777);
            fs.chmodSync(sourcePath, 0o666);
            fs.chmodSync(stdinPath, 0o666);
        } catch (_) {}

        // 2. Compile step
        const compilerCmd = isCpp
            ? `g++ -O2 -Wall -Wextra -std=c++17 "${sourcePath}" -o "${binPath}" -lm`
            : `gcc -O2 -Wall -Wextra -std=c11 "${sourcePath}" -o "${binPath}" -lm`;

        const compileStartTime = Date.now();
        const compileResult = await new Promise((resolve) => {
            exec(compilerCmd, { timeout: 10000, cwd: tempDir }, (err, stdout, stderr) => {
                resolve({
                    success: !err,
                    exitCode: err ? (err.code || 1) : 0,
                    stdout: stdout || '',
                    stderr: stderr || ''
                });
            });
        });

        // If compilation failed, return compiler error immediately
        if (!compileResult.success) {
            return res.json({
                stdout: '',
                stderr: compileResult.stderr || 'Compilation failed.',
                compileError: compileResult.stderr,
                exitCode: compileResult.exitCode,
                status: 'COMPILATION_ERROR',
                // Piston compatibility
                run: { stdout: '', stderr: compileResult.stderr, code: compileResult.exitCode },
                compile: { stderr: compileResult.stderr, code: compileResult.exitCode }
            });
        }

        // Grant executable permission on compiled binary
        try { fs.chmodSync(binPath, 0o777); } catch (_) {}

        // 3. Execution step inside non-root sandbox with strict timeout
        const execTimeout = Math.min(Math.max(Number(timeout) || DEFAULT_TIMEOUT_SECONDS, 1), 15);
        const executeCmd = `su -s /bin/bash sandbox -c "timeout ${execTimeout}s '${binPath}' < '${stdinPath}'"`;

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
            compileError: compileResult.stderr ? compileResult.stderr : null,
            exitCode: runResult.exitCode,
            status: runResult.timedOut ? 'TIME_LIMIT_EXCEEDED' : (runResult.exitCode === 0 ? 'SUCCESS' : 'RUNTIME_ERROR'),
            executionTimeMs: executionDuration,
            // Piston compatibility
            run: {
                stdout: runResult.stdout,
                stderr: runResult.stderr,
                code: runResult.exitCode
            },
            compile: {
                stdout: compileResult.stdout,
                stderr: compileResult.stderr,
                code: compileResult.exitCode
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
    console.log(`[C/C++ Runner] Service running on http://0.0.0.0:${PORT}`);
});
