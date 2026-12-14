# HARDPOINT design notes

## Idea
The whole page is one helmet camera's footage of an adventure day. Nothing is a "site section" first: the hero is the moment the helmet goes on, each chapter is a numbered clip, the gallery is the memory card, the form is a punch card for the day.

## Lane (kept apart from every other Compass page)
- Fonts: Bungee (display) and Hind (body). Not used on any other page in the registry.
- Colour: dark slate #1C2326 ground, rescue red #E10600 accent, white text, warm card stock #F1EEE6 for the form.
- Story: first person, continuous camera along one line. Clip 01 Launch (zipline), 02 Abseil (beside a falls), 03 Rapid, 04 Canopy (rope bridge), 05 Fire.
- Nav: an altitude tape on the right edge, like a HUD. The tape slides so the current section sits at the red caret, which shows the sample altitude.
- Scroll: scroll position maps piecewise onto the camera's position along the line, with a knot at each clip so its photo frame fills the view while its text card is up. The camera flies through each photo.
- Form: a punch card. Activities, riders 1 to 12, one of the next 14 days and a start time are punched as holes (the chad falls out); the card prints as a ticket with Send on WhatsApp and Send by email.

## 3D
- three.js scene in src/scene.js, data in src/world.js: procedural valley terrain, shader river and waterfall, instanced trees, steel launch tower, zip cable with red beads, red abseil rope, rope bridge with planks, campfire with flickering light and embers.
- Camera: damped follow of the scroll target, helmet shake that grows with speed, bank on turns, look-around with the pointer.
- Daylight fades to dusk by the fire.
- Five photo frames with red crop brackets stand on the line and fade once passed.

## Fallbacks
- No WebGL, reduced motion, Save-Data or a 2-core device: the 3D does not load. Each clip shows its photo full bleed with the text card over it, and the hero shows the platform photo.
- No JavaScript: everything reads in order, the form keeps a date field, and the contacts read "to be added".

## Honesty
- HUD numbers are labelled sample readouts. Activities, times and group sizes are labelled sample options. The brand is stated as fictional in the hero and footer. The photos are stated as stock in the gallery and credits.
