/* ============================================
   The Headline Lab — Viral Score Engine
   ============================================ */

THL.ViralScore = (function() {
  'use strict';

  // Keyword tiers for engagement scoring
  var TIER1_KEYWORDS = ['breaking', 'resign', 'impeach', 'arrest', 'assassin', 'coup', 'war', 'invasion', 'bomb', 'scandal', 'emergency', 'crisis'];
  var TIER2_KEYWORDS = ['election', 'vote', 'debate', 'protest', 'fired', 'banned', 'investigation', 'indicted', 'guilty'];
  var TIER3_KEYWORDS = ['announce', 'reveal', 'leaked', 'exclusive', 'confirmed', 'deadline', 'rally', 'summit'];

  // Category detection keywords
  var CATEGORY_KEYWORDS = {
    scandal: ['scandal', 'corrupt', 'resign', 'impeach', 'guilty', 'fraud', 'misconduct', 'ethics', 'bribery', 'coverup', 'cover-up', 'indicted', 'charged'],
    election: ['election', 'vote', 'voting', 'ballot', 'campaign', 'candidate', 'poll', 'primary', 'caucus', 'electoral', 'referendum'],
    conflict: ['war', 'invasion', 'bomb', 'missile', 'military', 'troops', 'attack', 'conflict', 'strike', 'airstrike', 'ceasefire', 'nato', 'sanction'],
    policy: ['bill', 'law', 'legislation', 'policy', 'regulation', 'executive order', 'budget', 'congress', 'parliament', 'senate', 'supreme court'],
    economy: ['economy', 'inflation', 'recession', 'gdp', 'unemployment', 'trade', 'tariff', 'market', 'stock', 'federal reserve', 'interest rate', 'debt']
  };

  /**
   * Calculate multi-feed appearance score (40% weight)
   */
  function scoreFeedAppearance(article) {
    var count = article.feedCount || 1;
    if (count >= 4) return 40;
    if (count === 3) return 35;
    if (count === 2) return 25;
    return 10;
  }

  /**
   * Calculate recency score (25% weight)
   */
  function scoreRecency(article) {
    var now = new Date();
    var pubDate = article.pubDate instanceof Date ? article.pubDate : new Date(article.pubDate);
    var hoursAgo = (now - pubDate) / 3600000;

    if (hoursAgo <= 1) return 25;
    if (hoursAgo <= 3) return 20;
    if (hoursAgo <= 6) return 15;
    if (hoursAgo <= 12) return 10;
    if (hoursAgo <= 24) return 5;
    return 0;
  }

  /**
   * Calculate keyword trigger score (20% weight)
   * Uses highest tier match only — no stacking
   */
  function scoreKeywords(article) {
    var text = ((article.title || '') + ' ' + (article.description || '')).toLowerCase();

    // Check Tier 1 first (highest value)
    for (var i = 0; i < TIER1_KEYWORDS.length; i++) {
      if (text.indexOf(TIER1_KEYWORDS[i]) !== -1) return 20;
    }

    // Check Tier 2
    for (var j = 0; j < TIER2_KEYWORDS.length; j++) {
      if (text.indexOf(TIER2_KEYWORDS[j]) !== -1) return 15;
    }

    // Check Tier 3
    for (var k = 0; k < TIER3_KEYWORDS.length; k++) {
      if (text.indexOf(TIER3_KEYWORDS[k]) !== -1) return 10;
    }

    return 0;
  }

  /**
   * Detect article category and return boost score (15% weight)
   */
  function scoreCategory(article) {
    var text = ((article.title || '') + ' ' + (article.description || '')).toLowerCase();
    var detected = 'general';

    var categories = Object.keys(CATEGORY_KEYWORDS);
    var maxMatches = 0;

    for (var c = 0; c < categories.length; c++) {
      var cat = categories[c];
      var keywords = CATEGORY_KEYWORDS[cat];
      var matches = 0;

      for (var k = 0; k < keywords.length; k++) {
        if (text.indexOf(keywords[k]) !== -1) matches++;
      }

      if (matches > maxMatches) {
        maxMatches = matches;
        detected = cat;
      }
    }

    article.detectedCategory = detected;

    switch (detected) {
      case 'scandal': return 15;
      case 'election': return 12;
      case 'conflict': return 12;
      case 'policy': return 8;
      case 'economy': return 6;
      default: return 3;
    }
  }

  /**
   * Get heat label from score
   */
  function getHeatLabel(score) {
    if (score >= 76) return 'Viral';
    if (score >= 56) return 'Hot';
    if (score >= 31) return 'Warm';
    return 'Low';
  }

  /**
   * Get heat CSS class
   */
  function getHeatClass(label) {
    switch (label) {
      case 'Viral': return 'heat-viral';
      case 'Hot': return 'heat-hot';
      case 'Warm': return 'heat-warm';
      default: return 'heat-low';
    }
  }

  /**
   * Calculate the overall viral score for a single article
   */
  function calculateScore(article) {
    var feedScore = scoreFeedAppearance(article);
    var recencyScore = scoreRecency(article);
    var keywordScore = scoreKeywords(article);
    var categoryScore = scoreCategory(article);

    var total = feedScore + recencyScore + keywordScore + categoryScore;
    total = Math.min(100, Math.max(0, total));

    article.viralScore = total;
    article.heatLabel = getHeatLabel(total);
    article.heatClass = getHeatClass(article.heatLabel);

    return article;
  }

  /**
   * Score all articles and sort by viral score descending
   */
  function scoreAndSort(articles) {
    for (var i = 0; i < articles.length; i++) {
      calculateScore(articles[i]);
    }

    articles.sort(function(a, b) {
      return b.viralScore - a.viralScore;
    });

    return articles;
  }

  return {
    calculateScore: calculateScore,
    scoreAndSort: scoreAndSort,
    getHeatLabel: getHeatLabel,
    getHeatClass: getHeatClass
  };
})();
