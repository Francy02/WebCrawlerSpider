# Web Crawler Spider

Un ragno procedurale al neon che cammina sul DOM di qualsiasi pagina. Si avvia da un preferito (bookmarklet): niente da installare, niente rete, niente account.

## Come si usa

Apri **https://francy02.github.io/web-crawler-spider/** (oppure [bookmarklet/index.html](bookmarklet/index.html) in locale) e trascina il pulsante *🕷 Spider* nella barra dei preferiti (oppure *Copia il codice* e incollalo nell'URL di un preferito; su Chrome Android scrivi «Spider» nella barra degli indirizzi). Poi clicca il preferito su una pagina qualsiasi. Meglio se scura, tipo Wikipedia.

Comandi: muovi il mouse e il ragno ti segue · **P** pausa · **F** camera automatica · **+ / −** caos · **Esc** (o la ×, o ricliccare il preferito) per richiamarlo. Non disturba la navigazione: l'overlay ignora il mouse.

## Cosa fa

- **Entra calando dall'alto su un filo** e cammina con calma sulla pagina, fermandosi un attimo su ciò che raggiunge. La pagina scorre piano per seguirlo.
- **Se scorri tu** (rotellina, barra, tastiera, trova nella pagina…) la camera non ti riporta indietro: è il ragno a seguirti. Se sei vicino accelera fino a rientrare nello schermo; se sei andato lontano cala su un filo dal bordo che stai guardando.
- **Ha otto zampe con cinematica inversa a due segmenti** e un'andatura a gruppi alternati. Le zampe più lontane dal riposo si muovono per prime, e una zampa troppo tesa fa sempre il passo, così nessuna viene trascinata.
- **Le zampe atterrano su elementi veri**: link, parole, `code`, `cite`, grassetti, titoli, numeri e ISBN.
- **Gli elementi afferrati si deformano** (ingrandimento, rotazione, inclinazione, spostamento, bagliore neon), con sopra un rettangolo fluorescente con parentesi agli angoli e una linea di scansione.
- **Ogni tanto un elemento viene strappato**: il testo vola via ingrandito e a scatti, e l'originale resta un blocco colorato finché non si ripristina.
- **Tra gli elementi agganciati tesse una ragnatela** di fili a catenaria in ciano, viola e rosa, con scintille a ogni presa.
- **Il caos cresce piano**, in circa un minuto e mezzo, fino a un tetto moderato. Con **+** lo spingi oltre, con **−** lo calmi.
- **Il ragno è disegnato opaco**, con contorno scuro e corpo pieno, quindi resta leggibile sopra i propri riquadri.

**Non rovina la pagina.** Ogni elemento toccato torna esattamente com'era (stili inline, parole avvolte in uno `span` temporaneo, tutto). I frammenti strappati vivono in un overlay separato, non nell'HTML della pagina.

## Limiti

- Siti con una Content-Security-Policy severa (GitHub, molte banche) bloccano i bookmarklet: lì non parte.
- Se apri un'altra pagina (nuovo URL con ricaricamento), il browser cancella lo script e il ragno sparisce: va riattivato con il preferito. Sui siti "a pagina singola" (YouTube, Gmail, molte app moderne) il ragno resta, perché la pagina non viene davvero ricaricata. Per seguirti da una pagina all'altra servirebbe un'estensione del browser.
- Non rispetta `prefers-reduced-motion`, perché lo avvii tu di proposito e puoi fermarlo con Esc. I glitch sono lenti (~1 Hz), senza lampeggi rapidi.
- Testato su Chrome; Firefox non ancora.

## Sviluppo

Il sorgente leggibile è [bookmarklet/spider.js](bookmarklet/spider.js); [bookmarklet/page.tpl.html](bookmarklet/page.tpl.html) è il modello della pagina di installazione.

```
npm install
npm run build   # rigenera bookmarklet/bookmarklet.txt e bookmarklet/index.html
npm test        # avvia il bookmarklet vero (URL javascript:) in Chrome su pagina scura e chiara
```

Il test controlla che:
- gli elementi vengano deformati;
- nessuna zampa arrivi mai tesa al 100%;
- la camera scorra;
- non ci siano errori;
- dopo il richiamo l'HTML della pagina sia identico byte per byte.

Con `WIKI=1` prova anche su Wikipedia; lì, visto che il sito modifica da solo il proprio DOM mentre scorri, verifica che non resti nessun residuo del ragno. Imposta `CHROME_PATH` se Chrome non è in un percorso standard. Gli screenshot finiscono in `tests/out/`.

## Ispirazione

[fredfokan/web-crawler](https://github.com/fredfokan/web-crawler) (bookmarklet con ragno che strappa i link: l'idea dello strappo viene da lì) e [cyohei9907/web-crawlers](https://github.com/cyohei9907/web-crawlers) (ragno che cammina sulle parole). Il codice qui è riscritto da zero.
