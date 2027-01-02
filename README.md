# cobrowser.dev

The homepage of [Cobrowser](https://github.com/cobrowser-ai/cobrowser): plain
HTML, CSS and JavaScript in `docs/`, without a build step. It loads nothing from
other sites.

To look at it: `cd docs && python3 -m http.server 8000`.

## The demo

A recording of Cobrowser's released image, with a made-up pizzeria
(`demo/pizzeria/`), an agent that follows a script (`demo/agent.mjs`) and a user
that does too. To make it again, for a newer version say:

```bash
demo/up.sh            # Cobrowser and the pizzeria, in containers of their own
node demo/record.mjs light  # about 45 seconds; then all of it again with dark
demo/encode.sh        # docs/demo-light.mp4, its still, and demo.js
demo/up.sh down
node demo/check.mjs /tmp   # tries the page, and leaves pictures of it
```

It takes Docker, ffmpeg, Google Chrome, and
[patchright](https://www.npmjs.com/package/patchright): `PATCHRIGHT` is the
folder it is installed in.

## The picture for shared links

`docs/card.png` is made of `demo/card.html`: `node demo/card.mjs`. When it
changes, raise `?v=` at `og:image` in `docs/index.html`.

## License

[GPL-3.0](LICENSE). The fonts in `docs/fonts/` are under the SIL Open Font
License.
