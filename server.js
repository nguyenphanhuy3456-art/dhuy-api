const express = require('express');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DB_FILE = './keys_db.json';

// Khởi tạo 5 Key ban đầu
if (!fs.existsSync(DB_FILE)) {
    const initialKeys = {
        "1T-DhuyPanel-09K": { used: false, deviceId: null, expireDate: null },
        "1T-DhuyPanel-16H": { used: false, deviceId: null, expireDate: null },
        "1T-DhuyPanel-21F": { used: false, deviceId: null, expireDate: null },
        "1T-DhuyPanel-31Z": { used: false, deviceId: null, expireDate: null },
        "1T-DhuyPanel-55V": { used: false, deviceId: null, expireDate: null }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialKeys, null, 2));
}

const getDB = () => JSON.parse(fs.readFileSync(DB_FILE));
const saveDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// API 1: Check Key từ App APK
app.post('/api/check-key', (req, res) => {
    const { key, deviceId } = req.body;
    let db = getDB();

    if (!db[key]) {
        return res.status(400).json({ success: false, message: "Key không tồn tại!" });
    }

    let keyData = db[key];
    let now = Date.now();

    if (!keyData.used) {
        // Kích hoạt lần đầu
        keyData.used = true;
        keyData.deviceId = deviceId;
        keyData.expireDate = now + (7 * 24 * 60 * 60 * 1000); // 7 ngày
        saveDB(db);
        return res.json({ success: true, message: "Kích hoạt thành công! Hạn 7 ngày." });
    } else {
        // Đã dùng rồi, check xem có đúng máy không
        if (keyData.deviceId !== deviceId) {
            return res.status(403).json({ success: false, message: "Key đã bị khóa trên thiết bị khác!" });
        }
        // Check hạn sử dụng
        if (now > keyData.expireDate) {
            return res.status(403).json({ success: false, message: "Key đã hết hạn!" });
        }
        return res.json({ success: true, message: "Đăng nhập thành công!" });
    }
});

// API 2: Lấy toàn bộ data cho Web Dashboard
app.get('/api/dashboard', (req, res) => {
    let db = getDB();
    let result = [];
    for (let k in db) {
        result.push({
            key: k,
            status: db[k].used ? (Date.now() > db[k].expireDate ? "Hết hạn" : "Đang dùng") : "Chưa dùng",
            deviceId: db[k].deviceId || "-",
            expireDate: db[k].expireDate ? new Date(db[k].expireDate).toLocaleString('vi-VN') : "-"
        });
    }
    res.json(result);
});

app.listen(3000, () => {
    console.log("🔥 DHUY KEY SERVER ĐANG CHẠY TẠI CỔNG 3000");
});
