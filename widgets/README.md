# Widgets

Every widget is one folder here:

```
widgets/coffee/
├── widget.js     What it does, what it shows and its settings
└── widget.css    How it looks
```

To change a widget, edit its folder, press **↻ reload** on the extensions page and open a new tab.
The older widgets (To-do, Notes, Weather, GitHub and so on) have only `widget.js`: their look is in `styles.css` and `todo.css`.
If a widget has a mistake in its code, the extensions page (**Errors**) says where.

| File | What it's for |
| --- | --- |
| `index.js` | The widgets that always come with BetterTab |
| `list.json` | The widgets people download |
| `shared.css` | The layout most newer widgets share. The code for it is in `js/widget-kit.js` |
| `previews/` | A picture of each downloadable widget, for the Add screen |

What a `widget.js` can say (sizes, themes, settings) is at the top of `js/widgets.js`.

## Add a widget that comes with BetterTab

1. Copy a folder that's close to what you want, such as `copy/`, and give it a new name. The name is the widget's id for good: it's saved on people's pages, so don't rename it later.
2. Add it to `index.js`, and add its `widget.css` to `newtab.html`.
3. Put it in a group, with sample content, in `js/widget-previews.js`.

## Add a widget people download

1. Make its folder, as above. At the end of `widget.js`, add `export const sample` for its preview (see `coffee/widget.js`).
2. Add it to `list.json`: name, description, group, sizes, `"version": 1`, every file in its folder, and `needs`, the oldest BetterTab version it works on.
3. Put a picture of it, 750 × 510 with a clear background, in `previews/`, named `<id>.webp`.
4. Add its folder to `.gitattributes`, so the release zip leaves it out.

`node --test tests/widgets.test.mjs` tells you if a step was missed.

## Change a downloadable widget

Edit it, then raise its `version` in `list.json` by one. People who have it see **Update** on it in the Add screen. Update now gets it for them too.

If the change needs something new in BetterTab itself, set `needs` to that BetterTab version.

## How downloads reach people

Download reads the files from the `main` branch on GitHub, so a widget can be downloaded once it's in `main`. It doesn't need a new release.
It saves them into this folder on the person's computer, with a `downloaded.json` beside them.

In your own copy of the code the files are already here, so Download only switches the widget on, and Delete only switches it off. Your files are never changed or deleted.
