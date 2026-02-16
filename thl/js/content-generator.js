/* ============================================
   The Headline Lab — Content Generation (Claude API)
   ============================================ */

THL.ContentGenerator = (function() {
  'use strict';

  var API_URL = 'https://api.anthropic.com/v1/messages';
  var MODEL = 'claude-sonnet-4-20250514';

  var PLATFORM_CONFIG = {
    facebook: {
      name: 'Facebook',
      charLimit: 2000,
      hashtagCount: '5-10'
    },
    instagram: {
      name: 'Instagram',
      charLimit: 2000,
      hashtagCount: '15-20'
    },
    threads: {
      name: 'Threads',
      charLimit: 455,
      hashtagCount: '3-5'
    },
    reel: {
      name: 'Reel Script',
      charLimit: null,
      hashtagCount: '0'
    }
  };

  var STYLE_DESCRIPTIONS = {
    professional: 'Write in a polished, authoritative, and journalistic tone. Use clear language, structured paragraphs, and measured analysis. Sound like a respected political commentator — informed, balanced but opinionated, and credible.',
    question: 'Lead with a provocative or thought-provoking question that hooks the reader. Use rhetorical questions throughout to drive engagement. Make the reader feel compelled to comment with their opinion. Sound curious and inviting of debate.',
    casual: 'Write in a conversational, relatable tone as if talking to a friend about the news. Use everyday language, contractions, and a bit of personality. Keep it accessible and engaging without being too informal. Sound like a smart friend who follows politics.',
    rage: 'Write with passionate urgency and controlled outrage. Use strong, emphatic language that conveys the gravity of the situation. Channel righteous indignation. Use punchy, short sentences mixed with longer impassioned ones. Sound like someone who is genuinely fired up but still articulate.'
  };

  /**
   * Build the system prompt for Claude
   */
  function buildSystemPrompt(platform, style) {
    var config = PLATFORM_CONFIG[platform];

    if (platform === 'reel') {
      return [
        'You are a social media content creator for The Headline Lab (@theheadlinelab), a political news content brand.',
        '',
        'Generate a REEL SCRIPT based on the news headline and description provided.',
        '',
        'CRITICAL RULES:',
        '- Write ONLY the spoken words the narrator would say',
        '- NO scene directions, NO B-roll notes, NO camera instructions, NO stage directions',
        '- NO brackets, NO parentheses for directions',
        '- Target 30-60 seconds of speaking time (approximately 75-150 words)',
        '- Structure: Hook line (attention grabber) -> Context (what happened) -> Hot take/analysis -> Call to action',
        '',
        'STYLE: ' + STYLE_DESCRIPTIONS[style],
        '',
        'ALWAYS end with a call to action like "Follow @theheadlinelab for more" or "What do you think? Drop a comment."',
        'ALWAYS include "Source: [source name]" as the last spoken line (use the source name, NOT a URL).',
        '',
        'Respond with ONLY valid JSON in this format:',
        '{"post": "the narrator script text", "hashtags": ["hashtag1", "hashtag2"]}'
      ].join('\n');
    }

    var charNote = config.charLimit ? 'STRICT character limit: ' + config.charLimit + ' characters maximum (including spaces). Count carefully.' : '';

    return [
      'You are a social media content creator for The Headline Lab (@theheadlinelab), a political news content brand.',
      '',
      'Generate a ' + config.name + ' post based on the news headline and description provided.',
      '',
      'PLATFORM: ' + config.name,
      charNote,
      'HASHTAGS: Generate ' + config.hashtagCount + ' relevant political/news hashtags.',
      '',
      'STYLE: ' + STYLE_DESCRIPTIONS[style],
      '',
      platform === 'facebook' ? 'FORMAT: Use paragraph breaks for readability. Create a compelling opening hook. End with source citation and hashtags.' : '',
      platform === 'instagram' ? 'FORMAT: Start with an attention-grabbing hook line. Use emoji spacing between paragraphs (sparingly, 2-3 max). Create a caption that drives saves and shares. End with source citation and hashtags.' : '',
      platform === 'threads' ? 'FORMAT: This must be a punchy, single-take hot take. Maximum 455 characters. Cite source inline. Include 3-5 hashtags inline at the end.' : '',
      '',
      'CRITICAL RULES:',
      '- ALWAYS include "Source: [source name]" at the end (use the source name provided, NEVER a URL link)',
      '- Stay within character limits STRICTLY',
      '- Do NOT make up facts not present in the headline/description',
      '- Do NOT include URLs or links',
      '- Make it shareable and engaging',
      '',
      'Respond with ONLY valid JSON in this format:',
      '{"post": "the full post text including source citation", "hashtags": ["hashtag1", "hashtag2", "hashtag3"]}'
    ].join('\n');
  }

  /**
   * Build the user prompt with article details
   */
  function buildUserPrompt(article) {
    return [
      'NEWS HEADLINE: ' + article.title,
      'SOURCE: ' + article.source,
      'DESCRIPTION: ' + (article.description || 'No description available.'),
      'VIRAL SCORE: ' + article.viralScore + '/100 (' + article.heatLabel + ')',
      '',
      'Generate the social media post now.'
    ].join('\n');
  }

  /**
   * Call the Anthropic Claude API
   */
  function generateContent(article, platform, style) {
    var apiKey = THL.Utils.getApiKey();

    if (!apiKey) {
      return Promise.reject(new Error('API key not set. Please add your Anthropic API key in Settings.'));
    }

    var systemPrompt = buildSystemPrompt(platform, style);
    var userPrompt = buildUserPrompt(article);

    return fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          { role: 'user', content: userPrompt }
        ]
      })
    })
    .then(function(response) {
      if (!response.ok) {
        return response.json().then(function(err) {
          throw new Error(err.error ? err.error.message : 'API request failed (' + response.status + ')');
        });
      }
      return response.json();
    })
    .then(function(data) {
      if (!data.content || !data.content[0] || !data.content[0].text) {
        throw new Error('Unexpected API response format');
      }

      var text = data.content[0].text.trim();

      // Try to parse as JSON
      try {
        // Handle potential markdown code blocks wrapping
        var jsonStr = text;
        if (jsonStr.indexOf('```') !== -1) {
          jsonStr = jsonStr.replace(/```json?\s*/g, '').replace(/```/g, '').trim();
        }
        var parsed = JSON.parse(jsonStr);
        return {
          post: parsed.post || '',
          hashtags: parsed.hashtags || []
        };
      } catch (e) {
        // If JSON parsing fails, treat the whole response as the post
        return {
          post: text,
          hashtags: []
        };
      }
    });
  }

  /**
   * Get character limit for a platform
   */
  function getCharLimit(platform) {
    var config = PLATFORM_CONFIG[platform];
    return config ? config.charLimit : null;
  }

  return {
    generateContent: generateContent,
    getCharLimit: getCharLimit,
    PLATFORM_CONFIG: PLATFORM_CONFIG
  };
})();
