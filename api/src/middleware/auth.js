const jwt = require('jsonwebtoken');

/**
 * JWT Token doğrulama middleware
 */
function authMiddleware(req, res, next) {
    try {
        // Token'ı header'dan al
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                error: 'Token bulunamadı. Authorization header gerekli.'
            });
        }

        // Bearer token formatı: "Bearer <token>"
        const token = authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : authHeader;

        // Token'ı doğrula
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Kullanıcı bilgisini request'e ekle
        req.user = decoded;

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                error: 'Token süresi dolmuş'
            });
        }

        return res.status(401).json({
            success: false,
            error: 'Geçersiz token'
        });
    }
}

module.exports = authMiddleware;
