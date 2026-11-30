# Suzie

A personal Electron-based streaming browser, originally built for my wife "Suzie" ❤️.

Suzie brings together 16 streaming websites in one application, with a built-in watchlist for keeping track of favourite sites and content.

It is a small, practical weekend project rather than a fully developed commercial application.

## Features

- Built-in ad blocking powered by an [experimental fork](https://github.com/gingergeek256/Adblock-Electron) of [Adblock-Electron](https://github.com/gingergeek8192/Adblock-Electron).
- Access to 14 external streaming websites.
- Expanding navigation / watchlist panel — press **Shift+M** to show or hide.
- Stores watchlist and application metadata locally.

## macOS Release

A prebuilt macOS application is available from the [GitHub Releases](../../releases) page.

## Known Issues

- On first run only, watch-list / navigation (the native glass window) is slow to animate. Subsequent animations are fine.
- I have not notarized (signed) this application. If you use the release you need to remove the macOS quarantine flag:

  ```bash
  
  xattr -dr com.apple.quarantine /Applications/Suzie.app

  ```

## Getting Started

To run from source:

```bash
pnpm install
pnpm start
```

## Requirements

- [Node.js](https://nodejs.org)
- [pnpm](https://pnpm.io)

## Important Notice

Suzie was built as a personal weekend project for a specific use case. It is provided as-is, without warranty, guarantees of continued development, or user support.

The application does not host, store, or distribute streaming content. It loads external websites as guest pages and maintains application metadata and watchlist information locally.

External websites, their availability, content, policies and behaviour are entirely outside the control of this application.

## License

MIT