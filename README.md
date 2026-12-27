<p align="center"><img src="docs/images/banner.jpg" alt="Web Crawler Spider: a neon spider that walks on any web page"></p>

<p align="center">
  <img src="https://img.shields.io/badge/type-bookmarklet-7c3aed" alt="Type: bookmarklet">
  <img src="https://img.shields.io/badge/tested%20on-Chrome-2b2d31" alt="Tested on Chrome">
  <img src="https://img.shields.io/badge/install-nothing-2b2d31" alt="Nothing to install">
  <img src="https://img.shields.io/badge/license-GPL--3.0-2b2d31" alt="GPL-3.0 license">
</p>

<p align="center">
  <b>English</b> · <a href="README.it.md">Italiano</a><br>
  <a href="#what-it-does">What it does</a> ·
  <a href="#start-it">Start it</a> ·
  <a href="#controls">Controls</a> ·
  <a href="#questions-and-answers">Questions</a> ·
  <a href="#for-developers">Developers</a>
</p>

<p align="center">
  <a href="https://dsc.gg/chillinroom"><img src="https://img.shields.io/badge/Discord-Chillin%27%20Room-5865F2" alt="Discord: Chillin' Room"></a>
  <a href="https://ko-fi.com/francy02"><img src="https://img.shields.io/badge/Support%20me%20on%20Ko--fi-72a4f2" alt="Support me on Ko-fi"></a>
</p>

**Web Crawler Spider is a neon spider that walks on any web page.** It grabs links
and words with its legs, weaves a web between them and sometimes tears one away. It
starts from a bookmark: nothing to install, no network, no account.

**[Get the spider](https://francy02.github.io/WebCrawlerSpider/)**

## Screenshots

| It walks on the words | It weaves its web |
|:---:|:---:|
| ![The spider on a line of text](docs/images/spider-close-up.png) | ![The web that the spider leaves behind](docs/images/spider-web.png) |

## What it does

- **It comes down on a thread** and walks calmly on the page, stopping for a moment on
  what it reaches. The page scrolls slowly to follow it.
- **Eight legs that really hold on.** They land on real elements: links, words, titles,
  numbers. No leg is ever dragged.
- **What it grabs bends**, turns and glows, inside a neon frame.
- **Now and then it tears a word away**, which flies off while a colored block stays in
  its place.
- **It weaves a web** between the elements it holds, in cyan, violet and pink.
- **The chaos grows slowly**, for about a minute and a half. You can push it further or
  calm it down.
- **If you scroll, it follows you.** It runs back to you, or comes down on a thread from
  the edge you are looking at.
- **It leaves the page as it was.** Call it back, and every element returns exactly to
  its place.

## Start it

1. Open the [install page](https://francy02.github.io/WebCrawlerSpider/).
2. Drag the **🕷 Spider** button to the bookmarks bar.
3. Open any page, better if dark, such as Wikipedia, and click the bookmark.

On Chrome for Android, press *Copy the code* and paste it as the address of a
bookmark, then type "Spider" in the address bar.

## Controls

| Key | What it does |
|---|---|
| **Mouse** | The spider follows it |
| **P** | Pause |
| **F** | Automatic camera |
| **+** and **−** | More or less chaos |
| **Esc**, the ×, or the bookmark again | Calls the spider back |

You can go on using the page: the spider does not take the clicks.

## Questions and answers

<details>
<summary><b>Why does it not start on some sites?</b></summary>

Sites with strict security rules (GitHub, many banks) block every bookmarklet.
</details>

<details>
<summary><b>Why does it disappear when I open another page?</b></summary>

The browser clears everything when a new page loads: click the bookmark again. On sites
that never really reload, such as YouTube or Gmail, it stays.
</details>

<details>
<summary><b>Does it read or send anything?</b></summary>

No. It only draws on the page you are looking at, and it makes no network requests.
</details>

<details>
<summary><b>Does it flash?</b></summary>

There are no fast flashes: the glitches are slow, about one per second. It does not follow
the "reduced motion" setting, because you start it yourself: **Esc** stops it.
</details>

<details>
<summary><b>Does it work on Firefox?</b></summary>

Nobody has tried it yet: tell us how it goes in an [issue](../../issues).
</details>

## For developers

The readable source is [bookmarklet/spider.js](bookmarklet/spider.js), and
[bookmarklet/page.tpl.html](bookmarklet/page.tpl.html) is the model of the install page.

<details>
<summary><b>Build it</b></summary>

```bash
npm install
npm run build   # makes bookmarklet/bookmarklet.txt and bookmarklet/index.html
```
</details>

<details>
<summary><b>Run the test</b></summary>

```bash
npm test
```

It starts the real bookmarklet in Chrome, on a dark page and on a light one. It checks that
elements bend, that no leg is ever fully stretched, that the camera scrolls, that there are
no errors, and that the page is identical, byte for byte, once the spider is gone.

`WIKI=1` also tries Wikipedia. Set `CHROME_PATH` if Chrome is not in the usual place. The
screenshots go to `tests/out/`.
</details>

## Community and support

- **[Chillin' Room](https://dsc.gg/chillinroom)** is my Discord server: come and say hello.
- The spider is free. If you like it, you can [support me on Ko-fi](https://ko-fi.com/francy02): it unlocks nothing,
  but it helps.

## Credits

The idea of tearing links away comes from
[fredfokan/web-crawler](https://github.com/fredfokan/web-crawler), the spider that walks on
words from [cyohei9907/web-crawlers](https://github.com/cyohei9907/web-crawlers). The code
here was written from scratch.

### License

Copyright (C) 2026 Francy02. Web Crawler Spider is free software under the
[GNU General Public License, version 3](LICENSE): you can use it, change it and share it.
If you share a version of yours, share its source code too, under the same license.
