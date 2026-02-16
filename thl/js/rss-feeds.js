/* ============================================
   The Headline Lab — RSS Feed Aggregation
   ============================================ */

THL.Feeds = (function() {
  'use strict';

  var FEEDS = {
    CA: [
      { name: 'CBC Politics', url: 'https://www.cbc.ca/webfeed/rss/rss-politics' },
      { name: 'Globe and Mail', url: 'https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/politics/' },
      { name: 'CTV News', url: 'https://www.ctvnews.ca/rss/politics' },
      { name: 'Global News Canada', url: 'https://globalnews.ca/feed/' },
      { name: 'National Post', url: 'https://nationalpost.com/feed' },
      { name: 'Toronto Star', url: 'https://www.thestar.com/search/?f=rss&t=article&c=news/politics*' },
      { name: 'Macleans', url: 'https://macleans.ca/feed/' }
    ],
    US: [
      { name: 'AP News Politics', url: 'https://rsshub.app/apnews/topics/politics' },
      { name: 'Reuters World', url: 'https://www.reutersagency.com/feed/' },
      { name: 'NPR Politics', url: 'https://feeds.npr.org/1014/rss.xml' },
      { name: 'Politico', url: 'https://www.politico.com/rss/politics08.xml' },
      { name: 'The Hill', url: 'https://thehill.com/feed/' },
      { name: 'PBS NewsHour', url: 'https://www.pbs.org/newshour/feeds/rss/headlines' },
      { name: 'CNN Politics', url: 'http://rss.cnn.com/rss/cnn_allpolitics.rss' },
      { name: 'Fox News Politics', url: 'https://moxie.foxnews.com/google-publisher/politics.xml' }
    ],
    WORLD: [
      { name: 'BBC World', url: 'http://feeds.bbci.co.uk/news/world/rss.xml' },
      { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
      { name: 'The Guardian World', url: 'https://www.theguardian.com/world/rss' },
      { name: 'France24', url: 'https://www.france24.com/en/rss' },
      { name: 'DW News', url: 'https://rss.dw.com/rdf/rss-en-world' }
    ]
  };

  var PROXY_URL = 'https://api.allorigins.win/get?url=';
  var CACHE_KEY = 'thl_feed_cache';
  var CACHE_TTL = 15; // minutes

  /**
   * Fetch a single RSS feed through CORS proxy
   */
  function fetchFeed(feed, region) {
    var encodedUrl = encodeURIComponent(feed.url);
    var proxyUrl = PROXY_URL + encodedUrl;

    return fetch(proxyUrl)
      .then(function(response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function(data) {
        if (!data.contents) return [];
        return parseRSS(data.contents, feed.name, region);
      })
      .catch(function() {
        // Silently skip failed feeds
        return [];
      });
  }

  /**
   * Parse RSS XML string into article objects
   */
  function parseRSS(xmlString, sourceName, region) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(xmlString, 'text/xml');
    var articles = [];

    // Check for parse errors
    var parseError = doc.querySelector('parsererror');
    if (parseError) return articles;

    // Try RSS 2.0 items first
    var items = doc.querySelectorAll('item');

    // Fall back to Atom entries
    if (items.length === 0) {
      items = doc.querySelectorAll('entry');
    }

    for (var i = 0; i < items.length && i < 20; i++) {
      var item = items[i];
      var article = parseItem(item, sourceName, region);
      if (article && article.title) {
        articles.push(article);
      }
    }

    return articles;
  }

  /**
   * Parse a single RSS item/entry into an article object
   */
  function parseItem(item, sourceName, region) {
    var title = getTextContent(item, 'title');
    if (!title) return null;

    var description = getTextContent(item, 'description') ||
                      getTextContent(item, 'summary') ||
                      getTextContent(item, 'content\\:encoded') || '';
    description = THL.Utils.stripHtml(description);

    var link = getTextContent(item, 'link');
    if (!link) {
      var linkEl = item.querySelector('link');
      if (linkEl) {
        link = linkEl.getAttribute('href') || linkEl.textContent || '';
      }
    }

    var pubDate = getTextContent(item, 'pubDate') ||
                  getTextContent(item, 'published') ||
                  getTextContent(item, 'dc\\:date') ||
                  getTextContent(item, 'updated') || '';

    var imageUrl = extractImage(item);

    var categories = [];
    var catEls = item.querySelectorAll('category');
    for (var i = 0; i < catEls.length; i++) {
      var cat = catEls[i].textContent.trim();
      if (cat) categories.push(cat);
    }

    return {
      title: title.trim(),
      description: THL.Utils.truncate(description, 500),
      link: link.trim(),
      source: sourceName,
      region: region,
      pubDate: pubDate ? new Date(pubDate) : new Date(),
      imageUrl: imageUrl,
      categories: categories,
      // These will be populated by the viral score engine
      viralScore: 0,
      heatLabel: 'Low'
    };
  }

  /**
   * Get text content of first matching element
   */
  function getTextContent(parent, selector) {
    try {
      var el = parent.querySelector(selector);
      return el ? el.textContent : '';
    } catch (e) {
      return '';
    }
  }

  /**
   * Try to extract an image URL from the item
   */
  function extractImage(item) {
    // media:content or media:thumbnail
    var mediaContent = item.querySelector('media\\:content, content');
    if (mediaContent && mediaContent.getAttribute('url')) {
      var mediaType = mediaContent.getAttribute('type') || '';
      if (mediaType.startsWith('image') || mediaContent.getAttribute('medium') === 'image' || !mediaType) {
        return mediaContent.getAttribute('url');
      }
    }

    var mediaThumbnail = item.querySelector('media\\:thumbnail, thumbnail');
    if (mediaThumbnail && mediaThumbnail.getAttribute('url')) {
      return mediaThumbnail.getAttribute('url');
    }

    // enclosure
    var enclosure = item.querySelector('enclosure');
    if (enclosure) {
      var encType = enclosure.getAttribute('type') || '';
      if (encType.startsWith('image')) {
        return enclosure.getAttribute('url');
      }
    }

    // Try to find image in description HTML
    var desc = getTextContent(item, 'description') || '';
    var imgMatch = desc.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) return imgMatch[1];

    return '';
  }

  /**
   * Deduplicate articles by comparing normalized titles
   */
  function deduplicateArticles(articles) {
    var seen = {};
    var deduplicated = [];
    var duplicateMap = {}; // normalized title -> array of source names

    // First pass: group by normalized title
    for (var i = 0; i < articles.length; i++) {
      var normalized = THL.Utils.normalizeTitle(articles[i].title);
      if (!duplicateMap[normalized]) {
        duplicateMap[normalized] = [];
      }
      duplicateMap[normalized].push(articles[i].source);
    }

    // Second pass: keep first occurrence, attach feed count
    for (var j = 0; j < articles.length; j++) {
      var norm = THL.Utils.normalizeTitle(articles[j].title);
      if (!seen[norm]) {
        seen[norm] = true;
        articles[j].feedCount = duplicateMap[norm].length;
        articles[j].appearsIn = duplicateMap[norm];
        deduplicated.push(articles[j]);
      }
    }

    return deduplicated;
  }

  /**
   * Fetch all feeds from all regions
   */
  function fetchAllFeeds(onProgress) {
    // Check cache first
    var cached = THL.Utils.cacheGet(CACHE_KEY);
    if (cached) {
      return Promise.resolve(cached);
    }

    var allPromises = [];
    var regions = Object.keys(FEEDS);

    for (var r = 0; r < regions.length; r++) {
      var region = regions[r];
      var feedList = FEEDS[region];
      for (var f = 0; f < feedList.length; f++) {
        allPromises.push(fetchFeed(feedList[f], region));
      }
    }

    return Promise.all(allPromises).then(function(results) {
      var allArticles = [];
      for (var i = 0; i < results.length; i++) {
        allArticles = allArticles.concat(results[i]);
      }

      // Deduplicate
      var deduplicated = deduplicateArticles(allArticles);

      // Cache results
      THL.Utils.cacheSet(CACHE_KEY, deduplicated, CACHE_TTL);

      return deduplicated;
    });
  }

  /**
   * Force refresh (clear cache and re-fetch)
   */
  function refreshFeeds() {
    sessionStorage.removeItem(CACHE_KEY);
    return fetchAllFeeds();
  }

  return {
    fetchAllFeeds: fetchAllFeeds,
    refreshFeeds: refreshFeeds,
    FEEDS: FEEDS
  };
})();
