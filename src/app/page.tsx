'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { MagnifyingGlassIcon, PlayCircleIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';
import {
  defaultTasks,
  estimateProductionTime,
  generateDescription,
  generateTags,
  recommendPostingSlots
} from '@/lib/automation';
import { AutomationTask, ChannelOverview, DescriptionPrompt, YouTubeVideo } from '@/types/youtube';

const STATUSES: AutomationTask['status'][] = ['ideas', 'script', 'production', 'editing', 'scheduled'];
const PRIORITY_COLORS: Record<AutomationTask['priority'], string> = {
  high: 'bg-red-500/10 text-red-400 border border-red-500/40',
  medium: 'bg-amber-500/10 text-amber-300 border border-amber-500/30',
  low: 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
};

const INITIAL_PROMPT: DescriptionPrompt = {
  topic: 'Automating a YouTube content pipeline',
  keywords: ['content automation', 'youtube workflow', 'creator tools'],
  tone: 'educational',
  cta: '🚀 Grab the automation playbook in the description'
};

export default function HomePage() {
  const [query, setQuery] = useState('Ali Abdaal');
  const [channel, setChannel] = useState<ChannelOverview | null>(null);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<AutomationTask[]>(() => {
    if (typeof window === 'undefined') return defaultTasks;
    const stored = window.localStorage.getItem('automation-tasks');
    return stored ? JSON.parse(stored) : defaultTasks;
  });
  const [prompt, setPrompt] = useState<DescriptionPrompt>(INITIAL_PROMPT);
  const [timezone, setTimezone] = useState('America/Los_Angeles');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('automation-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const runAutomation = useCallback(
    async (search: string) => {
      try {
        setLoading(true);
        setError(null);

        const channelResponse = await fetch(`/api/youtube/channel?query=${encodeURIComponent(search)}`);
        if (channelResponse.ok) {
          const payload = await channelResponse.json();
          setChannel(payload.channel);
        } else {
          const payload = await channelResponse.json();
          setError(payload.error ?? 'Unable to fetch channel.');
          setChannel(null);
        }

        const videoResponse = await fetch(`/api/youtube/search?query=${encodeURIComponent(search)}`);
        if (videoResponse.ok) {
          const payload = await videoResponse.json();
          setVideos(payload.videos);
        } else {
          const payload = await videoResponse.json();
          setError((prev) => prev ?? payload.error ?? 'Unable to fetch videos.');
          setVideos([]);
        }
      } catch (err) {
        console.error(err);
        setError('Network error while reaching YouTube API proxy.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    runAutomation(query);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setDescription(generateDescription(prompt, videos));
  }, [prompt, videos]);

  const board = useMemo(() => {
    return STATUSES.map((status) => ({
      status,
      tasks: tasks.filter((task) => task.status === status)
    }));
  }, [tasks]);

  const handleAddTask = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const newTask: AutomationTask = {
      id: crypto.randomUUID(),
      title: String(formData.get('title') ?? 'Untitled Task'),
      owner: String(formData.get('owner') ?? 'Unassigned'),
      status: formData.get('status') as AutomationTask['status'],
      due: String(formData.get('due') ?? new Date().toISOString()),
      priority: formData.get('priority') as AutomationTask['priority']
    };
    setTasks((prev) => [...prev, newTask]);
    form.reset();
  };

  const advanceTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task;
        const currentIndex = STATUSES.indexOf(task.status);
        const nextStatus = STATUSES[Math.min(currentIndex + 1, STATUSES.length - 1)];
        return { ...task, status: nextStatus };
      })
    );
  };

  const removeTask = (taskId: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
  };

  const totalEstimatedHours = useMemo(() => tasks.reduce((sum, task) => sum + estimateProductionTime(task), 0), [tasks]);

  const postingSlots = useMemo(() => recommendPostingSlots(timezone), [timezone]);
  const tags = useMemo(() => generateTags(prompt), [prompt]);

  return (
    <main className="relative bg-gradient-to-b from-zinc-900 via-zinc-950 to-black text-white">
      <div className="absolute inset-x-0 top-0 h-[60vh] bg-[radial-gradient(circle_at_top,rgba(239,68,68,0.35),transparent_60%)]" />
      <div className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-16">
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-white/10 bg-white/5 p-10 backdrop-blur"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.4em] text-primary/80">Automation Console</p>
              <h1 className="mt-4 text-4xl font-semibold md:text-5xl">
                Orchestrate your entire YouTube production pipeline
              </h1>
              <p className="mt-4 max-w-2xl text-lg text-zinc-200">
                Centralize ideas, automate deliverables, and sync publishing windows. Plug in a channel to benchmark the
                market and let the studio generate optimized descriptions, tags, and schedules on the fly.
              </p>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                runAutomation(query);
              }}
              className="grid w-full max-w-md gap-3"
            >
              <label className="text-sm font-medium text-zinc-300">Audit any channel or keyword</label>
              <div className="flex items-center gap-2 rounded-full bg-black/50 px-4 py-2 ring-1 ring-white/10">
                <MagnifyingGlassIcon className="h-5 w-5 text-primary/80" />
                <input
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-500"
                  placeholder="ex: Ali Abdaal"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <button
                  type="submit"
                  className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
                >
                  {loading ? 'Scanning…' : 'Run' }
                </button>
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
            </form>
          </div>
        </motion.section>

        <div className="mt-14 grid gap-8 lg:grid-cols-[2fr,1fr]">
          <section className="space-y-6">
            <header className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Channel intelligence</h2>
              {channel ? (
                <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-sm text-zinc-200">
                  <PlayCircleIcon className="h-5 w-5 text-primary" />
                  {channel.videoCount.toLocaleString()} videos automated
                </span>
              ) : null}
            </header>

            <div className="grid gap-5 md:grid-cols-3">
              <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-zinc-400">Subscribers</p>
                <p className="mt-3 text-3xl font-semibold">
                  {channel ? channel.subscriberCount.toLocaleString() : '—'}
                </p>
              </article>
              <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-zinc-400">Lifetime views</p>
                <p className="mt-3 text-3xl font-semibold">{channel ? channel.viewCount.toLocaleString() : '—'}</p>
              </article>
              <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="text-sm text-zinc-400">Automation workload</p>
                <p className="mt-3 text-3xl font-semibold">{totalEstimatedHours} hrs</p>
              </article>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h3 className="text-lg font-semibold">Trending inspirations</h3>
                <p className="mt-1 text-sm text-zinc-400">Top videos influencing keyword strategy</p>
                <ul className="mt-4 space-y-3">
                  {videos.slice(0, 4).map((video) => (
                    <li key={video.id} className="flex gap-3 rounded-xl bg-black/40 p-3">
                      <Image
                        src={video.thumbnail}
                        alt={video.title}
                        width={160}
                        height={90}
                        className="h-16 w-28 rounded-lg object-cover"
                        unoptimized
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium leading-tight line-clamp-2">{video.title}</p>
                        <p className="mt-1 text-xs text-zinc-400">
                          {new Date(video.publishedAt).toLocaleDateString()} · {video.views.toLocaleString()} views
                        </p>
                      </div>
                    </li>
                  ))}
                  {videos.length === 0 && (
                    <li className="rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-zinc-400">
                      Add a YOUTUBE_API_KEY to unlock live trend data.
                    </li>
                  )}
                </ul>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h3 className="text-lg font-semibold">Publishing cadence</h3>
                <p className="mt-1 text-sm text-zinc-400">Prime slots calculated from long-form benchmarks</p>
                <label className="mt-3 block text-xs uppercase tracking-widest text-zinc-400">Timezone</label>
                <select
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  className="mt-1 w-full rounded-xl bg-black/50 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                >
                  <option value="America/Los_Angeles">Los Angeles (PT)</option>
                  <option value="America/New_York">New York (ET)</option>
                  <option value="Europe/London">London (BST)</option>
                  <option value="Asia/Singapore">Singapore (SGT)</option>
                </select>
                <ul className="mt-4 space-y-2 text-sm text-zinc-200">
                  {postingSlots.map((slot) => (
                    <li key={slot} className="rounded-lg bg-black/40 px-3 py-2">
                      {slot}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              {channel ? (
                <div className="flex flex-col items-start gap-3">
                  <Image
                    src={channel.thumbnail}
                    alt={channel.title}
                    width={128}
                    height={128}
                    className="h-16 w-16 rounded-xl object-cover"
                    unoptimized
                  />
                  <div>
                    <h3 className="text-lg font-semibold">{channel.title}</h3>
                    <p className="mt-2 line-clamp-4 text-sm text-zinc-400">{channel.description}</p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-zinc-400">
                  Connect a channel to populate an automation snapshot complete with inspiration videos and publishing
                  slots.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h3 className="text-lg font-semibold">Automation pulses</h3>
              <ul className="mt-4 space-y-3 text-sm text-zinc-300">
                <li>⚙️ Auto-sync scripts in Notion with scheduled shoots.</li>
                <li>🧠 Send top performing topics to your idea inbox weekly.</li>
                <li>🎬 Trigger b-roll requests when status flips to production.</li>
                <li>📣 Auto-generate community post copy post-publication.</li>
              </ul>
            </div>
          </aside>
        </div>

        <section className="mt-16">
          <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Automation board</h2>
              <p className="text-sm text-zinc-400">Click a card to push it to the next stage or archive when done.</p>
            </div>
            <form onSubmit={handleAddTask} className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 md:grid-cols-3">
              <input
                name="title"
                required
                placeholder="Task title"
                className="rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
              />
              <input
                name="owner"
                placeholder="Owner"
                className="rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
              />
              <input
                name="due"
                type="date"
                className="rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
              />
              <select
                name="status"
                className="rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                defaultValue="ideas"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <select
                name="priority"
                className="rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                defaultValue="medium"
              >
                <option value="high">high</option>
                <option value="medium">medium</option>
                <option value="low">low</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
              >
                Add task
              </button>
            </form>
          </header>

          <div className="mt-8 grid gap-6 overflow-x-auto md:grid-cols-5">
            {board.map((column) => (
              <div key={column.status} className="min-w-[220px] space-y-4">
                <header>
                  <p className="text-sm uppercase tracking-wider text-zinc-400">{column.status}</p>
                </header>
                <div className="space-y-3">
                  {column.tasks.map((task) => (
                    <motion.button
                      key={task.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => advanceTask(task.id)}
                      className="w-full text-left"
                    >
                      <article className="rounded-2xl border border-white/10 bg-black/50 p-4">
                        <div className="flex items-start justify-between">
                          <h3 className="text-sm font-semibold text-white">{task.title}</h3>
                          <span className={clsx('rounded-full px-2 py-0.5 text-xs capitalize', PRIORITY_COLORS[task.priority])}>
                            {task.priority}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-zinc-400">Owner: {task.owner || '—'}</p>
                        <p className="text-xs text-zinc-500">
                          Due {new Date(task.due).toLocaleDateString()} · {estimateProductionTime(task)} hrs effort
                        </p>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            removeTask(task.id);
                          }}
                          className="mt-3 text-xs text-red-300 hover:text-red-200"
                        >
                          Archive
                        </button>
                      </article>
                    </motion.button>
                  ))}
                  {column.tasks.length === 0 && (
                    <p className="rounded-xl border border-dashed border-white/20 bg-black/30 p-4 text-xs text-zinc-500">
                      No items here yet.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-8 lg:grid-cols-[1.6fr,1fr]">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-semibold">AI-ready description builder</h2>
                <p className="text-sm text-zinc-400">Feed in your angle and keywords to auto-draft optimized copy.</p>
              </div>
              <div className="flex gap-2">
                <button
                  className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs uppercase tracking-widest text-zinc-300"
                  onClick={() => setPrompt(INITIAL_PROMPT)}
                >
                  Reset prompt
                </button>
                <button
                  className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs uppercase tracking-widest text-zinc-300"
                  onClick={() => {
                    setPrompt((prev) => ({
                      ...prev,
                      keywords: Array.from(new Set([...prev.keywords, 'youtube automation strategy', 'growth hacks']))
                    }));
                  }}
                >
                  Expand keywords
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-zinc-300">
                <span>Topic</span>
                <input
                  className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                  value={prompt.topic}
                  onChange={(event) => setPrompt((prev) => ({ ...prev, topic: event.target.value }))}
                />
              </label>
              <label className="space-y-2 text-sm text-zinc-300">
                <span>Tone</span>
                <select
                  value={prompt.tone}
                  onChange={(event) =>
                    setPrompt((prev) => ({ ...prev, tone: event.target.value as DescriptionPrompt['tone'] }))
                  }
                  className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                >
                  <option value="informative">Informative</option>
                  <option value="entertaining">Entertaining</option>
                  <option value="educational">Educational</option>
                  <option value="promotional">Promotional</option>
                </select>
              </label>
              <label className="space-y-2 text-sm text-zinc-300 md:col-span-2">
                <span>Keywords</span>
                <input
                  className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                  value={prompt.keywords.join(', ')}
                  onChange={(event) =>
                    setPrompt((prev) => ({
                      ...prev,
                      keywords: event.target.value
                        .split(',')
                        .map((keyword) => keyword.trim())
                        .filter(Boolean)
                    }))
                  }
                />
              </label>
              <label className="space-y-2 text-sm text-zinc-300 md:col-span-2">
                <span>Primary CTA</span>
                <input
                  className="w-full rounded-xl bg-black/40 px-3 py-2 text-sm text-white outline-none ring-1 ring-white/10"
                  value={prompt.cta}
                  onChange={(event) => setPrompt((prev) => ({ ...prev, cta: event.target.value }))}
                />
              </label>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-sm uppercase tracking-[0.3em] text-zinc-400">Generated description</h3>
                <textarea
                  className="h-64 w-full rounded-2xl bg-black/60 p-4 text-sm leading-relaxed text-zinc-200 outline-none ring-1 ring-white/10"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                  <h4 className="text-sm font-semibold">Suggested tags</h4>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-primary/20 px-3 py-1 text-primary">
                        #{tag.replace(/\s+/g, '')}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                  <h4 className="text-sm font-semibold">Launch checklist</h4>
                  <ul className="mt-2 space-y-2 text-sm text-zinc-300">
                    <li>✅ Thumbnail variation tested in community poll</li>
                    <li>✅ End screen and cards updated</li>
                    <li>✅ Description SEO reviewed</li>
                    <li>✅ Social cutdowns scheduled</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-lg font-semibold">Automation recipes</h3>
              <ul className="mt-3 space-y-3 text-sm text-zinc-300">
                <li>
                  <strong className="text-white">Revive dormant videos:</strong> Auto-queue shorts cutdowns when a
                  long-form hits 100k views.
                </li>
                <li>
                  <strong className="text-white">Optimize thumbnail tests:</strong> Fire an A/B test when CTR drops
                  below 4% for 24 hours.
                </li>
                <li>
                  <strong className="text-white">Community sync:</strong> Draft a community teaser 2 hours before a
                  scheduled premiere.
                </li>
                <li>
                  <strong className="text-white">Sponsor pipeline:</strong> Notify partner team once a script is marked
                  production-ready.
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-lg font-semibold">Automation health</h3>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Playbook coverage</span>
                  <span className="text-emerald-400">80%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Automation uptime</span>
                  <span className="text-emerald-400">99.2%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Content backlog</span>
                  <span className="text-amber-300">14 days</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
