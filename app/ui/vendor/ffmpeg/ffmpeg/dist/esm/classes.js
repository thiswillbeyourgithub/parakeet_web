import { FFMessageType } from "./const.js";
import { getMessageID, toTransferList } from "./utils.js";
import { ERROR_TERMINATED, ERROR_NOT_LOADED, ERROR_WORKER, ERROR_CRASHED } from "./errors.js";
const canShareMemory = () => typeof SharedArrayBuffer !== "undefined" &&
    (typeof globalThis.crossOriginIsolated === "boolean" ? globalThis.crossOriginIsolated : true);
/**
 * Provides APIs to interact with ffmpeg web worker.
 *
 * @example
 * ```ts
 * const ffmpeg = new FFmpeg();
 * ```
 */
export class FFmpeg {
    #worker = null;
    /**
     * #resolves and #rejects tracks Promise resolves and rejects to
     * be called when we receive message from web worker.
     */
    #resolves = {};
    #rejects = {};
    #logEventCallbacks = [];
    #progressEventCallbacks = [];
    loaded = false;
    /**
     * register worker message event handlers.
     */
    #registerHandlers = () => {
        if (this.#worker) {
            this.#worker.onmessage = ({ data: { id, type, data }, }) => {
                switch (type) {
                    case FFMessageType.LOAD:
                        this.loaded = true;
                        this.#resolves[id](data);
                        break;
                    case FFMessageType.MOUNT:
                    case FFMessageType.UNMOUNT:
                    case FFMessageType.EXEC:
                    case FFMessageType.FFPROBE:
                    case FFMessageType.OPEN:
                    case FFMessageType.READ:
                    case FFMessageType.WRITE:
                    case FFMessageType.CLOSE:
                    case FFMessageType.WRITE_FILE:
                    case FFMessageType.READ_FILE:
                    case FFMessageType.DELETE_FILE:
                    case FFMessageType.RENAME:
                    case FFMessageType.CREATE_DIR:
                    case FFMessageType.LIST_DIR:
                    case FFMessageType.DELETE_DIR:
                        this.#resolves[id](data);
                        break;
                    case FFMessageType.LOG:
                        this.#logEventCallbacks.forEach((f) => f(data));
                        break;
                    case FFMessageType.PROGRESS:
                        this.#progressEventCallbacks.forEach((f) => f(data));
                        break;
                    case FFMessageType.ERROR: {
                        const error = data instanceof Error
                            ? data
                            : new Error(typeof data === "string" ? data : JSON.stringify(data));
                        this.#rejects[id](error);
                        // A trap (e.g. "memory access out of bounds") can leave the core's
                        // memory corrupt, so don't run anything else on it (#563).
                        if (error.name === "RuntimeError" || error.message.startsWith("RuntimeError")) {
                            this.#terminate(ERROR_CRASHED);
                        }
                        break;
                    }
                }
                delete this.#resolves[id];
                delete this.#rejects[id];
            };
            // Nothing will answer the pending calls, so reject them.
            this.#worker.onerror = (event) => {
                event.preventDefault(); // handled here, not an uncaught page error
                this.#terminate(event.message ? new Error(`worker failed: ${event.message}`) : ERROR_WORKER);
            };
        }
    };
    /**
     * Generic function to send messages to web worker.
     */
    #send = ({ type, data }, trans = [], signal, onAbort) => {
        if (!this.#worker) {
            return Promise.reject(ERROR_NOT_LOADED);
        }
        if (signal?.aborted) {
            return Promise.reject(new DOMException("Message was aborted", "AbortError"));
        }
        let handleAbort;
        return new Promise((resolve, reject) => {
            const id = getMessageID();
            this.#resolves[id] = resolve;
            this.#rejects[id] = reject;
            if (signal) {
                handleAbort = () => {
                    onAbort?.();
                    reject(new DOMException(`Message # ${id} was aborted`, "AbortError"));
                };
                signal.addEventListener("abort", handleAbort, { once: true });
            }
            this.#worker?.postMessage({ id, type, data }, trans);
        }).finally(() => {
            if (handleAbort)
                signal?.removeEventListener("abort", handleAbort);
        });
    };
    /**
     * Listen to log or progress events from `ffmpeg.exec()`.
     *
     * @example
     * ```ts
     * ffmpeg.on("log", ({ type, message }) => {
     *   // ...
     * })
     * ```
     *
     * @example
     * ```ts
     * ffmpeg.on("progress", ({ progress, time }) => {
     *   // ...
     * })
     * ```
     *
     * @remarks
     * - log includes output to stdout and stderr.
     * - The progress events are accurate only when the length of
     * input and output video/audio file are the same.
     *
     * @category FFmpeg
     */
    // Arrow functions like the other methods, so they still reach the #private
    // fields when called through a Proxy such as Vue's reactive() (#687).
    on = (event, callback) => {
        if (event === "log") {
            this.#logEventCallbacks.push(callback);
        }
        else if (event === "progress") {
            this.#progressEventCallbacks.push(callback);
        }
    };
    /**
     * Unlisten to log or progress events from `ffmpeg.exec()`.
     *
     * @category FFmpeg
     */
    off = (event, callback) => {
        if (event === "log") {
            this.#logEventCallbacks = this.#logEventCallbacks.filter((f) => f !== callback);
        }
        else if (event === "progress") {
            this.#progressEventCallbacks = this.#progressEventCallbacks.filter((f) => f !== callback);
        }
    };
    createWorker(classWorkerURL) {
        if (!classWorkerURL) {
            // Keep the literal URL here so bundlers pick up worker.js.
            return new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
        }
        // Keep both URL() calls static-base so bundlers (webpack/Turbopack) don't
        // try to resolve the runtime classWorkerURL expression.
        const url = /^([a-z]+:|\/)/i.test(classWorkerURL)
            ? classWorkerURL
            : new URL(classWorkerURL, new URL(".", import.meta.url).href).href;
        return new Worker(url, { type: "module" });
    }
    /**
     * Loads ffmpeg-core inside web worker. It is required to call this method first
     * as it initializes WebAssembly and other essential variables.
     *
     * @category FFmpeg
     * @returns `true` if ffmpeg core is loaded for the first time.
     */
    load = ({ classWorkerURL, ...config } = {}, { signal } = {}) => {
        if (!this.#worker) {
            this.#worker = this.createWorker(classWorkerURL);
            this.#registerHandlers();
        }
        return this.#send({
            type: FFMessageType.LOAD,
            data: config,
        }, undefined, signal);
    };
    /**
     * Execute ffmpeg command.
     *
     * @remarks
     * To avoid common I/O issues, ["-nostdin", "-y"] are prepended to the args
     * by default.
     *
     * @example
     * ```ts
     * const ffmpeg = new FFmpeg();
     * await ffmpeg.load();
     * await ffmpeg.writeFile("video.avi", ...);
     * // ffmpeg -i video.avi video.mp4
     * await ffmpeg.exec(["-i", "video.avi", "video.mp4"]);
     * const data = ffmpeg.readFile("video.mp4");
     * ```
     *
     * @returns `0` if no error, `!= 0` if timeout (1) or error.
     * @category FFmpeg
     */
    exec = (
    /** ffmpeg command line args */
    args, 
    /**
     * milliseconds to wait before stopping the command execution.
     *
     * @defaultValue -1
     */
    timeout = -1, { signal } = {}) => {
        // The worker is busy running the command, so abort through shared memory
        // the core checks while it runs (#719). Without cross-origin isolation
        // there is no shared memory, and the abort only rejects the promise.
        const abortFlag = signal && canShareMemory() ? new Int32Array(new SharedArrayBuffer(4)) : undefined;
        return this.#send({
            type: FFMessageType.EXEC,
            data: { args, timeout, abortFlag },
        }, undefined, signal, abortFlag ? () => Atomics.store(abortFlag, 0, 1) : undefined);
    };
    /**
     * Execute ffprobe command.
     *
     * @example
     * ```ts
     * const ffmpeg = new FFmpeg();
     * await ffmpeg.load();
     * await ffmpeg.writeFile("video.avi", ...);
     * // Getting duration of a video in seconds: ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 video.avi -o output.txt
     * await ffmpeg.ffprobe(["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", "video.avi", "-o", "output.txt"]);
     * const data = ffmpeg.readFile("output.txt");
     * ```
     *
     * @returns `0` if no error, `!= 0` if timeout (1) or error.
     * @category FFmpeg
     */
    ffprobe = (
    /** ffprobe command line args */
    args, 
    /**
     * milliseconds to wait before stopping the command execution.
     *
     * @defaultValue -1
     */
    timeout = -1, { signal } = {}) => {
        const abortFlag = signal && canShareMemory() ? new Int32Array(new SharedArrayBuffer(4)) : undefined;
        return this.#send({
            type: FFMessageType.FFPROBE,
            data: { args, timeout, abortFlag },
        }, undefined, signal, abortFlag ? () => Atomics.store(abortFlag, 0, 1) : undefined);
    };
    /**
     * Terminate all ongoing API calls and terminate web worker.
     * `FFmpeg.load()` must be called again before calling any other APIs.
     *
     * @category FFmpeg
     */
    terminate = () => this.#terminate(ERROR_TERMINATED);
    #terminate = (reason) => {
        // Snapshot and clear before calling rejects for re-entrancy safety.
        const rejects = Object.values(this.#rejects);
        this.#rejects = {};
        this.#resolves = {};
        rejects.forEach((reject) => reject(reason));
        if (this.#worker) {
            this.#worker.terminate();
            this.#worker = null;
            this.loaded = false;
        }
    };
    /**
     * Write data to ffmpeg.wasm.
     *
     * @example
     * ```ts
     * const ffmpeg = new FFmpeg();
     * await ffmpeg.load();
     * await ffmpeg.writeFile("video.avi", await fetchFile("../video.avi"));
     * await ffmpeg.writeFile("text.txt", "hello world");
     * ```
     *
     * @category File System
     */
    writeFile = (path, data, { signal, transfer = true } = {}) => 
    // Transferring moves the data to the worker without a copy, which leaves
    // the caller's Uint8Array empty; { transfer: false } copies it (#911).
    this.#send({
        type: FFMessageType.WRITE_FILE,
        data: { path, data },
    }, toTransferList(data, transfer), signal);
    mount = (fsType, options, mountPoint) => {
        const trans = [];
        return this.#send({
            type: FFMessageType.MOUNT,
            data: { fsType, options, mountPoint },
        }, trans);
    };
    unmount = (mountPoint) => {
        const trans = [];
        return this.#send({
            type: FFMessageType.UNMOUNT,
            data: { mountPoint },
        }, trans);
    };
    /**
     * Read data from ffmpeg.wasm.
     *
     * @example
     * ```ts
     * const ffmpeg = new FFmpeg();
     * await ffmpeg.load();
     * const data = await ffmpeg.readFile("video.mp4");
     * ```
     *
     * @category File System
     */
    readFile = (path, 
    /**
     * File content encoding, supports two encodings:
     * - utf8: read file as text file, return data in string type.
     * - binary: read file as binary file, return data in Uint8Array type.
     *
     * @defaultValue binary
     */
    encoding = "binary", { signal } = {}) => this.#send({
        type: FFMessageType.READ_FILE,
        data: { path, encoding },
    }, undefined, signal);
    /**
     * Open a file to read or write it in chunks, e.g. to stream a large download
     * into the file system. `flags` are Node.js-style: "r", "r+", "w", "w+",
     * "a", "a+". Resolves to a file descriptor for read(), write() and close().
     *
     * @example
     * ```ts
     * const fd = await ffmpeg.open("input.mp4", "w");
     * for await (const chunk of response.body) await ffmpeg.write(fd, chunk);
     * await ffmpeg.close(fd);
     * ```
     *
     * @category File System
     */
    open = (path, flags, { signal } = {}) => this.#send({ type: FFMessageType.OPEN, data: { path, flags } }, undefined, signal);
    /**
     * Read up to `length` bytes, from `position` or where the last read or write
     * ended. Resolves to the bytes read: fewer than `length`, and empty, at the
     * end of the file.
     *
     * @category File System
     */
    read = (fd, length, position, { signal } = {}) => this.#send({ type: FFMessageType.READ, data: { fd, length, position } }, undefined, signal);
    /**
     * Write `data` at `position` or where the last read or write ended.
     * Resolves to the number of bytes written. Like writeFile(), `data` is
     * transferred (left empty) unless `{ transfer: false }`.
     *
     * @category File System
     */
    write = (fd, data, position, { signal, transfer = true } = {}) => this.#send({ type: FFMessageType.WRITE, data: { fd, data, position } }, toTransferList(data, transfer), signal);
    /**
     * Close a file opened with open().
     *
     * @category File System
     */
    close = (fd, { signal } = {}) => this.#send({ type: FFMessageType.CLOSE, data: { fd } }, undefined, signal);
    /**
     * Delete a file.
     *
     * @category File System
     */
    deleteFile = (path, { signal } = {}) => this.#send({
        type: FFMessageType.DELETE_FILE,
        data: { path },
    }, undefined, signal);
    /**
     * Rename a file or directory.
     *
     * @category File System
     */
    rename = (oldPath, newPath, { signal } = {}) => this.#send({
        type: FFMessageType.RENAME,
        data: { oldPath, newPath },
    }, undefined, signal);
    /**
     * Create a directory.
     *
     * @category File System
     */
    createDir = (path, { signal } = {}) => this.#send({
        type: FFMessageType.CREATE_DIR,
        data: { path },
    }, undefined, signal);
    /**
     * List directory contents.
     *
     * @category File System
     */
    listDir = (path, { signal } = {}) => this.#send({
        type: FFMessageType.LIST_DIR,
        data: { path },
    }, undefined, signal);
    /**
     * Delete an empty directory.
     *
     * @category File System
     */
    deleteDir = (path, { signal } = {}) => this.#send({
        type: FFMessageType.DELETE_DIR,
        data: { path },
    }, undefined, signal);
}
