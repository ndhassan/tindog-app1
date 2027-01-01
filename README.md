# TinDog

Meet new and interesting dogs nearby. A landing page (`index.html`) and a working app preview (`app.html`), in plain HTML, CSS and JavaScript with no build step.

Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

Run the tests:

```bash
node --test tests/*.test.js
```

| File | What it holds |
| --- | --- |
| `js/store.js` | Product rules: match score, plan limits, chats, playdates, saving. No DOM. |
| `js/dogs.js` | Sample dogs and the SVG illustrator |
| `js/app.js` | App screens |
| `js/landing.js` | Landing page interactions |

## What the preview does not do

Data is saved in the browser's `localStorage`. There are no accounts, no server, no payments and no real dogs: sample dogs reply automatically, plan limits run on the client, and priority listing has no effect yet.
