import { screen, ipcMain } from 'electron'
import liquidGlass from 'electron-liquid-glass'
import { BrowserWindow } from '#electron'
import path from "path";
import contextMenu from './contextMenu.js'
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));


const history = {
    lastPast: '',
    panelHidden: false,
    lockTabShow: false,
    navigationHistoryMap: new Map(),
    isNavStep: false,
    currentNavStep: 1,
    notifyWindows: new Map(),
    morphed: false,
    maxed: false,
    maxedTime: null,
    width: 300, // 240
    height: 60, // 140
    increaseH: 80,
    decreaseW: 60,
    maxedH: 140, // 1024
    maxedW: 240, // 576
    maxHeight: 884, 
    maxWidth: 336, 
    unMaxHeight: 0,
    unMaxWidth: 0,

    window_location: {
        set: false,
        x: 0,
        y: 0
    },

    getXY() {
       // const { width, height } = screen.getPrimaryDisplay().workAreaSize
        this.window_location.x = 100 // Math.round(width / 2 - this.width / 2)
        this.window_location.y = 100 // Math.round(height / 2 - this.height / 2)
        this.window_location.set = true
    },
    

    accessWindow() {
        if (!this.window_location.set) this.getXY()
        const win = new BrowserWindow('_panel',{
            width: this.width,
            height: this.height,
            x: this.window_location.x,
            y: this.window_location.y,
            transparent: true,
            frame: false,
            alwaysOnTop: true,
            resizable: false,
            skipTaskbar: true,
            paintWhenInitiallyHidden: true,
            show: false,
            webPreferences: {
                webSecurity: false,
                contextIsolation: false,
                nodeIntegration: true,
            }
        })  

        // win.webContents.openDevTools({ mode: 'detach' })

        win.loadFile(path.join(__dirname, "../render/navigation.html"))

        win.on('move', () => {
            const [x, y] = win.getPosition()
            this.window_location.x = x
            this.window_location.y = y
        })

        const glassId = liquidGlass.addView(win.getNativeWindowHandle(), { cornerRadius: 10, opaque: false})
            liquidGlass.unstable_setVariant(glassId, 11)
        win.show()
     
        this.fadeIn(win, 2)
        return win
    },

    updateTint() {
        const progress = (this.height - 140) / (1024 - 140)
        const alpha = Math.max(0, Math.min(0.45, progress * 0.45))

        const win = BrowserWindow.fromTag('_panel')
        if (win && !win.isDestroyed()) {
            win.setBackgroundColor(`rgba(00, 00, 00, ${alpha})`)
        }
    },

    decreaseWFunc() {
        if (!this.decreaseW) return
        if (this.decreaseW) {
            this.width --
            this.decreaseW --
        }
    },

    increaseHFunc() {
        if (!this.increaseH) return this.morphed = true
        if (this.increaseH) {
            this.height ++
            this.increaseH --
            this.morph()
        }
    },

    toMaxHFunc() {
        if (this.maxHeight <= 0) return this.height = Math.max(1024, Math.min(this.height, 1024))
        if (this.maxHeight) {
            this.height += 16
            this.maxHeight -= 16
            this.unMaxHeight += 16
            this.morph('up')
        }
    },

    toMaxWFunc() {
        if (this.maxWidth <= 0) return this.width = Math.max(576, Math.min(this.width, 576))
        if (this.maxWidth) {
            this.width += 7
            this.maxWidth -= 7
            this.unMaxWidth += 7
        }
    },
    fromMaxHFunc() {
        if (this.unMaxHeight <= 0) return this.height = Math.max(140, Math.min(this.height, 140))
        if (this.unMaxHeight) {
            this.height -= 16
            this.unMaxHeight -= 16
            this.maxHeight += 16
            this.morph('down')
        }
    },

    fromMaxWFunc() {
        if (this.unMaxWidth <= 0) return this.width = Math.max(240, Math.min(this.width, 240))
        if (this.unMaxWidth) {
            this.width -= 7
            this.unMaxWidth -= 7
            this.maxWidth += 7
        }
    },
    morph(payload=null) {
       const win = BrowserWindow.fromTag('_panel')
        const recurse = () => {
            if (this.morphed) return 
            setTimeout(()=> {
                if (!this.increaseH) return
                win.setSize(this.width, this.height)
                this.decreaseWFunc()
                this.increaseHFunc()
            }, 5)
        }
        const max = () => {
            if (this.maxHeight <= 0) this.maxed = true
            setTimeout(()=> {
                if (this.maxHeight <= 0 && this.maxed) return
                win.setSize(this.width, this.height)
                const bounds = win.getBounds()
                const { workArea } = screen.getDisplayMatching(bounds)
                win.setPosition(
                    Math.max(workArea.x, Math.min(bounds.x, workArea.x + workArea.width - bounds.width)), 
                    Math.max(workArea.y, Math.min(bounds.y, workArea.y + workArea.height - bounds.height))
                )
                this.updateTint()
                this.toMaxWFunc()
                this.toMaxHFunc()
            }, 1)
        }
        const min = () => {
            if (this.unMaxHeight <= 0) this.maxed = false
            setTimeout(()=> {
                if (this.unMaxHeight <= 0 && !this.maxed) return
                win.setSize(this.width, this.height)
                this.updateTint()
                this.fromMaxWFunc()
                this.fromMaxHFunc()
            }, 1)
        }
        if (payload && payload === 'up') return max()
        else
        if (payload && payload === 'down') return min()
        recurse()
    },

    fadeIn(win, speed=18) {
        win.setIgnoreMouseEvents(false)
        win.setOpacity(0)
        win.show()
        let opacity = 0
        const fade = setInterval(() => {
            opacity += 0.05
            if (opacity >= 1) {
                clearInterval(fade)
                win.focus()
                this.lockTabShow = false
                this.panelHidden = false
                win.setOpacity(1)
            }
            win.setOpacity(opacity)
        }, speed)
    },

    fadeOutIn(tag) {
        this.lockTabShow = true
        const win = BrowserWindow.fromTag(tag)
        if (!win || win.isDestroyed()) return
        if (this.panelHidden) {
            this.fadeIn(win)
            
        }
        else 
        if (!this.panelHidden) {
            win.setIgnoreMouseEvents(true)
            win.setOpacity(1)
            const main = BrowserWindow.fromTag('_main')
            main.focus()
            let opacity = 1
            const fade = setInterval(() => {
                opacity -= 0.05
                if (opacity <= 0) {
                    clearInterval(fade)
                    this.panelHidden = true
                    this.lockTabShow = false
                    win.setOpacity(1)
                }
                win.setOpacity(opacity)
            }, 3)
        }

    },

    offline() { 
        this.noSSE(        
            '_info',
            'notify',
            'offline'
        )
    },

    online() { 
        this.noSSE(        
            '_info',
            'notify',
            'online'
        )
    },

    setupRequired() { 
        this.noSSE(        
            '_info',
            'notify',
            'setupRequired'
        )
    },

    gettingReady() {
         this.noSSE(        
            '_info',
            'notify',
            'gettingReady'
        )
    },

    morphOut() {
         this.noSSE(        
            '_info',
            'notify',
            '_'
        )
        this.morph()
    },

    navStep(_, data) {
        if (data === 'fwd') {
            if (this.isNavStep) 
                return { 
                    isNav: this.currentNavStep > 1 && this.navigationHistoryMap.size > 1, 
                    step: this.currentNavStep, 
                    steps: this.navigationHistoryMap.size 
                }
            if (
                this.currentNavStep > 1 
                && this.navigationHistoryMap.size > 1 
                && this.navigationHistoryMap.has(this.currentNavStep - 1)
            ) {
                const win = BrowserWindow.fromTag('_main')
                if (win && !win.isDestroyed()) {
                    this.currentNavStep --
                    const url = this.navigationHistoryMap.get(this.currentNavStep)
                    if (url?.length > 0) { 
                        this.isNavStep = true
                        win.webContents.loadURL(url).catch(()=> this.isNavStep = false)
                        win.webContents.once('did-finish-load', () => this.isNavStep = false)
                        return { 
                            isNav: this.currentNavStep > 1, 
                            step: this.currentNavStep, 
                            steps: this.navigationHistoryMap.size 
                        }
                    }
                }
            }
            else 
            return { 
                isNav: false, 
                step: this.currentNavStep, 
                steps: this.navigationHistoryMap.size 
            }
        }
        else
        if (data === 'back') {
            if (this.isNavStep) 
                return { 
                    isNav: this.currentNavStep < this.navigationHistoryMap.size && this.navigationHistoryMap.size > 1, 
                    step: this.currentNavStep, 
                    steps: this.navigationHistoryMap.size 
                }
        if (
            this.currentNavStep < this.navigationHistoryMap.size 
            && (this.currentNavStep !== this.navigationHistoryMap.size)
            && this.navigationHistoryMap.size > 1 && this.navigationHistoryMap.has(this.currentNavStep + 1)
        ) {
            const win = BrowserWindow.fromTag('_main')
            if (win && !win.isDestroyed()) {
                this.currentNavStep ++
                const url = this.navigationHistoryMap.get(this.currentNavStep)
                if (url?.length > 0) { 
                    this.isNavStep = true
                    win.webContents.loadURL(url).catch(()=> this.isNavStep = false)
                    win.webContents.once('did-finish-load', () => this.isNavStep = false)
                    return { 
                        isNav: this.currentNavStep < 100, 
                        step: this.currentNavStep, 
                        steps: this.navigationHistoryMap.size 
                    }
                }
            }
        }
        else 
            return { 
                isNav: false, 
                step: this.currentNavStep, 
                steps: this.navigationHistoryMap.size 
            }
        }
    },

    navigate(cb) {
        if (!this.isNavStep) {
            if (this.isNavStep) return
            const data = cb()
            if (!data) return
            this.navigationHistoryMap = data
        }
    },

    updatePanelWatchList(data, action) {
       return this.noSSE('watchListData', action, data)
    },

    control(action, payload) {
     return ({
        ['morph']: ()=> this[action](payload),
        ['fadeOutIn']: ()=> this[action](payload),
        ['watchedLoad']: ()=> {
            return BrowserWindow.fromTag('_main')
            .loadURL(payload)
            .then(()=> true)
            .catch(() => false)
        },
        ['delete']: () => contextMenu[action](payload)
     }[action])() 
    }, 

    memoryMenu(_, payload) {
       return contextMenu.memoryMenu(payload).then(()=>{}).catch(()=>{})
    },

    bridge(_, payload) {
       return contextMenu.listMenu(payload)
        .then(()=> {
            history.isNavStep = false
            history.currentNavStep = 1
        }).catch(()=> console.log('err'))
    },

    noSSE: (type, target, data )=> BrowserWindow.noSSE('_panel', { type, target, data }),

    actionIPC: ipcMain.handle('actionIPC',
        async (_, target, action, payload) => 
            await history[target](action, payload)       
    ),
}

export default history