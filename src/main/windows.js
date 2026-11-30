import { BrowserWindow as ElectronBrowserWindow } from "electron";

const windows = {
    Tags: new Map(),
    BrowserWindow: class extends ElectronBrowserWindow {
        constructor(tag, options) {
            super(options);
            this.tag = tag;
            windows.Tags.set(tag, this);
            this.on("closed", () => {
                windows.Tags.delete(tag);
            });
        }
        static noSSE(tag, args) {
            const { type, target, data } = args
            const win = this.fromTag(tag)
            if (!win || win.isDestroyed()) return false
            win?.webContents.send('no-SSE', { type, target, data })
        }
        /**
         * Returns true if BrowserWindow instance(s) are registered. False if none. 
         * @returns boolean
         */
        static isRender() {
            return !!windows.Tags.size;
        }
        /**
         * Returns array of tagged BrowserWindows
         * 
         * @returns {BrowserWindow[]}
         */
        static getAllTaggedWindows() {
            return Array.from(windows.Tags.values());
        }
        /**
         * Returns array of tags 
         * 
         * @returns {string[]}
         */
        static getAllWindowTags() {
            return Array.from(windows.Tags.keys());
        }
        /**
         * Returns the string tag assigned to this window instance
         *
         * @returns {string}
         */
        get getTag() {
            return this.tag
        }
        /**
         * Returns a window by its given string tag
         *
         * @param {string} tag
         * @returns {BrowserWindow}
         */
        static fromTag(tag) {
            return windows.Tags.get(tag) ?? false;
        }
        /**
         * Checks if a window with the given tag exists
         *
         * @param {string} tag
         * @returns {boolean}
         */
        static isWindow(tag) {
            return windows.Tags.has(tag);
        }
        /**
         * Ensures an existing tagged window is destroyed before
         * creating a new instance
         * 
         * @param {string} tag 
         */
        static oneWindow(tag, options) {
            if (this.isWindow(tag)) {
                const win = this.fromTag(tag)
                if (win && !win.isDestroyed()) win.destroy()
            }
            return new this(tag, options)
        }
        /**
         * Closes windows in tag array
         * 
         */
        static closeTagged(tags) {
            for (const tag of tags) {
                const win = this.fromTag(tag)
                if (win && !win.isDestroyed()) win.destroy()
            }
        }
        /**
         * Close all tagged windows
         * 
         */
        static closeAll() {
            for (const win of this.getAllTaggedWindows()) {
                if (win && !win.isDestroyed()) win.destroy()
            }
        }
    }
};

const BrowserWindow = windows.BrowserWindow;
export { BrowserWindow };
