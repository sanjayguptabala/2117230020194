let fetchImpl;
try {
    fetchImpl = global.fetch || require('node-fetch');
    if (fetchImpl && fetchImpl.default) fetchImpl = fetchImpl.default;
} catch (e) {
    fetchImpl = global.fetch;
}

const VALID_LEVELS = new Set(['debug','info','warn','error','fatal']);

async function Log(stack, level, pkg, message, meta = {}) {
    if (!stack || !level || !pkg || !message) {
        throw new Error('Log requires (stack, level, package, message)');
    }

    const VALID_STACKS = new Set(['backend','frontend']);

    
    const backendPackages = new Set(['cache','controller','cron_job','db','domain','handler','repository','route','service']);
    const frontendPackages = new Set(['api','component','hook','page','state','style']);
    const commonPackages = new Set(['auth','config','middleware','utils']);

    const normalizedStack = String(stack).toLowerCase();
    
    if (!VALID_STACKS.has(normalizedStack)) {
        throw new Error(`Invalid stack: ${stack}. Allowed: backend, frontend`);
    }

    const normalizedPackage = String(pkg).toLowerCase();
    const allowedPackages = new Set([
        ... (normalizedStack === 'backend' ? Array.from(backendPackages) : Array.from(frontendPackages)),
        ...Array.from(commonPackages)
    ]);

    if (!allowedPackages.has(normalizedPackage)) {
        throw new Error(`Invalid package '${pkg}' for stack '${stack}'. Allowed packages: ${Array.from(allowedPackages).join(', ')}`);
    }

    const normalizedLevel = String(level).toLowerCase();
    if (!VALID_LEVELS.has(normalizedLevel)) {
        throw new Error(`Invalid level: ${level}. Allowed: debug, info, warn, error, fatal`);
    }

    const logData = {
        stack: normalizedStack,
        level: normalizedLevel,
        package: normalizedPackage,
        message: message,
        meta: meta,
        timestamp: new Date().toISOString()
    };

    const url = process.env.LOGGER_TEST_SERVER || 'http://20.207.122.201/evaluation-service/logs';

    if (!fetchImpl) {
        console.warn('No fetch available; falling back to console.log for logs.');
        console.log('LOG:', logData);
        return { status: 'fallback', payload: logData };
    }

    const headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (process.env.LOGGER_API_KEY) headers['Authorization'] = `Bearer ${process.env.LOGGER_API_KEY}`;

    try {
        const response = await fetchImpl(url, {
            method: 'POST',
            headers,
            body: JSON.stringify(logData)
        });

        let result;
        try { result = await response.json(); } catch (_) { result = { status: response.status }; }
        console.log('Log sent:', result);
        return result;
    } catch (error) {
        console.error('Logging failed:', error && error.message ? error.message : error);
        return { status: 'error', error: String(error) };
    }
}

function expressMiddleware(options = {}) {
    const stack = options.stack || 'backend';
    const pkg = options.package || 'app';

    return function (req, res, next) {
        const msg = `${req.method} ${req.originalUrl || req.url}`;
        // fire-and-forget
        Log(stack, 'info', pkg, msg, { headers: req.headers }).catch(() => {});
        next();
    };
}

module.exports = Log;
module.exports.middleware = expressMiddleware;