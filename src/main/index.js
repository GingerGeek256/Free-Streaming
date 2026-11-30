import { app, Tray, Menu, nativeImage, screen, globalShortcut, session  } from "electron";
import { BrowserWindow } from '#electron'
import liquidGlass from 'electron-liquid-glass'
import path from "path";
import json from './json.js'
import Adblock from "adblock-electron"
import  history from './history.js'
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
import localWatchedList from "./localWatchedList.js";

const main = {
  icon: nativeImage.createFromPath(
    app.isPackaged 
    ? path.join(process.resourcesPath, 'app_Icons', 'tray.png')
    : path.join(__dirname, '../app_Icons', 'tray.png')
  ),
  set: false,
  win: null,
  loadedURL: null,
  lastPage: null,
  media: {},
  stored: {
    sites: {},
    selectArray: [],
  },

  runGPU: process.platform === 'darwin' 
  &&  [
        'ignore-gpu-blocklist',
        'enable-gpu-compositing',
        'enable-gpu-rasterization',
        'enable-oop-rasterization',
        'enable-zero-copy',
        'enable-accelerated-2d-canvas',
        'enable-webgl'
      ].forEach(f=> app.commandLine.appendSwitch(f)),


  mediaProps() {
    Object.assign(this.media, {
      kPlay: true,
      pipeline_buffering: true,
      pipeline_buffering_state: null,
      video_buffering_state: null,
      audio_buffering_state: null,
      origin_url: null,
      duration: null,
      playerId: null
    })
  },
  site_select (n) { 
    const url = json.log.stored.sites[n]
    if (!url) return
   json.log.lastPage = url.replace(/&[^;]+;/g, '')
   return url
  },
  createTray() {
    this.icon.setTemplateImage(true)
    this.tray = new Tray(this.icon)
    const contextMenu = Menu.buildFromTemplate(
      json.log.stored.selectArray.map(
        ([title, n]) => ({
          label: title,
          click: async() => {
            if (this.win && !this.win.isDestroyed()) { 
              const url = this.site_select(n)
              await this.win.loadURL(url)
              .then(()=> {
                history.isNavStep = false
                history.currentNavStep = 1
              })
            }
          }
        })
      )
    )
    this.tray.setContextMenu(contextMenu)
    this.tray.setToolTip('Suzie ❤️')
  },
  createWindow() {
    const { workArea } = screen.getPrimaryDisplay()
    this.win = BrowserWindow.oneWindow('_main', {
      width: workArea.width,
      height: workArea.height,
      x: workArea.x,
      y: workArea.y,
      transparent: true,
      frame: false,
      resizable: false,
      skipTaskbar: true,
      show: false,
      paintWhenInitiallyHidden: false,
      webPreferences: {
        autoplayPolicy: 'no-user-gesture-required',
        webgl: true,
        backgroundThrottling: false,
        sandbox: true,
        webSecurity: true,
        contextIsolation: true,
        nodeIntegration: false,
        session: session.fromPartition(`persist:_main`)
      }
    })
   // this.win.webContents.openDevTools()
    const glassId = liquidGlass.addView(this.win.getNativeWindowHandle(), { cornerRadius: 10, opaque: false})
    liquidGlass.unstable_setVariant(glassId, 11)
    this.win.webContents.on('page-title-updated', () => {
      const url = this.win.webContents.getURL()
      if (!url) return
      this.loadedURL = url.replace(/&[^;]+;/g, '')
      json.log.lastPage = url.replace(/&[^;]+;/g, '')
      localWatchedList.toNavigationHistory(url)

    })
    this.win.webContents.on('did-finish-load', () => {
      const url = this.win.webContents.getURL()
      if (!url) return
      json.log.lastPage = url.replace(/&[^;]+;/g, '')
      this.loadedURL = url.replace(/&[^;]+;/g, '')
      localWatchedList.toNavigationHistory(url)
      history.morphOut()
    })
    this.win.webContents.on("did-start-navigation",
      async (e, url, _, isMainFrame, f, i) => {
      if (!url || !isMainFrame || (url === this.loadedURL)) return
      this.loadedURL = url.replace(/&[^;]+;/g, '')
      json.log.lastPage = url.replace(/&[^;]+;/g, '')
      localWatchedList.toNavigationHistory(url)
      history.morphOut()
      })
  },
  createAdblock() {
     this.createWindow();
      Adblock.createAdblock({
        webContents: this.win.webContents,
        withAllowIncludesArray: ['streamzippy', 'cloudflare', 'amazon', 'prime'],
        withBlockIncludesArray: ["devtools", "devtool", "dev-tools"],
        withBeforeRequest: false,
        withWindowOpenHandler: false,
        withConsole: false
      })
    Adblock.urlReady(this.win.webContents, 
      async () => {
        await this.win.loadURL(json.log.lastPage).catch(()=>{})
        this.createTray()          
        history.fadeIn(this.win)
      }
    )
    Adblock.mediaEvent(this.win.webContents, ({ params, urls }) => {
      let playable = false;
      const values = params.events
      .map(event => { try { return JSON.parse(event?.value) } catch { return null } })
      .filter(Boolean)
      const kWebMediaPlayerCreated = values.some(val => val.created === 'kMediaLogCreated' || val.event === 'kWebMediaPlayerCreated' )
      if (kWebMediaPlayerCreated && params.playerId !== this.media.playerId) this.mediaProps()
      if (kWebMediaPlayerCreated) {
        const origin_url = values.find(val => val?.origin_url)
        if (origin_url) this.media.origin_url = origin_url.origin_url
        const duration = values.find(val => val?.duration)
        if (duration) this.media.duration = duration?.duration
      }
      const pipeline = values.find(val => val.pipeline_buffering_state)
      if (pipeline) this.media.pipeline_buffering_state = pipeline.pipeline_buffering_state
      const video = values.find(val => val.video_buffering_state)
      if (video) this.media.video_buffering_state = video.video_buffering_state
      const audio = values.find(val => val.audio_buffering_state)
      if (audio) this.media.audio_buffering_state = audio.audio_buffering_state
      playable = [
        this.media.audio_buffering_state,
        this.media.video_buffering_state,
        this.media.pipeline_buffering_state
      ]
      .every(prop => prop?.state === 'BUFFERING_HAVE_ENOUGH')
      const kPlay = values.some(val => val.event === 'kPlay')
      if (kPlay)
      this.kPlay = kPlay
      const kPause = values.some(val => val.event ==='kPause')
      if (kPause)
      this.kPlay = !kPause
      if (playable) {
        console.log(playable, kPlay)
        localWatchedList.addToWatched(this.win.webContents.getURL(), urls, this.media.origin_url,  this.media.duration)
      }
        
      
    })
  },
  async whenAppReady() {
    main.set = true
    const win = history.accessWindow()
    await new Promise(resolve => win.webContents.once('did-finish-load', resolve))
    localWatchedList.appPath()
    const cached = Adblock.setResources()
    if (cached) history.gettingReady()
    Adblock.setupRequired(() => {
      history.setupRequired()
      main.set = false
    })
    Adblock.createReady( async() => {
      if (!main.set) history.gettingReady()
      await json.getLog()
      localWatchedList.checkWeight(json.memoryWeight())
      history.updatePanelWatchList(json.userWatchedListMap, 'full')
      json.log.stored.sites = json.log.stored.sites
      json.log.stored.selectArray = json.log.stored.selectArray
      if (json.log.lastPage && json.log.lastPage !== "about:blank") json.log.lastPage = json.log.lastPage
      else this.site_select(1)
      this.createAdblock()
    })
    globalShortcut.register('Shift+M', ()=> {
      const win = BrowserWindow.fromTag('_panel')
      if (win && !win.isDestroyed())  {
        if (history.lockTabShow) return
        history.fadeOutIn('_panel')
      }
    })
  },
  offline: 
  Adblock.offLine(() => {
      history.offline()
      main.set = false
      Adblock.onlineReady(() => {
      history.online()
    })
  }),
  whenReady: 
  app.whenReady()
  .then(
    () => main.whenAppReady()
  ),
  quit: 
  app.on('will-quit', 
    async() => {
      await json.setLog() 
      globalShortcut.unregisterAll()
      app.quit()
    }
  )
}
 export default main



