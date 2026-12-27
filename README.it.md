<p align="center"><img src="docs/images/banner.jpg" alt="Web Crawler Spider: un ragno al neon che cammina su qualsiasi pagina web"></p>

<p align="center">
  <img src="https://img.shields.io/badge/tipo-bookmarklet-7c3aed" alt="Tipo: bookmarklet">
  <img src="https://img.shields.io/badge/provato%20su-Chrome-2b2d31" alt="Provato su Chrome">
  <img src="https://img.shields.io/badge/da%20installare-niente-2b2d31" alt="Niente da installare">
  <img src="https://img.shields.io/badge/licenza-GPL--3.0-2b2d31" alt="Licenza GPL-3.0">
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Italiano</b><br>
  <a href="#cosa-fa">Cosa fa</a> ·
  <a href="#come-si-avvia">Come si avvia</a> ·
  <a href="#comandi">Comandi</a> ·
  <a href="#domande-e-risposte">Domande</a> ·
  <a href="#per-chi-sviluppa">Sviluppo</a>
</p>

<p align="center">
  <a href="https://dsc.gg/chillinroom"><img src="https://img.shields.io/badge/Discord-Chillin%27%20Room-5865F2" alt="Discord: Chillin' Room"></a>
  <a href="https://ko-fi.com/francy02"><img src="https://img.shields.io/badge/Sostienimi%20su%20Ko--fi-72a4f2" alt="Sostienimi su Ko-fi"></a>
</p>

**Web Crawler Spider è un ragno al neon che cammina su qualsiasi pagina web.** Afferra link
e parole con le zampe, ci tesse sopra una ragnatela e ogni tanto ne strappa via una. Si
avvia da un preferito: niente da installare, niente rete, niente account.

**[Prendi il ragno](https://francy02.github.io/WebCrawlerSpider/)**

## Immagini

| Cammina sulle parole | Tesse la sua ragnatela |
|:---:|:---:|
| ![Il ragno su una riga di testo](docs/images/spider-close-up.png) | ![La ragnatela che il ragno si lascia dietro](docs/images/spider-web.png) |

## Cosa fa

- **Cala dall'alto su un filo** e cammina con calma sulla pagina, fermandosi un attimo su
  ciò che raggiunge. La pagina scorre piano per seguirlo.
- **Otto zampe che si aggrappano davvero.** Atterrano su elementi veri: link, parole,
  titoli, numeri. Nessuna zampa viene trascinata.
- **Quello che afferra si deforma**, ruota e si illumina, dentro una cornice al neon.
- **Ogni tanto strappa una parola**, che vola via mentre al suo posto resta un blocco
  colorato.
- **Tesse una ragnatela** tra gli elementi che tiene, in ciano, viola e rosa.
- **Il caos cresce piano**, per circa un minuto e mezzo. Puoi spingerlo oltre o calmarlo.
- **Se scorri, ti segue.** Torna di corsa da te, o cala su un filo dal bordo che stai
  guardando.
- **Lascia la pagina com'era.** Quando lo richiami, ogni elemento torna esattamente al suo
  posto.

## Come si avvia

1. Apri la [pagina di installazione](https://francy02.github.io/WebCrawlerSpider/).
2. Trascina il pulsante **🕷 Spider** nella barra dei preferiti.
3. Apri una pagina qualsiasi, meglio se scura, come Wikipedia, e clicca il preferito.

Su Chrome per Android usa *Copia il codice* e incollalo come indirizzo di un preferito, poi
scrivi "Spider" nella barra degli indirizzi.

## Comandi

| Tasto | Cosa fa |
|---|---|
| **Mouse** | Il ragno lo segue |
| **P** | Pausa |
| **F** | Camera automatica |
| **+** e **−** | Più o meno caos |
| **Esc**, la × o di nuovo il preferito | Richiama il ragno |

Puoi continuare a usare la pagina: il ragno non blocca i clic.

## Domande e risposte

<details>
<summary><b>Perché su certi siti non parte?</b></summary>

I siti con regole di sicurezza severe (GitHub, molte banche) bloccano tutti i bookmarklet.
</details>

<details>
<summary><b>Perché sparisce quando apro un'altra pagina?</b></summary>

Il browser cancella tutto quando carica una pagina nuova: clicca di nuovo il preferito. Sui
siti che non si ricaricano mai davvero, come YouTube o Gmail, resta.
</details>

<details>
<summary><b>Legge o manda qualcosa?</b></summary>

No. Disegna soltanto sulla pagina che stai guardando, e non usa la rete.
</details>

<details>
<summary><b>Lampeggia?</b></summary>

Non ci sono lampeggi rapidi: i disturbi sono lenti, circa uno al secondo. Non segue
l'impostazione "riduci movimento", perché lo avvii tu: **Esc** lo ferma.
</details>

<details>
<summary><b>Funziona su Firefox?</b></summary>

Non l'ha ancora provato nessuno: raccontaci com'è andata in una [segnalazione](../../issues).
</details>

## Per chi sviluppa

Il sorgente leggibile è [bookmarklet/spider.js](bookmarklet/spider.js), e
[bookmarklet/page.tpl.html](bookmarklet/page.tpl.html) è il modello della pagina di
installazione.

<details>
<summary><b>Compilarlo</b></summary>

```bash
npm install
npm run build   # crea bookmarklet/bookmarklet.txt e bookmarklet/index.html
```
</details>

<details>
<summary><b>Eseguire il test</b></summary>

```bash
npm test
```

Avvia il bookmarklet vero in Chrome, su una pagina scura e su una chiara. Controlla che gli
elementi si deformino, che nessuna zampa sia mai del tutto tesa, che la camera scorra, che
non ci siano errori e che la pagina sia identica, byte per byte, quando il ragno se ne va.

Con `WIKI=1` prova anche Wikipedia. Imposta `CHROME_PATH` se Chrome non è nel solito posto.
Le schermate finiscono in `tests/out/`.
</details>

## Comunità e sostegno

- **[Chillin' Room](https://dsc.gg/chillinroom)** è il mio server Discord: passa a salutare.
- Il ragno è gratis. Se ti piace, puoi [sostenermi su Ko-fi](https://ko-fi.com/francy02): non sblocca niente, ma
  aiuta.

## Riconoscimenti

L'idea di strappare i link viene da
[fredfokan/web-crawler](https://github.com/fredfokan/web-crawler), quella del ragno che
cammina sulle parole da [cyohei9907/web-crawlers](https://github.com/cyohei9907/web-crawlers).
Il codice qui è scritto da zero.

### Licenza

Copyright (C) 2026 Francy02. Web Crawler Spider è software libero con la
[GNU General Public License, versione 3](LICENSE): puoi usarlo, modificarlo e condividerlo.
Se condividi una tua versione, condividi anche il suo codice sorgente, con la stessa licenza.
