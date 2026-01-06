# Reb Bot API

Node.js tabanlı JWT korumalı Bot Execution API

## 🚀 Kurulum

```bash
cd api
npm install
cp .env.example .env
npm run dev
```

## 📡 API Endpoints

### Authentication

#### POST /api/auth/login
Kullanıcı girişi yapın ve JWT token alın.

**Request:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "username": "admin",
      "email": "admin@rebbot.com",
      "role": "admin"
    }
  }
}
```

### Bots (Authenticated)

Tüm bot endpoint'leri için header'da token gereklidir:
```
Authorization: Bearer <token>
```

#### GET /api/bots
Tüm botları ve API key'lerini listele.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "name": "Test Bot",
      "description": "Örnek bot",
      "apiKey": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "isActive": true,
      "createdAt": "2024-01-06T12:00:00.000Z"
    }
  ]
}
```

#### POST /api/bots/execute
Bot çalıştır (API key ile).

**Request:**
```json
{
  "apiKey": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "shell": "bash",
  "timeout": 30000
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "botId": "123e4567-e89b-12d3-a456-426614174000",
    "botName": "Test Bot",
    "exitCode": 0,
    "output": "Merhaba!\n",
    "error": "",
    "success": true,
    "executedAt": "2024-01-06T12:05:00.000Z"
  }
}
```

#### POST /api/bots/stop
Çalışan botu durdur.

**Request:**
```json
{
  "apiKey": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

#### GET /api/bots/status/:apiKey
Bot'un çalışma durumunu kontrol et.

**Response:**
```json
{
  "success": true,
  "data": {
    "isRunning": false
  }
}
```

#### POST /api/bots/regenerate-key/:botId
Bot için yeni API key oluştur.

**Response:**
```json
{
  "success": true,
  "data": {
    "apiKey": "new-uuid-key-here"
  }
}
```

## 🔐 Varsayılan Kullanıcılar

| Username | Password | Role  |
|----------|----------|-------|
| admin    | admin123 | admin |
| demo     | demo123  | user  |

## 🛠️ Environment Variables

```env
PORT=3000
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
ENCRYPTION_KEY=your-encryption-key
BOT_DATA_PATH=../bots
```

## 📝 Örnek Kullanım

```bash
# 1. Login yap
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# 2. Botları listele
curl http://localhost:3000/api/bots \
  -H "Authorization: Bearer <your-token>"

# 3. Bot çalıştır
curl -X POST http://localhost:3000/api/bots/execute \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"bot-api-key-here"}'
```
