const { gsap } = require("gsap");
const { MorphSVGPlugin } = require("gsap/dist/MorphSVGPlugin");
const { Flip } = require("gsap/dist/Flip");
const { CustomBounce } = require("gsap/dist/CustomBounce");
const { CustomEase } = require("gsap/dist/CustomEase");
const { Draggable } = require("gsap/dist/Draggable");
gsap.registerPlugin(MorphSVGPlugin, Draggable, Flip, CustomBounce, CustomEase);
const { ipcRenderer } = require("electron");

const navNote = {
    wake: gsap.ticker.wake(),
    gsap: gsap.config({
        force3D: true
    }),
    imageIn: null,
    drive_store: true,
    expand: false,
    bigFade: null,
    smallFade: null,
    step: 1,

    bignifade() {
        gsap.to(gsap.utils.toArray(".reveal"), {
            delay: 0.1,
            display: 'block',
            opacity: 1,
            duration: .7,

        })
    },
    
    minimizeAction() {
            if (this.expand) { 
            this.expand = false
            gsap.to('.shrink', {
                    scale: 0,
                    opacity: 0,
                    duration: .7,
                    onStart:()=> setTimeout(()=> this.actionIPC('control', 'morph', 'down'), 50) 
                })
                gsap.to(gsap.utils.toArray(".reveal"), {
                    display: 'none',
                    opacity: 0,
                    duration: .5,
                })
            setTimeout(()=> this.smallFade.reverse(), 80) 
        }
    },

    bignify() {
        const bignified = document.getElementById('bignified')
        const menuBar = document.createElement('div')
        const minimize = document.createElement('img')
        menuBar.className = 'reveal absolute top-0 h-[60px] left-0 w-full flex flex-row justify-between opacity-0'
        minimize.src ="../controls/minimize.png"
        minimize.id = 'minimize'
        minimize.className = "reveal w-[30px] h-[30px] mt-[20px] ml-[20px] mr-auto opacity-0 z-[999]"
        minimize.onclick = () => this.minimizeAction()
        const bottomBar = document.createElement('div')
        bottomBar.className = 'reveal absolute bottom-0 h-[60px] left-0 w-full flex flex-row justify-between opacity-0'
        const trash = document.createElement('img')
        trash.src ="../controls/trash.png"
        trash.id = 'trash'
        trash.className = "reveal w-[30px] h-[30px] mb-[20px] mr-[20px] ml-auto opacity-0 z-[999]"
        trash.onclick = () => images.toggleEditMode()
        menuBar.appendChild(minimize)
        bottomBar.appendChild(trash)
        bignified.appendChild(menuBar)
        bignified.appendChild(bottomBar)
    },

    findAction() {
        if (!this.expand) { 
            this.expand = true
            this.bignify()
            this.bignifade()
            this.actionIPC('control', 'morph', 'up')
            this.smallFade = gsap.fromTo(gsap.utils.toArray(".wrap"), { // top bottom icons
                scale: 1,
                opacity: 1,
                x:0
                }, {
                x: 0,
                opacity: 0,
                scale: 0,
                duration: 0.6,
                ease: "power2.out",
             onStart: ()=> {
                gsap.set('.shrink', {
                        scale: 0,
                        opacity: 0,
                        
                    }) 
                gsap.to('.shrink', {
                        delay: .2,
                        scale: 1,
                        opacity: 1,
                        duration: .5,
                    })
                }
            })
        }
    },

    buildHistoryWindow() {
        const wrapTop = document.createElement('div')
        const wrapBottom = document.createElement('div')
        const list = document.createElement('img')
        const find = document.createElement('img')
        const hide = document.createElement('img')
        const drive = document.createElement('img')
        const back = document.createElement('img')
        const forward = document.createElement('img')
        wrapTop.id = 'wrapTop-wrap'
        wrapBottom.id = 'wrapBottom-wrap'
        wrapTop.className = 'wrap absolute top-0 h-1/2 left-0 w-full flex flex-row justify-center gap-8'
        wrapBottom.className = 'wrap absolute bottom-0 h-1/2 left-0 w-full flex flex-row justify-center gap-8'
        list.src ="../controls/list.png"
        list.id = 'list'
        list.className = "w-[30px] h-[28px] mt-[22px] mr-[20px] opacity-1"
        list.onclick = async () => {
        const rect = list.getBoundingClientRect()
        await this.actionIPC('bridge', '', { x: rect.left, y: rect.bottom })
        }
        find.src ="../controls/find.png"
        find.id = 'find'
        find.className = "w-[30px] h-[30px] mt-[20px] ml-[20px] opacity-1 z-[999]"
        find.onclick = () => this.findAction()

        hide.src = "../controls/hide.png"
        hide.id = 'hide'
        hide.className = "w-[30px] h-[30px] mt-[20px] mx-auto opacity-1"
        drive.src = this.drive_store ? "../controls/drive_space.png" : "../controls/drive_full.png"
        setTimeout(()=> {
            drive.src = "../controls/drive.png"
        }, 6000)
        drive.id = 'drive'
        drive.className = "w-[30px] h-[24px] mt-[30px] mx-auto opacity-1"
        drive.onclick = () => {
            void this.actionIPC('memoryMenu', '', '')
        }
        hide.onclick = ()=> {
            this.actionIPC('control', 'fadeOutIn', '_panel')  
        }
        forward.src = "../controls/forward_null.png"
        forward.id = 'forward'
        forward.className = "w-[30px] h-[30px] mt-[20px] mr-[20px] opacity-1"
        forward.onclick = async() => { 
            const res = await this.actionIPC('navStep', '', 'fwd') 
            const step = Number(res.step)
            const steps = Number(res.steps)
            const isNav = Boolean(res.isNav)
            forward.src = isNav ? "../controls/forward.png" : "../controls/forward_null.png"
            back.src = (step !== steps) ? "../controls/back.png" : "../controls/back_null.png"
        },
        back.src = "../controls/back_null.png"
        back.id ='back'
        back.className = "w-[30px] h-[30px] mt-[20px] ml-[20px] opacity-1 z-[999]"
        back.onclick = async() => {
           const res = await  this.actionIPC('navStep', '', 'back')
           const step = Number(res.step)
           const steps = Number(res.steps)
           back.src = (steps !== step)  ? "../controls/back.png" : "../controls/back_null.png"
           forward.src = (step > 1)  ? "../controls/forward.png" : "../controls/forward_null.png"
        },
        wrapBottom.appendChild(back)
        wrapBottom.appendChild(drive)
        wrapBottom.appendChild(forward)
        wrapTop.appendChild(find)
        wrapTop.appendChild(hide)
        wrapTop.appendChild(list)
        const controls = document.getElementById('controls')
        controls.appendChild(wrapTop)
        controls.appendChild(wrapBottom)
    },

    notify: (target) => ({
        offline: {
            text: 'No internet connection — waiting for network ',
            icon: `📶`
        },
        online: {
            text: 'Internet restored — connecting to network ',
            icon: `🌍`
        },
        setupRequired: {
            text: 'Running first time setup - saving files ',
            icon: `💾`
        },
        gettingReady: {
            text: 'Starting app get ready for Suzie Shows ',
            icon: `📺`
        }
    }[target] ?? { text: null, icon: null }),

    slideIn(next) {
        gsap.fromTo(next, {
            y: 60,
            opacity: 0
            }, {
            y: 0,
            opacity: 1,
            duration: 0.6,
        })
    },

    fadeOutSlideIn(el, next) {
        if (!el) return this.slideIn(next)
        gsap.fromTo(el, {
        y: 0,
        opacity: 1
        }, {
        y: -60,
        opacity: 0,
        duration: 0.6,
          onStart: () => {
            el.remove()
            this.slideIn(next)
          }
        })
    },

    slideOutOnMorph() {
        let el = document.getElementById('notified') ?? null
        if (!el) el =  document.getElementById('notified2') ?? null
        const image = document.getElementById('heart')
        const loveHeart = () => {
            gsap
            .timeline()
            .to(image, {
                opacity: 0.2,
                duration: .7,
            })
            .to(image, {
                opacity: 0,
                duration: 0.5
            })
        }
        if (!el) return loveHeart()
        gsap
        .to(el, {
            y:-100,
            opacity: 0,
            duration: 0.6,
            onComplete: (()=> {
                this.buildHistoryWindow()
                el.remove()
            }),
            onStart: (()=> {
                loveHeart()
            })
        })
    },

    _info(target, data) {
        const { text, icon } = this[target](data)
        if (!text && !icon) return this.slideOutOnMorph()
        let notified = document.getElementById('notified') ?? null
        if (!notified) notified =  document.getElementById('notified2') ?? null
        const wrap = document.createElement('div')
        wrap.id = notified ? 'notified' : 'notified2'
        wrap.className = 'opacity-0 text-[14px] top-0'
        const span = document.createElement('span')
        const icn = document.createElement('span')
        span.textContent = text
        wrap.appendChild(span)
        icn.innerHTML = icon
        wrap.appendChild(icn)
        
        document.getElementById('info').appendChild(wrap)
        this.fadeOutSlideIn(notified, wrap)
    },

    toggleBackPage(n,a) {
        const back = document.getElementById('back')
        if (!back) return
        back.src = "../controls/back.png" 
        const forward = document.getElementById('forward')
        if (!forward) return
        forward.src = "../controls/forward_null.png"
    },

    watchListData(action, payload) {
        if (action === 'full') {
            images.watchListDataMap = payload
            images.buildImages()
        }
        else 
        if (action === 'set') {
            if (images.watchListDataMap.has(payload.id))
                return images.updatePage(payload)
            else {
                images.watchListDataMap.set(payload.id, payload)
                images.addEntry(payload)
            }
        }
        console.log(images.watchListDataMap)
    },

    keyBinding(target, data) {
        this.bigFade.reverse()
    },

    weight(_, weight) {
        let drive = document.getElementById('drive')
        if (!drive) return this.drive_store = weight < 20
        if (weight > 20) drive.src = "../controls/drive_full.png"
        else drive.src = "../controls/drive.png"
    },

    _store(target, data) {
        store.set(target, data)
    },
    
    actionIPC: async (target, action, payload) => {
      return await ipcRenderer.invoke('actionIPC', target, action, payload)
     
    },

    noSSE: ipcRenderer.on("no-SSE", (_, { type, target, data }) => {
        navNote[type](target, data)
    })
}
