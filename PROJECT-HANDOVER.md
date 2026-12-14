# Handover

- Repo: Compass-Digital-SL/compass-adventure, branch main (pushed straight to main, no PR).
- Hosting: Vercel team NUVIRA, project compass-adventure, production branch main, live at https://compass-adventure.vercel.app/
- No build on Vercel. The 3D bundle is committed; rebuild with `npm run bundle` after editing src/.
- Contacts: CONFIG at the top of script.js (Compass Digital's own details).
- Photos are hotlinked from images.unsplash.com. og:image uses an absolute Unsplash URL (1200 x 630 crop of the hero photo).
- To turn this into a real client's site: replace the brand, photos, HUD sample numbers, activities and start times, and the contacts in CONFIG.

## Check on a real device
The 3D only runs with WebGL. Check on a phone and a laptop:
1. The ride moves smoothly from the platform down the zip line, down the rock, along the river, over the bridge and to the fire.
2. Each clip's photo fills the frame while its text card shows, then the camera passes through it.
3. The altitude tape on the right follows the scroll and its links jump to the right place.
4. The punch card prints and both Send buttons open with the card's text filled in.
