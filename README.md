# HARDPOINT, a Compass Digital concept

A showcase landing page for a fictional hill-country adventure-day brand. The page is the footage from one rider's helmet camera: scroll, and a three.js camera rides one line through a valley (zipline, abseil beside a waterfall, river rapid, canopy rope bridge, campfire), with HUD readouts, a right-edge altitude-tape nav and a punch-card request form that sends to WhatsApp or email.

Live: https://compass-adventure.vercel.app/

## Run it

Static files, no build step to view. Serve the folder with any static server, for example:

```bash
npx serve .
```

## Rebuild the 3D bundle

The scene lives in `src/scene.js` and `src/world.js`. After changing them:

```bash
npm ci
npm run bundle
```

That writes `assets/js/scene.bundle.js`, which is committed so the site needs no build on Vercel.

## Tests

```bash
npm ci
npm test
```

## Contacts

All contact details are in the `CONFIG` object at the top of `script.js`.

See DESIGN.md, PROJECT-HANDOVER.md and CREDITS.md.
