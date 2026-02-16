/* ============================================
   The Headline Lab — Posting Tips Engine
   ============================================ */

THL.PostingTips = (function() {
  'use strict';

  // Optimal posting windows (hours in 24h format, local time)
  var OPTIMAL_TIMES = {
    facebook: {
      best: [
        { days: [2, 3, 4], hours: [9, 10, 12, 13] }
      ],
      good: [
        { days: [1, 2, 3, 4, 5], hours: [8, 9, 10, 11, 12, 13, 14, 15] }
      ],
      political: [
        { days: [1, 2, 3, 4, 5], hours: [7, 8, 9, 18, 19, 20] }
      ]
    },
    instagram: {
      best: [
        { days: [1, 2, 3, 4, 5], hours: [11, 12, 13] },
        { days: [2], hours: [9] }
      ],
      good: [
        { days: [1, 2, 3, 4, 5], hours: [10, 11, 12, 13, 14, 15] }
      ],
      reels: [
        { days: [4, 5, 6], hours: [9, 10, 11, 12] }
      ]
    },
    threads: {
      best: [
        { days: [1, 2, 3], hours: [7, 8, 9, 12, 13] }
      ],
      good: [
        { days: [1, 2, 3, 4, 5], hours: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16] }
      ]
    },
    reel: {
      best: [
        { days: [4, 5, 6], hours: [9, 10, 11, 12] }
      ],
      good: [
        { days: [1, 2, 3, 4, 5], hours: [10, 11, 12, 13, 14, 15] }
      ]
    }
  };

  /**
   * Check if current time matches a time window
   */
  function isInWindow(windows) {
    var now = new Date();
    var day = now.getDay(); // 0=Sun, 1=Mon...6=Sat
    var hour = now.getHours();

    for (var i = 0; i < windows.length; i++) {
      var w = windows[i];
      if (w.days.indexOf(day) !== -1 && w.hours.indexOf(hour) !== -1) {
        return true;
      }
    }
    return false;
  }

  /**
   * Find next optimal posting time
   */
  function getNextOptimalTime(platform) {
    var times = OPTIMAL_TIMES[platform];
    if (!times) return null;

    var now = new Date();
    var currentDay = now.getDay();
    var currentHour = now.getHours();

    // Check best windows for the next 7 days
    var bestWindows = times.best;

    for (var dayOffset = 0; dayOffset < 7; dayOffset++) {
      var checkDay = (currentDay + dayOffset) % 7;

      for (var w = 0; w < bestWindows.length; w++) {
        var window = bestWindows[w];
        if (window.days.indexOf(checkDay) === -1) continue;

        for (var h = 0; h < window.hours.length; h++) {
          var checkHour = window.hours[h];

          // If today, only consider future hours
          if (dayOffset === 0 && checkHour <= currentHour) continue;

          // Build the date
          var nextTime = new Date(now);
          nextTime.setDate(now.getDate() + dayOffset);
          nextTime.setHours(checkHour, 0, 0, 0);
          return nextTime;
        }
      }
    }

    return null;
  }

  /**
   * Format time for display
   */
  function formatTime(date) {
    if (!date) return 'No optimal time found';
    var now = new Date();
    var diffMs = date - now;
    var diffHrs = Math.floor(diffMs / 3600000);

    var timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    var dayStr = '';

    if (date.toDateString() === now.toDateString()) {
      dayStr = 'Today';
    } else {
      var tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      if (date.toDateString() === tomorrow.toDateString()) {
        dayStr = 'Tomorrow';
      } else {
        dayStr = date.toLocaleDateString([], { weekday: 'long' });
      }
    }

    return dayStr + ' at ' + timeStr;
  }

  /**
   * Determine if current time is a weekend
   */
  function isWeekend() {
    var day = new Date().getDay();
    return day === 0 || day === 6;
  }

  /**
   * Get posting recommendation for an article on a platform
   */
  function getRecommendation(article, platform) {
    var viralScore = article.viralScore || 0;
    var category = article.detectedCategory || 'general';
    var times = OPTIMAL_TIMES[platform];

    var result = {
      urgency: 'yellow',
      time: '',
      reason: '',
      isNow: false
    };

    // Rule 1: Very high viral score — post immediately
    if (viralScore > 75) {
      result.urgency = 'green';
      result.time = 'POST NOW';
      result.reason = 'Viral score ' + viralScore + ' — post immediately for maximum reach.';
      result.isNow = true;
      return result;
    }

    // Rule 2: Breaking news on Threads — post immediately
    if (platform === 'threads' && viralScore > 60) {
      result.urgency = 'green';
      result.time = 'POST NOW';
      result.reason = 'Hot breaking content performs best when posted immediately on Threads.';
      result.isNow = true;
      return result;
    }

    // Rule 3: High viral score — post within 2 hours or next window
    if (viralScore >= 56) {
      if (times && isInWindow(times.best)) {
        result.urgency = 'green';
        result.time = 'POST NOW';
        result.reason = 'Hot content + currently in an optimal posting window.';
        result.isNow = true;
      } else if (times && isInWindow(times.good)) {
        result.urgency = 'green';
        result.time = 'Post within the next 2 hours';
        result.reason = 'Viral score ' + viralScore + ' — don\'t wait too long, momentum matters.';
        result.isNow = true;
      } else {
        var nextTime = getNextOptimalTime(platform);
        result.urgency = 'yellow';
        result.time = nextTime ? formatTime(nextTime) : 'Next available window';
        result.reason = 'Hot content — consider posting at next optimal window or immediately.';
      }
      return result;
    }

    // Rule 4: Scandal/crisis — recommend morning
    if (category === 'scandal') {
      var now = new Date();
      var hour = now.getHours();
      if (hour >= 6 && hour <= 10) {
        result.urgency = 'green';
        result.time = 'POST NOW';
        result.reason = 'Scandal content performs best during morning hours when people check news.';
        result.isNow = true;
      } else {
        result.urgency = 'yellow';
        result.time = 'Tomorrow morning (7-9 AM)';
        result.reason = 'Political scandals get peak engagement during morning news cycles.';
      }
      return result;
    }

    // Rule 5: Election content — recommend evening
    if (category === 'election') {
      var nowE = new Date();
      var hourE = nowE.getHours();
      if (hourE >= 18 && hourE <= 21) {
        result.urgency = 'green';
        result.time = 'POST NOW';
        result.reason = 'Evening hours are prime time for election content engagement.';
        result.isNow = true;
      } else {
        result.urgency = 'yellow';
        result.time = 'Today/Tomorrow at 6-9 PM';
        result.reason = 'Election content drives most engagement during evening political discourse.';
      }
      return result;
    }

    // Default: Recommend next optimal window
    var nextOptimal = getNextOptimalTime(platform);
    result.urgency = 'yellow';
    result.time = nextOptimal ? formatTime(nextOptimal) : 'Next weekday, 9-12 PM';
    result.reason = 'Standard content — schedule for the next optimal posting window.';

    // Weekend note
    if (isWeekend()) {
      result.reason += ' Note: Weekend engagement is typically lower.';
    }

    return result;
  }

  /**
   * Check if current time is an optimal posting window for any platform
   */
  function isOptimalNow() {
    var platforms = Object.keys(OPTIMAL_TIMES);
    for (var i = 0; i < platforms.length; i++) {
      var times = OPTIMAL_TIMES[platforms[i]];
      if (isInWindow(times.best)) return true;
    }
    return false;
  }

  return {
    getRecommendation: getRecommendation,
    isOptimalNow: isOptimalNow,
    getNextOptimalTime: getNextOptimalTime
  };
})();
