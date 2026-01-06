const fs = require('fs').promises;
const path = require('path');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const CryptoJS = require('crypto-js');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'RebBot-SecureKey-2024-RuleEngine';
const BOT_FOLDER_NAME = 'bots';
const INDEX_FILE_NAME = 'bot-index.json';

class BotExecutionService {
    constructor(basePath) {
        // Proje içindeki data klasörünü kullan
        this.basePath = basePath || path.join(__dirname, '../../../data');
        this.botsPath = path.join(this.basePath, BOT_FOLDER_NAME);
        this.indexPath = path.join(this.botsPath, INDEX_FILE_NAME);
        this.runningProcesses = new Map();
        this.apiKeys = new Map(); // botId -> apiKey mapping
    }

    async initialize() {
        try {
            await fs.mkdir(this.botsPath, { recursive: true });

            try {
                await fs.access(this.indexPath);
                // Index'i yükle ve API key mapping'lerini oluştur
                const index = await this.loadIndex();
                index.bots.forEach(bot => {
                    if (bot.apiKey) {
                        this.apiKeys.set(bot.id, bot.apiKey);
                    }
                });
                console.log(`✅ ${this.apiKeys.size} bot API key yüklendi`);
            } catch {
                await this.saveIndex({ bots: [], lastUpdated: new Date().toISOString() });
            }
        } catch (error) {
            console.error('Bot servisi başlatılamadı:', error);
            throw error;
        }
    }

    /**
     * Index dosyasını yükle
     */
    async loadIndex() {
        const data = await fs.readFile(this.indexPath, 'utf-8');
        return JSON.parse(data);
    }

    /**
     * Index dosyasını kaydet
     */
    async saveIndex(index) {
        await fs.writeFile(this.indexPath, JSON.stringify(index, null, 2));
    }

    /**
     * Veriyi şifrele
     */
    encrypt(data) {
        const jsonString = JSON.stringify(data);
        return CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
    }

    /**
     * Veriyi çöz
     */
    decrypt(encryptedData) {
        const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
        const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
        return JSON.parse(decryptedString);
    }

    /**
     * Bot için API key oluştur
     */
    generateApiKey(botId) {
        const apiKey = uuidv4();
        this.apiKeys.set(botId, apiKey);
        return apiKey;
    }

    /**
     * API key ile bot ID bul
     */
    findBotByApiKey(apiKey) {
        for (const [botId, key] of this.apiKeys.entries()) {
            if (key === apiKey) {
                return botId;
            }
        }
        return null;
    }

    /**
     * Botu yükle
     */
    async loadBot(botId) {
        const botPath = path.join(this.botsPath, `${botId}.bot`);
        const encrypted = await fs.readFile(botPath, 'utf-8');
        return this.decrypt(encrypted);
    }

    /**
     * Tüm botları listele (API key'lerle birlikte)
     */
    async getAllBotsWithKeys() {
        const index = await this.loadIndex();
        return index.bots.map(bot => ({
            id: bot.id,
            name: bot.name,
            description: bot.description,
            apiKey: this.apiKeys.get(bot.id) || this.generateApiKey(bot.id),
            isActive: bot.isActive,
            createdAt: bot.createdAt
        }));
    }

    /**
     * Botu çalıştır
     */
    async executeBot(apiKey, options = {}) {
        const botId = this.findBotByApiKey(apiKey);

        if (!botId) {
            throw new Error('Geçersiz API key');
        }

        // Bot'u yükle
        const bot = await this.loadBot(botId);

        if (!bot.isActive) {
            throw new Error('Bot aktif değil');
        }

        // Zaten çalışıyor mu?
        if (this.runningProcesses.has(botId)) {
            throw new Error('Bot zaten çalışıyor');
        }

        return new Promise((resolve, reject) => {
            const outputs = [];
            const errors = [];

            // Shell belirle
            const shell = options.shell || 'bash';

            // Temporary script dosyası oluştur
            const scriptContent = bot.code;

            // Process'i başlat
            const proc = spawn(shell, ['-c', scriptContent], {
                cwd: options.cwd || process.env.HOME,
                env: {
                    ...process.env,
                    ...this.buildEnvVariables(bot.variables || [])
                }
            });

            this.runningProcesses.set(botId, proc);

            // Output'ları topla
            proc.stdout.on('data', (data) => {
                const output = data.toString();
                outputs.push(output);
            });

            proc.stderr.on('data', (data) => {
                const error = data.toString();
                errors.push(error);
            });

            // Process tamamlandığında
            proc.on('close', (code) => {
                this.runningProcesses.delete(botId);

                resolve({
                    botId,
                    botName: bot.name,
                    exitCode: code,
                    output: outputs.join(''),
                    error: errors.join(''),
                    success: code === 0,
                    executedAt: new Date().toISOString()
                });
            });

            proc.on('error', (error) => {
                this.runningProcesses.delete(botId);
                reject(error);
            });

            // Timeout (opsiyonel)
            if (options.timeout) {
                setTimeout(() => {
                    if (this.runningProcesses.has(botId)) {
                        proc.kill('SIGTERM');
                        reject(new Error('Bot execution timeout'));
                    }
                }, options.timeout);
            }
        });
    }

    /**
     * Çalışan botu durdur
     */
    async stopBot(apiKey) {
        const botId = this.findBotByApiKey(apiKey);

        if (!botId) {
            throw new Error('Geçersiz API key');
        }

        const proc = this.runningProcesses.get(botId);

        if (!proc) {
            throw new Error('Bot çalışmıyor');
        }

        proc.kill('SIGTERM');
        this.runningProcesses.delete(botId);

        return { success: true, message: 'Bot durduruldu' };
    }

    /**
     * Bot çalışıyor mu kontrol et
     */
    isRunning(apiKey) {
        const botId = this.findBotByApiKey(apiKey);
        return botId ? this.runningProcesses.has(botId) : false;
    }

    /**
     * Environment variable'ları oluştur
     */
    buildEnvVariables(variables) {
        const env = {};
        variables.forEach(v => {
            env[v.key] = v.value;
        });
        return env;
    }
}

module.exports = new BotExecutionService();
