/* ============================================
   The Headline Lab — Canvas Image Generator
   ============================================ */

THL.ImageGenerator = (function() {
  'use strict';

  var BRAND = {
    logo: 'THL',
    handle: '@theheadlinelab',
    fullName: 'The Headline Lab'
  };

  var COLORS = {
    gold: '#D4A017',
    goldLight: '#F5C518',
    bgDark: '#0D0D0D',
    surface: '#1A1A1A',
    white: '#FFFFFF',
    gray: '#AAAAAA',
    red: '#E53935'
  };

  var fontsLoaded = false;

  /**
   * Ensure fonts are loaded before rendering
   */
  function loadFonts() {
    if (fontsLoaded) return Promise.resolve();

    return document.fonts.ready.then(function() {
      fontsLoaded = true;
    }).catch(function() {
      fontsLoaded = true;
    });
  }

  /**
   * Word-wrap text on canvas
   */
  function wrapText(ctx, text, maxWidth) {
    var words = text.split(' ');
    var lines = [];
    var currentLine = '';

    for (var i = 0; i < words.length; i++) {
      var testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
      var metrics = ctx.measureText(testLine);

      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    return lines;
  }

  /**
   * Draw subtle noise/grain texture
   */
  function drawGrain(ctx, width, height) {
    var imageData = ctx.getImageData(0, 0, width, height);
    var data = imageData.data;
    for (var i = 0; i < data.length; i += 4) {
      var noise = (Math.random() - 0.5) * 12;
      data[i] += noise;
      data[i + 1] += noise;
      data[i + 2] += noise;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  /**
   * Draw the viral score badge
   */
  function drawViralBadge(ctx, x, y, score, heatLabel) {
    var radius = 22;
    var color = COLORS.gray;
    if (heatLabel === 'Warm') color = COLORS.gold;
    else if (heatLabel === 'Hot') color = '#E65100';
    else if (heatLabel === 'Viral') color = COLORS.goldLight;

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(score), x, y);
  }

  /**
   * Generate Breaking News style image (1080x1080)
   */
  function generateBreakingNews(canvas, article) {
    return loadFonts().then(function() {
      var width = 1080;
      var height = 1080;
      canvas.width = width;
      canvas.height = height;

      var ctx = canvas.getContext('2d');

      // Background gradient
      var gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, COLORS.bgDark);
      gradient.addColorStop(1, COLORS.surface);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Grain overlay
      drawGrain(ctx, width, height);

      var yOffset = 80;

      // Breaking banner for viral content
      if (article.viralScore > 75) {
        var bannerGradient = ctx.createLinearGradient(0, 0, width, 0);
        bannerGradient.addColorStop(0, COLORS.red);
        bannerGradient.addColorStop(1, COLORS.gold);
        ctx.fillStyle = bannerGradient;
        ctx.fillRect(0, 0, width, 50);

        ctx.fillStyle = COLORS.white;
        ctx.font = 'bold 22px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.letterSpacing = '6px';
        ctx.fillText('BREAKING', width / 2, 25);
        ctx.letterSpacing = '0px';

        yOffset = 110;
      }

      // THL Logo
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 72px "DM Serif Display", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(BRAND.logo, width / 2, yOffset);

      // Handle
      ctx.fillStyle = COLORS.white;
      ctx.font = '24px "DM Sans", sans-serif';
      ctx.fillText(BRAND.handle, width / 2, yOffset + 85);

      // Gold separator line
      var sepY = yOffset + 140;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width * 0.2, sepY);
      ctx.lineTo(width * 0.8, sepY);
      ctx.stroke();

      // Headline - auto-size to fit
      var headlineY = sepY + 60;
      var maxHeadlineWidth = width - 120;
      var fontSize = 48;
      var lineHeight;
      var lines;

      // Auto-size: try decreasing font sizes until text fits
      while (fontSize > 24) {
        ctx.font = fontSize + 'px "DM Serif Display", serif';
        lineHeight = fontSize * 1.35;
        lines = wrapText(ctx, article.title, maxHeadlineWidth);
        var totalHeight = lines.length * lineHeight;

        if (lines.length <= 4 && headlineY + totalHeight < height - 180) {
          break;
        }
        fontSize -= 2;
      }

      // Center headline vertically in available space
      var availableSpace = height - 180 - headlineY;
      var textHeight = lines.length * lineHeight;
      var startY = headlineY + (availableSpace - textHeight) / 2;

      ctx.fillStyle = COLORS.white;
      ctx.font = 'bold ' + fontSize + 'px "DM Serif Display", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      for (var i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], width / 2, startY + (i * lineHeight));
      }

      // Bottom separator
      var bottomSepY = height - 120;
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.2, bottomSepY);
      ctx.lineTo(width * 0.8, bottomSepY);
      ctx.stroke();

      // Source name (bottom left)
      ctx.fillStyle = COLORS.gray;
      ctx.font = '20px "DM Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Source: ' + article.source, 60, bottomSepY + 30);

      // Viral score badge (bottom right)
      drawViralBadge(ctx, width - 80, bottomSepY + 50, article.viralScore, article.heatLabel);
    });
  }

  /**
   * Generate Share Card style image (1080x1350)
   */
  function generateShareCard(canvas, article) {
    return loadFonts().then(function() {
      var width = 1080;
      var height = 1350;
      canvas.width = width;
      canvas.height = height;

      var ctx = canvas.getContext('2d');

      // Dark background
      var bgGradient = ctx.createLinearGradient(0, 0, 0, height);
      bgGradient.addColorStop(0, '#1a1520');
      bgGradient.addColorStop(1, COLORS.bgDark);
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, width, height);

      // Grain overlay
      drawGrain(ctx, width, height);

      // Card container (cream/white rounded rect)
      var cardX = 54;
      var cardY = 80;
      var cardW = width - 108;
      var cardH = height - 200;
      var cardRadius = 24;

      ctx.fillStyle = '#F5F0E8';
      ctx.beginPath();
      ctx.moveTo(cardX + cardRadius, cardY);
      ctx.lineTo(cardX + cardW - cardRadius, cardY);
      ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + cardRadius);
      ctx.lineTo(cardX + cardW, cardY + cardH - cardRadius);
      ctx.quadraticCurveTo(cardX + cardW, cardY + cardH, cardX + cardW - cardRadius, cardY + cardH);
      ctx.lineTo(cardX + cardRadius, cardY + cardH);
      ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - cardRadius);
      ctx.lineTo(cardX, cardY + cardRadius);
      ctx.quadraticCurveTo(cardX, cardY, cardX + cardRadius, cardY);
      ctx.closePath();
      ctx.fill();

      // THL logo on card
      ctx.fillStyle = COLORS.bgDark;
      ctx.font = 'bold 36px "DM Serif Display", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(BRAND.logo, width / 2, cardY + 30);

      // Full name below logo
      ctx.fillStyle = '#555555';
      ctx.font = '18px "DM Sans", sans-serif';
      ctx.fillText(BRAND.fullName, width / 2, cardY + 75);

      // Gold accent line
      ctx.strokeStyle = COLORS.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cardX + 60, cardY + 115);
      ctx.lineTo(cardX + cardW - 60, cardY + 115);
      ctx.stroke();

      // Headline on card
      var headlineStartY = cardY + 145;
      var headlineMaxW = cardW - 100;
      var hFontSize = 36;
      var hLineHeight;
      var hLines;

      while (hFontSize > 20) {
        ctx.font = 'bold ' + hFontSize + 'px "DM Serif Display", serif';
        hLineHeight = hFontSize * 1.4;
        hLines = wrapText(ctx, article.title, headlineMaxW);
        if (hLines.length <= 4) break;
        hFontSize -= 2;
      }

      ctx.fillStyle = COLORS.bgDark;
      ctx.font = 'bold ' + hFontSize + 'px "DM Serif Display", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      for (var i = 0; i < hLines.length; i++) {
        ctx.fillText(hLines[i], width / 2, headlineStartY + (i * hLineHeight));
      }

      // Bullet points from description
      var bulletStartY = headlineStartY + (hLines.length * hLineHeight) + 30;
      var description = article.description || '';
      var sentences = description.split(/[.!?]+/).filter(function(s) {
        return s.trim().length > 15;
      });

      var bulletPoints = sentences.slice(0, 3);
      var bulletMaxW = cardW - 140;

      ctx.font = '20px "DM Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      var bY = bulletStartY;
      for (var b = 0; b < bulletPoints.length; b++) {
        var bulletText = bulletPoints[b].trim();
        if (!bulletText) continue;

        // Gold dot marker
        ctx.fillStyle = COLORS.gold;
        ctx.beginPath();
        ctx.arc(cardX + 60, bY + 12, 5, 0, Math.PI * 2);
        ctx.fill();

        // Bullet text
        ctx.fillStyle = '#333333';
        var bLines = wrapText(ctx, bulletText, bulletMaxW);
        for (var bl = 0; bl < bLines.length && bl < 2; bl++) {
          ctx.fillText(bLines[bl], cardX + 80, bY + (bl * 28));
        }
        bY += bLines.length * 28 + 16;
      }

      // Source at bottom of card
      ctx.fillStyle = '#888888';
      ctx.font = '18px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Source: ' + article.source, width / 2, cardY + cardH - 30);

      // Viral score badge (bottom right corner outside card)
      drawViralBadge(ctx, width - 80, height - 60, article.viralScore, article.heatLabel);

      // Handle at bottom center
      ctx.fillStyle = COLORS.gold;
      ctx.font = '20px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(BRAND.handle, width / 2, height - 40);
    });
  }

  /**
   * Generate image on canvas based on style
   */
  function generateImage(canvas, article, style) {
    if (style === 'share') {
      return generateShareCard(canvas, article);
    }
    return generateBreakingNews(canvas, article);
  }

  /**
   * Download canvas as PNG
   */
  function downloadImage(canvas, filename) {
    filename = filename || 'thl-headline.png';

    canvas.toBlob(function(blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      THL.Utils.showToast('Image saved!');
    }, 'image/png');
  }

  /**
   * Copy canvas image to clipboard
   */
  function copyImage(canvas) {
    canvas.toBlob(function(blob) {
      try {
        var item = new ClipboardItem({ 'image/png': blob });
        navigator.clipboard.write([item]).then(function() {
          THL.Utils.showToast('Image copied to clipboard!');
        }).catch(function() {
          THL.Utils.showToast('Failed to copy image — try downloading instead');
        });
      } catch (e) {
        THL.Utils.showToast('Image copy not supported in this browser — try downloading instead');
      }
    }, 'image/png');
  }

  return {
    generateImage: generateImage,
    downloadImage: downloadImage,
    copyImage: copyImage
  };
})();
