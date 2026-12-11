// =========================================
// VIETCOMBANK API CLIENT
// Handles API requests to backend with auth
// =========================================

(function() {
  'use strict';

  // Gốc website suy ra từ vị trí file JS (assets/js/...): chạy được qua server lẫn mở file trực tiếp.
  const SITE_ROOT = (function() {
    const el = document.querySelector('script[src*="assets/js/api-client.js"]') || document.currentScript;
    const src = el && el.src;
    if (src) { try { return new URL('../../', src).href; } catch (e) {} }
    return '/';
  })();
  function toSite(path) {
    if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
    return SITE_ROOT + String(path).replace(/^\/+/, '');
  }

  const API_BASE_URL = window.VCB_API_BASE || 'http://localhost:3000/api';
  const TOKEN_KEY = 'vcb_access_token';
  const REFRESH_TOKEN_KEY = 'vcb_refresh_token';

  // Get stored tokens
  function getAccessToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getRefreshToken() {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  function setTokens(accessToken, refreshToken) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  function clearTokens() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  // Check if user is logged in
  function isLoggedIn() {
    return !!getAccessToken();
  }

  // Get current user from stored data
  function getCurrentUser() {
    const userStr = localStorage.getItem('vcb_current_user');
    return userStr ? JSON.parse(userStr) : null;
  }

  function setCurrentUser(user) {
    localStorage.setItem('vcb_current_user', JSON.stringify(user));
  }

  function clearCurrentUser() {
    localStorage.removeItem('vcb_current_user');
  }

  let _offlineWarned = false;

  // Base fetch wrapper with auth
  async function apiFetch(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = getAccessToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      // Handle token expiration
      if (response.status === 401 && data.error === 'TOKEN_EXPIRED') {
        // Try to refresh token
        const refreshed = await refreshToken();
        if (refreshed) {
          // Retry original request with new token
          return apiFetch(endpoint, options);
        } else {
          // Clear tokens and redirect to login
          clearTokens();
          clearCurrentUser();
          if (!window.location.pathname.endsWith('/pages/auth/login.html')) {
            window.location.href = toSite('pages/auth/login.html');
          }
          throw new Error('SESSION_EXPIRED');
        }
      }

      if (!response.ok) {
        throw new Error(data.message || 'API Error');
      }

      return data;
    } catch (error) {
      if (error.message === 'SESSION_EXPIRED') { throw error; }
      if (!_offlineWarned) {
        console.warn('VCB API Client: backend không phản hồi (' + API_BASE_URL + '). Sử dụng dữ liệu cục bộ.');
        _offlineWarned = true;
      }
      throw error;
    }
  }

  // Refresh access token
  async function refreshToken() {
    const refreshTokenValue = getRefreshToken();
    if (!refreshTokenValue) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refreshTokenValue })
      });

      const data = await response.json();

      if (data.success) {
        setTokens(data.data.accessToken, data.data.refreshToken);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  // Auth API
  const auth = {
    async register(userData) {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });

      setTokens(data.data.accessToken, data.data.refreshToken);
      setCurrentUser(data.data.user);
      return data;
    },

    async login(username, password) {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
      });

      setTokens(data.data.accessToken, data.data.refreshToken);
      setCurrentUser(data.data.user);
      return data;
    },

    async logout() {
      try {
        await apiFetch('/auth/logout', { method: 'POST' });
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        clearTokens();
        clearCurrentUser();
      }
    },

    async logoutAll() {
      try {
        await apiFetch('/auth/logout-all', { method: 'POST' });
      } catch (error) {
        console.error('Logout all error:', error);
      } finally {
        clearTokens();
        clearCurrentUser();
      }
    },

    async getProfile() {
      return apiFetch('/auth/profile');
    },

    async updateProfile(profileData) {
      const data = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData)
      });

      setCurrentUser(data.data.user);
      return data;
    },

    async changePassword(oldPassword, newPassword) {
      return apiFetch('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify({ oldPassword, newPassword })
      });
    },

    async getSessions() {
      return apiFetch('/auth/sessions');
    },

    async revokeSession(sessionId) {
      return apiFetch(`/auth/sessions/${sessionId}`, {
        method: 'DELETE'
      });
    }
  };

  // Accounts API
  const accounts = {
    async getAccounts() {
      return apiFetch('/accounts');
    },

    async getAccountById(accountId) {
      return apiFetch(`/accounts/${accountId}`);
    },

    async getTransactions(accountId, params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/accounts/${accountId}/transactions${query ? '?' + query : ''}`);
    },

    async getAccountStats() {
      return apiFetch('/accounts/stats');
    },

    async transfer(fromAccountId, toAccountNumber, toAccountName, amount, note) {
      return apiFetch('/accounts/transfer', {
        method: 'POST',
        body: JSON.stringify({
          fromAccountId,
          toAccountNumber,
          toAccountName,
          amount,
          note
        })
      });
    },

    async verifyTransferOTP(transferId, otpCode) {
      return apiFetch('/accounts/transfer/verify-otp', {
        method: 'POST',
        body: JSON.stringify({
          transferId,
          otpCode
        })
      });
    },

    async getTransferHistory(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/accounts/transfers/history${query ? '?' + query : ''}`);
    }
  };

  // Cards API
  const cards = {
    async getCardCatalog(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/cards${query ? '?' + query : ''}`);
    },

    async getCardById(cardId) {
      return apiFetch(`/cards/${cardId}`);
    },

    async applyForCard(applicationData) {
      return apiFetch('/cards/apply', {
        method: 'POST',
        body: JSON.stringify(applicationData)
      });
    },

    async getUserApplications(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/cards/my/applications${query ? '?' + query : ''}`);
    },

    async getUserCards() {
      return apiFetch('/cards/my/cards');
    },

    async toggleCardStatus(cardId, status) {
      return apiFetch(`/cards/my/cards/${cardId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
    },

    async setCardLimit(cardId, newLimit) {
      return apiFetch(`/cards/my/cards/${cardId}/limits`, {
        method: 'PUT',
        body: JSON.stringify({ newLimit })
      });
    },

    async repayCreditCard(cardId, amount) {
      return apiFetch(`/cards/my/cards/${cardId}/repay`, {
        method: 'POST',
        body: JSON.stringify({ amount })
      });
    }
  };

  // Payments API
  const payments = {
    async getBillers(category) {
      const query = category ? `?category=${category}` : '';
      return apiFetch(`/payments/billers${query}`);
    },

    async payBill(accountId, billerCode, billerReference, amount) {
      return apiFetch('/payments/pay-bill', {
        method: 'POST',
        body: JSON.stringify({
          accountId,
          billerCode,
          billerReference,
          amount
        })
      });
    },

    async getBillPaymentHistory(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/payments/history${query ? '?' + query : ''}`);
    },

    async topupPhone(accountId, phoneNumber, amount, carrier) {
      return apiFetch('/payments/topup', {
        method: 'POST',
        body: JSON.stringify({
          accountId,
          phoneNumber,
          amount,
          carrier
        })
      });
    }
  };

  // Savings API
  const savings = {
    async getSavingsProducts() {
      return apiFetch('/savings/products');
    },

    async getUserSavings(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/savings${query ? '?' + query : ''}`);
    },

    async createSavings(accountId, productCode, amount, termMonths) {
      return apiFetch('/savings', {
        method: 'POST',
        body: JSON.stringify({
          accountId,
          productCode,
          amount,
          termMonths
        })
      });
    },

    async closeSavings(savingsId) {
      return apiFetch(`/savings/${savingsId}/close`, {
        method: 'POST'
      });
    }
  };

  // Loans API
  const loans = {
    async getLoanProducts() {
      return apiFetch('/loans/products');
    },

    async getUserLoans(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/loans${query ? '?' + query : ''}`);
    },

    async applyForLoan(applicationData) {
      return apiFetch('/loans/apply', {
        method: 'POST',
        body: JSON.stringify(applicationData)
      });
    },

    async getRepaymentSchedule(loanId) {
      return apiFetch(`/loans/${loanId}/schedule`);
    },

    async makeRepayment(loanId, amount) {
      return apiFetch(`/loans/${loanId}/repay`, {
        method: 'POST',
        body: JSON.stringify({ amount })
      });
    },

    async getPendingLoans(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/loans/pending${query ? '?' + query : ''}`);
    },

    async approveLoan(loanId, data) {
      return apiFetch(`/loans/${loanId}/approve`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
    }
  };

  // News API
  const news = {
    async getArticles(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/news${query ? '?' + query : ''}`);
    },

    async getArticleBySlug(slug) {
      return apiFetch(`/news/${slug}`);
    },

    async getCategories() {
      return apiFetch('/news/categories');
    }
  };

  // Card Ops API (staff/admin only)
  const cardOps = {
    async getCases(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/card-ops${query ? '?' + query : ''}`);
    },

    async getStats() {
      return apiFetch('/card-ops/stats');
    },

    async getCaseById(id) {
      return apiFetch(`/card-ops/${id}`);
    },

    async updateCase(id, data) {
      return apiFetch(`/card-ops/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
    },

    async addLog(id, note) {
      return apiFetch(`/card-ops/${id}/logs`, {
        method: 'POST',
        body: JSON.stringify({ note })
      });
    }
  };

  // Admin API (admin only)
  const admin = {
    async getStats(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/stats${query ? '?' + query : ''}`);
    },

    async getUsers(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/users${query ? '?' + query : ''}`);
    },

    async updateUser(userId, data) {
      return apiFetch(`/admin/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
    },

    async getUser(userId) {
      return apiFetch(`/admin/users/${userId}`);
    },

    async revokeUserSessions(userId) {
      return apiFetch(`/admin/users/${userId}/revoke-sessions`, { method: 'POST' });
    },

    async impersonateUser(userId) {
      const data = await apiFetch(`/admin/users/${userId}/impersonate`, { method: 'POST' });
      const payload = data.data || {};
      if (payload.accessToken && payload.refreshToken && payload.user) {
        setTokens(payload.accessToken, payload.refreshToken);
        setCurrentUser(payload.user);
      }
      return data;
    },

    async getArticles(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/articles${query ? '?' + query : ''}`);
    },

    async createArticle(data) {
      return apiFetch('/admin/articles', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },

    async updateArticle(articleId, data) {
      return apiFetch(`/admin/articles/${articleId}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
    },

    async deleteArticle(articleId) {
      return apiFetch(`/admin/articles/${articleId}`, { method: 'DELETE' });
    },

    async broadcastNotification(data) {
      return apiFetch('/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify(data)
      });
    },

    async getAuditLogs(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/audit-logs${query ? '?' + query : ''}`);
    },

    async getAccounts(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/accounts${query ? '?' + query : ''}`);
    },

    async getAccount(accountId) {
      return apiFetch(`/admin/accounts/${accountId}`);
    },

    async updateAccountStatus(accountId, status) {
      return apiFetch(`/admin/accounts/${accountId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
    },

    async getTransactions(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/admin/transactions${query ? '?' + query : ''}`);
    }
  };

  // Notifications API
  const notifications = {
    async getNotifications(params = {}) {
      const query = new URLSearchParams(params).toString();
      return apiFetch(`/notifications${query ? '?' + query : ''}`);
    },

    async markRead(id) {
      return apiFetch(`/notifications/${id}/read`, {
        method: 'PUT'
      });
    },

    async markAllRead() {
      return apiFetch('/notifications/read-all', {
        method: 'PUT'
      });
    },

    async getUnreadCount() {
      return apiFetch('/notifications/unread-count');
    }
  };

  // Role helpers
  function hasRole(...roles) {
    const user = getCurrentUser();
    if (!user || !user.role) return false;
    return roles.includes(user.role);
  }

  // Export API client
  window.VCB = window.VCB || {};
  window.VCB.api = {
    auth,
    accounts,
    cards,
    payments,
    savings,
    loans,
    news,
    cardOps,
    admin,
    notifications,
    supportInbox: () => apiFetch('/notifications/support'),
    supportStatus: token => apiFetch('/notifications/support/status', { method: 'POST', body: JSON.stringify({ token }) }),
    replyToSupport: (requestId, answer) => apiFetch('/notifications/support/reply', {
      method: 'POST', body: JSON.stringify({ requestId, answer })
    }),
    sendSupportTopic: (topic, opts = {}) => apiFetch('/notifications/support', {
      method: 'POST', body: JSON.stringify({ topic, message: opts.message || '', name: opts.name || '', phone: opts.phone || '' })
    }),
    sendSupportMessage: (token, message) => apiFetch('/notifications/support/message', {
      method: 'POST', body: JSON.stringify({ token, message })
    }),
    supportThread: requestId => apiFetch(`/notifications/support/thread/${requestId}`),
    sendAdminMessage: (requestId, message) => apiFetch('/notifications/support/admin-message', {
      method: 'POST', body: JSON.stringify({ requestId, message })
    }),
    isLoggedIn,
    getCurrentUser,
    hasRole,
    logout: auth.logout
  };

  // Initialize: check for existing user session
  if (isLoggedIn()) {
    const user = getCurrentUser();
    if (user) {
      // Optionally refresh profile data on load
      auth.getProfile().then(data => {
        if (data.success) {
          setCurrentUser(data.data.user);
        }
      }).catch(() => {
        // Silent fail, use cached user
      });
    }
  }

  console.log('VCB API Client initialized');
})();
