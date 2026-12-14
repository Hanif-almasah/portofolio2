// Build situs statis: baca data/*.json -> tulis dist/index.html (+ sitemap, robots) dan salin aset.
// Dijalankan Vercel saat deploy (lihat vercel.json) dan bisa dijalankan lokal: `node build.mjs`.
// Tanpa dependensi eksternal.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');
const STATIC = ['style.css', 'cv-style.css', 'script.js', 'img', 'files', 'admin'];

// ---------------------------------------------------------------- data
function readJson(name) {
  const file = path.join(ROOT, 'data', name);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    console.error(`\nGagal membaca data/${name}: ${err.message}\nPeriksa format JSON-nya (koma, kutip, kurung).`);
    process.exit(1);
  }
}

const site = readJson('site.json');
const profile = readJson('profile.json');
const skills = readJson('skills.json');
const certs = readJson('certificates.json');
const projects = readJson('projects.json');
const riwayat = readJson('riwayat.json');
const activities = readJson('activities.json');

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Untuk nilai atribut: baris baru dipertahankan sebagai &#10; (dibaca script.js lewat dataset).
const attr = (s) => esc(s).replace(/\r?\n/g, '&#10;');

// Format teks CMS: ***tebal+miring***, **tebal**, *miring*, Enter = baris baru.
const rich = (s) => esc(s)
  .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/\r?\n/g, '<br>');

const asset = (p) => String(p ?? '').trim().replace(/^\/+/, '');

function safeUrl(u) {
  const v = String(u ?? '').trim();
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v) ? v : '#';
}

const base = String(site.url || '').replace(/\/+$/, '');
const list = (v) => (Array.isArray(v) ? v : []);

// ---------------------------------------------------------------- ukuran gambar (cegah layout shift)
function imageSize(rel) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    console.warn(`  ! gambar tidak ditemukan: ${rel}`);
    return null;
  }
  const ext = path.extname(rel).toLowerCase();
  try {
    const buf = fs.readFileSync(file);
    if (ext === '.png') return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (ext === '.webp') {
      const kind = buf.toString('ascii', 12, 16);
      if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
      if (kind === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
      }
      if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      let i = 2;
      while (i < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const m = buf[i + 1];
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
          return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
        }
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
  } catch { /* abaikan, tampil tanpa ukuran */ }
  return null;
}

// <img> dengan urutan atribut yang sama seperti markup sebelumnya.
function img(src, alt, { cls = '', priority = false } = {}) {
  const rel = asset(src);
  const size = imageSize(rel);
  const parts = [];
  if (size) {
    parts.push(`width="${size.w}"`, `height="${size.h}"`);
    parts.push(priority ? 'fetchpriority="high"' : 'loading="lazy"', 'decoding="async"');
  }
  if (cls) parts.push(`class="${cls}"`);
  parts.push(`src="${attr(rel)}"`, `alt="${attr(alt)}"`);
  return `<img ${parts.join(' ')}>`;
}

// ---------------------------------------------------------------- bagian halaman
function renderHead() {
  const canonical = `${base}/`;
  const ogImage = `${base}/${asset(site.og_image)}`;
  const sameAs = [profile.github, profile.linkedin, profile.instagram].filter(Boolean);
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.role,
    url: canonical,
    image: ogImage,
    sameAs,
    knowsAbout: list(site.knows_about),
  }).replace(/</g, '\\u003c');
  const title = esc(site.title);
  const desc = attr(site.description);

  return `<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="${desc}">
    <meta name="robots" content="index, follow">
    <meta name="theme-color" content="#0f172a">
    <link rel="canonical" href="${attr(canonical)}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="id_ID">
    <meta property="og:site_name" content="${attr(profile.name)}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${desc}">
    <meta property="og:url" content="${attr(canonical)}">
    <meta property="og:image" content="${attr(ogImage)}">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${desc}">
    <meta name="twitter:image" content="${attr(ogImage)}">
    <script type="application/ld+json">${ld}</script>
    <title>${title}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <script>document.documentElement.classList.add('js');</script>
    <link rel="stylesheet" href="style.css">
    <link rel="stylesheet" href="cv-style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
</head>`;
}

function renderNav() {
  return `<nav class="cv-navbar" id="cvNavbar">
        <div class="cv-container cv-nav-inner">
            <a href="#home" class="cv-logo">Hanif<span>Almasah</span></a>
            <button class="cv-hamburger" id="cvHamburger" aria-label="Menu">
                <span></span><span></span><span></span>
            </button>
            <ul class="cv-nav-links" id="cvNavLinks">
                <li><a href="#home">Home</a></li>
                <li><a href="#about">About</a></li>
                <li><a href="#portfolio">Portfolio</a></li>
                <li><a href="#pendidikan">Riwayat</a></li>
                <li><a href="#aktivitas">Aktivitas</a></li>
            </ul>
        </div>
    </nav>`;
}

function renderHero() {
  const social = [
    ['github', 'GitHub', 'fa-github'],
    ['instagram', 'Instagram', 'fa-instagram'],
    ['linkedin', 'LinkedIn', 'fa-linkedin-in'],
  ]
    .filter(([key]) => profile[key])
    .map(([key, label, icon]) =>
      `<a href="${attr(safeUrl(profile[key]))}" target="_blank" aria-label="${label}" class="cv-social-link"><i class="fa-brands ${icon}"></i></a>`)
    .join('\n                        ');

  return `<header id="home" class="cv-hero">
        <div class="cv-container cv-hero-inner">
            <div class="cv-hero-text reveal">
                <p class="cv-hero-eyebrow">${esc(profile.eyebrow)}</p>
                <h1 class="cv-hero-name">${esc(profile.name)}</h1>
                <h2 class="cv-hero-role">${esc(profile.role)}</h2>
                <p class="cv-hero-sub">${esc(profile.intro)}</p>
                <div class="cv-hero-actions">
                    <div class="cv-social">
                        ${social}
                    </div>
                </div>
            </div>

            <div class="cv-hero-photo reveal">
                <div class="cv-photo-frame">
                    ${img(profile.photo, profile.name, { priority: true })}
                </div>
            </div>
        </div>
        <div class="cv-hero-scroll" aria-hidden="true"><span></span></div>
    </header>`;
}

function renderAbout() {
  const stats = list(profile.stats).map((s) => `<div class="cv-stat reveal">
                        <span class="cv-stat-num">${esc(s.number)}</span>
                        <span class="cv-stat-label">${esc(s.label)}</span>
                    </div>`).join('\n                    ');
  const tools = list(profile.tools).map((t) => `<span class="cv-tag">${esc(t)}</span>`).join('');

  return `<section id="about" class="cv-section">
        <div class="cv-container">
            <h3 class="cv-section-title reveal">${esc(profile.about_title)}</h3>
            <p class="cv-about-text reveal">${rich(profile.about_text)}</p>
            <div class="cv-stats">
                    ${stats}
            </div>
            <div class="cv-tools reveal">
                <span class="cv-tools-label">${esc(profile.tools_label)}</span>${tools}
            </div>
        </div>
    </section>`;
}

function renderSkills() {
  return list(skills.groups).map((g) => {
    const cards = list(g.cards).map((c) => {
      const icon = String(c.icon || 'circle').replace(/[^a-z0-9-]/gi, '');
      return `<article class="cv-skill-card">
                        <div class="cv-skill-icon"><i class="fa-solid fa-${icon}"></i></div>
                        <h5>${esc(c.title)}</h5>
                        <p>${rich(c.text)}</p>
                    </article>`;
    }).join('\n                    ');
    return `<div class="cv-group reveal">
                <h4 class="cv-group-title">${esc(g.title)}</h4>
                <div class="cv-card-grid">
                    ${cards}
                </div>
            </div>`;
  }).join('\n\n            ');
}

function renderCerts() {
  const cards = list(certs.items).map((c) => {
    const alt = /^sertifikat/i.test(c.title) ? c.title : `Sertifikat ${c.title}`;
    const meta = (c.issuer || c.year)
      ? `<div class="cv-cert-meta">${c.issuer ? `
                                <span class="cv-cert-issuer">${esc(c.issuer)}</span>` : ''}${c.year ? `
                                <span class="cv-cert-year">${esc(c.year)}</span>` : ''}
                            </div>`
      : '';
    return `<article class="cv-cert reveal">
                        <button class="cv-cert-thumb" type="button" data-src="${attr(asset(c.image))}" data-caption="${attr(c.title)}" data-desc="${attr(c.description)}" aria-label="Lihat ${attr(c.title)}">
                            ${img(c.image, alt)}
                        </button>
                        <div class="cv-cert-body">
                            ${meta}
                            <h5 class="cv-cert-title">${esc(c.title)}</h5>
                            <p class="cv-cert-desc">${esc(c.description)}</p>
                        </div>
                    </article>`;
  }).join('\n                    ');

  return `<div class="cv-group reveal">
                <h4 class="cv-group-title">${esc(certs.title)}</h4>
                <div class="cv-cert-grid">
                    ${cards}
                </div>
            </div>`;
}

function shot(s) {
  return `<button class="cv-track-shot" type="button" data-src="${attr(asset(s.image))}" data-caption="${attr(s.caption)}" data-desc="${attr(s.description)}" aria-label="Lihat ${attr(s.caption)}">
                                                ${img(s.image, s.alt || s.caption)}
                                                <span>${esc(s.label)}</span>
                                            </button>`;
}

function renderProject(p, firstCat) {
  const hidden = p.category === firstCat ? '' : ' hidden';
  const status = String(p.status_type || 'done').replace(/[^a-z]/gi, '');
  const mainImg = img(p.image, p.image_alt || p.title, { cls: 'cv-feat-img' });
  const media = p.dashboard_frame ? `<div class="cv-track-main">
                            ${mainImg}
                        </div>` : mainImg;

  const clusters = list(p.clusters).length ? `<div class="cv-account-clusters" aria-label="Cluster akun dan produk yang dikelola">
                                <h5 class="cv-account-clusters-title">${esc(p.clusters_title)}</h5>
                                <div class="cv-account-cluster-grid">
                                    ${list(p.clusters).map((c) => `<div class="cv-account-cluster">
                                        <h6>${esc(c.name)}</h6>
                                        <p><strong>Produk:</strong> ${esc(c.product)}</p>
                                        <span>${esc(c.note)}</span>
                                        <div class="cv-account-cluster-gallery">
                                            ${list(c.shots).map(shot).join('\n                                            ')}
                                        </div>
                                    </div>`).join('\n                                    ')}
                                </div>
                            </div>` : '';

  const subs = list(p.sections).length ? `<div class="cv-feat-subs">
                                ${list(p.sections).map((s) => `<div>
                                    <h5>${esc(s.heading)}</h5>
                                    <ul>
                                        ${list(s.items).map((i) => `<li>${esc(i)}</li>`).join('\n                                        ')}
                                    </ul>
                                </div>`).join('\n                                ')}
                            </div>` : '';

  const benefit = p.benefit ? `<p class="cv-feat-benefit">${esc(p.benefit)}</p>` : '';
  const gallery = list(p.gallery).length ? `<div class="cv-track-gallery" aria-label="${attr(p.gallery_label || 'Galeri')}">
                                ${list(p.gallery).map(shot).join('\n                                ')}
                            </div>` : '';
  const tags = list(p.tags).length ? `<div class="cv-feat-tags">
                                ${list(p.tags).map((t) => `<span class="cv-tag">${esc(t)}</span>`).join('')}
                            </div>` : '';
  const link = p.link_url ? `<a class="cv-feat-link" href="${attr(safeUrl(p.link_url))}" target="_blank" rel="noopener noreferrer">${esc(p.link_text || p.link_url)}</a>` : '';

  const body = [
    `<div class="cv-feat-head">
                                <h4 class="cv-feat-title">${esc(p.title)}</h4>
                                <span class="cv-badge ${status}">${esc(p.status_label)}</span>
                            </div>`,
    p.description ? `<p class="cv-feat-desc">${esc(p.description)}</p>` : '',
    clusters, subs, benefit, gallery, tags, link,
  ].filter(Boolean).join('\n                            ');

  return `<article class="cv-feat" data-cat="${attr(p.category)}"${hidden}>
                        ${media}
                        <div class="cv-feat-body">
                            ${body}
                        </div>
                    </article>`;
}

function renderProjects() {
  const cats = list(projects.categories);
  const firstCat = cats[0]?.key;
  const tabs = cats.map((c, i) =>
    `<button class="cv-tab${i === 0 ? ' active' : ''}" data-cat="${attr(c.key)}">${esc(c.label)}</button>`).join('\n                    ');
  const items = list(projects.items).map((p) => renderProject(p, firstCat)).join('\n\n                    ');

  return `<div class="cv-group reveal">
                <h4 class="cv-group-title">${esc(projects.title)}</h4>
                <div class="cv-tabs" id="cvProjTabs">
                    ${tabs}
                </div>
                <div class="cv-featured reveal" id="cvFeatured">

                    ${items}

                </div>
            </div>`;
}

function renderTimeline(items) {
  return `<div class="cv-timeline reveal">
                ${list(items).map((i) => `<div class="cv-tl-item">
                    <div class="cv-tl-dot"></div>
                    <div class="cv-tl-card">
                        <h5>${esc(i.name)}</h5>
                        <p class="cv-tl-meta">${[i.detail, i.period].filter(Boolean).map(esc).join(' Â· ')}</p>
                    </div>
                </div>`).join('\n                ')}
            </div>`;
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// "2026-05-12" -> "12 Mei 2026", "2026-05" -> "Mei 2026". Format lain ditampilkan apa adanya.
function formatDate(v) {
  const s = String(v ?? '').trim();
  const m = s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
  if (!m || +m[2] < 1 || +m[2] > 12) return s;
  return [m[3] ? String(+m[3]) : '', BULAN[+m[2] - 1], m[1]].filter(Boolean).join(' ');
}

function renderActivities() {
  const items = list(activities.items);
  if (!items.length) return '';
  const cards = items.map((a) => {
    const date = formatDate(a.date);
    const label = [a.caption, date].filter(Boolean).join(' · ');
    const cap = (a.caption || date)
      ? `<span class="cv-act-cap">${a.caption ? esc(a.caption) : ''}${a.caption && date ? ' · ' : ''}${date ? `<time datetime="${attr(String(a.date).trim())}">${esc(date)}</time>` : ''}</span>`
      : '';
    return `<button class="cv-act-item reveal" type="button" data-src="${attr(asset(a.image))}" data-caption="${attr(a.caption || date)}" data-desc="${attr(a.caption && date ? date : '')}" aria-label="Lihat foto: ${attr(label || a.alt)}">
                    ${img(a.image, a.alt || a.caption)}
                    ${cap}
                </button>`;
  }).join('\n                ');
  const intro = activities.intro ? `<p class="cv-act-intro reveal">${esc(activities.intro)}</p>` : '';
  return `<section id="aktivitas" class="cv-section">
        <div class="cv-container">
            <h3 class="cv-section-title reveal">${esc(activities.title)}</h3>
            ${intro}
            <div class="cv-act-grid">
                ${cards}
            </div>
        </div>
    </section>`;
}

function renderPage() {
  return `<!DOCTYPE html>
<html lang="id">
${renderHead()}

<body>

    <!-- ============ NAVBAR ============ -->
    ${renderNav()}

    <!-- ============ HERO ============ -->
    ${renderHero()}

    <!-- ============ ABOUT ============ -->
    ${renderAbout()}

    <!-- ============ PORTFOLIO ============ -->
    <section id="portfolio" class="cv-section">
        <div class="cv-container">
            <h3 class="cv-section-title reveal">${esc(skills.section_title)}</h3>

            ${renderSkills()}

            ${renderCerts()}

            ${renderProjects()}
        </div>
    </section>

    <!-- ============ RIWAYAT / TIMELINE ============ -->
    <section id="pendidikan" class="cv-section">
        <div class="cv-container">
            <h3 class="cv-section-title reveal">${esc(riwayat.title)}</h3>

            <h4 class="cv-group-title reveal">${esc(riwayat.work_title)}</h4>
            ${renderTimeline(riwayat.work)}

            <h4 class="cv-group-title reveal" style="margin-top:56px;">${esc(riwayat.education_title)}</h4>
            ${renderTimeline(riwayat.education)}
        </div>
    </section>

    <!-- ============ AKTIVITAS ============ -->
    ${renderActivities()}

    <!-- ============ FOOTER ============ -->
    <footer class="cv-footer">
        <div class="cv-container">
            <p>${esc(site.footer)}</p>
        </div>
    </footer>

    <script src="script.js?v=3"></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- tulis hasil
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

console.log('Membangun index.html ...');
fs.writeFileSync(path.join(DIST, 'index.html'), renderPage());

const today = new Date().toISOString().slice(0, 10);
const urls = [''].map((p) => `  <url>
    <loc>${esc(`${base}/${p}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
  </url>`).join('\n');
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);

for (const name of STATIC) {
  const from = path.join(ROOT, name);
  if (fs.existsSync(from)) fs.cpSync(from, path.join(DIST, name), { recursive: true });
}

console.log(`Selesai -> ${path.relative(process.cwd(), DIST) || 'dist'}/`);

