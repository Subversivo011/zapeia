'use strict';
/* Fêstiflix para computador: uma janela só dele, sempre com a versão que está no ar.
   O programa é só a moldura. As telas, os canais e as correções vêm do site, então quase nunca é preciso baixar de novo. */
const { app, BrowserWindow, Menu, shell, session, screen, ipcMain, protocol, net } = require('electron');
const fs = require('fs'), path = require('path'), { criarConversor } = require('./conversor.js');
const SITE = 'https://subversivo011.github.io/zapeia/', CASA = new URL(SITE), MAC = process.platform === 'darwin';
let janela = null;

app.setPath('userData', path.join(app.getPath('appData'), 'Festiflix'));
app.setAppUserModelId('io.github.subversivo011.festiflix');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
/* alguns serviços recusam o que não parece navegador comum */
app.userAgentFallback = app.userAgentFallback.replace(/\s(?!Mozilla|AppleWebKit|Chrome|Safari|Version)[^\s/()]+\/[\d.]+/g, '');

/* ---------- filme com som que o Chrome não toca: o conversor entrega para a página como uma lista HLS ---------- */
protocol.registerSchemesAsPrivileged([{ scheme: 'festiflix-filme', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
const conversor = criarConversor({
  ffmpeg: path.join(process.resourcesPath, 'ffmpeg', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'), pasta: path.join(app.getPath('temp'), 'festiflix-filme'),
  /* o pedido vai como o de um navegador. Se a rede do computador só deixa sair por um intermediário, tenta pelo Chrome, que o conhece */
  buscar: async (u, o) => { const h = { 'User-Agent': app.userAgentFallback, ...o.headers }; try { return await fetch(u, { ...o, headers: h }); } catch (e) { if (o.signal && o.signal.aborted) throw e; return net.fetch(u, { ...o, headers: h }); } }
});

/* ---------- onde a janela estava da última vez ---------- */
const lugar = () => path.join(app.getPath('userData'), 'janela.json');
function lerLugar() {
  const r = { width: 1280, height: 800 };
  try {
    const s = JSON.parse(fs.readFileSync(lugar(), 'utf8'));
    if (s.width >= 480 && s.height >= 360) { r.width = s.width; r.height = s.height; r.cheia = !!s.cheia; }
    /* o monitor onde ela estava pode não estar mais ligado */
    if (screen.getAllDisplays().some(t => s.x < t.workArea.x + t.workArea.width - 80 && s.x + s.width > t.workArea.x + 80 && s.y >= t.workArea.y - 10 && s.y < t.workArea.y + t.workArea.height - 80)) { r.x = s.x; r.y = s.y; }
  } catch (e) {}
  return r;
}
function guardarLugar() { if (janela) try { fs.writeFileSync(lugar(), JSON.stringify({ ...janela.getNormalBounds(), cheia: janela.isMaximized() })); } catch (e) {} }

/* ---------- o que sai da janela ---------- */
const daqui = u => { try { const x = new URL(u); return x.origin === CASA.origin && x.pathname.startsWith(CASA.pathname); } catch (e) { return false; } };
const FORA = /^(https?|mailto|vlc|stremio|infuse|iina|potplayer):/i;
/* o navegador engole os dois-pontos do link que vai dentro do vlc:// */
function abrirFora(u) { u = String(u).replace(/^([a-z]+:\/\/)(https?)\/\//i, '$1$2://'); if (FORA.test(u)) shell.openExternal(u).catch(() => {}); }

function criar() {
  const l = lerLugar();
  janela = new BrowserWindow({
    ...(l.x === undefined ? {} : { x: l.x, y: l.y }), width: l.width, height: l.height, minWidth: 420, minHeight: 480, show: false, backgroundColor: '#07030f', title: 'Fêstiflix', icon: MAC ? undefined : path.join(__dirname, 'icone.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'ponte.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, additionalArguments: ['--festiflix=' + app.getVersion()] }
  });
  if (l.cheia) janela.maximize();
  janela.once('ready-to-show', () => janela.show()); setTimeout(() => { if (janela && !janela.isVisible()) janela.show(); }, 4000);
  const w = janela.webContents;
  w.setWindowOpenHandler(({ url }) => { abrirFora(url); return { action: 'deny' }; });
  w.on('will-navigate', (e, u) => { if (!daqui(u)) { e.preventDefault(); abrirFora(u); } });
  w.on('will-attach-webview', e => e.preventDefault());
  w.on('did-fail-load', (e, cod, motivo, u, principal) => { if (principal && cod !== -3 && daqui(u)) janela.loadFile(path.join(__dirname, 'semrede.html')); });
  w.on('before-input-event', (e, t) => {
    if (t.type !== 'keyDown') return; const ctrl = MAC ? t.meta : t.control, k = t.key.toLowerCase();
    if (t.key === 'F11') { janela.setFullScreen(!janela.isFullScreen()); e.preventDefault(); }
    else if (t.key === 'F5' || (ctrl && k === 'r')) { janela.loadURL(SITE); e.preventDefault(); }
    else if (ctrl && (k === '0' || k === '=' || k === '+' || k === '-')) { w.setZoomLevel(k === '0' ? 0 : Math.max(-3, Math.min(4, w.getZoomLevel() + (k === '-' ? -.5 : .5)))); e.preventDefault(); }
  });
  /* o botão do site muda sozinho quando a tela cheia entra ou sai por F11 ou pelo próprio sistema */
  const avisa = () => setTimeout(() => { if (janela && !w.isDestroyed()) w.send('tela', janela.isFullScreen()); }, 60);
  ['enter-full-screen', 'leave-full-screen', 'enter-html-full-screen', 'leave-html-full-screen'].forEach(n => janela.on(n, avisa));
  janela.on('close', guardarLugar); janela.on('closed', () => { janela = null; });
  janela.loadURL(SITE);
}

/* o Fêstiflix pede tela cheia da janela inteira: ao contrário da tela cheia da página, ela não cai quando a pessoa troca de tela, de perfil ou fecha um vídeo */
ipcMain.handle('tela', (e, quer) => {
  if (!janela || e.sender !== janela.webContents || !e.senderFrame || !daqui(e.senderFrame.url)) return false;
  if (typeof quer === 'boolean') janela.setFullScreen(quer); return typeof quer === 'boolean' ? quer : janela.isFullScreen();
});

ipcMain.handle('filme', async (e, p) => {
  if (!janela || e.sender !== janela.webContents || !e.senderFrame || !daqui(e.senderFrame.url)) return { erro: 'origem' };
  try { return await conversor.abrir(p); } catch (x) { return { erro: x.tipo || 'falhou' }; }
});

/* ---------- permissões: só para o próprio Fêstiflix, e só o que ele usa ---------- */
const PODE = ['fullscreen', 'clipboard-sanitized-write', 'clipboard-read', 'persistent-storage', 'pointerLock', 'screen-wake-lock', 'mediaKeySystem', 'speaker-selection'];
function permissoes() {
  const s = session.defaultSession, origem = (w, d) => (d && (d.requestingUrl || d.securityOrigin)) || (w ? w.getURL() : '');
  s.setPermissionRequestHandler((w, p, ok, d) => ok(p === 'fullscreen' || (PODE.includes(p) && daqui(origem(w, d)))));
  s.setPermissionCheckHandler((w, p, o) => p === 'fullscreen' || (PODE.includes(p) && !!o && new URL(o).origin === CASA.origin));
}
/* no Mac, copiar, colar e sair dependem do menu; no Windows ele só ocuparia espaço */
function menu() {
  if (!MAC) return Menu.setApplicationMenu(null);
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Fêstiflix', submenu: [{ role: 'about', label: 'Sobre o Fêstiflix' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar outros' }, { type: 'separator' }, { role: 'quit', label: 'Sair' }] },
    { label: 'Editar', submenu: [{ role: 'undo', label: 'Desfazer' }, { role: 'redo', label: 'Refazer' }, { type: 'separator' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' }] },
    { label: 'Janela', submenu: [{ role: 'minimize', label: 'Minimizar' }, { role: 'togglefullscreen', label: 'Tela cheia' }, { role: 'close', label: 'Fechar' }] }
  ]));
}
/* versão nova da moldura: baixa quieta e entra quando a pessoa fechar. No Mac, sem a assinatura paga da Apple, isso não funciona */
function atualizar() { if (!app.isPackaged || process.platform !== 'win32') return; try { const { autoUpdater } = require('electron-updater'); autoUpdater.on('error', () => {}); autoUpdater.checkForUpdates().catch(() => {}); } catch (e) {} }

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (!janela) return criar(); if (janela.isMinimized()) janela.restore(); janela.show(); janela.focus(); });
  app.whenReady().then(() => { conversor.faxina(); protocol.handle('festiflix-filme', r => conversor.responder(r.url)); permissoes(); menu(); criar(); setTimeout(atualizar, 8000); setInterval(atualizar, 6 * 36e5); app.on('activate', () => { if (!janela) criar(); }); });
  app.on('will-quit', () => conversor.fechar());
  app.on('window-all-closed', () => { if (!MAC) app.quit(); });
}
