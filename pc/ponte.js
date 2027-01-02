'use strict';
/* conta para o site que ele está dentro do programa, para não oferecer o download de novo */
const { contextBridge } = require('electron');
const v = (process.argv.find(a => a.startsWith('--festiflix=')) || '').slice(12);
contextBridge.exposeInMainWorld('FestiflixPC', { versao: v, sistema: process.platform });
