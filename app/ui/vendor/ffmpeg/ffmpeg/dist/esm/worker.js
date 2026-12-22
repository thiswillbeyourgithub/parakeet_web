/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { CORE_URL, CORE_JSPI_URL, CORE_MT_URL, FFMessageType } from "./const.js";
import { toTransferList } from "./utils.js";
import { ERROR_UNKNOWN_MESSAGE_TYPE, ERROR_NOT_LOADED, ERROR_IMPORT_FAILURE, ERROR_NOT_ISOLATED, } from "./errors.js";
let ffmpeg;
let queue = Promise.resolve();
const load = async ({ coreURL: _coreURL, wasmURL: _wasmURL, threads, }) => {
    // A second core would leak the first one's memory and threads (#494);
    // terminate() and load() again to switch cores.
    if (ffmpeg)
        return false;
    const isBuiltinCore = !_coreURL || _coreURL === CORE_URL || _coreURL === CORE_JSPI_URL || _coreURL === CORE_MT_URL;
    _coreURL = _coreURL ?? CORE_URL;
    try {
        // when web worker type is `classic`.
        importScripts(_coreURL);
    }
    catch {
        if (isBuiltinCore)
            _coreURL = _coreURL.replace('/umd/', '/esm/');
        // when web worker type is `module`.
        self.createFFmpegCore = (await import(
        /* @vite-ignore */ /* turbopackIgnore: true */ _coreURL)).default;
        if (!self.createFFmpegCore) {
            throw ERROR_IMPORT_FAILURE;
        }
    }
    const coreURL = _coreURL;
    const wasmURL = _wasmURL ? _wasmURL : _coreURL.replace(/.js$/g, ".wasm");
    // the hash tells @ffmpeg/core-mt's threads where the wasm is (see _locateFile in bind.js)
    const mainScriptUrlOrBlob = `${coreURL}#${btoa(JSON.stringify({ wasmURL }))}`;
    try {
        ffmpeg = await self.createFFmpegCore(coreURL.startsWith("file:")
            ? { locateFile: (path, prefix) => (path.endsWith(".wasm") ? wasmURL : prefix + path) }
            : { mainScriptUrlOrBlob });
    }
    catch (e) {
        // e.g. an HTML 404 page or SPA fallback served instead of the wasm (#609)
        if (e instanceof WebAssembly.CompileError || /magic/i.test(String(e))) {
            throw new Error(`${wasmURL} is not a WebAssembly file (${String(e)})`, { cause: e });
        }
        // @ffmpeg/core-mt's shared memory needs a cross-origin isolated page.
        if (String(e).includes("not cross-origin isolated"))
            throw ERROR_NOT_ISOLATED;
        throw e;
    }
    if (threads !== undefined)
        ffmpeg.setThreads(threads);
    ffmpeg.setLogger((data) => self.postMessage({ type: FFMessageType.LOG, data }));
    ffmpeg.setProgress((data) => self.postMessage({
        type: FFMessageType.PROGRESS,
        data,
    }));
    return true;
};
const exec = async ({ args, timeout = -1, abortFlag }) => {
    ffmpeg.setTimeout(timeout);
    if (abortFlag)
        ffmpeg.setAbortFlag(abortFlag);
    try {
        await ffmpeg.exec(...args); // a Promise with the JSPI core
        return ffmpeg.ret;
    }
    finally {
        ffmpeg.reset();
    }
};
const ffprobe = async ({ args, timeout = -1, abortFlag }) => {
    ffmpeg.setTimeout(timeout);
    if (abortFlag)
        ffmpeg.setAbortFlag(abortFlag);
    try {
        await ffmpeg.ffprobe(...args); // a Promise with the JSPI core
        return ffmpeg.ret;
    }
    finally {
        ffmpeg.reset();
    }
};
const writeFile = ({ path, data }) => {
    ffmpeg.FS.writeFile(path, data);
    return true;
};
const open = ({ path, flags }) => ffmpeg.FS.open(path, flags).fd;
const read = ({ fd, length, position }) => {
    const buffer = new Uint8Array(length);
    const count = ffmpeg.FS.read(ffmpeg.FS.getStreamChecked(fd), buffer, 0, length, position);
    return count < length ? buffer.slice(0, count) : buffer;
};
const write = ({ fd, data, position }) => ffmpeg.FS.write(ffmpeg.FS.getStreamChecked(fd), data, 0, data.length, position);
const close = ({ fd }) => {
    ffmpeg.FS.close(ffmpeg.FS.getStreamChecked(fd));
    return true;
};
const readFile = ({ path, encoding }) => ffmpeg.FS.readFile(path, { encoding });
// TODO: check if deletion works.
const deleteFile = ({ path }) => {
    ffmpeg.FS.unlink(path);
    return true;
};
const rename = ({ oldPath, newPath }) => {
    ffmpeg.FS.rename(oldPath, newPath);
    return true;
};
// TODO: check if creation works.
const createDir = ({ path }) => {
    ffmpeg.FS.mkdir(path);
    return true;
};
const listDir = ({ path }) => {
    const names = ffmpeg.FS.readdir(path);
    const nodes = [];
    for (const name of names) {
        const stat = ffmpeg.FS.stat(`${path}/${name}`);
        const isDir = ffmpeg.FS.isDir(stat.mode);
        nodes.push({ name, isDir });
    }
    return nodes;
};
// TODO: check if deletion works.
const deleteDir = ({ path }) => {
    ffmpeg.FS.rmdir(path);
    return true;
};
const mount = ({ fsType, options, mountPoint }) => {
    // Only the file systems the core links; names like "__proto__" are not.
    if (!Object.hasOwn(ffmpeg.FS.filesystems, fsType))
        return false;
    const fs = ffmpeg.FS.filesystems[fsType];
    ffmpeg.FS.mount(fs, options, mountPoint);
    return true;
};
const unmount = ({ mountPoint }) => {
    ffmpeg.FS.unmount(mountPoint);
    return true;
};
// emscripten's FS throws ErrnoError objects, which aren't Errors and only
// carry an errno.
const ERRNO = {
    2: "EACCES: permission denied",
    8: "EBADF: bad file descriptor",
    10: "EBUSY: resource busy",
    20: "EEXIST: file already exists",
    28: "EINVAL: invalid argument",
    31: "EISDIR: is a directory",
    44: "ENOENT: no such file or directory",
    54: "ENOTDIR: not a directory",
    55: "ENOTEMPTY: directory not empty",
    63: "EPERM: operation not permitted",
};
const toError = (e) => {
    const errno = e?.errno;
    if (errno !== undefined)
        return new Error(`ErrnoError: ${ERRNO[errno] ?? `errno ${errno}`}`);
    if (e instanceof Error) {
        // Structured clone resets custom Error names like WebAssembly.RuntimeError
        // to "Error" in browsers, so preserve the RuntimeError prefix in message.
        if (e.name === "RuntimeError")
            return new Error(`RuntimeError: ${e.message}`);
        return e;
    }
    return new Error(String(e));
};
const handleMessage = async ({ data: { id, type, data: _data }, }) => {
    let data;
    try {
        if (type !== FFMessageType.LOAD && !ffmpeg)
            throw ERROR_NOT_LOADED;
        switch (type) {
            case FFMessageType.LOAD:
                data = await load(_data);
                break;
            case FFMessageType.EXEC:
                data = await exec(_data);
                break;
            case FFMessageType.FFPROBE:
                data = await ffprobe(_data);
                break;
            case FFMessageType.OPEN:
                data = open(_data);
                break;
            case FFMessageType.READ:
                data = read(_data);
                break;
            case FFMessageType.WRITE:
                data = write(_data);
                break;
            case FFMessageType.CLOSE:
                data = close(_data);
                break;
            case FFMessageType.WRITE_FILE:
                data = writeFile(_data);
                break;
            case FFMessageType.READ_FILE:
                data = readFile(_data);
                break;
            case FFMessageType.DELETE_FILE:
                data = deleteFile(_data);
                break;
            case FFMessageType.RENAME:
                data = rename(_data);
                break;
            case FFMessageType.CREATE_DIR:
                data = createDir(_data);
                break;
            case FFMessageType.LIST_DIR:
                data = listDir(_data);
                break;
            case FFMessageType.DELETE_DIR:
                data = deleteDir(_data);
                break;
            case FFMessageType.MOUNT:
                data = mount(_data);
                break;
            case FFMessageType.UNMOUNT:
                data = unmount(_data);
                break;
            default:
                throw ERROR_UNKNOWN_MESSAGE_TYPE;
        }
    }
    catch (e) {
        const error = toError(e);
        try {
            self.postMessage({
                id,
                type: FFMessageType.ERROR,
                data: error,
            });
        }
        catch {
            // Fall back to a string if the runtime cannot structured-clone the Error
            // (e.g. an older browser or an uncloneable error.cause); classes.ts wraps
            // it back into an Error so the call never hangs.
            self.postMessage({
                id,
                type: FFMessageType.ERROR,
                data: error.message || error.toString(),
            });
        }
        return;
    }
    self.postMessage({ id, type, data }, toTransferList(data));
};
// Serialize messages so JSPI's async exec()/ffprobe() can't interleave with FS calls.
self.onmessage = (event) => {
    queue = queue.then(() => handleMessage(event)).catch(() => { });
};
