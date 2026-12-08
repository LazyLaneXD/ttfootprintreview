import { strFromU8, unzipSync } from 'fflate';

const LIMIT = 50 * 1024 * 1024;
const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

function findSections(root, names) {
  const found = [];
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (names.includes(normalize(key))) found.push(child);
      else visit(child);
    }
  }
  visit(root);
  return found;
}

function records(value) {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(records);
}

function field(record, names) {
  if (!record || typeof record !== 'object') return undefined;
  const entry = Object.entries(record).find(([key]) => names.includes(normalize(key)));
  return entry?.[1];
}

function yearOf(record) {
  const date = field(record, ['date', 'datetime', 'timestamp', 'time', 'createdat']);
  if (typeof date === 'number') {
    const parsed = new Date(date < 1e12 ? date * 1000 : date);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getUTCFullYear();
  }
  const match = String(date ?? '').match(/\b(20\d{2})[-/]/);
  return match ? Number(match[1]) : null;
}

function dateOf(record) {
  const date = field(record, ['date', 'datetime', 'timestamp', 'time', 'createdat']);
  if (typeof date === 'number') {
    const parsed = new Date(date < 1e12 ? date * 1000 : date);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(String(date ?? '').replace(' ', 'T'));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function listFromSections(sections) {
  return sections.flatMap((section) => {
    if (Array.isArray(section)) return section;
    if (!section || typeof section !== 'object') return [];
    const lists = findSections(section, ['videolist', 'commentslist', 'commentlist', 'likeslist', 'favoritelist', 'messagelist', 'itemfavoritelist', 'favoritevideolist', 'searchlist']);
    return lists.length ? lists.flatMap(records) : [];
  });
}

function conversations(root) {
  const sections = findSections(root, ['chathistory']);
  return sections.flatMap((section) => {
    if (!section || typeof section !== 'object' || Array.isArray(section)) return [];
    return Object.entries(section).map(([name, value]) => ({
      name: name.replace(/^chat (history with|with)\s*/i, '').replace(/:$/, ''),
      messages: Array.isArray(value) ? value : records(field(value, ['messagelist', 'messages']) ?? value),
    }));
  });
}

export async function readExport(file) {
  if (file.size > LIMIT) throw new Error('Please choose an export smaller than 50 MB.');
  const buffer = new Uint8Array(await file.arrayBuffer());
  let texts;
  if (/\.zip$/i.test(file.name)) {
    let total = 0;
    const files = unzipSync(buffer, {
      filter: (entry) => {
        if (!/\.json$/i.test(entry.name) || entry.name.startsWith('__MACOSX/')) return false;
        total += entry.originalSize;
        if (total > LIMIT) throw new Error('The JSON inside this ZIP is larger than 50 MB.');
        return true;
      },
    });
    texts = Object.values(files).map((contents) => strFromU8(contents));
    if (!texts.length) throw new Error('No JSON file found in this ZIP. Request your TikTok data in JSON format.');
  } else if (/\.json$/i.test(file.name)) {
    texts = [strFromU8(buffer)];
  } else {
    throw new Error('Choose a .zip or .json TikTok data export.');
  }
  try {
    return texts.map((text) => JSON.parse(text.replace(/^\uFEFF/, '')));
  } catch {
    throw new Error('We couldn’t read that JSON. Please try your original TikTok data export.');
  }
}

export function analyze(exports, year) {
  const roots = Array.isArray(exports) ? exports : [exports];
  const videoSections = roots.flatMap((root) => findSections(root, ['videobrowsinghistory', 'watchhistory']));
  const commentSections = roots.flatMap((root) => findSections(root, ['comments', 'commenthistory']));
  const likeSections = roots.flatMap((root) => findSections(root, ['likelist', 'likes']));
  const favoriteSections = roots.flatMap((root) => findSections(root, ['favoritevideos', 'favorites']));
  const searchSections = roots.flatMap((root) => findSections(root, ['searchhistory', 'searches']));
  const chats = roots.flatMap(conversations);
  const videos = listFromSections(videoSections).filter((record) => yearOf(record) === year);
  const comments = listFromSections(commentSections).filter((record) => yearOf(record) === year);
  const likes = listFromSections(likeSections).filter((record) => yearOf(record) === year);
  const favorites = listFromSections(favoriteSections).filter((record) => yearOf(record) === year);
  const searches = listFromSections(searchSections).filter((record) => yearOf(record) === year);
  const rankedChats = chats.map((chat) => ({
    ...chat,
    count: chat.messages.filter((message) => yearOf(message) === year).length,
  })).filter((chat) => chat.count > 0).sort((a, b) => b.count - a.count);
  const durations = videos.map((video) => Number(field(video, ['watchduration', 'durationseconds', 'watchedseconds']))).filter((value) => Number.isFinite(value) && value > 0);
  const dated = videos.map(dateOf).filter(Boolean);
  let busiestDay = null;
  let nightOwl = null;
  let topMonth = null;
  if (dated.length) {
    const byDay = new Map();
    const byMonth = new Map();
    let night = 0;
    for (const date of dated) {
      byDay.set(date.toDateString(), (byDay.get(date.toDateString()) ?? 0) + 1);
      byMonth.set(date.getMonth(), (byMonth.get(date.getMonth()) ?? 0) + 1);
      if (date.getHours() < 5) night++;
    }
    const [topDay, topDayCount] = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
    busiestDay = { label: new Date(topDay).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), count: topDayCount };
    nightOwl = Math.round((night / dated.length) * 100);
    const [peakMonth] = [...byMonth.entries()].sort((a, b) => b[1] - a[1])[0];
    topMonth = new Date(2000, peakMonth, 1).toLocaleDateString('en-US', { month: 'long' });
  }
  const chatsAvailable = roots.some((root) => findSections(root, ['chathistory', 'directmessages']).length > 0);
  const profileMap = roots.flatMap((root) => findSections(root, ['profilemap']))
    .find((map) => map && typeof map === 'object' && !Array.isArray(map));
  const username = field(profileMap, ['username', 'nickname']);
  const photo = field(profileMap, ['profilephoto', 'profilepicture', 'avatar']);
  return {
    year,
    user: {
      name: typeof username === 'string' && username.trim() ? username.trim() : null,
      photo: typeof photo === 'string' && photo.trim() ? photo.trim() : null,
    },
    videos: videoSections.length ? videos.length : null,
    comments: commentSections.length ? comments.length : null,
    likes: likeSections.length ? likes.length : null,
    favorites: favoriteSections.length ? favorites.length : null,
    searches: searchSections.length ? searches.length : null,
    chatsAvailable,
    bff: rankedChats[0] ?? null,
    messages: chatsAvailable ? rankedChats.reduce((total, chat) => total + chat.count, 0) : null,
    seconds: durations.length === videos.length && videos.length ? durations.reduce((a, b) => a + b, 0) : null,
    busiestDay,
    nightOwl,
    topMonth,
  };
}
