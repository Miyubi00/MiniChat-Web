# MiniChat Web

Aplikasi chat web yang terhubung ke backend MiniChat API.

## Fitur

- Real-time chat menggunakan Socket.IO
- Autentikasi dengan JWT (access & refresh token)
- QR code login
- Manajemen percakapan
- Status pesan (terkirim, terkirim, dibaca)
- Indikator mengetik
- Edit & hapus pesan

## Teknologi

- React 19
- TypeScript
- Vite 8
- Axios
- Socket.IO Client
- Lucide React Icons
- QRCode React

## Setup Lokal

```bash
# Install dependencies
npm install

# Jalankan development server
npm run dev

# Build untuk production
npm run build

# Preview hasil build
npm run preview
```

## Konfigurasi Environment

Buat file `.env` di root proyek (opsional, default sudah diatur):

```env
# API Base URL (default: https://api.miyubi.my.id/api)
VITE_API_URL=https://api.miyubi.my.id/api
```

## Deploy ke Vercel

1. Push proyek ke GitHub
2. Import repository di [Vercel](https://vercel.com)
3. Framework preset: **Vite**
4. Build command: `npm run build`
5. Output directory: `dist`
6. Tambahkan environment variable `VITE_API_URL` jika diperlukan

## Struktur Proyek

```
src/
├── components/    # Komponen React
├── context/       # React Context
├── services/      # API & Socket services
├── types/         # TypeScript types
└── utils/         # Utility functions