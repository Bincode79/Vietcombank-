// =========================================
// VIETCOMBANK NEWS SECTION - JAVASCRIPT
// Xử lý tabs, grid, load more
// =========================================

(function() {
  'use strict';

  // Gốc website suy ra từ vị trí file JS (assets/js/...): chạy được qua server lẫn mở file trực tiếp.
  const SITE_ROOT = (function() {
    const el = document.currentScript;
    return el && el.src ? el.src.replace(/assets\/js\/[^/]*$/, '') : '/';
  })();
  function toSite(path) {
    if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
    return SITE_ROOT + String(path).replace(/^\/+/, '');
  }

  const NEWS_DATA = window.NEWS_DATA || [];
  let apiNewsData = [];

  const CATEGORY_DIRS = {
    news: 'tin-tuc',
    promo: 'uu-dai',
    promotion: 'uu-dai',
    event: 'su-kien'
  };

  const state = {
    currentCategory: 'all',
    displayedCount: 4,
    itemsPerLoad: 4
  };

  function normalizeCategory(category) {
    return category === 'promotion' ? 'promo' : (category || 'news');
  }

  function normalizeNewsArticle(article) {
    const category = normalizeCategory(article.category);
    const slug = article.slug || article.id;
    return {
      id: article.id || slug,
      title: article.title || '',
      summary: article.summary || '',
      category,
      image: toSite(article.image || article.thumbnail || 'assets/images/news/placeholder.svg'),
      date: article.date || article.published_at || article.publishedAt || '',
      link: toSite(article.link || `pages/news/${CATEGORY_DIRS[category] || 'tin-tuc'}/${slug}.html`),
      tag: article.tag || '',
      ended: !!article.ended
    };
  }

  function esc(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function loadNewsFromAPI() {
    if (window.VCB && window.VCB.api && window.VCB.api.news) {
      try {
        const response = await window.VCB.api.news.getArticles({ limit: 100 });
        if (response.success) {
          apiNewsData = (response.data.articles || []).map(normalizeNewsArticle);
          return true;
        }
      } catch (error) {
        console.error('Failed to load news from API:', error);
      }
    }
    return false;
  }

  function getNewsData() {
    return apiNewsData.length > 0 ? apiNewsData : NEWS_DATA;
  }

  async function init() {
    const apiLoaded = await loadNewsFromAPI();
    if (apiLoaded) {
      console.log('Loaded news from API');
    }
    renderTabs();
    renderGrid();
    bindEvents();
  }

  function getFilteredNews() {
    const news = getNewsData();
    if (state.currentCategory === 'all') return news;
    return news.filter(n => n.category === state.currentCategory);
  }
  function getDisplayedNews() {
    const filtered = getFilteredNews();
    return filtered.slice(0, state.displayedCount);
  }

  function renderTabs() {
    const container = document.querySelector('.news-tabs');
    if (!container) return;

    const tabs = [
      { value: 'all', label: 'Tất cả' },
      { value: 'news', label: 'Tin tức' },
      { value: 'promo', label: 'Ưu đãi' },
      { value: 'event', label: 'Sự kiện' }
    ];

    container.innerHTML = tabs.map(t => `
      <button role="tab" class="news-tab ${t.value === 'all' ? 'active' : ''}" data-category="${t.value}" aria-selected="${t.value === 'all'}">${t.label}</button>
    `).join('');
  }

  function renderGrid() {
    const grid = document.getElementById('newsGrid');
    const loadMoreBtn = document.getElementById('loadMoreNews');
    if (!grid) return;

    const news = getDisplayedNews();
    const totalFiltered = getFilteredNews().length;

    grid.innerHTML = news.map(item => `
      <article class="news-item${item.ended ? ' news-item--ended' : ''}" role="listitem" data-category="${esc(item.category)}">
        <a href="${esc(item.link)}" class="news-link">
          <div class="news-image">
            <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" onerror="this.src='${esc(toSite('assets/images/news/placeholder.svg'))}'">
            ${item.tag ? `<span class="news-tag">${esc(item.tag)}</span>` : ''}
            ${item.ended ? '<span class="news-tag news-tag--ended">Đã kết thúc</span>' : ''}
          </div>
          <div class="news-content">
            <time class="news-date" datetime="${esc(item.date)}">${formatDate(item.date)}</time>
            <h3 class="news-title">${esc(item.title)}</h3>
            <p class="news-summary">${esc(item.summary)}</p>
          </div>
        </a>
      </article>
    `).join('');

    // Show/hide load more
    if (loadMoreBtn) {
      loadMoreBtn.style.display = state.displayedCount >= totalFiltered ? 'none' : 'inline-flex';
    }
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll('.news-tab').forEach(btn => {
      btn.addEventListener('click', function() {
        state.currentCategory = this.dataset.category;
        state.displayedCount = state.itemsPerLoad;
        document.querySelectorAll('.news-tab').forEach(b => {
          b.classList.toggle('active', b === this);
          b.setAttribute('aria-selected', b === this);
        });
        renderGrid();
      });
    });

    // Load more
    const loadMoreBtn = document.getElementById('loadMoreNews');
    if (loadMoreBtn) {
      loadMoreBtn.addEventListener('click', function() {
        state.displayedCount += state.itemsPerLoad;
        renderGrid();
      });
    }

    // View all news
    const viewAllBtn = document.getElementById('viewAllNews');
    if (viewAllBtn) {
      viewAllBtn.addEventListener('click', function(e) {
        e.preventDefault();
        state.currentCategory = 'all';
        state.displayedCount = getNewsData().length || 12;
        document.querySelectorAll('.news-tab').forEach(b => {
          const isAll = b.dataset.category === 'all';
          b.classList.toggle('active', isAll);
          b.setAttribute('aria-selected', String(isAll));
        });
        renderGrid();
      });
    }
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();