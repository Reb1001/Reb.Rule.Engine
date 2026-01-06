const { contextBridge, ipcRenderer } = require('electron');

// Güvenli API köprüsü
contextBridge.exposeInMainWorld('botAPI', {
    // Bot işlemleri
    getAllBots: () => ipcRenderer.invoke('bot:getAll'),
    createBot: (botData) => ipcRenderer.invoke('bot:create', botData),
    updateBot: (botId, botData) => ipcRenderer.invoke('bot:update', botId, botData),
    deleteBot: (botId) => ipcRenderer.invoke('bot:delete', botId),
    loadBot: (botId) => ipcRenderer.invoke('bot:load', botId),
    exportBot: (botId) => ipcRenderer.invoke('bot:export', botId),
    importBot: () => ipcRenderer.invoke('bot:import'),
});

// Terminal API
contextBridge.exposeInMainWorld('terminalAPI', {
    execute: (options) => ipcRenderer.invoke('terminal:execute', options),
    stop: (botId) => ipcRenderer.invoke('terminal:stop', botId),
    isRunning: (botId) => ipcRenderer.invoke('terminal:isRunning', botId),
    onOutput: (callback) => {
        ipcRenderer.on('terminal:output', (event, data) => callback(data));
    },
    removeOutputListener: () => {
        ipcRenderer.removeAllListeners('terminal:output');
    }
});

// Platform bilgisi
contextBridge.exposeInMainWorld('platform', {
    isMac: process.platform === 'darwin',
    isWindows: process.platform === 'win32',
    isLinux: process.platform === 'linux'
});
