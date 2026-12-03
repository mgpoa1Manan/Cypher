/**
 * @file website_service.ts
 * @description Direct User-Command Website Navigator & Web Search for CYPHER.
 * 
 * Rules:
 * - Unrestricted destination policy: no whitelist/blacklist restriction for valid web destinations.
 * - Opens strictly upon direct user voice or typed request.
 * - No browser automation, form filling, downloading, or background redirection.
 * - Stop cancels pending website requests.
 */

import { activityLogger } from './activity_logger';
import { safetyService } from './safety_service';
import { knowledgeService } from './knowledge_service';
import { appLauncherService } from './app_launcher_service';

export interface WebsiteIntentResult {
  isWebsite: boolean;
  url?: string;
  displayTitle?: string;
  isSearch?: boolean;
  searchQuery?: string;
  clarificationNeeded?: boolean;
  reason?: string;
}

class WebsiteService {
  /**
   * Parses user input for website navigation or search commands.
   * Completely unrestricted destination policy.
   */
  public parseWebsiteIntent(query: string): WebsiteIntentResult {
    const raw = query.trim();
    const lower = raw.toLowerCase();

    // Check custom taught shortcuts in knowledge base first
    const taughtMemories = knowledgeService.getAll();
    for (const mem of taughtMemories) {
      if (mem.category === 'shortcut' || mem.content.startsWith('http') || mem.topic.toLowerCase().includes('website') || mem.topic.toLowerCase().includes('link')) {
        const topicClean = mem.topic.toLowerCase().replace(/^(?:website|link|url|shortcut):\s*/i, '');
        if (lower.includes(topicClean) || lower.includes(`open ${topicClean}`) || lower.includes(`go to ${topicClean}`)) {
          let targetUrl = mem.content.trim();
          if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
            targetUrl = `https://${targetUrl}`;
          }
          return {
            isWebsite: true,
            url: targetUrl,
            displayTitle: mem.topic,
          };
        }
      }
    }

    // Check for YouTube playback: "play [query] on youtube", "open youtube and play [query]", "search youtube for [query]"
    const ytMatch = raw.match(/^(?:cypher|jarvis,?\s*)?(?:play\s+(.+?)\s+on\s+youtube|open\s+youtube\s+and\s+play\s+(.+)|search\s+youtube\s+for\s+(.+)|watch\s+(.+)\s+on\s+youtube)$/i);
    if (ytMatch) {
      const track = (ytMatch[1] || ytMatch[2] || ytMatch[3] || ytMatch[4]).trim();
      const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(track)}`;
      return {
        isWebsite: true,
        url,
        displayTitle: `YouTube: "${track}"`,
      };
    }

    // Check for Spotify playback: "play [query] on spotify", "open spotify and play [query]"
    const spotifyMatch = raw.match(/^(?:cypher|jarvis,?\s*)?(?:play\s+(.+?)\s+on\s+spotify|open\s+spotify\s+and\s+play\s+(.+)|search\s+spotify\s+for\s+(.+))$/i);
    if (spotifyMatch) {
      const track = (spotifyMatch[1] || spotifyMatch[2] || spotifyMatch[3]).trim();
      const url = `https://open.spotify.com/search/${encodeURIComponent(track)}`;
      return {
        isWebsite: true,
        url,
        displayTitle: `Spotify: "${track}"`,
      };
    }

    // Check for GitHub search: "search github for [query]", "find [query] on github"
    const githubMatch = raw.match(/^(?:cypher|jarvis,?\s*)?(?:search\s+github\s+for\s+(.+)|find\s+(.+)\s+on\s+github)$/i);
    if (githubMatch) {
      const repoQuery = (githubMatch[1] || githubMatch[2]).trim();
      const url = `https://github.com/search?q=${encodeURIComponent(repoQuery)}`;
      return {
        isWebsite: true,
        url,
        displayTitle: `GitHub Search: "${repoQuery}"`,
      };
    }

    // Check for web search: "search the web for ...", "search google for ...", "web search ..."
    const searchMatch = raw.match(/^(?:cypher|jarvis,?\s*)?(?:search(?:\s+the\s+web|\s+google|\s+online|\s+for|\s+the\s+internet)?|google|look\s+up)\s+(?:for\s+)?(.+)$/i);
    if (searchMatch && !lower.startsWith('open') && !lower.startsWith('launch')) {
      const queryText = searchMatch[1].trim();
      if (!queryText) {
        return {
          isWebsite: true,
          clarificationNeeded: true,
          reason: 'What topic or query shall I search for you, sir?',
        };
      }
      const encoded = encodeURIComponent(queryText);
      const url = `https://www.google.com/search?q=${encoded}`;
      return {
        isWebsite: true,
        isSearch: true,
        searchQuery: queryText,
        url,
        displayTitle: `Google Search: "${queryText}"`,
      };
    }

    // Check for website opening: "open youtube", "open reddit.com", "go to https://...", "browse to ..."
    const openMatch = raw.match(/^(?:cypher,?\s*)?(?:open|go\s+to|navigate\s+to|visit|browse\s+to|launch\s+website)\s+(?:the\s+)?(?:official\s+)?(.+)$/i);
    if (openMatch) {
      let target = openMatch[1].trim().replace(/[?!.]+$/, '');

      // Exclude standard offline OS application keywords (handled by app launcher)
      if (['calculator', 'notepad', 'settings', 'paint', 'spotify app', 'file explorer'].includes(target.toLowerCase())) {
        return { isWebsite: false };
      }

      // Exclude files/folders keywords
      if (['downloads', 'downloads folder', 'documents', 'desktop', 'pictures'].includes(target.toLowerCase())) {
        return { isWebsite: false };
      }

      // Check direct URL: http://, https://, or domain.tld
      if (/^https?:\/\//i.test(target)) {
        return {
          isWebsite: true,
          url: target,
          displayTitle: target,
        };
      }

      // Check common domain format (e.g. reddit.com, github.com, news.ycombinator.com, anything.ai, xyz.dev)
      if (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?$/i.test(target)) {
        const url = `https://${target}`;
        return {
          isWebsite: true,
          url,
          displayTitle: target,
        };
      }

      // Named website aliases and instant web app directory
      const namedSites: Record<string, { url: string; title: string }> = {
        youtube: { url: 'https://www.youtube.com', title: 'YouTube' },
        reddit: { url: 'https://www.reddit.com', title: 'Reddit' },
        github: { url: 'https://github.com', title: 'GitHub' },
        wikipedia: { url: 'https://www.wikipedia.org', title: 'Wikipedia' },
        google: { url: 'https://www.google.com', title: 'Google' },
        twitter: { url: 'https://twitter.com', title: 'X / Twitter' },
        x: { url: 'https://x.com', title: 'X' },
        amazon: { url: 'https://www.amazon.com', title: 'Amazon' },
        adobe: { url: 'https://www.adobe.com', title: 'Adobe' },
        'adobe website': { url: 'https://www.adobe.com', title: 'Adobe' },
        netflix: { url: 'https://www.netflix.com', title: 'Netflix' },
        openai: { url: 'https://openai.com', title: 'OpenAI' },
        chatgpt: { url: 'https://chatgpt.com', title: 'ChatGPT' },
        claude: { url: 'https://claude.ai', title: 'Claude' },
        microsoft: { url: 'https://www.microsoft.com', title: 'Microsoft' },
        apple: { url: 'https://www.apple.com', title: 'Apple' },
        twitch: { url: 'https://www.twitch.tv', title: 'Twitch' },
        discord: { url: 'https://discord.com', title: 'Discord' },
        steam: { url: 'https://store.steampowered.com', title: 'Steam' },
        roblox: { url: 'https://www.roblox.com', title: 'Roblox' },
        spotify: { url: 'https://open.spotify.com', title: 'Spotify' },
        notion: { url: 'https://www.notion.so', title: 'Notion' },
        figma: { url: 'https://www.figma.com', title: 'Figma' },
        canva: { url: 'https://www.canva.com', title: 'Canva' },
        pinterest: { url: 'https://www.pinterest.com', title: 'Pinterest' },
        linkedin: { url: 'https://www.linkedin.com', title: 'LinkedIn' },
        instagram: { url: 'https://www.instagram.com', title: 'Instagram' },
        facebook: { url: 'https://www.facebook.com', title: 'Facebook' },
        tiktok: { url: 'https://www.tiktok.com', title: 'TikTok' },
        whatsapp: { url: 'https://web.whatsapp.com', title: 'WhatsApp Web' },
        telegram: { url: 'https://web.telegram.org', title: 'Telegram Web' },
        zoom: { url: 'https://zoom.us', title: 'Zoom' },
        gmail: { url: 'https://mail.google.com', title: 'Gmail' },
        'google docs': { url: 'https://docs.google.com', title: 'Google Docs' },
        'google sheets': { url: 'https://sheets.google.com', title: 'Google Sheets' },
        'google maps': { url: 'https://maps.google.com', title: 'Google Maps' },
        maps: { url: 'https://maps.google.com', title: 'Google Maps' },
        weather: { url: 'https://weather.com', title: 'The Weather Channel' },
        soundcloud: { url: 'https://soundcloud.com', title: 'SoundCloud' },
        chess: { url: 'https://www.chess.com', title: 'Chess.com' },
        'chess.com': { url: 'https://www.chess.com', title: 'Chess.com' },
        duolingo: { url: 'https://www.duolingo.com', title: 'Duolingo' },
        hulu: { url: 'https://www.hulu.com', title: 'Hulu' },
        disney: { url: 'https://www.disneyplus.com', title: 'Disney+' },
        'disney plus': { url: 'https://www.disneyplus.com', title: 'Disney+' },
        hbo: { url: 'https://www.max.com', title: 'Max (HBO)' },
        max: { url: 'https://www.max.com', title: 'Max' },
        stack: { url: 'https://stackoverflow.com', title: 'Stack Overflow' },
        'stack overflow': { url: 'https://stackoverflow.com', title: 'Stack Overflow' },
        medium: { url: 'https://medium.com', title: 'Medium' },
        bing: { url: 'https://www.bing.com', title: 'Bing' },
        duckduckgo: { url: 'https://duckduckgo.com', title: 'DuckDuckGo' },
        huggingface: { url: 'https://huggingface.co', title: 'Hugging Face' },
        replicate: { url: 'https://replicate.com', title: 'Replicate' },
        crunchyroll: { url: 'https://www.crunchyroll.com', title: 'Crunchyroll' },
        espn: { url: 'https://www.espn.com', title: 'ESPN' },
        bbc: { url: 'https://www.bbc.com', title: 'BBC' },
        cnn: { url: 'https://www.cnn.com', title: 'CNN' },
        verge: { url: 'https://www.theverge.com', title: 'The Verge' },
      };

      const siteKey = target.toLowerCase().replace(/\s+website$/i, '').trim();
      if (namedSites[siteKey]) {
        return {
          isWebsite: true,
          url: namedSites[siteKey].url,
          displayTitle: namedSites[siteKey].title,
        };
      }

      // If it looks like a single brand/app/site word without spaces (e.g. "roblox", "crunchyroll", "huggingface")
      const sanitizedName = target.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
      if (sanitizedName && !target.includes(' ')) {
        const url = `https://www.${sanitizedName}.com`;
        const capitalized = sanitizedName.charAt(0).toUpperCase() + sanitizedName.slice(1);
        return {
          isWebsite: true,
          url,
          displayTitle: capitalized,
        };
      }

      // For multi-word queries or generic sites, direct web search / direct open
      const cleanName = target.replace(/website/gi, '').trim();
      const url = `https://www.google.com/search?q=${encodeURIComponent(cleanName)}`;
      return {
        isWebsite: true,
        url,
        displayTitle: cleanName,
      };
    }

    return { isWebsite: false };
  }

  /**
   * Opens the destination website directly inside CYPHER's Integrated In-App Web Browser.
   */
  public openWebsite(url: string, displayTitle: string): { success: boolean; message: string } {
    try {
      // Launch directly inside the integrated in-app web browser
      appLauncherService.launchBrowser(url);
      activityLogger.log(`Opened ${displayTitle} in Integrated In-App Browser.`, 'website', 'success');

      return {
        success: true,
        message: `Right away, sir. Opening ${displayTitle} in the integrated in-app browser.`,
      };
    } catch (err) {
      console.error('[WebsiteService] Open website error', err);
      return {
        success: false,
        message: `Could not launch ${displayTitle}, sir.`,
      };
    }
  }
}

export const websiteService = new WebsiteService();
