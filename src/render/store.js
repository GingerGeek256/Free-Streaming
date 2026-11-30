

const store = {
    recentWatchHistory: new Map(),
    quickStep: new Map(),

    set: (key, data) => localStorage.setItem(key, JSON.stringify(data)),

    get(key) {
      return JSON.parse(localStorage.getItem(key)) ?? null
    },

    forget: (key) => localStorage.removeItem(key)
}
