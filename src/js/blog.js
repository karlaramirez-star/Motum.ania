import './main.js';
import { BLOG_POSTS } from '../data/blog-posts.js';

document.addEventListener('DOMContentLoaded', () => {
  const featuredContainer = document.getElementById('featured-post-container');
  const blogGrid = document.getElementById('blog-grid');
  const searchInput = document.getElementById('blog-search-input');
  let activeCategory = 'Todos';

  function renderFeatured() {
    const featured = BLOG_POSTS.find((p) => p.featured) || BLOG_POSTS[0];
    if (!featured || !featuredContainer) return;

    featuredContainer.innerHTML = `
      <article class="featured-post-card">
        <div class="featured-visual">
          <i data-lucide="${featured.icon}" style="width:44px; height:44px; color:#7DD3FC;"></i>
          <span style="font-size:0.78rem; text-transform:uppercase; letter-spacing:0.08em; opacity:0.85;">Artículo Destacado</span>
          <strong style="font-size:1.05rem; max-width:320px;">${featured.category}</strong>
        </div>
        <div>
          <div class="post-meta">
            <span class="post-cat-tag">${featured.category}</span>
            <span>${featured.date}</span>
            <span>• ${featured.readTime}</span>
          </div>
          <h3 style="font-size:clamp(1.25rem, 2.2vw, 1.65rem); line-height:1.25; margin-bottom:0.85rem; color:var(--deep-blue-motum);">
            ${featured.title}
          </h3>
          <p style="color:var(--text-body); font-size:0.9rem; margin-bottom:1.35rem;">
            ${featured.excerpt}
          </p>
          <a href="articulo.html?slug=${encodeURIComponent(featured.slug)}" class="btn-primary">
            Leer artículo completo
            <i data-lucide="arrow-right" style="width:16px; height:16px;"></i>
          </a>
        </div>
      </article>
    `;
  }

  function renderPosts() {
    if (!blogGrid) return;
    const query = (searchInput?.value || '').trim().toLowerCase();

    const filtered = BLOG_POSTS.filter((post) => {
      const matchCat = activeCategory === 'Todos' || post.category === activeCategory;
      const matchText =
        !query ||
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query);
      return matchCat && matchText;
    });

    if (filtered.length === 0) {
      blogGrid.innerHTML = `
        <div class="card-light" style="grid-column: 1 / -1; text-align:center; padding: 2.5rem;">
          <p style="color:var(--text-muted);">No encontramos artículos que coincidan con tu búsqueda.</p>
        </div>
      `;
      return;
    }

    blogGrid.innerHTML = filtered
      .map(
        (post) => `
      <article class="card-light blog-card">
        <div>
          <div class="media-slot" style="height:150px; border-style:solid; border-color:var(--border-light);">
            <i data-lucide="${post.icon}" style="width:32px; height:32px;"></i>
            <span>${post.category}</span>
          </div>
          <div class="post-meta">
            <span>${post.date}</span>
            <span>• ${post.readTime}</span>
          </div>
          <h3>${post.title}</h3>
          <p>${post.excerpt}</p>
        </div>
        <a href="articulo.html?slug=${encodeURIComponent(post.slug)}" class="read-more-link">
          Leer análisis
          <i data-lucide="arrow-right" style="width:15px; height:15px;"></i>
        </a>
      </article>
    `
      )
      .join('');

    if (window.refreshIcons) window.refreshIcons();
  }

  document.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.getAttribute('data-category');
      renderPosts();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', renderPosts);
  }

  renderFeatured();
  renderPosts();
  if (window.refreshIcons) window.refreshIcons();
});