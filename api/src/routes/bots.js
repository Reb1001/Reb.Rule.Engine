const express = require('express');
const authMiddleware = require('../middleware/auth');
const botExecutionService = require('../services/botExecutionService');

const router = express.Router();

/**
 * GET /api/bots
 * Tüm botları listele (API key'lerle)
 */
router.get('/', async (req, res) => {
    try {
        const bots = await botExecutionService.getAllBotsWithKeys();

        res.json({
            success: true,
            data: bots
        });
    } catch (error) {
        console.error('Botlar listelenemedi:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/bots/execute
 * Bot çalıştır (body'de apiKey) - terminal çıktısını döndür
 */
router.post('/execute', async (req, res) => {
    try {
        const { apiKey } = req.body;

        if (!apiKey) {
            return res.status(400).send('Error: API key gerekli');
        }

        const result = await botExecutionService.executeBot(apiKey, {
            shell: 'bash',
            timeout: 30000
        });

        // Direkt terminal çıktısını döndür
        res.send(result.output || result.error || 'Bot çalıştı ancak çıktı üretmedi');
    } catch (error) {
        console.error('Bot çalıştırılamadı:', error);
        res.status(400).send(`Error: ${error.message}`);
    }
});

/**
 * GET /api/bots/execute/:apiKey
 * Bot çalıştır (URL'de apiKey) - terminal çıktısını döndür
 */
router.get('/execute/:apiKey', async (req, res) => {
    try {
        const { apiKey } = req.params;

        const result = await botExecutionService.executeBot(apiKey, {
            shell: 'bash',
            timeout: 30000
        });

        // Direkt terminal çıktısını döndür
        res.send(result.output || result.error || 'Bot çalıştı ancak çıktı üretmedi');
    } catch (error) {
        console.error('Bot çalıştırılamadı:', error);
        res.status(400).send(`Error: ${error.message}`);
    }
});

/**
 * POST /api/bots/stop
 * Çalışan botu durdur
 */
router.post('/stop', async (req, res) => {
    try {
        const { apiKey } = req.body;

        if (!apiKey) {
            return res.status(400).json({
                success: false,
                error: 'API key gerekli'
            });
        }

        const result = await botExecutionService.stopBot(apiKey);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Bot durdurulamadı:', error);
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/bots/status/:apiKey
 * Bot durumunu kontrol et
 */
router.get('/status/:apiKey', async (req, res) => {
    try {
        const { apiKey } = req.params;
        const isRunning = botExecutionService.isRunning(apiKey);

        res.json({
            success: true,
            data: { isRunning }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/bots/regenerate-key/:botId
 * Bot için yeni API key oluştur
 */
router.post('/regenerate-key/:botId', async (req, res) => {
    try {
        const { botId } = req.params;
        const newApiKey = botExecutionService.generateApiKey(botId);

        res.json({
            success: true,
            data: { apiKey: newApiKey }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;
