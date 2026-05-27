# Chill With DMS Closed Page

Trang tĩnh thay thế cho `https://chillwithdms.io.vn/`.

## Chạy local

```powershell
python -m http.server 4173
```

Mở `http://127.0.0.1:4173`.

## Kiểm tra

```powershell
npm test
```

## Deploy GitHub Pages

Repo đang dùng GitHub Pages với custom domain `chillwithdms.io.vn`.

## Bộ đếm lời chào

API bộ đếm chạy bằng Cloudflare Worker tại:

```text
https://chillwithdms-counter.chillwithdms.workers.dev
```

Schema D1 nằm ở `worker/schema.sql`. Deploy Worker:

```powershell
cd worker
npm install
npm run d1:migrate
npm run deploy
```
