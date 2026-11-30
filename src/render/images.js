const images = {
    watchListDataMap: new Map(),
    shrinkWrapMap: new Map(),
    twoImages: [],
    rowCount: 0,
    editMode: false,
    wobbleTimeline: null,
    isRemoved: false,

    async watchDelete(el, id) {
        this.watchListDataMap.delete(id)
            gsap.fromTo(
            el, {
                scale: 1,
                opacity: 1,
            }, {
                delay: .2,
                scale: 0,
                opacity: 0,
                duration: .5,
                onComplete: () => {
                    el.remove()
                    navNote.actionIPC('control', 'delete', id)
                }
            })
    },

    async watchedLoad(img, page) {
        const indicator = document.createElement('span')
        indicator.className = 'loading-indicator'
        const parent = img.parentElement
        parent.classList.add('relative')
        parent.appendChild(indicator)
        img.style.pointerEvents = 'none'
        try {
            await navNote.actionIPC('control', 'watchedLoad', page)
        } finally {
            setTimeout(()=> {
            indicator.remove()
            img.style.pointerEvents = ''
            }, 1000)

        }
    },

    wobbleCards() {
        const cards = gsap.utils.toArray('.watch-card')
        if (!cards.length) return
        this.wobbleTween?.kill()
        this.wobbleTween = gsap.timeline()
        cards.forEach((card, i) => {
            this.wobbleTween.add(
                gsap.to(card, {
                    rotation: 1.5,
                    duration: 0.18,
                    ease: 'sine.inOut',
                    yoyo: true,
                    repeat: -1
                }),
                i * 0.1
            )
        })
    },

    stopWobble() {
        this.wobbleTween?.kill()
        this.wobbleTween = null
        gsap.to('.watch-card', {
            rotation: 0,
            duration: 0.2,
            ease: 'power2.out',
            overwrite: true
        })
    },

    toggleEditMode() {
        this.editMode = !this.editMode
        if (this.editMode) {
            this.wobbleCards()
        } else {
            this.stopWobble()
            if (!this.isRemoved) return
            this.removeAllAndReshuffle()
            this.buildImages()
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
            this.isRemoved = false
        }
    },

    spinUp(increment = true, addEntry = false) {
        const cardWrap = document.getElementById('card-wrap')
        let relativeA = null
        let imgA = null
        let a = null
        let relativeB = null
        let imgB = null
        let b = null
        let shrink = null
        let spanA = null
        let spanB = null

        if (increment) {
            this.rowCount++
            shrink = document.createElement('div')
            shrink.id = `row-${this.rowCount}`
            shrink.className = `shrink flex flex-row justify-start w-[386px] mx-auto gap-4 ${addEntry ?  'opacity-1' : 'opacity-0'} image`
        } 
        else shrink = document.getElementById(`row-${this.rowCount}`)
        

        if (this.twoImages.length && !this.shrinkWrapMap.has(`row-${this.rowCount}`)) {
            a = this.twoImages.shift()
            relativeA = document.createElement('div')
            relativeA.className = a.fallback || a.type === 'tv'
                ? 'relative shrink w-[185px] h-[278px] rounded-[16px] overflow-hidden'
                : 'shrink w-[185px] h-[278px] rounded-[16px] overflow-hidden'
            imgA = document.createElement('img')
            imgA.className = addEntry ? 'addEntry w-full h-full object-cover' : 'shrink w-full h-full object-cover'
            imgA.src = a.image
            imgA.id = a.id
            imgA.dataset.page = a.page
            imgA.onclick = () => {
                if (this.editMode) {
                    this.isRemoved = true
                    this.watchDelete(relativeA, imgA.id)
                }
                else this.watchedLoad(imgA, imgA.dataset.page)
            }
            relativeA.classList.add('watch-card')
            if (a.fallback) {
                spanA = document.createElement('span')
                spanA.className = 'absolute top-[120px] left-0 right-0 text-center z-[999] font-bold .colour-multi text-[16px] font-bold  drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                spanA.textContent = a.title
                relativeA.appendChild(spanA)
            }
            if (a.type === 'tv') {
                const tvBar = document.createElement('div')
                tvBar.className = 'absolute bottom-0 left-0 right-0 z-[999] bg-white/60 backdrop-blur-sm py-1 text-center'
                const tvSpan = document.createElement('span')
                tvSpan.className = 'font-bold colour-multi text-[20px]  drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                tvSpan.textContent = `S${a.season} · E${a.episode}`
                tvBar.appendChild(tvSpan)
                relativeA.appendChild(tvBar)
            }
            relativeA.appendChild(imgA)
            
            addEntry ? relativeA.prepend(imgA)  : relativeA.appendChild(imgA)
            addEntry ? shrink.prepend(relativeA)  : shrink.appendChild(relativeA)
            this.shrinkWrapMap.set(`row-${this.rowCount}`, 1)
        }

        if (this.twoImages.length) {
            b = this.twoImages.shift()
            relativeB = document.createElement('div')
          
            relativeB.className = b.fallback || b.type === 'tv'
                ? 'relative shrink w-[185px] h-[278px] rounded-[16px] overflow-hidden'
                : 'shrink w-[185px] h-[278px] rounded-[16px] overflow-hidden'
            imgB = document.createElement('img')
            imgB.className = addEntry ? 'addEntry w-full h-full object-cover' : 'shrink w-full h-full object-cover'
            imgB.src = b.image
            imgB.id = b.id
            imgB.dataset.page = b.page
            relativeB.classList.add('watch-card')
            imgB.onclick = () => {
                if (this.editMode) { 
                    this.isRemoved = true
                    this.watchDelete(relativeB, imgB.id)
                }
                else this.watchedLoad(imgB, imgB.dataset.page)
            }
            if (b.fallback) {
                spanB = document.createElement('span')
                spanB.className = 'absolute top-[120px] left-0 right-0 text-center z-[999] font-bold .colour-multi text-[16px] font-bold  drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                spanB.textContent = b.title
                relativeB.appendChild(spanB)
            }
            if (b.type === 'tv') {
                const tvBar = document.createElement('div')
                tvBar.className = 'absolute bottom-0 left-0 right-0 z-[999] bg-white/60 backdrop-blur-sm py-1 text-center'
                const tvSpan = document.createElement('span')
                tvSpan.className = 'font-bold colour-multi text-[20px]  drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]'
                tvSpan.textContent = `S${b.season} · E${b.episode}`
                tvBar.appendChild(tvSpan)
                relativeB.appendChild(tvBar)
            }
            relativeB.appendChild(imgB)
            addEntry ? relativeB.prepend(imgB)  : relativeB.appendChild(imgB)
            addEntry ? shrink.prepend(relativeB)  : shrink.appendChild(relativeB)
            this.shrinkWrapMap.set(`row-${this.rowCount}`, 2)
        }

        addEntry ? cardWrap.prepend(shrink)  : cardWrap.appendChild(shrink)

        if (addEntry) {
            gsap.fromTo(
            '.addEntry', {
                scale: 0,
                opacity: 0,
            }, {
                delay: .2,
                scale: 1,
                opacity: 1,
                duration: .5,
                onComplete: () => {
                    document.querySelectorAll('.addEntry').forEach(img => img.classList.remove('addEntry'))
                }
            })
        }
    },

    removeAllAndReshuffle() {
        const cardWrap = document.getElementById('card-wrap')
        while (cardWrap.firstChild) {
            cardWrap.removeChild(cardWrap.lastChild)
        }
    },

    updatePage(entry) {
        const img = document.getElementById(entry.id)
        if (!img) return
        img.dataset.page = entry.page
        if (entry.type === 'tv') {
            const tvSpan = img.parentElement.querySelector('span:last-of-type')
            if (tvSpan) tvSpan.textContent = `S${entry.season} · E${entry.episode}`
        }
    },

    addEntry(entry) {
        const count = this.shrinkWrapMap.get(`row-${this.rowCount}`)
        this.twoImages.push(entry)
        if (count === 2 || count === undefined)
            this.spinUp(true, true)
        else 
        if (count === 1) this.spinUp(false, true)
    },

    buildImages() {
        const ordered = [...this.watchListDataMap.values()]
        .flat()
        .sort((a, b) => b.time - a.time)
        this.twoImages = [...ordered]
        while (this.twoImages.length) {
            this.spinUp(true, false)
        }
    }
}
