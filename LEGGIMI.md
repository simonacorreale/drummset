# 🥁 Simonina's drum set

Batteria interattiva in HTML, CSS e JS. Funziona su computer e su telefono.

## File

| File | A cosa serve |
|---|---|
| `index.html` | la pagina |
| `style.css` | lo stile (colori, contorni, ombre) |
| `app.js` | disegno della batteria, suoni, registrazione |
| **`sounds.js`** | ✏️ **l'unico file da modificare per cambiare i suoni** |
| `sounds/` | la cartella dove mettere i tuoi file audio |

## Usare i tuoi suoni (es. la tua voce in mp4)

1. Metti i file nella cartella `sounds/` con questi nomi:
   `kick.mp4`, `snare.mp4`, `hihat.mp4`, `openhat.mp4`, `tom1.mp4`, `tom2.mp4`, `floortom.mp4`, `crash.mp4`, `ride.mp4`
2. Oppure apri `sounds.js` e cambia `file:` con il nome che vuoi (vanno bene anche `.m4a`, `.mp3` e `.wav`).
3. Ricarica la pagina. Su ogni pad compare:
   - 🎵 = il tuo file è stato caricato
   - ✨ = file non trovato, suona il suono di prova

In `sounds.js` puoi cambiare anche nome, tasto, colore e volume di ogni pezzo.

**Consiglio:** taglia i file in modo che il suono parta subito, senza silenzio all'inizio, altrimenti si sente in ritardo.

## Aprire la pagina

Se fai doppio clic su `index.html`, la batteria suona. Il browser però non permette di *registrare* i tuoi file audio quando la pagina è aperta come file. Per avere tutto funzionante, avvia un piccolo server dal Terminale:

```bash
cd percorso/della/cartella/drummset
python3 -m http.server 8000
```

Poi apri **http://localhost:8000** nel browser.

Per usarla dal telefono, pubblica la cartella online, per esempio con GitHub Pages, Netlify (trascini la cartella e basta) o Vercel.

## Comandi

- Clic o tocco sui pezzi della batteria (hi-hat: bordo = chiuso, centro = aperto)
- Su computer ci sono anche i pad; su telefono e tablet sono nascosti, basta toccare la batteria
- Tastiera: `Q` hi-hat aperto · `W` crash · `E` ride · `A` hi-hat · `S` rullante · `D` tom 1 · `F` tom 2 · `G` timpano · `X` o `Spazio` cassa

## Registrazione

Premi **Registra**, suona, poi premi **Stop**. Dopo 2 minuti la registrazione si ferma da sola (puoi cambiare la durata con `DURATA_REGISTRAZIONE` in `sounds.js`).
Ogni sessione compare sotto il pulsante, con un player e il tasto **⬇ Scarica**:

Il formato del file dipende dal dispositivo, così si apre senza programmi aggiuntivi:

- Safari, iPhone, iPad: file `.m4a`
- Chrome, Firefox, Android, Windows: file `.wav` (la registrazione viene convertita prima del download)

Viene registrato solo il suono della batteria, non il microfono.

> Su iPhone: se non senti niente, controlla che l'interruttore del silenzioso sia spento.
