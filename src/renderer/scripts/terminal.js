/**
 * Terminal Yönetim Modülü
 */

class TerminalManager {
    constructor() {
        this.codeEditor = document.getElementById('terminal-code');
        this.lineNumbers = document.getElementById('line-numbers');
        this.outputArea = document.getElementById('terminal-output');
        this.executionStatus = document.getElementById('execution-status');
        this.isRunning = false;

        this.init();
    }

    init() {
        // Satır numaralarını güncelle
        this.updateLineNumbers();

        // Code editor eventi
        this.codeEditor.addEventListener('input', () => {
            this.updateLineNumbers();
            this.onCodeChange();
        });

        this.codeEditor.addEventListener('scroll', () => {
            this.lineNumbers.scrollTop = this.codeEditor.scrollTop;
        });

        // Tab tuşu desteği
        this.codeEditor.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = this.codeEditor.selectionStart;
                const end = this.codeEditor.selectionEnd;
                const value = this.codeEditor.value;

                this.codeEditor.value = value.substring(0, start) + '  ' + value.substring(end);
                this.codeEditor.selectionStart = this.codeEditor.selectionEnd = start + 2;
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

        // Çıktı temizle
        document.getElementById('btn-clear-output')?.addEventListener('click', () => {
            this.clearOutput();
        });
    }

    updateLineNumbers() {
        const lines = this.codeEditor.value.split('\n').length;
        let numbers = '';
        for (let i = 1; i <= lines; i++) {
            numbers += i + '\n';
        }
        this.lineNumbers.textContent = numbers;
    }

    insertSnippet(snippet) {
        const start = this.codeEditor.selectionStart;
        const end = this.codeEditor.selectionEnd;
        const value = this.codeEditor.value;

        this.codeEditor.value = value.substring(0, start) + snippet + value.substring(end);
        this.codeEditor.selectionStart = this.codeEditor.selectionEnd = start + snippet.length;
        this.codeEditor.focus();
        this.updateLineNumbers();
        this.onCodeChange();
    }

    getCode() {
        return this.codeEditor.value;
    }

    setCode(code) {
        this.codeEditor.value = code || '';
        this.updateLineNumbers();
    }

    appendOutput(text, type = 'stdout') {
        const span = document.createElement('span');
        span.className = type;
        span.textContent = text;
        this.outputArea.appendChild(span);
        this.outputArea.scrollTop = this.outputArea.scrollHeight;
    }

    clearOutput() {
        this.outputArea.innerHTML = '';
    }

    setStatus(status, text) {
        this.executionStatus.className = 'execution-status ' + status;
        this.executionStatus.textContent = text;
    }

    clearStatus() {
        this.executionStatus.className = 'execution-status';
        this.executionStatus.textContent = '';
    }

    onCodeChange() {
        // App tarafından override edilecek
    }
}

// Global instance
let terminalManager;

document.addEventListener('DOMContentLoaded', () => {
    terminalManager = new TerminalManager();
});
