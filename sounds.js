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
  crash:    { nome: "Crash",          file: "sounds/crash.mp4",    tasto: "w", colore: "giallo",  volume: 1 },
  ride:     { nome: "Ride",           file: "sounds/ride.mp4",     tasto: "e", colore: "azzurro", volume: 1 },
  openhat:  { nome: "Hi-hat aperto",  file: "sounds/openhat.mp4",  tasto: "q", colore: "menta",   volume: 1 },
  hihat:    { nome: "Hi-hat",         file: "sounds/hihat.mp4",    tasto: "a", colore: "rosa",    volume: 1 },
  snare:    { nome: "Rullante",       file: "sounds/snare.mp4",    tasto: "s", colore: "azzurro", volume: 1 },
  tom1:     { nome: "Tom 1",          file: "sounds/tom1.mp4",     tasto: "d", colore: "giallo",  volume: 1 },
  tom2:     { nome: "Tom 2",          file: "sounds/tom2.mp4",     tasto: "f", colore: "menta",   volume: 1 },
  floortom: { nome: "Timpano",        file: "sounds/floortom.mp4", tasto: "g", colore: "rosa",    volume: 1 },
  kick:     { nome: "Cassa",          file: "sounds/kick.mp4",     tasto: "x", colore: "giallo",  volume: 1 }
};

/* Durata massima della registrazione, in secondi */
const DURATA_REGISTRAZIONE = 120;
