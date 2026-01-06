const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const botRoutes = require('./routes/bots');
const botExecutionService = require('./services/botExecutionService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bots', botRoutes);

// Health check
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'Reb Bot API is running',
        timestamp: new Date().toISOString()
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint bulunamadı'
    });
});

// Error handler
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({
        success: false,
        error: 'Sunucu hatası'
    });
});

// Server'ı başlat
async function startServer() {
    try {
        // Bot servisini başlat
        await botExecutionService.initialize();
        console.log('✅ Bot execution service başlatıldı');

        app.listen(PORT, () => {
            console.log(`\n🚀 Reb Bot API çalışıyor`);
            console.log(`📍 Port: ${PORT}`);
            console.log(`🎨 Dashboard: http://localhost:${PORT}`);
            console.log(`🌍 URL: http://localhost:${PORT}`);
            console.log(`❤️  Health: http://localhost:${PORT}/health\n`);
            console.log(`📖 API Endpoints:`);
            console.log(`   POST /api/auth/login - Giriş yap`);
            console.log(`   GET  /api/bots - Botları listele`);
            console.log(`   GET  /api/bots/execute/:apiKey - Bot çalıştır (terminal çıktısı)`);
            console.log(`   POST /api/bots/stop - Bot durdur`);
            console.log(`   GET  /api/bots/status/:apiKey - Bot durumu\n`);
        });
    } catch (error) {
        console.error('❌ Server başlatılamadı:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM alındı, server kapatılıyor...');
    process.exit(0);
});

startServer();
