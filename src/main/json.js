import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

const json = {
    navigationHistory: [],
    navButtonIsSetSet: false,
    navigationHistoryMap: new Map(),
    watchedTracker: new Map(),
    watchedTrackerSet: new Set(),
    userWatchedListMap: new Map(),
    errorLog: new Map(),

    log: {},

    logDefault: {
        lastPage: null,
        stored: {
            sites: {
                1: "https://cineruv.website",
                2: "https://cinevu.icu",
                3: "https://bingr.one/home",
                4: "https://ridomovie.to/home-rd1",
                5: "https://flixcity.st/home",
                6: "https://redflix.ac",
                7: "https://flixeo.tv/trending",
                9: "https://reelix.ac",
                10: "https://moviepal.live",
                11: "https://nexa.mov",
                12: "https://rivo.st/shows",
                13: "https://cinebros.net",
                14: "https://movi47.site/home",
                16: "https://zxcstream.com",
                17: 'https://www.bbc.co.uk/iplayer'
            },
            selectArray: [
                ['cineruv', 1],
                ['cinevu', 2],
                ['bingr', 3],
                ['ridomovie', 4],
                ['flixcity', 5],
                ['redflix', 6],
                ['flixeo', 7],
                ['reelix', 9],
                ['moviepal', 10],
                ['nexa', 11],
                ['rivo', 12],
                ['cinebros', 13],
                ['movi47', 14],
                ['zxcstream', 16],
                ['BBC iPlayer', 17]
            ],
        }
    },

    
    appPath: ()=> app.getPath('userData'),

    getPath() {
        return path.join(this.appPath(),'userStorage.json');
    },

    imagePath() { 
        const imageStore =  path.join(this.appPath(), 'images')
        if (!fs.existsSync(imageStore)) fs.mkdirSync(imageStore, { recursive: true });
        return imageStore
    },

    imageFile(id, data) {
        const imageDir = this.imagePath()
        const imgPath = path.join(imageDir, `${id}.jpg`)
        fs.writeFileSync(imgPath, data)
        return imgPath
    },

    async fileExists() {
        return fs.promises.access(this.getPath()).then(() => true, () => false)
    },

    write(data) {
       return fs.promises.writeFile(this.getPath(), JSON.stringify(data, null, 2));
    },

    remove(p) {
        return fs.promises.rm(p)
    },

    async read() { 
        const log = JSON.parse( await fs.promises.readFile(this.getPath(), 'utf8'))  
        const { errors, watched, ...rest } = log
        if (errors)
        errors.forEach(ent => this.errorLog.set(ent.time, ent))
        if (watched)
        watched.forEach(ent => { 
            if (ent.type === 'tv') {
                this.watchedTracker.set(`${ent.type}-${ent.id}-${ent.season}-${ent.episode}`, ent)
                this.watchedTrackerSet.add(`${ent.type}-${ent.id}-${ent.season}-${ent.episode}`)
            }
                
            else 
            if (ent.type === 'movie') {
                this.watchedTracker.set(`${ent.type}-${ent.id}`, ent)
                this.watchedTrackerSet.add(`${ent.type}-${ent.id}`)
            }
            this.updateWatchList(ent, false)
        })
        this.log = rest
    },

    removeWatched(ent) {
        if (ent.type === 'tv') {
            this.watchedTracker.delete(`${ent.type}-${ent.id}-${ent.season}-${ent.episode}`)
            this.watchedTrackerSet.delete(`${ent.type}-${ent.id}-${ent.season}-${ent.episode}`)
            this.userWatchedListMap.delete(ent.id)
        }
        if (ent.type === 'movie') {
            this.watchedTracker.delete(`${ent.type}-${ent.id}`)
            this.watchedTrackerSet.delete(`${ent.type}-${ent.id}`)
            this.userWatchedListMap.delete(ent.id)
        }
        void this.setLog()
    },

    async updateWatchList(ent, write=true) {
        if (ent.type === 'movie') 
            this.userWatchedListMap.set(ent.id, ent)
        if (ent.type === 'tv') 
            this.userWatchedListMap.set(ent.id, ent)
        if (write) return await json.writeOut()
    },

    memoryWeight() {
       return Buffer.byteLength(JSON.stringify([...this.watchedTracker]), 'utf8') / (1024 * 1024)
    },

    async writeOut() {
       void this.setLog()
    },

    async removeEntry(id) {
        if (this.userWatchedListMap.has(id)) {
           const ent = this.userWatchedListMap.get(id)
           return this.removeWatched(ent)
        }
    },

    async getLog() {
       if (!await this.fileExists())
            await this.write(this.logDefault)
       await this.read()
    },

    async setLog() {
        this.log.errors = [...this.errorLog.values()]
        this.log.watched = [...this.userWatchedListMap.values()]
        return this.write(this.log)
    }
}

export default json