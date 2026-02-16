/* ============================================
   The Headline Lab — Main Application Controller
   ============================================ */

THL.App = (function() {
  'use strict';

  // State
  var state = {
    articles: [],
    filteredArticles: [],
    currentRegion: 'all',
    currentSort: 'viral',
    currentArticle: null,
    currentPlatform: 'facebook',
    currentStyle: 'professional',
    currentImageStyle: 'breaking',
    generatedPost: null,
    generatedHashtags: [],
    isLoading: false,
    longPressTimer: null,
    longPressArticle: null
  };

  // DOM refs (populated in init)
  var dom = {};

  /**
   * Initialize DOM references
   */
  function cacheDom() {
    dom.feedContainer = document.getElementById('feedContainer');
    dom.articlesList = document.getElementById('articlesList');
    dom.skeletonLoader = document.getElementById('skeletonLoader');
    dom.emptyState = document.getElementById('emptyState');
    dom.regionFilters = document.getElementById('regionFilters');
    dom.refreshBtnHeader = document.getElementById('refreshBtnHeader');
    dom.fabRefresh = document.getElementById('fabRefresh');
    dom.retryBtn = document.getElementById('retryBtn');

    // Content modal
    dom.contentModal = document.getElementById('contentModal');
    dom.modalBack = document.getElementById('modalBack');
    dom.modalHeadline = document.getElementById('modalHeadline');
    dom.modalViralBadge = document.getElementById('modalViralBadge');
    dom.modalFullHeadline = document.getElementById('modalFullHeadline');
    dom.modalSource = document.getElementById('modalSource');
    dom.modalDescription = document.getElementById('modalDescription');
    dom.platformTabs = document.getElementById('platformTabs');
    dom.styleSelector = document.getElementById('styleSelector');
    dom.generateBtn = document.getElementById('generateBtn');
    dom.generatePrompt = document.getElementById('generatePrompt');
    dom.generatedOutput = document.getElementById('generatedOutput');
    dom.generatingSpinner = document.getElementById('generatingSpinner');
    dom.generatedText = document.getElementById('generatedText');
    dom.charCount = document.getElementById('charCount');
    dom.hashtagsArea = document.getElementById('hashtagsArea');
    dom.copyPostBtn = document.getElementById('copyPostBtn');
    dom.copyPostHashtagsBtn = document.getElementById('copyPostHashtagsBtn');
    dom.regenerateBtn = document.getElementById('regenerateBtn');
    dom.postingTips = document.getElementById('postingTips');
    dom.tipContent = document.getElementById('tipContent');

    // Image modal
    dom.imageModal = document.getElementById('imageModal');
    dom.imageModalClose = document.getElementById('imageModalClose');
    dom.imageCanvas = document.getElementById('imageCanvas');
    dom.imagePreviewArea = document.getElementById('imagePreviewArea');
    dom.downloadImageBtn = document.getElementById('downloadImageBtn');
    dom.copyImageBtn = document.getElementById('copyImageBtn');

    // Settings
    dom.settingsBtn = document.getElementById('settingsBtn');
    dom.settingsModal = document.getElementById('settingsModal');
    dom.settingsClose = document.getElementById('settingsClose');
    dom.apiKeyInput = document.getElementById('apiKeyInput');
    dom.saveApiKey = document.getElementById('saveApiKey');

    // Welcome
    dom.welcomeModal = document.getElementById('welcomeModal');
    dom.welcomeApiKeyInput = document.getElementById('welcomeApiKeyInput');
    dom.welcomeSaveKey = document.getElementById('welcomeSaveKey');
    dom.welcomeSkip = document.getElementById('welcomeSkip');

    // Context menu
    dom.contextMenu = document.getElementById('contextMenu');
  }

  /**
   * Bind all event listeners
   */
  function bindEvents() {
    // Refresh buttons
    dom.refreshBtnHeader.addEventListener('click', handleRefresh);
    dom.fabRefresh.addEventListener('click', handleRefresh);
    if (dom.retryBtn) dom.retryBtn.addEventListener('click', handleRefresh);

    // Region filters
    dom.regionFilters.addEventListener('click', function(e) {
      if (e.target.classList.contains('filter-tab')) {
        setActiveFilter(e.target);
        state.currentRegion = e.target.dataset.region;
        filterAndRender();
      }
    });

    // Sort toggle
    document.querySelector('.sort-toggle').addEventListener('click', function(e) {
      if (e.target.classList.contains('sort-btn')) {
        document.querySelectorAll('.sort-btn').forEach(function(btn) {
          btn.classList.remove('active');
        });
        e.target.classList.add('active');
        state.currentSort = e.target.dataset.sort;
        filterAndRender();
      }
    });

    // Modal back
    dom.modalBack.addEventListener('click', closeContentModal);

    // Content modal overlay click to close
    dom.contentModal.addEventListener('click', function(e) {
      if (e.target === dom.contentModal) closeContentModal();
    });

    // Platform tabs
    dom.platformTabs.addEventListener('click', function(e) {
      if (e.target.classList.contains('platform-tab')) {
        setActivePlatformTab(e.target);
        state.currentPlatform = e.target.dataset.platform;
        resetGeneratedContent();
        updatePostingTips();
      }
    });

    // Style selector
    dom.styleSelector.addEventListener('click', function(e) {
      if (e.target.classList.contains('style-btn')) {
        document.querySelectorAll('.style-btn').forEach(function(btn) {
          btn.classList.remove('active');
        });
        e.target.classList.add('active');
        state.currentStyle = e.target.dataset.style;
        resetGeneratedContent();
      }
    });

    // Generate button
    dom.generateBtn.addEventListener('click', handleGenerate);
    dom.regenerateBtn.addEventListener('click', handleGenerate);

    // Copy buttons
    dom.copyPostBtn.addEventListener('click', function() {
      if (state.generatedPost) {
        THL.Utils.copyToClipboard(state.generatedPost, 'Post copied to clipboard!');
        THL.Utils.showCopiedState(dom.copyPostBtn, 'Copy Post');
      }
    });

    dom.copyPostHashtagsBtn.addEventListener('click', function() {
      if (state.generatedPost) {
        var hashtagStr = state.generatedHashtags.map(function(h) {
          return h.startsWith('#') ? h : '#' + h;
        }).join(' ');
        var text = state.generatedPost + '\n\n' + hashtagStr;
        THL.Utils.copyToClipboard(text, 'Post + hashtags copied!');
        THL.Utils.showCopiedState(dom.copyPostHashtagsBtn, 'Copy Post + Hashtags');
      }
    });

    // Image modal
    dom.imageModalClose.addEventListener('click', closeImageModal);
    dom.imageModal.addEventListener('click', function(e) {
      if (e.target === dom.imageModal) closeImageModal();
    });

    // Image style toggle
    document.querySelector('.image-style-toggle').addEventListener('click', function(e) {
      if (e.target.classList.contains('image-style-btn')) {
        document.querySelectorAll('.image-style-btn').forEach(function(btn) {
          btn.classList.remove('active');
        });
        e.target.classList.add('active');
        state.currentImageStyle = e.target.dataset.imageStyle;
        if (state.currentArticle) {
          THL.ImageGenerator.generateImage(dom.imageCanvas, state.currentArticle, state.currentImageStyle);
        }
      }
    });

    dom.downloadImageBtn.addEventListener('click', function() {
      var slug = state.currentArticle ? state.currentArticle.title.substring(0, 30).replace(/\W+/g, '-').toLowerCase() : 'headline';
      THL.ImageGenerator.downloadImage(dom.imageCanvas, 'thl-' + slug + '.png');
    });

    dom.copyImageBtn.addEventListener('click', function() {
      THL.ImageGenerator.copyImage(dom.imageCanvas);
    });

    // Settings
    dom.settingsBtn.addEventListener('click', openSettings);
    dom.settingsClose.addEventListener('click', closeSettings);
    dom.settingsModal.addEventListener('click', function(e) {
      if (e.target === dom.settingsModal) closeSettings();
    });
    dom.saveApiKey.addEventListener('click', function() {
      var key = dom.apiKeyInput.value.trim();
      if (key) {
        THL.Utils.setApiKey(key);
        THL.Utils.showToast('API key saved!');
        closeSettings();
      }
    });

    // Welcome
    dom.welcomeSaveKey.addEventListener('click', function() {
      var key = dom.welcomeApiKeyInput.value.trim();
      if (key) {
        THL.Utils.setApiKey(key);
        THL.Utils.showToast('API key saved! Welcome to The Headline Lab.');
      }
      THL.Utils.markVisited();
      closeWelcome();
    });

    dom.welcomeSkip.addEventListener('click', function() {
      THL.Utils.markVisited();
      closeWelcome();
    });

    // Context menu - close on click outside
    document.addEventListener('click', function() {
      dom.contextMenu.classList.add('hidden');
    });

    // Context menu actions
    dom.contextMenu.addEventListener('click', function(e) {
      var action = e.target.dataset.action;
      if (!action || !state.longPressArticle) return;

      if (action === 'copyHeadline') {
        THL.Utils.copyToClipboard(state.longPressArticle.title, 'Headline copied!');
      } else if (action === 'generatePosts') {
        openContentModal(state.longPressArticle);
      } else if (action === 'createImage') {
        openImageModal(state.longPressArticle);
      }

      dom.contextMenu.classList.add('hidden');
    });

    // Keyboard: Escape to close modals
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        if (!dom.imageModal.classList.contains('hidden')) {
          closeImageModal();
        } else if (!dom.contentModal.classList.contains('hidden')) {
          closeContentModal();
        } else if (!dom.settingsModal.classList.contains('hidden')) {
          closeSettings();
        }
      }
    });
  }

  /**
   * Set active filter tab
   */
  function setActiveFilter(tab) {
    document.querySelectorAll('.filter-tab').forEach(function(t) {
      t.classList.remove('active');
    });
    tab.classList.add('active');
  }

  /**
   * Set active platform tab
   */
  function setActivePlatformTab(tab) {
    document.querySelectorAll('.platform-tab').forEach(function(t) {
      t.classList.remove('active');
    });
    tab.classList.add('active');
  }

  /**
   * Filter articles by region and sort
   */
  function filterAndRender() {
    var articles = state.articles.slice();

    // Filter by region
    if (state.currentRegion !== 'all') {
      articles = articles.filter(function(a) {
        return a.region === state.currentRegion;
      });
    }

    // Sort
    if (state.currentSort === 'viral') {
      articles.sort(function(a, b) { return b.viralScore - a.viralScore; });
    } else {
      articles.sort(function(a, b) {
        var dateA = a.pubDate instanceof Date ? a.pubDate : new Date(a.pubDate);
        var dateB = b.pubDate instanceof Date ? b.pubDate : new Date(b.pubDate);
        return dateB - dateA;
      });
    }

    state.filteredArticles = articles;
    renderArticles(articles);
  }

  /**
   * Render article cards
   */
  function renderArticles(articles) {
    dom.articlesList.innerHTML = '';

    if (articles.length === 0) {
      dom.emptyState.classList.remove('hidden');
      return;
    }

    dom.emptyState.classList.add('hidden');

    var fragment = document.createDocumentFragment();

    for (var i = 0; i < articles.length; i++) {
      fragment.appendChild(createArticleCard(articles[i], i));
    }

    dom.articlesList.appendChild(fragment);
  }

  /**
   * Create a single article card element
   */
  function createArticleCard(article, index) {
    var card = document.createElement('div');
    card.className = 'news-card';
    card.style.animationDelay = Math.min(index * 0.05, 0.5) + 's';

    var descriptionText = THL.Utils.truncate(article.description, 100);

    card.innerHTML =
      '<div class="card-top">' +
        '<span class="card-source">' + escapeHtml(article.source) + ' <span class="card-region">&bull; ' + escapeHtml(article.region) + '</span></span>' +
        '<div class="viral-badge ' + article.heatClass + '">' + article.viralScore + '</div>' +
      '</div>' +
      '<h3 class="card-headline">' + escapeHtml(article.title) + '</h3>' +
      '<p class="card-description">' + escapeHtml(descriptionText) + '</p>' +
      '<div class="card-bottom">' +
        '<div class="card-meta">' +
          '<span class="card-time">' + THL.Utils.timeAgo(article.pubDate) + '</span>' +
          '<span class="heat-label ' + article.heatClass + '">' + article.heatLabel.toUpperCase() + '</span>' +
        '</div>' +
        '<div class="card-actions">' +
          '<button class="btn-gold btn-sm card-generate-btn">Generate Posts</button>' +
          '<button class="btn-outlined btn-sm card-image-btn">Create Image</button>' +
        '</div>' +
      '</div>';

    // Click card to open generation view
    card.addEventListener('click', function(e) {
      // Don't open modal if clicking action buttons
      if (e.target.classList.contains('card-generate-btn') ||
          e.target.classList.contains('card-image-btn')) {
        return;
      }
      openContentModal(article);
    });

    // Generate Posts button
    card.querySelector('.card-generate-btn').addEventListener('click', function(e) {
      e.stopPropagation();
      openContentModal(article);
    });

    // Create Image button
    card.querySelector('.card-image-btn').addEventListener('click', function(e) {
      e.stopPropagation();
      openImageModal(article);
    });

    // Long press for context menu
    var longPressTimer;
    card.addEventListener('touchstart', function(e) {
      longPressTimer = setTimeout(function() {
        e.preventDefault();
        state.longPressArticle = article;
        showContextMenu(e.touches[0].clientX, e.touches[0].clientY);
      }, 600);
    }, { passive: false });

    card.addEventListener('touchend', function() {
      clearTimeout(longPressTimer);
    });

    card.addEventListener('touchmove', function() {
      clearTimeout(longPressTimer);
    });

    return card;
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(text));
    return div.innerHTML;
  }

  /**
   * Show context menu at position
   */
  function showContextMenu(x, y) {
    dom.contextMenu.classList.remove('hidden');
    dom.contextMenu.style.left = Math.min(x, window.innerWidth - 200) + 'px';
    dom.contextMenu.style.top = Math.min(y, window.innerHeight - 160) + 'px';
  }

  /**
   * Open content generation modal
   */
  function openContentModal(article) {
    state.currentArticle = article;
    state.currentPlatform = 'facebook';
    state.currentStyle = 'professional';

    // Reset platform tabs
    document.querySelectorAll('.platform-tab').forEach(function(t) {
      t.classList.remove('active');
    });
    document.querySelector('[data-platform="facebook"]').classList.add('active');

    // Reset style
    document.querySelectorAll('.style-btn').forEach(function(t) {
      t.classList.remove('active');
    });
    document.querySelector('[data-style="professional"]').classList.add('active');

    // Populate modal
    dom.modalHeadline.textContent = THL.Utils.truncate(article.title, 40);
    dom.modalViralBadge.textContent = article.viralScore;
    dom.modalViralBadge.className = 'viral-badge modal-badge ' + article.heatClass;
    dom.modalFullHeadline.textContent = article.title;
    dom.modalSource.textContent = 'Source: ' + article.source;
    dom.modalDescription.textContent = article.description || '';

    resetGeneratedContent();
    updatePostingTips();

    dom.contentModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  /**
   * Close content generation modal
   */
  function closeContentModal() {
    dom.contentModal.classList.add('hidden');
    document.body.style.overflow = '';
    state.currentArticle = null;
  }

  /**
   * Reset generated content area
   */
  function resetGeneratedContent() {
    dom.generatePrompt.classList.remove('hidden');
    dom.generatedOutput.classList.add('hidden');
    dom.generatingSpinner.classList.add('hidden');
    dom.generatedText.value = '';
    dom.hashtagsArea.innerHTML = '';
    dom.charCount.textContent = '0 / 2000';
    dom.charCount.classList.remove('near-limit');
    state.generatedPost = null;
    state.generatedHashtags = [];

    // Update generate button text based on platform
    var btnText = state.currentPlatform === 'reel' ? 'Generate Script' : 'Generate Post';
    dom.generateBtn.textContent = btnText;

    // Update copy button text
    var copyText = state.currentPlatform === 'reel' ? 'Copy Script' : 'Copy Post';
    dom.copyPostBtn.textContent = copyText;

    // Hide/show hashtag-related elements for reel
    if (state.currentPlatform === 'reel') {
      dom.copyPostHashtagsBtn.classList.add('hidden');
    } else {
      dom.copyPostHashtagsBtn.classList.remove('hidden');
    }
  }

  /**
   * Handle content generation
   */
  function handleGenerate() {
    if (!state.currentArticle) return;

    var apiKey = THL.Utils.getApiKey();
    if (!apiKey) {
      THL.Utils.showToast('Please add your API key in Settings first.');
      openSettings();
      return;
    }

    // Show generating state
    dom.generatePrompt.classList.add('hidden');
    dom.generatedOutput.classList.remove('hidden');
    dom.generatingSpinner.classList.remove('hidden');
    dom.generatedText.value = '';

    THL.ContentGenerator.generateContent(
      state.currentArticle,
      state.currentPlatform,
      state.currentStyle
    ).then(function(result) {
      dom.generatingSpinner.classList.add('hidden');

      state.generatedPost = result.post;
      state.generatedHashtags = result.hashtags;

      dom.generatedText.value = result.post;

      // Update character count
      updateCharCount();

      // Render hashtags
      renderHashtags(result.hashtags);

    }).catch(function(err) {
      dom.generatingSpinner.classList.add('hidden');
      dom.generatePrompt.classList.remove('hidden');
      dom.generatedOutput.classList.add('hidden');
      THL.Utils.showToast('Generation failed: ' + err.message);
    });
  }

  /**
   * Update character count display
   */
  function updateCharCount() {
    var charLimit = THL.ContentGenerator.getCharLimit(state.currentPlatform);
    var count = (state.generatedPost || '').length;

    if (charLimit) {
      dom.charCount.textContent = count.toLocaleString() + ' / ' + charLimit.toLocaleString();
      if (charLimit - count <= 20) {
        dom.charCount.classList.add('near-limit');
      } else {
        dom.charCount.classList.remove('near-limit');
      }
    } else {
      // Reel script — show word count instead
      var wordCount = (state.generatedPost || '').split(/\s+/).filter(Boolean).length;
      dom.charCount.textContent = wordCount + ' words (~' + Math.round(wordCount / 2.5) + 's read)';
      dom.charCount.classList.remove('near-limit');
    }
  }

  /**
   * Render hashtag pills
   */
  function renderHashtags(hashtags) {
    dom.hashtagsArea.innerHTML = '';
    if (!hashtags || hashtags.length === 0) return;

    for (var i = 0; i < hashtags.length; i++) {
      var pill = document.createElement('span');
      pill.className = 'hashtag-pill';
      pill.textContent = hashtags[i].startsWith('#') ? hashtags[i] : '#' + hashtags[i];
      dom.hashtagsArea.appendChild(pill);
    }
  }

  /**
   * Update posting tips section
   */
  function updatePostingTips() {
    if (!state.currentArticle) return;

    var tip = THL.PostingTips.getRecommendation(state.currentArticle, state.currentPlatform);

    dom.tipContent.innerHTML =
      '<div class="tip-time">' +
        '<span class="tip-urgency ' + tip.urgency + '"></span>' +
        '<strong>' + escapeHtml(tip.time) + '</strong>' +
      '</div>' +
      '<p class="tip-reason">' + escapeHtml(tip.reason) + '</p>';
  }

  /**
   * Open image generation modal
   */
  function openImageModal(article) {
    state.currentArticle = article;
    state.currentImageStyle = 'breaking';

    // Reset style toggle
    document.querySelectorAll('.image-style-btn').forEach(function(btn) {
      btn.classList.remove('active');
    });
    document.querySelector('[data-image-style="breaking"]').classList.add('active');

    dom.imageModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    // Generate image
    THL.ImageGenerator.generateImage(dom.imageCanvas, article, 'breaking');
  }

  /**
   * Close image modal
   */
  function closeImageModal() {
    dom.imageModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /**
   * Open settings modal
   */
  function openSettings() {
    var currentKey = THL.Utils.getApiKey();
    dom.apiKeyInput.value = currentKey;
    dom.settingsModal.classList.remove('hidden');
  }

  /**
   * Close settings modal
   */
  function closeSettings() {
    dom.settingsModal.classList.add('hidden');
  }

  /**
   * Close welcome modal
   */
  function closeWelcome() {
    dom.welcomeModal.classList.add('hidden');
  }

  /**
   * Handle refresh
   */
  function handleRefresh() {
    if (state.isLoading) return;
    loadFeeds(true);
  }

  /**
   * Load feeds, score, and render
   */
  function loadFeeds(forceRefresh) {
    state.isLoading = true;
    dom.skeletonLoader.classList.remove('hidden');
    dom.articlesList.innerHTML = '';
    dom.emptyState.classList.add('hidden');
    dom.fabRefresh.classList.add('loading');

    var fetchFn = forceRefresh ? THL.Feeds.refreshFeeds : THL.Feeds.fetchAllFeeds;

    fetchFn().then(function(articles) {
      // Score and sort
      state.articles = THL.ViralScore.scoreAndSort(articles);

      dom.skeletonLoader.classList.add('hidden');
      dom.fabRefresh.classList.remove('loading');
      state.isLoading = false;

      filterAndRender();

      if (forceRefresh) {
        THL.Utils.showToast('Feeds refreshed!');
      }
    }).catch(function(err) {
      dom.skeletonLoader.classList.add('hidden');
      dom.fabRefresh.classList.remove('loading');
      state.isLoading = false;
      dom.emptyState.classList.remove('hidden');
    });
  }

  /**
   * Show first-run welcome if needed
   */
  function checkFirstRun() {
    if (THL.Utils.isFirstRun()) {
      dom.welcomeModal.classList.remove('hidden');
    }
  }

  /**
   * Initialize the application
   */
  function init() {
    cacheDom();
    bindEvents();
    checkFirstRun();
    loadFeeds(false);
  }

  // Boot when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    refresh: handleRefresh,
    getState: function() { return state; }
  };
})();
