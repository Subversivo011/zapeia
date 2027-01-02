'use strict';
/* conta para o site que ele está dentro do programa, para não oferecer o download de novo */
const { contextBridge, ipcRenderer } = require('electron');
const v = (process.argv.find(a => a.startsWith('--festiflix=')) || '').slice(12);
contextBridge.exposeInMainWorld('FestiflixPC', {
  versao: v, sistema: process.platform,
  telaCheia: quer => ipcRenderer.invoke('tela', quer === undefined ? undefined : !!quer),
  filme: p => ipcRenderer.invoke('filme', { u: String(p.u), pt: !!p.pt, orig: !!p.orig, hevc: !!p.hevc, cab: { ...p.cab } }),
  aoMudarTela: avisar => { ipcRenderer.on('tela', (e, cheia) => avisar(!!cheia)); }
});
