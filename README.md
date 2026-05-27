# Chill With DMS Closed Page

Trang tĩnh thay thế cho `https://chillwithdms.io.vn/`.

## Chạy local

```powershell
python -m http.server 4173
```

Mở `http://127.0.0.1:4173`.

## Kiểm tra

```powershell
node --test tests/page-contract.test.mjs
```

## Deploy Cloudflare Pages

- Framework preset: `None`
- Build command: để trống
- Build output directory: `/`
- Production branch: `main`

Sau khi deploy, vào Cloudflare Pages, thêm custom domain `chillwithdms.io.vn` và làm theo DNS record Cloudflare yêu cầu.
