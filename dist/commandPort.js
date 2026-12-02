export function createCommandPort(ctx, logFallback) {
    const register = (definition) => {
        if (typeof ctx.command === 'function') {
            try {
                return ctx.command(definition);
            }
            catch (err) {
                logFallback(`command registration failed: ${err.message}`);
                return () => { };
            }
        }
        logFallback('host does not expose a command registration API; transcribe command not registered');
        return () => { };
    };
    return { register };
}
