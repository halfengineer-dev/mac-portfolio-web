const API_BASE_URL = "https://api.ekpehalwelfare.org";
const S3_PUBLIC_URL =
  "https://pub-fb4d18ca0789496daa7a24a9725af5d3.r2.dev";

export const FEED_MODE_BY_CATEGORY = {
  "for-you": "for_you",
  trending: "trending",
  issues: "issues",
  local: "local",
};

export function getEkPehalImageUrl(path) {
  if (typeof path !== "string") return undefined;
  const trimmed = path.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
  return `${S3_PUBLIC_URL}/${cleanPath}`;
}

export function formatEkPehalTimeAgo(dateStr) {
  if (!dateStr) return "Just now";
  if (typeof dateStr === "string" && /ago|now/i.test(dateStr)) return dateStr;

  const date = new Date(dateStr).getTime();
  if (Number.isNaN(date)) return "Just now";

  const diffMs = Date.now() - date;
  if (diffMs <= 0) return "Just now";

  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);
  const diffWeek = Math.floor(diffDay / 7);
  const diffMonth = Math.floor(diffDay / 30);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffWeek < 5) return `${diffWeek}w ago`;
  return `${diffMonth}mo ago`;
}

function parseImageList(images) {
  if (!images) return undefined;
  let parsed = images;
  if (typeof images === "string") {
    try {
      parsed = JSON.parse(images);
    } catch {
      parsed = images
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  if (!Array.isArray(parsed)) return undefined;
  const urls = parsed
    .filter((img) => typeof img === "string")
    .map((img) => getEkPehalImageUrl(img))
    .filter(Boolean);
  return urls.length > 0 ? urls : undefined;
}

export function mapApiPostToPreviewPost(p, category = "for-you") {
  let feedType = "journalist";
  if (p.type === "good_work") feedType = "good_work";
  else if (p.type === "report" || p.type === "photo_doc") feedType = "issue";
  else if (p.type === "poll") feedType = "poll";
  else if (p.type === "discussion") feedType = "discussion";
  else if (p.type === "breaking") feedType = "breaking";

  const isLeader = p.author?.userType === "leader";
  if (isLeader && feedType !== "poll") feedType = "leader";

  const images = parseImageList(p.images);
  const primaryImage = getEkPehalImageUrl(p.image) || images?.[0];

  let poll;
  if (p.type === "poll" && p.pollData) {
    poll = {
      question: p.pollData.question || p.title || "Community Poll",
      options: Array.isArray(p.pollData.options) ? p.pollData.options : [],
      totalVotes: p.pollData.totalVotes || 0,
      userVotedOptionId: p.pollData.userVotedOptionId || null,
      isLive: p.pollData.isLive !== false,
    };
  }

  const authorObj = p.author
    ? {
        id: String(p.author.id),
        name: p.author.name || "Citizen",
        username: p.author.username ? `@${p.author.username.replace(/^@/, "")}` : "@citizen",
        avatar: getEkPehalImageUrl(p.author.image),
        role: isLeader
          ? p.author.designation || "Leader"
          : "Citizen",
        constituency: p.author.constituency || p.location || undefined,
        partyAffiliation: p.author.partyAffiliation || undefined,
        verified: Boolean(isLeader),
        userType: p.author.userType || "volunteer",
      }
    : {
        id: "citizen-anon",
        name: "Citizen",
        username: "@citizen",
        role: "Citizen",
        verified: false,
      };

  const topicTags = Array.isArray(p.topicTags) ? p.topicTags : [];

  return {
    id: `live-${p.id}`,
    apiId: p.id,
    type: feedType,
    originalType: p.type,
    category,
    title: p.type === "poll" ? undefined : p.title || undefined,
    description: p.type === "poll" ? undefined : p.content || undefined,
    location: p.location || undefined,
    timeAgo: formatEkPehalTimeAgo(p.createdAt),
    createdAt: p.createdAt,
    image: primaryImage,
    images,
    hashtags: topicTags.slice(0, 3).map((t) => (t.startsWith("#") ? t : `#${t}`)),
    priority: p.priority || undefined,
    feedReason: p.feedReason || undefined,
    authorId: authorObj.id,
    author: authorObj,
    supportsCount: p.likesCount || 0,
    commentsCount: p.commentsCount || 0,
    repostsCount: p.repostsCount || 0,
    viewsCount: p.viewsCount || 0,
    isSupported: Boolean(p.isLiked),
    poll,
    isRepost: Boolean(p.repostOfId),
    originalPost: p.originalPost
      ? mapApiPostToPreviewPost(p.originalPost, category)
      : undefined,
    comments: [],
    isLiveApiPost: true,
  };
}

export async function fetchEkPehalPublicFeed({
  category = "for-you",
  page = 1,
  size = 20,
  signal,
} = {}) {
  const mode = FEED_MODE_BY_CATEGORY[category] || "for_you";
  const url = `${API_BASE_URL}/api/posts?page=${encodeURIComponent(page)}&size=${encodeURIComponent(size)}&mode=${encodeURIComponent(mode)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Ek Pehal API returned HTTP ${res.status}`);
  }

  const json = await res.json();
  const rawList = json?.data?.posts ?? json?.data?.items ?? json?.data ?? json;
  if (!Array.isArray(rawList)) {
    return [];
  }

  return rawList.map((item) => mapApiPostToPreviewPost(item, category));
}

export async function searchEkPehalPublic({
  query,
  type = "all",
  limit = 20,
  offset = 0,
  signal,
} = {}) {
  const q = String(query || "").trim();
  if (!q) {
    return { users: [], leaders: [], posts: [], issues: [] };
  }

  const url = `${API_BASE_URL}/api/users/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(type)}&limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;
  const res = await fetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Search API returned HTTP ${res.status}`);
  }

  const json = await res.json();
  const data = json?.data || {};
  return {
    users: Array.isArray(data.users) ? data.users : [],
    leaders: Array.isArray(data.leaders) ? data.leaders : [],
    posts: Array.isArray(data.posts)
      ? data.posts.map((item) => mapApiPostToPreviewPost(item, "for-you"))
      : [],
    issues: Array.isArray(data.issues)
      ? data.issues.map((item) => mapApiPostToPreviewPost(item, "issues"))
      : [],
  };
}
