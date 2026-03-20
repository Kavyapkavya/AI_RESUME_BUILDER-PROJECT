'use server';

import { google } from 'googleapis';

const youtube = google.youtube({
  version: 'v3',
  auth: process.env.YOUTUBE_API_KEY,
});

export interface YouTubeVideo {
  videoId: string;
  title: string;
  channelTitle: string;
}

export async function findYouTubeResources(query: string, maxResults = 3): Promise<YouTubeVideo[]> {
  if (!process.env.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY === 'YOUR_YOUTUBE_API_KEY') {
    console.warn('YouTube API key is not configured. Skipping video search.');
    return [];
  }

  try {
    const response = await youtube.search.list({
      part: ['snippet'],
      q: query,
      type: ['video'],
      videoCategoryId: '27', // Category for "Education"
      maxResults,
    });

    const items = response.data.items;
    if (!items) {
      return [];
    }

    return items.map((item) => ({
      videoId: item.id?.videoId || '',
      title: item.snippet?.title || 'Untitled',
      channelTitle: item.snippet?.channelTitle || 'Unknown Channel',
    })).filter(v => v.videoId);

  } catch (error) {
    console.error('Error searching YouTube:', error);
    // In case of API error, return an empty array to prevent the flow from failing.
    return [];
  }
}
