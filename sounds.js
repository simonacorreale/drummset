/* =========================================================
   ✏️  CONFIGURAZIONE SUONI — modifica solo questo file!
   ---------------------------------------------------------
   Per ogni pezzo della batteria:
   - file:    percorso del tuo file (mp4, m4a, mp3, wav, ogg…)
              Mettilo nella cartella "sounds/" con lo stesso nome,
              oppure cambia il nome qui.
              Se il file non esiste, viene usato un suono di prova
              sintetizzato (così la batteria funziona subito).
   - nome:    il testo che appare sul pad
   - tasto:   il tasto della tastiera che lo suona
   - colore:  rosa | menta | giallo | azzurro
   - volume:  da 0 (muto) a 1 (pieno) — puoi andare un po' oltre (es. 1.5)
   ========================================================= */

const DRUM_SOUNDS = {
  crash:    { nome: "Crash",          file: "sounds/crash.m4a",    tasto: "w", colore: "giallo",  volume: 1 },
  ride:     { nome: "Ride",           file: "sounds/ride.m4a",     tasto: "e", colore: "azzurro", volume: 1 },
  openhat:  { nome: "Hi-hat aperto",  file: "sounds/openhat.m4a",  tasto: "q", colore: "menta",   volume: 1 },
  hihat:    { nome: "Hi-hat",         file: "sounds/hihat.m4a",    tasto: "a", colore: "rosa",    volume: 1 },
  snare:    { nome: "Rullante",       file: "sounds/rullante.m4a",    tasto: "s", colore: "azzurro", volume: 1 },
  tom1:     { nome: "Tom 1",          file: "sounds/tom1.m4a",     tasto: "d", colore: "giallo",  volume: 1 },
  tom2:     { nome: "Tom 2",          file: "sounds/tom2.m4a",     tasto: "f", colore: "menta",   volume: 1 },
  floortom: { nome: "Timpano",        file: "sounds/timpano.m4a", tasto: "g", colore: "rosa",    volume: 1 },
  kick:     { nome: "Cassa",          file: "sounds/cassa.m4a",     tasto: "x", colore: "giallo",  volume: 1 }
};

/* Durata massima della registrazione, in secondi */
const DURATA_REGISTRAZIONE = 120;
