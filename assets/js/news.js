// =========================================
// VIETCOMBANK NEWS SECTION - JAVASCRIPT
// Xử lý tabs, grid, load more
// =========================================

(function() {
  'use strict';

  const NEWS_DATA = window.NEWS_DATA || [];
  let apiNewsData = [];

  const state = {
    currentCategory: 'all',
    displayedCount: 4,
    itemsPerLoad: 4
  };

  async function loadNewsFromAPI() {
    if (window.VCB && window.VCB.api && window.VCB.api.news) {
      try {
        const response = await window.VCB.api.news.getArticles();
        if (response.success) {
          apiNewsData = response.data.articles;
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
      <article class="news-item" role="listitem" data-category="${item.category}">
        <a href="${item.link}" class="news-link">
          <div class="news-image">
            <img src="${item.image}" alt="${item.title}" loading="lazy" onerror="this.src='assets/images/news/placeholder.svg'">
            ${item.tag ? `<span class="news-tag">${item.tag}</span>` : ''}
          </div>
          <div class="news-content">
            <time class="news-date" datetime="${item.date}">${formatDate(item.date)}</time>
            <h3 class="news-title">${item.title}</h3>
            <p class="news-summary">${item.summary}</p>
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
        state.displayedCount = NEWS_DATA.length || 12;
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