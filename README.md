# Marevana

A concept website for a fictional nine-room seaside hotel. Scrolling walks the visitor from the street gate, through the courtyard and a room, to the sea terrace.

Marevana is a personal concept project. It is not a real hotel or client work, and no booking or payment is made.

**Live:** https://marevana.elsabbaghstudio.workers.dev

![Marevana](site/assets/img/share.jpg)

## Features
- Scroll-driven walk drawn on a canvas from an image sequence, with separate wide and tall versions for desktop and phone
- Interactive floor plan linked to the room list
- Date form that hands the chosen room and dates to a placeholder booking page
- Plain HTML, CSS and JavaScript: no framework and no build step

## Run it
```
python3 -m http.server 4330 --bind 127.0.0.1 -d site
```
Then open http://127.0.0.1:4330

## Structure
| Path | What it holds |
| --- | --- |
| `site/index.html`, `site/booking.html` | the two pages |
| `site/assets/js/walk.js` | the scroll walk |
| `site/assets/js/book.js`, `stay.js` | the date form and the booking page |
| `site/assets/walk/` | image sequence frames, rendered from a 3D model of the hotel (the model is not included) |

## Fonts
Reem Kufi and Readex Pro, both under the SIL Open Font License. See `site/assets/fonts/OFL.txt`.

## Author and rights
Designed and built by **Ahmed Elsabbagh**.

© 2026 Ahmed Elsabbagh. All rights reserved. The code is public for viewing only: see [LICENSE](LICENSE).
