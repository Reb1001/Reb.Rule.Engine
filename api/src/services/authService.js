const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const USERS_FILE = path.join(__dirname, '../../config/users.json');

class AuthService {
    /**
     * Kullanıcıları yükle
     */
    async loadUsers() {
        try {
            const data = await fs.readFile(USERS_FILE, 'utf-8');
            const parsed = JSON.parse(data);
            return parsed.users || [];
        } catch (error) {
            console.error('Kullanıcılar yüklenemedi:', error);
            return [];
        }
    }

    /**
     * Kullanıcı doğrula ve token oluştur
     */
    async login(username, password) {
        const users = await this.loadUsers();
        const user = users.find(u => u.username === username);

        if (!user) {
            throw new Error('Kullanıcı bulunamadı');
        }

        // Şifre kontrolü (düz metin karşılaştırma)
        if (password !== user.password) {
            throw new Error('Geçersiz şifre');
        }

        // JWT token oluştur
        const token = jwt.sign(
            {
                username: user.username,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '24h'
            }
        );

        return {
            token,
            user: {
                username: user.username,
                email: user.email,
                role: user.role
            }
        };
    }

    /**
     * Yeni kullanıcı oluştur (helper - sadece development)
     */
    async hashPassword(password) {
        return await bcrypt.hash(password, 10);
    }
}

module.exports = new AuthService();
