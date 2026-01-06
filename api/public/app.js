// API Base URL
const API_BASE = window.location.origin;

// State
let authToken = null;
let currentUser = null;
let bots = [];

// DOM Elements
const loginSection = document.getElementById('loginSection');
const dashboardSection = document.getElementById('dashboardSection');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const currentUserSpan = document.getElementById('currentUser');
const logoutBtn = document.getElementById('logoutBtn');
const botsList = document.getElementById('botsList');
const executionDetails = document.getElementById('executionDetails');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Check for saved token
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');

    if (savedToken && savedUser) {
        authToken = savedToken;
        currentUser = savedUser;
        showDashboard();
    }

    // Event listeners
    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);
});

// Login Handler
async function handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    loginError.classList.add('hidden');

    try {
        const response = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (data.success) {
            authToken = data.data.token;
            currentUser = data.data.user.username;

            // Save to localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', currentUser);

            showDashboard();
        } else {
            showError(loginError, data.error || 'Giriş başarısız');
        }
    } catch (error) {
        showError(loginError, 'Sunucuya bağlanılamadı: ' + error.message);
    }
}

// Logout Handler
function handleLogout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');

    loginSection.classList.add('active');
    dashboardSection.classList.remove('active');
    loginForm.reset();
}

// Show Dashboard
async function showDashboard() {
    currentUserSpan.textContent = currentUser;
    loginSection.classList.remove('active');
    dashboardSection.classList.add('active');

    await loadBots();
}

// Load Bots
async function loadBots() {
    botsList.innerHTML = '<div class="loading">Botlar yükleniyor...</div>';

    try {
        const response = await fetch(`${API_BASE}/api/bots`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const data = await response.json();

        if (data.success) {
            bots = data.data;
            renderBots();
        } else {
            botsList.innerHTML = `<div class="error">Botlar yüklenemedi: ${data.error}</div>`;
        }
    } catch (error) {
        botsList.innerHTML = `<div class="error">Sunucuya bağlanılamadı: ${error.message}</div>`;
    }
}

// Render Bots
function renderBots() {
    if (bots.length === 0) {
        botsList.innerHTML = '<div class="loading">Henüz bot yok</div>';
        return;
    }

    botsList.innerHTML = bots.map(bot => `
        <div class="bot-card">
            <div class="bot-header">
                <div class="bot-name">${escapeHtml(bot.name)}</div>
                <div class="bot-description">${escapeHtml(bot.description || 'Açıklama yok')}</div>
            </div>
            
            <div class="bot-info">
                <div>
                    <strong>ID:</strong> <span class="api-key">${escapeHtml(bot.id)}</span>
                </div>
                <div>
                    <strong>API Key:</strong> <span class="api-key">${escapeHtml(bot.apiKey)}</span>
                </div>
                <div>
                    <strong>Durum:</strong> 
                    <span class="badge ${bot.isActive ? 'active' : 'inactive'}">
                        ${bot.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                </div>
            </div>
            
            <div class="bot-actions">
                <button 
                    class="btn btn-success" 
                    onclick="executeBot('${bot.apiKey}', '${escapeHtml(bot.name)}')"
                    ${!bot.isActive ? 'disabled' : ''}
                >
                    🚀 Çalıştır
                </button>
            </div>
        </div>
    `).join('');
}

// Execute Bot
async function executeBot(apiKey, botName) {
    const requestUrl = `${API_BASE}/api/bots/execute`;
    const requestBody = {
        apiKey: apiKey,
        shell: 'bash',
        timeout: 30000
    };

    // Show execution details
    executionDetails.classList.remove('hidden');
    document.getElementById('requestUrl').textContent = requestUrl;
    document.getElementById('requestBody').textContent = JSON.stringify(requestBody, null, 2);
    document.getElementById('responseStatus').textContent = 'İşleniyor...';
    document.getElementById('responseStatus').className = 'badge';
    document.getElementById('responseData').textContent = 'Bekleniyor...';
    document.getElementById('executionOutput').textContent = '';
    document.getElementById('executionError').textContent = '';

    // Scroll to execution details
    executionDetails.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
        const startTime = Date.now();

        const response = await fetch(requestUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        const responseTime = Date.now() - startTime;

        // Response düz text olarak gelir
        const textResponse = await response.text();

        // Update response status
        const statusBadge = document.getElementById('responseStatus');
        if (response.ok) {
            statusBadge.textContent = `✅ Success (${responseTime}ms)`;
            statusBadge.className = 'badge success';
        } else {
            statusBadge.textContent = `❌ Error ${response.status} (${responseTime}ms)`;
            statusBadge.className = 'badge error';
        }

        // Update response data (raw text)
        document.getElementById('responseData').textContent = textResponse;

        // Update execution output
        if (response.ok) {
            document.getElementById('executionOutput').textContent =
                `=== Bot Output ===\n${textResponse}`;
        } else {
            document.getElementById('executionError').textContent =
                `=== Error ===\n${textResponse}`;
        }

    } catch (error) {
        const statusBadge = document.getElementById('responseStatus');
        statusBadge.textContent = '❌ Network Error';
        statusBadge.className = 'badge error';

        document.getElementById('responseData').textContent = `Error: ${error.message}`;
        document.getElementById('executionError').textContent = `Network Error: ${error.message}`;
    }
}

// Utility Functions
function showError(element, message) {
    element.textContent = message;
    element.classList.remove('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
