# Footprint

Footprint turns a TikTok data export into a private, animated yearly recap. Choose a
`.json` file or a `.zip` containing JSON from TikTok's **Download your data**
feature. Select JSON when requesting the export; TXT exports are not supported.
Files are read and analyzed in your browser and are not uploaded to a server.

The recap uses the current calendar year and reports watch-history entries,
watch time, likes, favorites, searches, your busiest scroll day, late-night
watching share, peak month, comments, total direct messages, and the busiest
direct-message conversation when those sections are available. Watch time is shown only when the export includes a duration in
seconds for every video in that year's history; otherwise it is marked unavailable.
TikTok may omit some data from its exports.

## Development

Run `npm install`, then `npm run dev`. Run `npm run build` for a production
build. Vercel can deploy the project using its default Vite settings.