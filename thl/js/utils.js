/* ============================================
   The Headline Lab — Utilities
   ============================================ */

const THL = window.THL || {};
window.THL = THL;

THL.Utils = {
  /**
   * Copy text to clipboard and show toast
   */
  async copyToClipboard(text, message) {
    try {
      await navigator.clipboard.writeText(text);
      THL.Utils.showToast(message || 'Copied to clipboard!');
      return true;
    } catch (err) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        THL.Utils.showToast(message || 'Copied to clipboard!');
        return true;
      } catch (e) {
        THL.Utils.showToast('Failed to copy');
        return false;
      } finally {
        document.body.removeChild(textarea);
      }
    }
  },

  /**
   * Show a toast notification
   */
  showToast(message, duration) {
    duration = duration || 3000;
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(function() {
      toast.classList.add('toast-out');
      setTimeout(function() {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, duration);
  },

  /**
   * Set a button to "copied" state temporarily
   */
  showCopiedState(btn, originalText) {
    originalText = originalText || btn.textContent;
    btn.textContent = '\u2713 Copied!';
    btn.classList.add('btn-copied');
    setTimeout(function() {
      btn.textContent = originalText;
      btn.classList.remove('btn-copied');
    }, 2000);
  },

  /**
   * Format time ago string
   */
  timeAgo(date) {
    var now = new Date();
    var d = date instanceof Date ? date : new Date(date);
    var diffMs = now - d;
    var diffMins = Math.floor(diffMs / 60000);
    var diffHrs = Math.floor(diffMs / 3600000);
    var diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return diffMins + 'm ago';
    if (diffHrs < 24) return diffHrs + 'h ago';
    if (diffDays < 7) return diffDays + 'd ago';
    return d.toLocaleDateString();
  },

  /**
   * Truncate text to max length
   */
  truncate(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  },

  /**
   * Normalize a title for comparison (lowercase, strip punctuation, first N chars)
   */
  normalizeTitle(title, charLimit) {
    if (!title) return '';
    charLimit = charLimit || 60;
    return title
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, charLimit);
  },

  /**
   * Get first N words of a string
   */
  firstNWords(str, n) {
    if (!str) return '';
    return str.split(/\s+/).slice(0, n).join(' ');
  },

  /**
   * Strip HTML tags from a string
   */
  stripHtml(html) {
    if (!html) return '';
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  },

  /**
   * Debounce function
   */
  debounce(fn, delay) {
    var timer;
    return function() {
      var context = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function() {
        fn.apply(context, args);
      }, delay);
    };
  },

  /**
   * Get/set API key from localStorage
   */
  getApiKey: function() {
    return localStorage.getItem('thl_api_key') || '';
  },

  setApiKey: function(key) {
    localStorage.setItem('thl_api_key', key);
  },

  /**
   * Check if first run (no API key ever set)
   */
  isFirstRun: function() {
    return !localStorage.getItem('thl_has_visited');
  },

  markVisited: function() {
    localStorage.setItem('thl_has_visited', 'true');
  },

  /**
   * Session storage cache helpers
   */
  cacheGet: function(key) {
    try {
      var data = sessionStorage.getItem(key);
      if (!data) return null;
      var parsed = JSON.parse(data);
      if (parsed.expiry && Date.now() > parsed.expiry) {
        sessionStorage.removeItem(key);
        return null;
      }
      return parsed.value;
    } catch (e) {
      return null;
    }
  },

  cacheSet: function(key, value, ttlMinutes) {
    try {
      var data = {
        value: value,
        expiry: Date.now() + (ttlMinutes || 15) * 60 * 1000
      };
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      // sessionStorage full or unavailable
    }
  }
};
