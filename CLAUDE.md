# First Crack — Agent Instructions

## Project Overview
First Crack adalah editorial-grade web app berbasis Next.js 14 App Router + TypeScript.
Stack visual: Three.js, GSAP ScrollTrigger, Lenis, custom GLSL shaders.
CMS: Notion Database via official Notion API.

Jangan ubah apapun di luar scope task yang diberikan. Proyek ini sangat visual-sensitive —
satu perubahan di globals.css atau layout.tsx bisa merusak seluruh visual system.

---

## Task: Setup Notion CMS Integration

### Tujuan
Integrasikan Notion sebagai data source untuk Library section. Fetch data beans dari
Notion Database, tampilkan di halaman `/library`. Gunakan ISR dengan revalidasi 60 detik.

### Prasyarat (sudah dilakukan manual oleh owner)
- Notion Database sudah dibuat dengan kolom berikut:
  - `Name` → Title
  - `Roaster` → Text
  - `Region` → Text
  - `Producer` → Text
  - `Altitude` → Text
  - `Variety` → Text
  - `Process` → Select
  - `Roast For` → Select
  - `Tasting Notes` → Text
  - `Roaster Link` → URL
  - `Published` → Checkbox
- Environment variables sudah tersedia:
  - `NOTION_TOKEN` — Internal Integration Token dari notion.so/my-integrations
  - `NOTION_DATABASE_ID` — ID database dari URL Notion

### Langkah yang harus dilakukan agent (berurutan)

#### Step 1 — Install dependency
```bash
npm install @notionhq/client
```
Tidak ada dependency lain yang perlu ditambahkan.

#### Step 2 — Buat file `.env.local`
Cek apakah `.env.local` sudah ada. Jika sudah ada, APPEND baris berikut tanpa
menghapus isi yang lama. Jika belum ada, buat baru.

```
NOTION_TOKEN=your_token_here
NOTION_DATABASE_ID=your_database_id_here
```

Tambahkan `.env.local` ke `.gitignore` jika belum ada.

#### Step 3 — Buat Notion client singleton
Buat file baru: `lib/notion.ts`

```typescript
import { Client } from '@notionhq/client'

export const notion = new Client({
  auth: process.env.NOTION_TOKEN,
})

export const DATABASE_ID = process.env.NOTION_DATABASE_ID!
```

#### Step 4 — Buat type definition untuk Bean
Buat file baru: `lib/types/bean.ts`

```typescript
export type Bean = {
  id: string
  name: string
  roaster: string
  region: string
  producer: string
  altitude: string
  variety: string
  process: string
  roastFor: string
  tastingNotes: string
  roasterLink: string
  published: boolean
}
```

#### Step 5 — Buat data fetching function
Buat file baru: `lib/getBeans.ts`

```typescript
import { notion, DATABASE_ID } from './notion'
import { Bean } from './types/bean'
import { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints'

function extractText(prop: any): string {
  if (!prop) return ''
  if (prop.type === 'title') return prop.title?.[0]?.plain_text ?? ''
  if (prop.type === 'rich_text') return prop.rich_text?.[0]?.plain_text ?? ''
  if (prop.type === 'select') return prop.select?.name ?? ''
  if (prop.type === 'url') return prop.url ?? ''
  if (prop.type === 'checkbox') return prop.checkbox
  return ''
}

export async function getBeans(): Promise<Bean[]> {
  const response = await notion.databases.query({
    database_id: DATABASE_ID,
    filter: {
      property: 'Published',
      checkbox: { equals: true },
    },
    sorts: [{ property: 'Name', direction: 'ascending' }],
  })

  return response.results
    .filter((page): page is PageObjectResponse => 'properties' in page)
    .map((page) => {
      const p = page.properties
      return {
        id: page.id,
        name: extractText(p['Name']),
        roaster: extractText(p['Roaster']),
        region: extractText(p['Region']),
        producer: extractText(p['Producer']),
        altitude: extractText(p['Altitude']),
        variety: extractText(p['Variety']),
        process: extractText(p['Process']),
        roastFor: extractText(p['Roast For']),
        tastingNotes: extractText(p['Tasting Notes']),
        roasterLink: extractText(p['Roaster Link']),
        published: extractText(p['Published']) as unknown as boolean,
      }
    })
}
```

#### Step 6 — Buat Library page (Server Component)
Buat file baru: `app/library/page.tsx`

```typescript
import { getBeans } from '@/lib/getBeans'
import { Bean } from '@/lib/types/bean'

export const revalidate = 60 // ISR: regenerate setiap 60 detik

export default async function LibraryPage() {
  const beans = await getBeans()

  return (
    <main>
      <section id="library">
        <h2>The Library</h2>
        <p>A growing list of beans from across the archipelago.</p>
        <ul>
          {beans.map((bean: Bean) => (
            <li key={bean.id}>
              <strong>{bean.name}</strong>
              <span>{bean.region} · {bean.process}</span>
              <span>By {bean.roaster}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
```

CATATAN PENTING: Ini adalah placeholder page yang fungsional untuk verifikasi data.
Styling dan visual design Library akan dikerjakan terpisah oleh owner. Jangan tambahkan
styling apapun selain struktur HTML semantik yang benar.

#### Step 7 — Verifikasi
Jalankan dev server dan verifikasi:
```bash
npm run dev
```

Buka `http://localhost:3000/library` di browser. Konfirmasi:
- [ ] Halaman load tanpa error
- [ ] Data beans muncul dari Notion (jika database sudah diisi)
- [ ] Console tidak ada error terkait Notion API atau missing env vars

Jika ada error `NOTION_TOKEN` atau `NOTION_DATABASE_ID` undefined, berarti
`.env.local` belum diisi dengan nilai yang benar. Laporkan ke owner untuk diisi manual.

#### Step 8 — Laporkan hasil
Setelah verifikasi berhasil, buat laporan singkat:
- File apa saja yang dibuat
- Apakah data berhasil fetch dari Notion
- Apa yang perlu dilakukan owner selanjutnya (isi env vars jika belum, dll)

---

## Yang TIDAK boleh dilakukan agent
- Jangan ubah `app/globals.css`
- Jangan ubah `app/layout.tsx`
- Jangan ubah file apapun di `components/Hero/`, `components/Discovery/`
- Jangan ubah file apapun di `lib/shaders/`
- Jangan install dependency selain `@notionhq/client`
- Jangan deploy atau push ke git

---

## Konteks tambahan
Setelah setup ini selesai dan diverifikasi, owner akan mengerjakan visual Library
(styling, card design, detail view, animasi) secara terpisah menggunakan design system
yang sudah ada di `app/globals.css`. Data layer dan visual layer dikerjakan terpisah.
