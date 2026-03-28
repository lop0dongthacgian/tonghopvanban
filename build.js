// build.js - Script chạy trên Netlify để tạo config từ biến môi trường
const fs = require('fs');

// Lấy API key từ biến môi trường Netlify
const apiKey = process.env.SMMRY_API_KEY || 'YOUR_API_KEY_HERE';

// Nội dung file config.js
const configContent = `// File được tạo tự động bởi Netlify build process
// KHÔNG CHỈNH SỬA TRỰC TIẾP - Thay đổi API key trong Netlify Environment Variables

window.APP_CONFIG = {
    SMMRY_API_KEY: "${apiKey}",
    SMMRY_API_URL: "https://api.smmry.com/",
    MAX_SENTENCES: 5,
    REQUEST_DELAY_MS: 10000,
    APP_NAME: "Tổng hợp văn bản - Tóm tắt AI",
    APP_VERSION: "2.0.0"
};

console.log('✅ Config loaded from Netlify environment');
`;

// Ghi file config.js
fs.writeFileSync('config.js', configContent);
console.log('✅ Đã tạo config.js với API key từ biến môi trường');
console.log(`📌 API Key: ${apiKey === 'YOUR_API_KEY_HERE' ? '⚠️ CHƯA CẤU HÌNH - Dùng fallback' : '✅ Đã cấu hình'}`);