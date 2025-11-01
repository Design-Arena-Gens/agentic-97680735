export type YouTubeVideo = {
  id: string;
  title: string;
  publishedAt: string;
  thumbnail: string;
  views: number;
  likes?: number;
  comments?: number;
  description?: string;
};

export type ChannelOverview = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  subscriberCount: number;
  viewCount: number;
  videoCount: number;
};

export type AutomationTask = {
  id: string;
  title: string;
  owner: string;
  status: 'ideas' | 'script' | 'production' | 'editing' | 'scheduled';
  due: string;
  priority: 'low' | 'medium' | 'high';
};

export type DescriptionPrompt = {
  topic: string;
  keywords: string[];
  tone: 'informative' | 'entertaining' | 'educational' | 'promotional';
  cta: string;
};
