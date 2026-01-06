/**
 * Ana Uygulama Modülü - Terminal Tabanlı Bot Yönetimi
 */

class App {
    constructor() {
        this.bots = [];
        this.currentBot = null;
        this.hasUnsavedChanges = false;
        this.isRunning = false;

        this.init();
    }

    async init() {
        // Platform kontrolü
        this.setupPlatform();

        // Modal listeners
        setupModalListeners();

        // Element referansları
        this.cacheElements();

        // Event listeners
        this.setupEventListeners();

        // Botları yükle
        await this.loadBots();

        // Terminal output listener
        this.setupTerminalOutputListener();

        console.log('🤖 Reb Bot Terminal Engine başlatıldı');
    }

    setupPlatform() {
        // macOS'ta title bar gizle
        if (window.platform?.isMac) {
            document.getElementById('title-bar').classList.add('mac-hidden');
        }
    }

    cacheElements() {
        // Sidebar
        this.botList = document.getElementById('bot-list');
        this.searchInput = document.getElementById('search-bots');

        // Main content
        this.welcomeScreen = document.getElementById('welcome-screen');
        this.botEditor = document.getElementById('bot-editor');

        // Editor elements
        this.editorBotIcon = document.getElementById('editor-bot-icon');
        this.editorBotName = document.getElementById('editor-bot-name');
        this.editorBotDesc = document.getElementById('editor-bot-desc');
        this.botApiKey = document.getElementById('bot-api-key');
        this.btnCopyApiKey = document.getElementById('btn-copy-api-key');

        // Terminal elements
        this.terminalCode = document.getElementById('terminal-code');
        this.terminalOutput = document.getElementById('terminal-output');
        this.lineNumbers = document.getElementById('line-numbers');
        this.executionStatus = document.getElementById('execution-status');
        this.variablesList = document.getElementById('variables-list');
        this.lastExecution = document.getElementById('last-execution');

        // Buttons
        this.btnRun = document.getElementById('btn-run-bot');
        this.btnStop = document.getElementById('btn-stop-bot');

        // Schedule
        this.scheduleType = document.getElementById('schedule-type');
        this.scheduleValue = document.getElementById('schedule-value');
    }

    setupEventListeners() {
        // Bot ekleme butonları
        document.getElementById('btn-add-bot').addEventListener('click', () => this.showCreateBotModal());
        document.getElementById('btn-create-first-bot')?.addEventListener('click', () => this.showCreateBotModal());
        document.getElementById('btn-welcome-create').addEventListener('click', () => this.showCreateBotModal());

        // Bot oluşturma modal
        document.getElementById('btn-cancel-create').addEventListener('click', () => closeModal('modal-create-bot'));
        document.getElementById('btn-confirm-create').addEventListener('click', () => this.createBot());

        // İkon seçici
        document.querySelectorAll('#icon-picker .icon-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('#icon-picker .icon-option').forEach(o => o.classList.remove('selected'));
                e.target.classList.add('selected');
            });
        });

        // Renk seçici
        document.querySelectorAll('#color-picker .color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                document.querySelectorAll('#color-picker .color-option').forEach(o => o.classList.remove('selected'));
                e.target.classList.add('selected');
            });
        });

        // Bot arama
        this.searchInput.addEventListener('input', debounce((e) => {
            this.filterBots(e.target.value);
        }, 300));

        // İçe aktarma
        document.getElementById('btn-import-bot').addEventListener('click', () => this.importBot());

        // Editor toolbar
        document.getElementById('btn-save-bot').addEventListener('click', () => this.saveCurrentBot());
        document.getElementById('btn-export-bot').addEventListener('click', () => this.exportCurrentBot());
        document.getElementById('btn-delete-bot').addEventListener('click', () => this.showDeleteConfirm());

        // API key kopyalama
        this.btnCopyApiKey.addEventListener('click', () => this.copyApiKey());

        // Editor bot bilgileri değişikliği
        this.editorBotName.addEventListener('change', () => {
            if (this.currentBot) {
                this.currentBot.name = this.editorBotName.value;
                this.hasUnsavedChanges = true;
                this.renderBotList();
            }
        });

        this.editorBotDesc.addEventListener('change', () => {
            if (this.currentBot) {
                this.currentBot.description = this.editorBotDesc.value;
                this.hasUnsavedChanges = true;
            }
        });

        // Terminal kod değişikliği
        this.terminalCode.addEventListener('input', () => {
            this.hasUnsavedChanges = true;
            this.updateLineNumbers();
        });

        this.terminalCode.addEventListener('scroll', () => {
            this.lineNumbers.scrollTop = this.terminalCode.scrollTop;
        });

        // Tab tuşu desteği
        this.terminalCode.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.terminalCode.selectionStart;
                const end = this.terminalCode.selectionEnd;
                const value = this.terminalCode.value;
                this.terminalCode.value = value.substring(0, start) + '  ' + value.substring(end);
                this.terminalCode.selectionStart = this.terminalCode.selectionEnd = start + 2;
                this.updateLineNumbers();
            }
        });

        // Komut yardımı tıklama
        document.querySelectorAll('.help-item').forEach(item => {
            item.addEventListener('click', () => {
                const snippet = item.dataset.snippet;
                if (snippet) {
                    this.insertSnippet(snippet.replace(/\\n/g, '\n'));
                }
            });
        });

        // Çalıştır/Durdur butonları
        this.btnRun.addEventListener('click', () => this.executeBot());
        this.btnStop.addEventListener('click', () => this.stopBot());

        // Output temizle
        document.getElementById('btn-clear-output')?.addEventListener('click', () => {
            this.terminalOutput.innerHTML = '';
        });

        // Değişken ekleme
        document.getElementById('btn-add-variable').addEventListener('click', () => this.showAddVariableModal());
        document.getElementById('btn-cancel-variable')?.addEventListener('click', () => closeModal('modal-add-variable'));
        document.getElementById('btn-confirm-variable')?.addEventListener('click', () => this.addVariable());

        // Zamanlama
        this.scheduleType.addEventListener('change', () => {
            this.scheduleValue.disabled = this.scheduleType.value === 'manual';
            if (this.currentBot) {
                this.currentBot.schedule = {
                    type: this.scheduleType.value,
                    value: this.scheduleValue.value
                };
                this.hasUnsavedChanges = true;
            }
        });

        this.scheduleValue.addEventListener('change', () => {
            if (this.currentBot) {
                this.currentBot.schedule = {
                    type: this.scheduleType.value,
                    value: this.scheduleValue.value
                };
                this.hasUnsavedChanges = true;
            }
        });

        // Silme onay modal
        document.getElementById('btn-cancel-delete').addEventListener('click', () => closeModal('modal-confirm-delete'));
        document.getElementById('btn-confirm-delete').addEventListener('click', () => this.deleteCurrentBot());

        // Kapatmadan önce uyar
        window.addEventListener('beforeunload', (e) => {
            if (this.hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = '';
            }
        });
    }

    setupTerminalOutputListener() {
        window.terminalAPI.onOutput((data) => {
            const span = document.createElement('span');
            span.className = data.type;
            span.textContent = data.data;
            this.terminalOutput.appendChild(span);
            this.terminalOutput.scrollTop = this.terminalOutput.scrollHeight;
        });
    }

    updateLineNumbers() {
        const lines = this.terminalCode.value.split('\n').length;
        let numbers = '';
        for (let i = 1; i <= lines; i++) {
            numbers += i + '\n';
        }
        this.lineNumbers.textContent = numbers;
    }

    insertSnippet(snippet) {
        const start = this.terminalCode.selectionStart;
        const end = this.terminalCode.selectionEnd;
        const value = this.terminalCode.value;

        this.terminalCode.value = value.substring(0, start) + snippet + value.substring(end);
        this.terminalCode.selectionStart = this.terminalCode.selectionEnd = start + snippet.length;
        this.terminalCode.focus();
        this.updateLineNumbers();
        this.hasUnsavedChanges = true;
    }

    // ==================== BOT YÖNETİMİ ====================

    async loadBots() {
        try {
            this.bots = await window.botAPI.getAllBots();
            this.renderBotList();
        } catch (error) {
            console.error('Botlar yüklenemedi:', error);
            showToast('Botlar yüklenirken hata oluştu', 'error');
        }
    }

    renderBotList() {
        if (this.bots.length === 0) {
            this.botList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">🤖</span>
          <p>Henüz bot oluşturmadınız</p>
          <button id="btn-create-first-bot" class="btn-primary">
            İlk Botunuzu Oluşturun
          </button>
        </div>
      `;

            document.getElementById('btn-create-first-bot')?.addEventListener('click', () => this.showCreateBotModal());
            return;
        }

        this.botList.innerHTML = this.bots.map(bot => `
      <div class="bot-item ${this.currentBot?.id === bot.id ? 'active' : ''}" data-bot-id="${bot.id}">
        <div class="bot-item-icon" style="background: ${bot.color}20; color: ${bot.color}">
          ${bot.icon}
        </div>
        <div class="bot-item-info">
          <div class="bot-item-name">${escapeHtml(bot.name)}</div>
          <div class="bot-item-desc">${escapeHtml(bot.description) || 'Açıklama yok'}</div>
        </div>
      </div>
    `).join('');

        // Event listeners
        this.botList.querySelectorAll('.bot-item').forEach(item => {
            item.addEventListener('click', () => this.selectBot(item.dataset.botId));

            item.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showBotContextMenu(e, item.dataset.botId);
            });
        });
    }

    filterBots(searchTerm) {
        const term = searchTerm.toLowerCase().trim();

        document.querySelectorAll('.bot-item').forEach(item => {
            const name = item.querySelector('.bot-item-name').textContent.toLowerCase();
            const desc = item.querySelector('.bot-item-desc').textContent.toLowerCase();

            if (name.includes(term) || desc.includes(term)) {
                item.style.display = '';
            } else {
                item.style.display = 'none';
            }
        });
    }

    showBotContextMenu(e, botId) {
        const bot = this.bots.find(b => b.id === botId);
        if (!bot) return;

        showContextMenu(e.clientX, e.clientY, [
            { icon: '📝', label: 'Düzenle', onClick: () => this.selectBot(botId) },
            { icon: '📋', label: 'Kopyala', onClick: () => this.duplicateBot(botId) },
            { icon: '📤', label: 'Dışa Aktar', onClick: () => this.exportBot(botId) },
            { divider: true },
            { icon: '🗑️', label: 'Sil', danger: true, onClick: () => this.deleteBot(botId) }
        ]);
    }

    async selectBot(botId) {
        if (this.hasUnsavedChanges) {
            const confirm = window.confirm('Kaydedilmemiş değişiklikler var. Devam etmek istiyor musunuz?');
            if (!confirm) return;
        }

        try {
            const bot = await window.botAPI.loadBot(botId);
            this.currentBot = bot;
            this.hasUnsavedChanges = false;

            // UI güncelle
            this.renderBotList();
            this.showEditor();

            // Editor bilgilerini doldur
            this.editorBotIcon.textContent = bot.icon;
            this.editorBotIcon.style.background = `${bot.color}20`;
            this.editorBotIcon.style.color = bot.color;
            this.editorBotName.value = bot.name;
            this.editorBotDesc.value = bot.description || '';

            // API key'i göster
            this.botApiKey.textContent = bot.apiKey || 'Yok';

            // Terminal kodunu yükle
            this.terminalCode.value = bot.code || '';
            this.updateLineNumbers();

            // Değişkenleri yükle
            this.renderVariables(bot.variables || []);

            // Zamanlamayı yükle
            if (bot.schedule) {
                this.scheduleType.value = bot.schedule.type || 'manual';
                this.scheduleValue.value = bot.schedule.value || '';
                this.scheduleValue.disabled = bot.schedule.type === 'manual';
            } else {
                this.scheduleType.value = 'manual';
                this.scheduleValue.value = '';
                this.scheduleValue.disabled = true;
            }

            // Son çalışma bilgisi
            this.updateLastExecution(bot.lastExecution);

            // Output temizle
            this.terminalOutput.innerHTML = '$ Kodu çalıştırmak için "▶️ Çalıştır" butonuna tıklayın\n';
            this.clearStatus();

        } catch (error) {
            console.error('Bot yüklenemedi:', error);
            showToast('Bot yüklenirken hata oluştu', 'error');
        }
    }

    renderVariables(variables) {
        if (!variables || variables.length === 0) {
            this.variablesList.innerHTML = '<p class="hint" style="font-size: 12px; text-align: center; padding: 10px;">Değişken yok</p>';
            return;
        }

        this.variablesList.innerHTML = variables.map(v => `
      <div class="variable-item" data-name="${escapeHtml(v.name)}">
        <div class="variable-info">
          <span class="variable-name">$${escapeHtml(v.name)}</span>
          <span class="variable-value">${escapeHtml(v.value)}</span>
        </div>
        <button class="variable-delete" title="Sil">✕</button>
      </div>
    `).join('');

        // Delete event listeners
        this.variablesList.querySelectorAll('.variable-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const name = btn.closest('.variable-item').dataset.name;
                this.deleteVariable(name);
            });
        });

        // Click to insert
        this.variablesList.querySelectorAll('.variable-item').forEach(item => {
            item.addEventListener('click', () => {
                const name = item.dataset.name;
                this.insertSnippet(`$${name}`);
            });
        });
    }

    updateLastExecution(execution) {
        if (!execution) {
            this.lastExecution.innerHTML = '<p class="hint">Henüz çalıştırılmadı</p>';
            return;
        }

        this.lastExecution.innerHTML = `
      <div class="last-execution-info">
        <div class="label">Tarih:</div>
        <div class="value">${formatDate(execution.date)}</div>
        <div class="label" style="margin-top: 8px;">Süre:</div>
        <div class="value">${execution.duration}ms</div>
        <span class="status ${execution.success ? 'success' : 'error'}">
          ${execution.success ? '✓ Başarılı' : '✕ Hata'}
        </span>
      </div>
    `;
    }

    showEditor() {
        this.welcomeScreen.classList.add('hidden');
        this.botEditor.classList.remove('hidden');
    }

    showWelcome() {
        this.welcomeScreen.classList.remove('hidden');
        this.botEditor.classList.add('hidden');
        this.currentBot = null;
        this.renderBotList();
    }

    // ==================== BOT OLUŞTURMA ====================

    showCreateBotModal() {
        document.getElementById('new-bot-name').value = '';
        document.getElementById('new-bot-desc').value = '';

        document.querySelectorAll('#icon-picker .icon-option').forEach((o, i) => {
            o.classList.toggle('selected', i === 0);
        });
        document.querySelectorAll('#color-picker .color-option').forEach((o, i) => {
            o.classList.toggle('selected', i === 0);
        });

        openModal('modal-create-bot');
    }

    async createBot() {
        const name = document.getElementById('new-bot-name').value.trim();
        const description = document.getElementById('new-bot-desc').value.trim();
        const icon = document.querySelector('#icon-picker .icon-option.selected')?.dataset.icon || '🤖';
        const color = document.querySelector('#color-picker .color-option.selected')?.dataset.color || '#4a90d9';

        if (!name) {
            showToast('Bot adı gerekli', 'warning');
            return;
        }

        try {
            const newBot = await window.botAPI.createBot({
                name,
                description,
                icon,
                color,
                code: '#!/bin/bash\n\n# Terminal kodunuzu buraya yazın\necho "Merhaba, ' + name + '!"\n',
                variables: [],
                schedule: { type: 'manual', value: '' }
            });

            closeModal('modal-create-bot');
            showToast('Bot oluşturuldu', 'success');

            await this.loadBots();
            this.selectBot(newBot.id);

        } catch (error) {
            console.error('Bot oluşturulamadı:', error);
            showToast('Bot oluşturulurken hata oluştu', 'error');
        }
    }

    // ==================== DEĞİŞKEN YÖNETİMİ ====================

    showAddVariableModal() {
        document.getElementById('var-name').value = '';
        document.getElementById('var-value').value = '';
        openModal('modal-add-variable');
    }

    addVariable() {
        const name = document.getElementById('var-name').value.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        const value = document.getElementById('var-value').value;

        if (!name) {
            showToast('Değişken adı gerekli', 'warning');
            return;
        }

        if (!this.currentBot.variables) {
            this.currentBot.variables = [];
        }

        // Aynı isimde varsa güncelle
        const existingIndex = this.currentBot.variables.findIndex(v => v.name === name);
        if (existingIndex !== -1) {
            this.currentBot.variables[existingIndex].value = value;
        } else {
            this.currentBot.variables.push({ name, value });
        }

        this.renderVariables(this.currentBot.variables);
        this.hasUnsavedChanges = true;
        closeModal('modal-add-variable');
        showToast('Değişken eklendi', 'success');
    }

    deleteVariable(name) {
        if (!this.currentBot.variables) return;

        this.currentBot.variables = this.currentBot.variables.filter(v => v.name !== name);
        this.renderVariables(this.currentBot.variables);
        this.hasUnsavedChanges = true;
    }

    // ==================== BOT KAYDETME ====================

    async saveCurrentBot() {
        if (!this.currentBot) return;

        try {
            this.currentBot.code = this.terminalCode.value;
            this.currentBot.schedule = {
                type: this.scheduleType.value,
                value: this.scheduleValue.value
            };

            await window.botAPI.updateBot(this.currentBot.id, this.currentBot);

            this.hasUnsavedChanges = false;
            showToast('Bot kaydedildi', 'success');

            await this.loadBots();

        } catch (error) {
            console.error('Bot kaydedilemedi:', error);
            showToast('Bot kaydedilirken hata oluştu', 'error');
        }
    }

    // ==================== BOT ÇALIŞTIRMA ====================

    setStatus(status, text) {
        this.executionStatus.className = 'execution-status ' + status;
        this.executionStatus.textContent = text;
    }

    clearStatus() {
        this.executionStatus.className = 'execution-status';
        this.executionStatus.textContent = '';
    }

    async executeBot() {
        if (!this.currentBot || this.isRunning) return;

        const code = this.terminalCode.value;
        if (!code.trim()) {
            showToast('Çalıştırılacak kod yok', 'warning');
            return;
        }

        // UI güncelle
        this.isRunning = true;
        this.btnRun.disabled = true;
        this.btnStop.disabled = false;
        this.terminalOutput.innerHTML = '';
        this.setStatus('running', '⏳ Çalışıyor...');

        // Komut satırını göster
        const cmdSpan = document.createElement('span');
        cmdSpan.className = 'command';
        cmdSpan.textContent = `$ Çalıştırılıyor...\n`;
        this.terminalOutput.appendChild(cmdSpan);

        try {
            const shell = document.getElementById('shell-type').value;
            const verbose = document.getElementById('opt-verbose').checked;

            const result = await window.terminalAPI.execute({
                code: verbose ? `set -x\n${code}` : code,
                shell,
                variables: this.currentBot.variables || [],
                botId: this.currentBot.id
            });

            // Sonucu göster
            if (result.success) {
                this.setStatus('success', `✓ Başarılı (${result.duration}ms)`);
                showToast('Bot başarıyla çalıştırıldı', 'success');
            } else {
                this.setStatus('error', `✕ Hata (kod: ${result.exitCode})`);
                showToast('Bot hata ile sonlandı', 'error');
            }

            // Son çalışma bilgisini güncelle
            this.currentBot.lastExecution = {
                date: new Date().toISOString(),
                duration: result.duration,
                success: result.success,
                exitCode: result.exitCode
            };
            this.updateLastExecution(this.currentBot.lastExecution);
            this.hasUnsavedChanges = true;

        } catch (error) {
            console.error('Bot çalıştırılamadı:', error);
            this.setStatus('error', '✕ Hata');

            const errSpan = document.createElement('span');
            errSpan.className = 'stderr';
            errSpan.textContent = `Hata: ${error.message}\n`;
            this.terminalOutput.appendChild(errSpan);
        } finally {
            this.isRunning = false;
            this.btnRun.disabled = false;
            this.btnStop.disabled = true;
        }
    }

    async stopBot() {
        if (!this.currentBot || !this.isRunning) return;

        try {
            await window.terminalAPI.stop(this.currentBot.id);

            this.setStatus('error', '⏹ Durduruldu');
            showToast('Bot durduruldu', 'warning');

            const stopSpan = document.createElement('span');
            stopSpan.className = 'stderr';
            stopSpan.textContent = '\n[Process durduruldu]\n';
            this.terminalOutput.appendChild(stopSpan);

        } catch (error) {
            console.error('Bot durdurulamadı:', error);
        } finally {
            this.isRunning = false;
            this.btnRun.disabled = false;
            this.btnStop.disabled = true;
        }
    }

    // ==================== BOT SİLME ====================

    showDeleteConfirm() {
        if (!this.currentBot) return;
        openModal('modal-confirm-delete');
    }

    async deleteCurrentBot() {
        if (!this.currentBot) return;

        try {
            await window.botAPI.deleteBot(this.currentBot.id);

            closeModal('modal-confirm-delete');
            showToast('Bot silindi', 'success');

            this.hasUnsavedChanges = false;
            await this.loadBots();
            this.showWelcome();

        } catch (error) {
            console.error('Bot silinemedi:', error);
            showToast('Bot silinirken hata oluştu', 'error');
        }
    }

    async deleteBot(botId) {
        if (!window.confirm('Bu botu silmek istediğinizden emin misiniz?')) return;

        try {
            await window.botAPI.deleteBot(botId);
            showToast('Bot silindi', 'success');

            if (this.currentBot?.id === botId) {
                this.hasUnsavedChanges = false;
                this.showWelcome();
            }

            await this.loadBots();

        } catch (error) {
            console.error('Bot silinemedi:', error);
            showToast('Bot silinirken hata oluştu', 'error');
        }
    }

    // ==================== BOT KOPYALAMA ====================

    async duplicateBot(botId) {
        try {
            const bot = await window.botAPI.loadBot(botId);

            const newBot = await window.botAPI.createBot({
                name: `${bot.name} (Kopya)`,
                description: bot.description,
                icon: bot.icon,
                color: bot.color,
                code: bot.code,
                variables: bot.variables,
                schedule: { type: 'manual', value: '' }
            });

            showToast('Bot kopyalandı', 'success');
            await this.loadBots();
            this.selectBot(newBot.id);

        } catch (error) {
            console.error('Bot kopyalanamadı:', error);
            showToast('Bot kopyalanırken hata oluştu', 'error');
        }
    }

    // ==================== İÇE/DIŞA AKTARMA ====================

    async exportCurrentBot() {
        if (!this.currentBot) return;
        await this.exportBot(this.currentBot.id);
    }

    async exportBot(botId) {
        try {
            const result = await window.botAPI.exportBot(botId);

            if (result.success) {
                showToast('Bot dışa aktarıldı', 'success');
            }
        } catch (error) {
            console.error('Bot dışa aktarılamadı:', error);
            showToast('Bot dışa aktarılırken hata oluştu', 'error');
        }
    }

    async importBot() {
        try {
            const result = await window.botAPI.importBot();

            if (result.success) {
                showToast('Bot içe aktarıldı', 'success');
                await this.loadBots();
                this.selectBot(result.bot.id);
            }
        } catch (error) {
            console.error('Bot içe aktarılamadı:', error);
            showToast('Bot içe aktarılırken hata oluştu', 'error');
        }
    }

    /**
     * API key'i kopyala
     */
    copyApiKey() {
        if (!this.currentBot || !this.currentBot.apiKey) {
            showToast('API key bulunamadı', 'error');
            return;
        }

        // Clipboard API ile kopyala
        navigator.clipboard.writeText(this.currentBot.apiKey).then(() => {
            showToast('API key kopyalandı', 'success');
            // Butona feedback
            const originalText = this.btnCopyApiKey.textContent;
            this.btnCopyApiKey.textContent = '✓';
            setTimeout(() => {
                this.btnCopyApiKey.textContent = originalText;
            }, 1500);
        }).catch(err => {
            console.error('Kopyalama hatası:', err);
            showToast('Kopyalama başarısız', 'error');
        });
    }
}

// Uygulama başlat
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new App();
});
