# Streamly IPTV

A clean, responsive live-TV discovery interface built with React, Vite and HLS.js.

## Features
- Loads the public IPTV Org M3U playlist: https://iptv-org.github.io/iptv/index.m3u
- Parses channel names, logos, groups, country and stream URLs
- Search and country/category filtering
- Favorites saved in local storage
- HLS playback with native Safari HLS fallback
- Responsive dark interface inspired by premium streaming services

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Notes
- This project is a player and playlist browser; it does not host or redistribute streams.
- Stream availability, rights, geo-restrictions and playback support are controlled by each stream provider. Use streams you are authorized to access.
- The public playlist may be large. The interface initially renders up to 120 matching channels; search to narrow results.
- Some IPTV sources may block browser playback (CORS), use unsupported formats, or be offline.
