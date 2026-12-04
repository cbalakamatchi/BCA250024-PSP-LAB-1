/**
 * Java 17 Sandboxed Execution Runner
 * Runs on Render inside Docker (eclipse-temurin:17-jdk-jammy + Node.js 22 LTS)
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
    exec('java -version', (err, stdout, stderr) => {
        const ver = stderr ? stderr.split('\n')[0] : 'Java 17';
        res.json({
            status: 'healthy',
            service: 'Java 17 Sandboxed Execution Runner',
            jdk: ver,
            defaultTimeoutSeconds: DEFAULT_TIMEOUT_SECONDS,
            authRequired: Boolean(API_SECRET)
        });
    });
});

// Authentication Guard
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
 *   "code": "public class Main { public static void main(String[] args){ System.out.println(\"Hi\"); } }",
 *   "stdin": "input",
 *   "timeout": 5
 * }
 */
app.post('/execute', authenticate, async (req, res) => {
    const { code, stdin = '', timeout = DEFAULT_TIMEOUT_SECONDS } = req.body;

    if (!code || typeof code !== 'string') {
        return res.status(400).json({ error: 'Missing or invalid "code" parameter in request body.' });
    }

    const runId = 'java_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
    const tempDir = path.join(os.tmpdir(), runId);

    // Detect public class name if specified, default to Main
    const publicClassMatch = code.match(/public\s+class\s+([A-Za-z0-9_]+)/);
    const className = publicClassMatch ? publicClassMatch[1] : 'Main';
    const sourcePath = path.join(tempDir, `${className}.java`);
    const stdinPath = path.join(tempDir, 'stdin.txt');

    try {
        fs.mkdirSync(tempDir, { recursive: true });
        fs.writeFileSync(sourcePath, code, 'utf8');
        fs.writeFileSync(stdinPath, stdin || '', 'utf8');

        try {
            fs.chmodSync(tempDir, 0o777);
            fs.chmodSync(sourcePath, 0o666);
            fs.chmodSync(stdinPath, 0o666);
        } catch (_) {}

        // Compile
        const compileStartTime = Date.now();
        const compileResult = await new Promise((resolve) => {
            exec(`javac -encoding UTF-8 "${sourcePath}"`, { timeout: 10000, cwd: tempDir }, (err, stdout, stderr) => {
                resolve({
                    success: !err,
                    exitCode: err ? (err.code || 1) : 0,
                    stdout: stdout || '',
                    stderr: stderr || ''
                });
            });
        });

        if (!compileResult.success) {
            return res.json({
                stdout: '',
                stderr: compileResult.stderr || 'Java compilation failed.',
                compileError: compileResult.stderr,
                exitCode: compileResult.exitCode,
                status: 'COMPILATION_ERROR',
                run: { stdout: '', stderr: compileResult.stderr, code: compileResult.exitCode },
                compile: { stderr: compileResult.stderr, code: compileResult.exitCode }
            });
        }

        // Execute
        const execTimeout = Math.min(Math.max(Number(timeout) || DEFAULT_TIMEOUT_SECONDS, 1), 15);
        const executeCmd = `su -s /bin/bash sandbox -c "cd '${tempDir}' && timeout ${execTimeout}s java -Dfile.encoding=UTF-8 '${className}' < '${stdinPath}'"`;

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
        try {
            fs.rmSync(tempDir, { recursive: true, force: true });
        } catch (_) {}
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Java 17 Runner] Service running on http://0.0.0.0:${PORT}`);
});
