const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const BotFileSystem = require('./botFileSystem');

let mainWindow;
let botFS;
let runningProcesses = new Map(); // Çalışan process'leri takip et

function createWindow() {
    const iconPath = path.join(__dirname, '../renderer/assets/icon.png');
    const windowOptions = {
        width: 1400,
        height: 900,
        minWidth: 1000,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        titleBarStyle: 'hiddenInset',
        frame: process.platform === 'darwin' ? true : false,
        backgroundColor: '#1a1a2e'
    };

    // Icon varsa ekle
    if (fs.existsSync(iconPath)) {
        windowOptions.icon = iconPath;
    }

    mainWindow = new BrowserWindow(windowOptions);

    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

    // Development modunda DevTools aç
    if (process.argv.includes('--enable-logging')) {
        mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => {
        // Tüm çalışan process'leri kapat
        runningProcesses.forEach((proc) => {
            proc.kill('SIGTERM');
        });
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    // Bot dosya sistemini başlat - Proje içinde data/ klasöründe
    const dataPath = path.join(__dirname, '../../data');
    botFS = new BotFileSystem(dataPath);

    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// ==================== IPC HANDLERS ====================

// Bot listesini getir
ipcMain.handle('bot:getAll', async () => {
    try {
        return await botFS.getAllBots();
    } catch (error) {
        console.error('Bot listesi alınamadı:', error);
        return [];
    }
});

// Yeni bot oluştur
ipcMain.handle('bot:create', async (event, botData) => {
    try {
        return await botFS.createBot(botData);
    } catch (error) {
        console.error('Bot oluşturulamadı:', error);
        throw error;
    }
});

// Bot güncelle
ipcMain.handle('bot:update', async (event, botId, botData) => {
    try {
        return await botFS.updateBot(botId, botData);
    } catch (error) {
        console.error('Bot güncellenemedi:', error);
        throw error;
    }
});

// Bot sil
ipcMain.handle('bot:delete', async (event, botId) => {
    try {
        return await botFS.deleteBot(botId);
    } catch (error) {
        console.error('Bot silinemedi:', error);
        throw error;
    }
});

// Bot yükle
ipcMain.handle('bot:load', async (event, botId) => {
    try {
        return await botFS.loadBot(botId);
    } catch (error) {
        console.error('Bot yüklenemedi:', error);
        throw error;
    }
});

// ==================== TERMINAL EXECUTION ====================

// Terminal kodu çalıştır
ipcMain.handle('terminal:execute', async (event, options) => {
    const { code, shell, variables, botId } = options;

    return new Promise((resolve) => {
        const startTime = Date.now();
        let stdout = '';
        let stderr = '';

        // Environment variables oluştur
        const env = { ...process.env };
        if (variables) {
            variables.forEach(v => {
                env[v.name] = v.value;
            });
        }

        // Shell seç
        const shellPath = shell === 'zsh' ? '/bin/zsh' :
            shell === 'sh' ? '/bin/sh' : '/bin/bash';

        // Process başlat
        const proc = spawn(shellPath, ['-c', code], {
            env,
            cwd: app.getPath('home'),
            shell: false
        });

        // Process ID kaydet
        if (botId) {
            runningProcesses.set(botId, proc);
        }

        // Stdout
        proc.stdout.on('data', (data) => {
            const text = data.toString();
            stdout += text;
            // Real-time output gönder
            mainWindow?.webContents.send('terminal:output', { type: 'stdout', data: text });
        });

        // Stderr
        proc.stderr.on('data', (data) => {
            const text = data.toString();
            stderr += text;
            mainWindow?.webContents.send('terminal:output', { type: 'stderr', data: text });
        });

        // Process bittiğinde
        proc.on('close', (exitCode) => {
            const duration = Date.now() - startTime;

            if (botId) {
                runningProcesses.delete(botId);
            }

            resolve({
                success: exitCode === 0,
                exitCode,
                stdout,
                stderr,
                duration
            });
        });

        // Hata durumunda
        proc.on('error', (error) => {
            if (botId) {
                runningProcesses.delete(botId);
            }

            resolve({
                success: false,
                exitCode: -1,
                stdout,
                stderr: error.message,
                duration: Date.now() - startTime
            });
        });
    });
});

// Çalışan process'i durdur
ipcMain.handle('terminal:stop', async (event, botId) => {
    const proc = runningProcesses.get(botId);
    if (proc) {
        proc.kill('SIGTERM');
        runningProcesses.delete(botId);
        return { success: true };
    }
    return { success: false, error: 'Process bulunamadı' };
});

// Process durumu kontrol
ipcMain.handle('terminal:isRunning', async (event, botId) => {
    return runningProcesses.has(botId);
});

// ==================== FILE OPERATIONS ====================

// Bot dışa aktar
ipcMain.handle('bot:export', async (event, botId) => {
    try {
        const bot = await botFS.loadBot(botId);
        const { filePath } = await dialog.showSaveDialog(mainWindow, {
            title: 'Bot Dışa Aktar',
            defaultPath: `${bot.name}.bot`,
            filters: [{ name: 'Bot Dosyası', extensions: ['bot'] }]
        });

        if (filePath) {
            await botFS.exportBot(botId, filePath);
            return { success: true, path: filePath };
        }
        return { success: false };
    } catch (error) {
        console.error('Bot dışa aktarılamadı:', error);
        throw error;
    }
});

// Bot içe aktar
ipcMain.handle('bot:import', async () => {
    try {
        const { filePaths } = await dialog.showOpenDialog(mainWindow, {
            title: 'Bot İçe Aktar',
            filters: [{ name: 'Bot Dosyası', extensions: ['bot'] }],
            properties: ['openFile']
        });

        if (filePaths && filePaths.length > 0) {
            const bot = await botFS.importBot(filePaths[0]);
            return { success: true, bot };
        }
        return { success: false };
    } catch (error) {
        console.error('Bot içe aktarılamadı:', error);
        throw error;
    }
});
