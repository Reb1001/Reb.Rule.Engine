const fs = require('fs').promises;
const path = require('path');
const CryptoJS = require('crypto-js');
const { v4: uuidv4 } = require('uuid');

// Şifreleme anahtarı (production'da environment variable kullanılmalı)
const ENCRYPTION_KEY = 'RebBot-SecureKey-2024-RuleEngine';
const BOT_FILE_EXTENSION = '.bot';
const BOT_FOLDER_NAME = 'bots';
const INDEX_FILE_NAME = 'bot-index.json';

class BotFileSystem {
    constructor(basePath) {
        this.basePath = basePath;
        this.botsPath = path.join(basePath, BOT_FOLDER_NAME);
        this.indexPath = path.join(this.botsPath, INDEX_FILE_NAME);
        this.initialized = false;
    }

    /**
     * Dosya sistemini başlat
     */
    async initialize() {
        if (this.initialized) return;

        try {
            // Bots klasörünü oluştur
            await fs.mkdir(this.botsPath, { recursive: true });

            // Index dosyası yoksa oluştur
            try {
                await fs.access(this.indexPath);
            } catch {
                await this.saveIndex({ bots: [], lastUpdated: new Date().toISOString() });
            }

            this.initialized = true;
        } catch (error) {
            console.error('Bot dosya sistemi başlatılamadı:', error);
            throw error;
        }
    }

    /**
     * Veriyi şifrele
     */
    encrypt(data) {
        const jsonString = JSON.stringify(data);
        return CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
    }

    /**
     * Şifreli veriyi çöz
     */
    decrypt(encryptedData) {
        try {
            const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
            const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
            return JSON.parse(decryptedString);
        } catch (error) {
            console.error('Şifre çözme hatası:', error);
            throw new Error('Dosya şifresi çözülemedi. Dosya bozuk olabilir.');
        }
    }

    /**
     * Index dosyasını oku
     */
    async loadIndex() {
        await this.initialize();
        try {
            const content = await fs.readFile(this.indexPath, 'utf8');
            return JSON.parse(content);
        } catch (error) {
            return { bots: [], lastUpdated: new Date().toISOString() };
        }
    }

    /**
     * Index dosyasını kaydet
     */
    async saveIndex(index) {
        index.lastUpdated = new Date().toISOString();
        await fs.writeFile(this.indexPath, JSON.stringify(index, null, 2), 'utf8');
    }

    /**
     * Bot dosyası yolunu al
     */
    getBotFilePath(botId) {
        return path.join(this.botsPath, `${botId}${BOT_FILE_EXTENSION}`);
    }

    /**
     * Tüm botları getir (özet bilgi)
     */
    async getAllBots() {
        await this.initialize();
        const index = await this.loadIndex();
        return index.bots.map(bot => ({
            id: bot.id,
            name: bot.name,
            description: bot.description,
            icon: bot.icon,
            color: bot.color,
            apiKey: bot.apiKey, // API key ekle
            createdAt: bot.createdAt,
            updatedAt: bot.updatedAt,
            isActive: bot.isActive
        }));
    }

    /**
     * Yeni bot oluştur
     */
    async createBot(botData) {
        await this.initialize();

        const botId = uuidv4();
        const apiKey = uuidv4(); // API key oluştur
        const now = new Date().toISOString();

        const bot = {
            id: botId,
            apiKey: apiKey,
            name: botData.name || 'Yeni Bot',
            description: botData.description || '',
            icon: botData.icon || '🤖',
            color: botData.color || '#4a90d9',
            code: botData.code || '#!/bin/bash\n\necho "Merhaba!"\n',
            variables: botData.variables || [],
            schedule: botData.schedule || { type: 'manual', value: '' },
            lastExecution: null,
            createdAt: now,
            updatedAt: now,
            version: 1,
            isActive: true
        };

        // Bot dosyasını şifrele ve kaydet
        const encryptedData = this.encrypt(bot);
        await fs.writeFile(this.getBotFilePath(botId), encryptedData, 'utf8');

        // Index'i güncelle
        const index = await this.loadIndex();
        index.bots.push({
            id: botId,
            name: bot.name,
            description: bot.description,
            icon: bot.icon,
            color: bot.color,
            apiKey: apiKey, // API key ekle
            createdAt: now,
            updatedAt: now,
            isActive: true
        });
        await this.saveIndex(index);

        return bot;
    }

    /**
     * Bot yükle (tam veri)
     */
    async loadBot(botId) {
        await this.initialize();

        const filePath = this.getBotFilePath(botId);

        try {
            const encryptedData = await fs.readFile(filePath, 'utf8');
            return this.decrypt(encryptedData);
        } catch (error) {
            console.error(`Bot yüklenemedi (${botId}):`, error);
            throw new Error('Bot dosyası bulunamadı veya okunamadı.');
        }
    }

    /**
     * Bot güncelle
     */
    async updateBot(botId, botData) {
        await this.initialize();

        const existingBot = await this.loadBot(botId);
        const now = new Date().toISOString();

        const updatedBot = {
            ...existingBot,
            ...botData,
            id: botId, // ID değiştirilemesin
            updatedAt: now,
            version: (existingBot.version || 1) + 1
        };

        // Şifreli dosyayı güncelle
        const encryptedData = this.encrypt(updatedBot);
        await fs.writeFile(this.getBotFilePath(botId), encryptedData, 'utf8');

        // Index'i güncelle
        const index = await this.loadIndex();
        const botIndex = index.bots.findIndex(b => b.id === botId);
        if (botIndex !== -1) {
            index.bots[botIndex] = {
                ...index.bots[botIndex],
                name: updatedBot.name,
                description: updatedBot.description,
                icon: updatedBot.icon,
                color: updatedBot.color,
                updatedAt: now,
                isActive: updatedBot.isActive
            };
            await this.saveIndex(index);
        }

        return updatedBot;
    }

    /**
     * Bot sil
     */
    async deleteBot(botId) {
        await this.initialize();

        const filePath = this.getBotFilePath(botId);

        try {
            await fs.unlink(filePath);
        } catch (error) {
            console.error(`Bot dosyası silinemedi (${botId}):`, error);
        }

        // Index'ten kaldır
        const index = await this.loadIndex();
        index.bots = index.bots.filter(b => b.id !== botId);
        await this.saveIndex(index);

        return { success: true, deletedId: botId };
    }

    /**
     * Bot dışa aktar
     */
    async exportBot(botId, exportPath) {
        const bot = await this.loadBot(botId);

        // Dışa aktarma için özel format
        const exportData = {
            _format: 'RebBot-Export-v1',
            _exportedAt: new Date().toISOString(),
            bot: bot
        };

        const encryptedExport = this.encrypt(exportData);
        await fs.writeFile(exportPath, encryptedExport, 'utf8');

        return { success: true, path: exportPath };
    }

    /**
     * Bot içe aktar
     */
    async importBot(importPath) {
        const encryptedData = await fs.readFile(importPath, 'utf8');
        const importData = this.decrypt(encryptedData);

        if (importData._format !== 'RebBot-Export-v1') {
            throw new Error('Geçersiz bot dosyası formatı.');
        }

        const importedBot = importData.bot;

        // Yeni ID ile kaydet (çakışma olmasın)
        const newBotData = {
            ...importedBot,
            name: `${importedBot.name} (İçe Aktarıldı)`
        };
        delete newBotData.id;
        delete newBotData.createdAt;
        delete newBotData.updatedAt;

        return await this.createBot(newBotData);
    }

    /**
     * Yedek oluştur
     */
    async createBackup(backupPath) {
        await this.initialize();

        const index = await this.loadIndex();
        const bots = [];

        for (const botInfo of index.bots) {
            try {
                const bot = await this.loadBot(botInfo.id);
                bots.push(bot);
            } catch (error) {
                console.error(`Bot yedeklenemedi (${botInfo.id}):`, error);
            }
        }

        const backupData = {
            _format: 'RebBot-Backup-v1',
            _createdAt: new Date().toISOString(),
            _totalBots: bots.length,
            bots: bots
        };

        const encryptedBackup = this.encrypt(backupData);
        await fs.writeFile(backupPath, encryptedBackup, 'utf8');

        return { success: true, botsCount: bots.length };
    }

    /**
     * Yedekten geri yükle
     */
    async restoreFromBackup(backupPath) {
        const encryptedData = await fs.readFile(backupPath, 'utf8');
        const backupData = this.decrypt(encryptedData);

        if (backupData._format !== 'RebBot-Backup-v1') {
            throw new Error('Geçersiz yedek dosyası formatı.');
        }

        const restoredBots = [];
        for (const bot of backupData.bots) {
            try {
                const restoredBot = await this.createBot(bot);
                restoredBots.push(restoredBot);
            } catch (error) {
                console.error('Bot geri yüklenemedi:', error);
            }
        }

        return { success: true, restoredCount: restoredBots.length };
    }
}

module.exports = BotFileSystem;
