# Panduan Membuat Project Laravel + React dari Nol (Empty Directory)

Panduan ini berisi tahapan lengkap untuk membuat dan mengonfigurasi project **Laravel + Inertia.js + React + Tailwind CSS** dari awal (folder kosong) menggunakan **Composer**, sesuai dengan stack yang digunakan pada project ini.

---

## Prasyarat Sistem (Prerequisites)

Pastikan tools berikut sudah terinstall di komputer:
- **PHP**: Minimal `^8.2` atau `^8.3+` (disarankan 8.4)
- **Composer**: Versi terbaru (`composer -V`)
- **Node.js & npm**: Node.js LTS (v18+ atau v20+) (`node -v` dan `npm -v`)

---

## METODE 1: Menggunakan Laravel Breeze (Rekomendasi — Sesuai Stack Project Ini)

Metode ini adalah cara paling cepat, rapi, dan terstandarisasi resmi oleh Laravel (menyediakan auth login/register, konfigurasi Inertia React, Vite, dan Tailwind CSS secara otomatis).

### Langkah 1: Buat Project Laravel Baru

Buka terminal dan pilih salah satu:

**Opsi A (Jika membuat folder baru):**
```bash
composer create-project laravel/laravel nama-project
cd nama-project
```

**Opsi B (Jika sudah berada di dalam folder kosong yang diinginkan):**
```bash
composer create-project laravel/laravel .
```

---

### Langkah 2: Install Laravel Breeze (Dev Dependency)

Install package resmi Laravel Breeze:
```bash
composer require laravel/breeze --dev
```

---

### Langkah 3: Eksekusi Scaffold Stack React

Jalankan perintah instalasi Breeze khusus untuk **React + Inertia**:
```bash
php artisan breeze:install react
```

Saat proses berjalan, terminal akan menanyakan beberapa opsi konfigurasi:
1. **Would you like any optional features?**
   - Pilihan: `Dark mode`, `TypeScript`, `Inertia SSR`.
   - *Rekomendasi (seperti project ini)*: Pilih `Dark mode` (atau tekan **Enter** untuk default tanpa SSR/TS jika menggunakan JavaScript biasa).
2. **Which testing framework do you prefer?**
   - Pilih `PHPUnit` (default project ini) atau `Pest`.

Perintah di atas secara otomatis akan:
- Mengonfigurasi `vite.config.js` dengan plugin `@vitejs/plugin-react`.
- Membuat root template `resources/views/app.blade.php`.
- Mengonfigurasi entry point `resources/js/app.jsx` dan komponen-komponen React di `resources/js/Pages/` serta `resources/js/Components/`.
- Memasang Tailwind CSS beserta `@tailwindcss/forms`.
- Mendaftarkan middleware `HandleInertiaRequests`.

---

### Langkah 4: Setup Environment & Database

1. Buka file `.env`. Tentukan tipe database yang digunakan:
   - **SQLite (Default bawaan Laravel terbaru):**
     ```env
     DB_CONNECTION=sqlite
     ```
   - **MySQL (Jika menggunakan XAMPP/MySQL lokal):**
     ```env
     DB_CONNECTION=mysql
     DB_HOST=127.0.0.1
     DB_PORT=3306
     DB_DATABASE=nama_database_anda
     DB_USERNAME=root
     DB_PASSWORD=
     ```

2. Jalankan migrasi tabel database:
   ```bash
   php artisan migrate
   ```

---

### Langkah 5: Install & Konfigurasi Laravel Boost (AI Guidelines & MCP)

Tambahkan Laravel Boost untuk panduan AI assistant:
```bash
composer require laravel/boost --dev
php artisan boost:install
```
**Pilihan saat prompt:**
- *Boost features*: Tekan **Enter** (`guidelines,skills,mcp`).
- *Integrations*: Pilih **None** (jika lokal) lalu tekan **Enter**.
- *AI agents*: Pilih AI yang digunakan (misal **Antigravity**, **Cursor**, atau **VS Code**).

---

### Langkah 6: Install Node Dependencies & Jalankan Project

1. Install dependensi JavaScript/React:
   ```bash
   npm install
   ```

2. Jalankan server aplikasi:

   **Cara Cepat (Sekaligus):**
   ```bash
   composer run dev
   ```

   **Atau Manual (Dua Terminal Terpisah):**
   - Terminal 1: `php artisan serve`
   - Terminal 2: `npm run dev`

3. Akses melalui browser di: **http://localhost:8000**

---

## METODE 2: Setup Manual Tanpa Starter Kit (Pure Laravel + Inertia React)

Gunakan metode ini jika **tidak ingin** ada halaman bawaan Breeze (seperti login/register) dan ingin menyusun struktur React murni dari nol.

### Langkah 1: Buat Project Laravel
```bash
composer create-project laravel/laravel nama-project
cd nama-project
```

### Langkah 2: Install Adapter Inertia Laravel (Backend)
```bash
composer require inertiajs/inertia-laravel
```

Generate middleware Inertia:
```bash
php artisan inertia:middleware
```

Daftarkan middleware ke `bootstrap/app.php`:
```php
->withMiddleware(function (Middleware $middleware) {
    $middleware->web(append: [
        \App\Http\Middleware\HandleInertiaRequests::class,
    ]);
})
```

### Langkah 3: Install Frontend Dependencies (React + Vite + Tailwind)
```bash
npm install react react-dom @inertiajs/react @vitejs/plugin-react
npm install -D tailwindcss postcss autoprefixer @tailwindcss/forms
npx tailwindcss init -p
```

### Langkah 4: Konfigurasi Tailwind CSS
Edit `tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
    './storage/framework/views/*.php',
    './resources/views/**/*.blade.php',
    './resources/js/**/*.jsx',
  ],
  theme: {
    extend: {},
  },
  plugins: [require('@tailwindcss/forms')],
}
```

Tambahkan direktif ke `resources/css/app.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Langkah 5: Konfigurasi `vite.config.js`
Ubah `vite.config.js` menjadi:
```javascript
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.jsx',
            refresh: true,
        }),
        react(),
    ],
});
```

### Langkah 6: Buat Template Root Blade
Buat file `resources/views/app.blade.php`:
```html
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
```

### Langkah 7: Inisialisasi React di `resources/js/app.jsx`
Buat/ganti file `resources/js/app.jsx`:
```jsx
import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(<App {...props} />);
    },
    progress: {
        color: '#4B5563',
    },
});
```

### Langkah 8: Buat Halaman React Pertama
Buat folder `resources/js/Pages` dan file `resources/js/Pages/Home.jsx`:
```jsx
export default function Home({ message }) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="bg-white p-8 rounded-lg shadow-md">
                <h1 className="text-2xl font-bold text-gray-800">Hello, Laravel + React!</h1>
                <p className="mt-2 text-gray-600">{message}</p>
            </div>
        </div>
    );
}
```

### Langkah 9: Routing di `routes/web.php`
Edit `routes/web.php`:
```php
use Inertia\Inertia;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return Inertia::render('Home', [
        'message' => 'Selamat datang di project Laravel React!',
    ]);
});
```

### Langkah 10: Jalankan Development Server
```bash
composer run dev
```
Buka browser di **http://localhost:8000**.
