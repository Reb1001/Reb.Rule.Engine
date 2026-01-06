/**
 * Yardımcı Fonksiyonlar
 */

// Toast bildirimi göster
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');

    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${message}</span>
  `;

    container.appendChild(toast);

    // 3 saniye sonra kaldır
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Benzersiz ID oluştur
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Tarih formatla
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Debounce fonksiyonu
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Deep clone
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

// HTML escape
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Operatör etiketleri
const operatorLabels = {
    equals: 'Eşittir',
    not_equals: 'Eşit Değildir',
    greater_than: 'Büyüktür',
    less_than: 'Küçüktür',
    greater_equal: 'Büyük Eşittir',
    less_equal: 'Küçük Eşittir',
    contains: 'İçerir',
    not_contains: 'İçermez',
    starts_with: 'İle Başlar',
    ends_with: 'İle Biter',
    is_empty: 'Boştur',
    is_not_empty: 'Boş Değildir'
};

// Aksiyon tipleri
const actionTypes = {
    log: {
        label: 'Log Yaz',
        icon: '📝',
        color: '#10b981',
        params: [
            { name: 'message', label: 'Mesaj', type: 'text', required: true }
        ]
    },
    http_request: {
        label: 'HTTP İstek',
        icon: '🌐',
        color: '#6366f1',
        params: [
            { name: 'url', label: 'URL', type: 'text', required: true },
            { name: 'method', label: 'Metot', type: 'select', options: ['GET', 'POST', 'PUT', 'DELETE'], required: true },
            { name: 'headers', label: 'Headers (JSON)', type: 'textarea', required: false },
            { name: 'body', label: 'Body (JSON)', type: 'textarea', required: false }
        ]
    },
    set_variable: {
        label: 'Değişken Ata',
        icon: '📦',
        color: '#f59e0b',
        params: [
            { name: 'variable', label: 'Değişken Adı', type: 'text', required: true },
            { name: 'value', label: 'Değer', type: 'text', required: true }
        ]
    },
    delay: {
        label: 'Bekle',
        icon: '⏱️',
        color: '#8b5cf6',
        params: [
            { name: 'duration', label: 'Süre (ms)', type: 'number', required: true }
        ]
    },
    alert: {
        label: 'Bildirim',
        icon: '🔔',
        color: '#ef4444',
        params: [
            { name: 'message', label: 'Mesaj', type: 'text', required: true }
        ]
    }
};

// Blok tipi -> Aksiyon tipi eşlemesi
const blockTypeToActionType = {
    'action-log': 'log',
    'action-http': 'http_request',
    'action-variable': 'set_variable',
    'action-delay': 'delay',
    'action-alert': 'alert'
};

// Operatör select HTML oluştur
function createOperatorSelect(selectedValue = 'equals') {
    let html = '<select class="condition-operator-select">';
    for (const [value, label] of Object.entries(operatorLabels)) {
        const selected = value === selectedValue ? 'selected' : '';
        html += `<option value="${value}" ${selected}>${label}</option>`;
    }
    html += '</select>';
    return html;
}

// Modal aç
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

// Modal kapat
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Modal event listeners
function setupModalListeners() {
    // Overlay tıklaması ile kapat
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', () => {
            overlay.closest('.modal').classList.add('hidden');
        });
    });

    // Close button ile kapat
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.add('hidden');
        });
    });

    // ESC tuşu ile kapat
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal:not(.hidden)').forEach(modal => {
                modal.classList.add('hidden');
            });
        }
    });
}

// Context menu kapat
function closeContextMenu() {
    const existingMenu = document.querySelector('.context-menu');
    if (existingMenu) {
        existingMenu.remove();
    }
}

// Context menu göster
function showContextMenu(x, y, items) {
    closeContextMenu();

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;

    items.forEach(item => {
        if (item.divider) {
            const divider = document.createElement('div');
            divider.className = 'context-menu-divider';
            menu.appendChild(divider);
        } else {
            const menuItem = document.createElement('div');
            menuItem.className = `context-menu-item ${item.danger ? 'danger' : ''}`;
            menuItem.innerHTML = `<span>${item.icon}</span> ${item.label}`;
            menuItem.addEventListener('click', () => {
                closeContextMenu();
                if (item.onClick) item.onClick();
            });
            menu.appendChild(menuItem);
        }
    });

    document.body.appendChild(menu);

    // Ekran dışına çıkmasını engelle
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
        menu.style.left = `${window.innerWidth - rect.width - 10}px`;
    }
    if (rect.bottom > window.innerHeight) {
        menu.style.top = `${window.innerHeight - rect.height - 10}px`;
    }

    // Dışına tıklayınca kapat
    setTimeout(() => {
        document.addEventListener('click', closeContextMenu, { once: true });
    }, 0);
}

// Varsayılan kural şablonu
function createDefaultRule(index = 1) {
    return {
        id: generateId(),
        name: `Kural ${index}`,
        condition: {
            field: '',
            operator: 'equals',
            value: ''
        },
        thenActions: [],
        elseActions: []
    };
}

// Varsayılan aksiyon şablonu
function createDefaultAction(type) {
    const actionDef = actionTypes[type];
    const params = {};

    actionDef.params.forEach(param => {
        params[param.name] = '';
    });

    return {
        id: generateId(),
        type: type,
        params: params
    };
}
