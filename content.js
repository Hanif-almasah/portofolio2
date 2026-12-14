// ==========================================
// RENDER KONTEN DARI data/*.json (diedit lewat /admin)
// Tidak memakai innerHTML: semua teks lewat textContent, jadi aman.
// ==========================================
(function () {
    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    // Teks ringan: **tebal**, *miring*, ***tebal+miring***, baris baru -> <br>
    function appendRich(parent, text) {
        const lines = String(text || '').split('\n');
        lines.forEach(function (line, i) {
            if (i > 0) parent.appendChild(document.createElement('br'));
            const parts = line.split(/(\*\*\*.+?\*\*\*|\*\*.+?\*\*|\*.+?\*)/g);
            parts.forEach(function (part) {
                if (!part) return;
                let m;
                if ((m = part.match(/^\*\*\*(.+)\*\*\*$/))) {
                    const s = el('strong');
                    s.appendChild(el('em', null, m[1]));
                    parent.appendChild(s);
                } else if ((m = part.match(/^\*\*(.+)\*\*$/))) {
                    parent.appendChild(el('strong', null, m[1]));
                } else if ((m = part.match(/^\*(.+)\*$/))) {
                    parent.appendChild(el('em', null, m[1]));
                } else {
                    parent.appendChild(document.createTextNode(part));
                }
            });
        });
    }

    // Hanya izinkan link http(s) / path relatif, bukan javascript:
    function safeUrl(url) {
        const u = String(url || '').trim();
        return /^(https?:\/\/|\/|\.\/|[\w-]+\/)/i.test(u) ? u : '#';
    }

    function load(name) {
        return fetch('data/' + name + '.json').then(function (r) {
            if (!r.ok) throw new Error(name + '.json: ' + r.status);
            return r.json();
        });
    }

    // ---------- PROFIL (hero, about) ----------
    function renderProfile(p) {
        document.querySelectorAll('[data-bind]').forEach(function (node) {
            const v = p[node.dataset.bind];
            if (v != null) node.textContent = v;
        });
        document.querySelectorAll('[data-bind-href]').forEach(function (node) {
            const v = p[node.dataset.bindHref];
            if (v) node.setAttribute('href', safeUrl(v));
        });
        document.querySelectorAll('[data-bind-src]').forEach(function (node) {
            const v = p[node.dataset.bindSrc];
            if (v) node.setAttribute('src', safeUrl(v));
            node.setAttribute('alt', p.name || '');
        });

        const about = document.getElementById('about-text');
        if (about) {
            about.textContent = '';
            appendRich(about, p.about_text);
        }
        const hl = document.getElementById('about-highlights');
        if (hl) {
            hl.textContent = '';
            (p.highlights || []).forEach(function (h) {
                const item = el('div', 'highlight-item');
                item.appendChild(el('h5', null, h.title));
                item.appendChild(el('p', null, h.caption));
                hl.appendChild(item);
            });
        }
    }

    // ---------- PORTFOLIO ----------
    function galleryCard(item) {
        const card = el('div', 'portofolio-gallery');
        card.style.cursor = 'pointer';
        const img = el('img');
        img.src = safeUrl(item.image);
        img.alt = item.caption || '';
        img.loading = 'lazy';
        card.appendChild(img);
        card.appendChild(el('div', 'caption', item.caption));
        card.addEventListener('click', function () {
            openPortoModal(img.src, item.caption, item.description);
        });
        return card;
    }

    function textRow(skillLabel, row) {
        const tr = el('tr');
        const th = el('td', null, row.skill);
        th.dataset.label = skillLabel;
        th.style.textAlign = 'center';
        const td = el('td');
        td.dataset.label = 'Pengalaman';
        appendRich(td, row.text);
        tr.appendChild(th);
        tr.appendChild(td);
        return tr;
    }

    function galleryRow(g) {
        const tr = el('tr');
        const th = el('td', null, g.skill);
        th.dataset.label = 'Skill';
        th.style.textAlign = 'center';
        const td = el('td');
        td.colSpan = 2;
        td.dataset.label = 'Pengalaman';
        const wrap = el('div', 'container');
        const grid = el('div', 'gallery-grid' + (g.is_certificate ? ' cert-grid' : ''));
        (g.items || []).forEach(function (item) { grid.appendChild(galleryCard(item)); });
        wrap.appendChild(grid);
        td.appendChild(wrap);
        tr.appendChild(th);
        tr.appendChild(td);
        return tr;
    }

    function renderPortfolio(data) {
        const heading = document.getElementById('portfolio-heading');
        if (heading && data.heading) heading.textContent = data.heading;
        const root = document.getElementById('portfolio-content');
        if (!root) return;
        root.textContent = '';
        (data.sections || []).forEach(function (s) {
            const box = el('div', 'case-study');
            const h2 = el('h2', null, s.title);
            h2.style.cssText = 'text-align:center;padding:0 0 20px 0;';
            box.appendChild(h2);

            const table = el('table', 'metrics-table');
            const thead = el('thead');
            const hr = el('tr');
            const th1 = el('th', null, s.skill_label || 'Skill');
            th1.style.textAlign = 'center';
            const th2 = el('th', null, 'Pengalaman');
            th2.colSpan = 2;
            th2.style.textAlign = 'center';
            hr.appendChild(th1);
            hr.appendChild(th2);
            thead.appendChild(hr);
            table.appendChild(thead);

            const tbody = el('tbody');
            tbody.style.textAlign = 'justify';
            (s.rows || []).forEach(function (r) { tbody.appendChild(textRow(s.skill_label || 'Skill', r)); });
            (s.galleries || []).forEach(function (g) { tbody.appendChild(galleryRow(g)); });
            table.appendChild(tbody);
            box.appendChild(table);
            root.appendChild(box);
        });
    }

    // ---------- RIWAYAT ----------
    function renderRiwayat(data) {
        const heading = document.getElementById('riwayat-heading');
        if (heading && data.heading) heading.textContent = data.heading;

        const work = document.getElementById('riwayat-work');
        if (work) {
            work.textContent = '';
            (data.work || []).forEach(function (w) {
                const card = el('div', 'riwayat-card');
                card.appendChild(el('h5', null, w.place));
                const p = el('p', 'riwayat-detail');
                p.appendChild(el('strong', null, w.role));
                p.appendChild(document.createTextNode(' | ' + (w.period || '')));
                card.appendChild(p);
                work.appendChild(card);
            });
        }
        const edu = document.getElementById('riwayat-edu');
        if (edu) {
            edu.textContent = '';
            (data.education || []).forEach(function (e) {
                const card = el('div', 'riwayat-card');
                card.appendChild(el('h5', null, e.school));
                card.appendChild(el('p', 'riwayat-detail', (e.major || '') + ' (' + (e.period || '') + ')'));
                edu.appendChild(card);
            });
        }
    }

    function run(name, fn) {
        load(name).then(fn).catch(function (err) {
            console.error('Gagal memuat konten:', err);
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        run('profile', renderProfile);
        run('portfolio', renderPortfolio);
        run('riwayat', renderRiwayat);
    });
})();
