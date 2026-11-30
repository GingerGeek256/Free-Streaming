import json from "./json.js"
import Adblock from 'adblock-electron'
import history from './history.js'

const localWatchedList = {
    API_KEY_1: `api_key=ce9554366355bf89f9118c544116dd4d`,
    API_KEY_2: `api_key=589ff144d41b0b9bc3c349f148a82d1c`,
    TMDB_IMAGE: 'https://image.tmdb.org/t/p/w185',
    toLong: /(?=[A-Za-z0-9]{20,})(?=.*[a-z])(?=.*\d)[A-Za-z0-9]{20,}/,
    parseId: /(?:^|[\/=])(?:tt\d{7,8}|\d{3,7})(?:[\/&?#]|$)/i,
    tmdb_imdb: /tt\d{7,8}|\d{3,7}/i,
    generalDomain: null,
    AdblockURL: null,
    urlUsedSet: new Set(),

    appPath: ()=> history.noSSE('_store', 'userData', json.appPath()),
    tmdbMETA: (type, id)=> `https://api.themoviedb.org/3/${type}/${id}?`,
    tmdbFIND: (id)=> `https://api.themoviedb.org/3/find/${id}?external_source=imdb_id&`,
    setDomain: () => localWatchedList.generalDomain = localWatchedList.AdblockURL.generalDomain,
    setAdblockURL: (url) => localWatchedList.AdblockURL = new Adblock.AdblockURL(url),
    async isMovie(urls, _, duration, id) { 
        const testCases = [
            { 
                ['test']: () => {
                if (/(?<!\.)\bmovie\b/i.test(this.AdblockURL.href) && !/(?<!\.)\btv\b/i.test(this.AdblockURL.href)) 
                    return 'movie'
                
                    else
                    if (!/(?<!\.)\bmovie\b/i.test(this.AdblockURL.href) && /(?<!\.)\btv\b/i.test(this.AdblockURL.href)) 
                        return 'tv'
                }
            },
            { 
                ['test']: () => {
                if (urls.some(url => /(?<!\.)\bmovie\b/i.test(url.href) && !/(?<!\.)\btv\b/i.test(url.href))) {
                    console.log(urls)
                    return 'movie'
                }
                    else
                    if (urls.some(url => !/(?<!\.)\bmovie\b/i.test(url.href) && /(?<!\.)\btv\b/i.test(url.href)))
                        return 'tv'
                }
            },
            {
                ['test']: ()=> {
                const check = [...json.navigationHistoryMap].slice(json.navigationHistoryMap.size -2, json.navigationHistoryMap.size)
                if (check.some(url => /(?<!\.)\bmovie\b/i.test(url.href) && !/(?<!\.)\btv\b/i.test(url.href)))
                    return 'movie'
                else 
                if (check.some(url => !/(?<!\.)\bmovie\b/i.test(url.href) && /(?<!\.)\btv\b/i.test(url.href)))
                    return 'tv'
                }
            },
            { 
                ['test']: async ()=> (await Promise.all(
                [
                    { 
                        type: 'tv', 
                        parse: (data)=> data?.last_episode_to_air?.runtime, 
                        check: (data)=> isNaN(Number(data?.status_code)),
                        isTypeIMDB(data) {
                            if (data.tv_results.length)
                                return 0
                            else
                            return 9999
                        },
                        isType(data) { 
                            if (this.check(data))
                                return Math.abs(this.parse(data) - (duration / 60))
                        return null
                        }
                    }, 
                    {
                        type: 'movie', 
                        parse: (data)=> data?.runtime,
                        check: (data)=> isNaN(Number(data?.status_code)),
                        isTypeIMDB(data) {
                            if (data.movie_results.length)
                                return 0
                            else
                            return 9999
                        },
                        isType(data) { 
                            if (this.check(data))
                                return Math.abs(this.parse(data) - (duration / 60))
                        return null
                        }
                    }
                ]
                .map(
                    async(obj)=> {
                        return fetch(`https://api.themoviedb.org/3/${obj.type}/${id}?api_key=ce9554366355bf89f9118c544116dd4d`)
                        .then((res)=>res.json())
                        .then((data)=> {
                            if (!id.startsWith('tt')) {
                                return ({
                                    diff: obj.isType(data),
                                    type: obj.type
                                })
                            }
                            else {
                                return ({
                                diff: obj.isTypeIMDB(data),
                                type: obj.type
                            })
                            }                                
                        })
                        .catch(()=>null)
                    }
                )))
                .filter(r => r && Number.isFinite(r.diff))
                .sort((a, b) => a.diff - b.diff)[0]?.type
            }
        ]

        for (const { test } of testCases) {
            const result = await test()
            if (result) return result
        }
    },

    seasonEpisodeMatch(url) { 
        if (this.urlUsedSet.has(url)) return null
        this.urlUsedSet.add(url)
        try{
            if (url && (url.endsWith('&resume=1') || url.endsWith('&resume=0'))) url = url.split('&resume')[0]
            if (url && url.includes('autoplay')){ 
                if (!this.generalDomain.includes('rivo')) url = url.split('autoplay')[0]
                else { 
                    url = url.split('autoplay')[1]
                    const match = url.match(/(?<![A-Za-z0-9])\d{1,2}(?![A-Za-z0-9])/g)
                    return [match[1], match[2]]
                }
            }
            if (url.includes('stellarconductornexus')) url = url.split('vs=')[0]
            if (url.includes('cinesrc')  && url.includes('&color')) url = url.split('&color')[0]
            if (url.includes('moviepal') && url.endsWith('/')) return null 
            if (this.generalDomain.includes('zxcstream') && (url.includes('vidstuck') && url.includes('back='))) url = url.split('?back=')[0]
        }
        catch(e) {
            json.errorLog.set({ time: Date.now(), err: e.message })
        }
        if (url.includes('nexa')) { 
            const match = this.AdblockURL.href.match(/\/s(\d+)-e(\d+)/i)
            if (!match) return null;
            return [match[1], match[2]]
        }
        if (url.includes('cinesrc')) {
            const match = url.match(/[?&]s=(\d+)&[^&]*e=(\d+)/i);
            if (!match) return null;
            return [match[1], match[2]]
        }
        if (url.includes('moviepal')) {
            const match = url.match(/[?&]season=(\d+)&[^&]*episode=(\d+)/i);
            if (!match) return null;
            return [match[1], match[2]]
        }
        return url.match(/(?<![A-Za-z0-9])\d{1,2}(?![A-Za-z0-9])/g)
    },
    ids(urls) {
        return ( 
            urls.filter(
                url => !this.toLong.test(url.href) &&  this.parseId.test(url.href)
            )
            .map(
                u => u.href.match(this.parseId)[0].match(this.tmdb_imdb)[0]
            )[0]
        )
    },

    async addToWatched(url, urls, origin,  duration) {
        if (!url) return
        const u = url.toLowerCase()
        if (u.includes('/live') || u.includes('bbc') || u.includes('iplayer')) return
        this.checkWeight(json.memoryWeight())
        this.setAdblockURL(url)
        this.setDomain()
        let all = [this.AdblockURL, ...urls];
        let id = this.ids(all);
        let s = 1;
        let e = 1;
        if (id === undefined) return;
        let matches = new Set();
        let isMovie = (await this.isMovie(urls, origin, duration, id)) === 'movie'
        console.log(isMovie, id)
        if (!isMovie) {
            for (const u of all) {
                if (!u.href) return;
                const idx = this.seasonEpisodeMatch(u.href);
                console.log(idx)
                if (!idx) continue
                if (idx?.length >= 2) {
                    const str = `${idx[0]}-${idx[1]}`;
                    matches.add(str);
                }
            }
        }
        if (!isMovie && (matches.size > 1 || !matches.size)) return; console.log('returns', matches)
        const match = [...matches][0];
        if (!isMovie) {
            s = Number(match.split('-')[0])
            e = Number(match.split('-')[1])
        }
        if(!isMovie && (s === 0 || e === 0)) return console.log('special')
        if (
            json.watchedTrackerSet.has(
                isMovie ? `movie-${id}` : `tv-${id}-${s}-${e}`
            )
        ) return console.log('returned')
        json.watchedTrackerSet.add(isMovie ? `movie-${id}` : `tv-${id}-${s}-${e}`)
        if (!isMovie) {
            if (this.generalDomain.includes('zxcstream')) url = `${url}/${s}/${e}`
        }
        let intermediaryId = id
        console.log('intermediaryId', intermediaryId)
        if (!isMovie && id.startsWith('tt')) {
            try {
                const res = await fetch(this.tmdbFIND(id) + this.API_KEY_1)
                const data = await res.json()
                intermediaryId = data.tv_results.map(obj => obj.id)[0]
            }
            catch(e) {
                json.errorLog.set({time: Date.now(), error: e })
            }
        }
        console.log('fetch')
        fetch(this.tmdbMETA(isMovie ? 'movie' : 'tv', intermediaryId) + this.API_KEY_1)
        .then((res)=> res.json())
        .then(async (data) => {
            if (!data) return
            let imgURL = null
            let image = null
            if (!data?.poster_path && !data?.backdrop_path) 
                image = '../controls/img.png'
            else {
                imgURL = this.TMDB_IMAGE + (data?.poster_path ? data?.poster_path : data?.backdrop_path)
                const dat = await fetch(imgURL).catch(()=>null)
                if (!dat) image = '../controls/img.png'
                   image = json.imageFile(data.id, Buffer.from(await dat.arrayBuffer()))
                if (!image) image = '../controls/img.png'
            }
              const obj = {
                type: isMovie ? 'movie' : 'tv',
                ...(!isMovie && matches.size && {
                    season: s,
                    episode: e,
                }),
                time: Date.now(),
                page: url,
                id,
                imgURL,
                image: image,
                fallback: !data?.poster_path && !data?.backdrop_path,           
                title: isMovie ? data?.title : data?.name,
            }
            console.log(obj)
            json.watchedTracker.set(isMovie ? `movie-${id}` : `tv-${id}-${s}-${e}`, obj)
            history.updatePanelWatchList(obj, 'set')
            await json.updateWatchList(obj)
        })
        .catch((e)=> json.errorLog.set(Date.now(), { time: Date.now(),  err: e}))
    },

    checkWeight(weight) {
        history.noSSE(        
            'weight',
            '',
            weight
        )
    },

    toNavigationHistory(url) {
        history.navigate(()=> {
            if (url === history.lastPast) return
            history.lastPast = url
            if (!url || (json.navigationHistory[0] === url || history.isNavStep)) return null
            if (json.navigationHistoryMap.get(history.currentNavStep) === url) return
            if (json.navigationHistory.length >= 100) 
                json.navigationHistory.pop()
                let step = 1
                json.navigationHistory.unshift(url)
                json.navigationHistoryMap.clear()
                json.navigationHistory.forEach(
                    ent => json.navigationHistoryMap.set(step++, ent)
                )
            if (json.navigationHistoryMap.size > 1) {
                history.noSSE('toggleBackPage', '', '')
            }
                
            return json.navigationHistoryMap
        })
    }
}

export default localWatchedList