import path from 'node:path';
import os from 'node:os';
import { buildPathInvalidMessage } from './errors.js';
import { extractExtension } from './formatWhitelist.js';
function normalizeRoots(roots) {
    const resolved = roots.map((root) => path.resolve(root));
    return Array.from(new Set(resolved));
}
function isInside(child, parent) {
    if (child === parent)
        return true;
    const rel = path.relative(parent, child);
    return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}
export function guardPath(rawInputPath, sessionWorkDir, allowedRoots) {
    if (rawInputPath === '') {
        return { ok: false, reason: 'path_invalid', message: buildPathInvalidMessage(rawInputPath) };
    }
    const roots = normalizeRoots([sessionWorkDir, os.tmpdir(), ...allowedRoots]);
    const absolute = path.resolve(sessionWorkDir, rawInputPath);
    const inside = roots.some((root) => isInside(absolute, root));
    if (!inside) {
        return { ok: false, reason: 'path_invalid', message: buildPathInvalidMessage(rawInputPath) };
    }
    return {
        ok: true,
        guarded: { absolutePath: absolute, extension: extractExtension(absolute) },
    };
}
export function defaultAllowedRoots(sessionWorkDir) {
    return [sessionWorkDir, os.tmpdir()];
}
