import { BrowserWindow } from "#electron"
import { app, session, Menu } from "electron";
import json from "./json.js"
import main from './index.js'
import path from 'node:path'
import fs from 'node:fs'

const contextMenu = {
    m: [['clear caches', 'clearCaches'], ['clear cookies', 'clearCookies']],

    async listMenu(payload) { 
        const win = BrowserWindow.fromTag('_main')
        return Menu.buildFromTemplate(
        json.log.stored.selectArray.map(
            ([title, n]) => ({  
            label: title,
                click: async() => {
                    if (win && !win.isDestroyed()) { 
                    const url = main.site_select(n)
                    await win.loadURL(url)
                    .catch(()=>{})
                    }
                }
            })
        ))
        .popup({ window: BrowserWindow.fromTag('_panel'), x: (payload.x - 30), y: payload.y + 10 })
    },

    async memoryMenu(_) { 
        const twat = BrowserWindow.fromTag('_panel')
            return Menu.buildFromTemplate(
            this.m.map(
                ([key, val]) => ({
                label: key,
                click: () => {
                   void this[val]()
                }
            })
        ))
        .popup({ window: twat, x: 65, y: 130 })
    },

    delete(id) {
        json.removeEntry(id)
        void json.remove(path.join(json.appPath(), 'images', `${id}.jpg`)).catch(()=>{})
    },

clearCaches() {
    const root = app.getPath('userData')
        void Promise.all([
            'Partitions',
            'blob_storage',
            'Cache',
            'Code Cache',
            'Local Storage',
            'Trust Tokens-journal',
            'Extension State',
            'Session Storage',
            'IndexedDB',
            'Service Worker',
            'Shared Dictionary',
            'Trust Tokens',
            'Network Persistent State',
            'DIPS',
            'DIPS-wal',
            'declarative_performance_observer.db',
            'declarative_performance_observer.db-journal',
        ].map(dir =>
        fs.promises.rm(path.join(root, dir), {
            recursive: true,
            force: true
        })
    ))
    .then(()=> main.createAdblock())
    .catch(console.error)
},

    clearCookies() {
        return session
        .fromPartition('persist:_main')
        .clearData({ 
            dataTypes: [
                'backgroundFetch', 
                'cache', 
                'cookies', 
                'downloads', 
                'fileSystems', 
                'indexedDB', 
                'localStorage', 
                'serviceWorkers', 
                'webSQL'
            ] 
        }).catch(() => {})
    }

}

export default contextMenu