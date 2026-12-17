#!/usr/bin/env node
// Refreshes the GitHub profile snapshot and avatar used by the website.
// Run locally with `node scripts/sync-github.mjs`, or let the scheduled
// GitHub Actions workflow run it once a day.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const USER = process.env.GITHUB_USER || 'Tudustech-hub';
const TOKEN = process.env.GITHUB_TOKEN || '';
const HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'tudustech-website-sync',
  'X-GitHub-Api-Version': '2022-11-28',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function getJson(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) {
    throw new Error(`GitHub request failed (${response.status}): ${url}`);
  }
  return response.json();
}

function cleanRepo(repo) {
  return {
    name: repo.name,
    html_url: repo.html_url,
    description: repo.description || '',
    language: repo.language || '',
    stars: repo.stargazers_count || 0,
    forks: repo.forks_count || 0,
    homepage: repo.homepage || '',
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 6) : [],
    archived: Boolean(repo.archived),
    pushed_at: repo.pushed_at,
    updated_at: repo.updated_at,
  };
}

async function main() {
  const [user, repos] = await Promise.all([
    getJson(`https://api.github.com/users/${encodeURIComponent(USER)}`),
    getJson(`https://api.github.com/users/${encodeURIComponent(USER)}/repos?per_page=100&sort=pushed`),
  ]);

  const publicRepos = repos
    .filter((repo) => !repo.fork)
    .map(cleanRepo)
    .sort((a, b) => {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0);
    });

  const data = {
    synced_at: new Date().toISOString(),
    user: {
      login: user.login,
      name: user.name || user.login,
      avatar_url: user.avatar_url,
      avatar_local: 'assets/github-avatar.jpg',
      html_url: user.html_url,
      bio: user.bio || '',
      blog: user.blog || '',
      location: user.location || '',
      public_repos: user.public_repos || 0,
      followers: user.followers || 0,
      following: user.following || 0,
      created_at: user.created_at,
      updated_at: user.updated_at,
    },
    stats: {
      repos: user.public_repos || 0,
      stars: publicRepos.reduce((total, repo) => total + repo.stars, 0),
      followers: user.followers || 0,
      following: user.following || 0,
    },
    repos: publicRepos,
  };

  await mkdir(path.join(ROOT, 'data'), { recursive: true });
  await mkdir(path.join(ROOT, 'assets'), { recursive: true });
  await writeFile(path.join(ROOT, 'data', 'github.json'), `${JSON.stringify(data, null, 2)}\n`);

  // Keep a local copy of the profile picture so the page has an avatar even
  // when the GitHub API is rate limited or offline.
  const avatarUrl = `https://github.com/${encodeURIComponent(USER)}.png?size=256`;
  try {
    const avatarResponse = await fetch(avatarUrl, {
      headers: { 'User-Agent': 'tudustech-website-sync' },
    });
    if (!avatarResponse.ok) throw new Error(`avatar request failed (${avatarResponse.status})`);
    const bytes = Buffer.from(await avatarResponse.arrayBuffer());
    if (bytes.length < 100 || bytes.length > 2_000_000) throw new Error('avatar response is not a valid image');
    await writeFile(path.join(ROOT, 'assets', 'github-avatar.png'), bytes);
  } catch (error) {
    console.warn(`Avatar download skipped: ${error.message}`);
  }

  console.log(`Synced ${data.user.login}: ${data.stats.repos} repos, ${data.stats.stars} stars, ${data.stats.followers} followers.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
