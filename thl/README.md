# The Headline Lab (THL)

Political Content Engine — Aggregate news from 25+ RSS sources, score virality, and generate platform-optimized social media posts, reel scripts, and branded shareable images.

## Features

- **RSS Aggregation**: Live feeds from 25+ Canadian, American, and World news sources
- **Viral Score Engine**: Scores articles 0-100 based on multi-feed appearance, recency, keyword triggers, and category
- **AI Content Generation**: Generate Facebook, Instagram, Threads posts and Reel scripts via Claude API
- **Image Generator**: Canvas-based branded breaking news cards and share cards
- **Posting Tips**: Optimal posting time recommendations per platform
- **Mobile-First**: Designed for one-handed use with dark editorial aesthetic

## Setup

1. Deploy to Netlify (drag-and-drop the `thl/` folder or connect via CLI)
2. Open the app in your browser
3. Enter your [Anthropic API key](https://console.anthropic.com/) in Settings
4. Start generating content

## API Key

Content generation requires an Anthropic API key. The key is stored in your browser's localStorage and is only sent to Anthropic's API endpoint.

## Tech Stack

- HTML, CSS, Vanilla JavaScript (zero dependencies)
- Claude API (claude-sonnet-4-20250514) for content generation
- AllOrigins proxy for CORS-friendly RSS parsing
- HTML5 Canvas for image generation

## Deployment

### Netlify (Recommended)

1. Install Netlify CLI: `npm install -g netlify-cli`
2. Run: `netlify deploy --dir=thl --prod`

Or drag-and-drop the `thl/` folder into [Netlify Drop](https://app.netlify.com/drop).

## Branding

- **Name**: The Headline Lab
- **Handle**: @theheadlinelab
- **Primary Color**: #D4A017 (Gold)
- **Background**: #0D0D0D (Dark)
