export const SWAIRAJ_ONBOARDING_SLIDES = [
  {
    id: "1",
    image: "/images/apps/swairaj/onboarding1.webp",
    titleLine1: "Raise Your",
    titleLine2: "Voice",
    accentColor: "#1664F5",
    description:
      "A civic platform designed to help citizens speak up with clarity, credibility, and purpose from day one.",
  },
  {
    id: "2",
    image: "/images/apps/swairaj/onboarding2.webp",
    eyebrow: "Meaningful conversations, stronger community",
    titleLine1: "Constructive",
    titleLine2: "Dialogue",
    accentColor: "#0B203E",
    description:
      "Discuss local and national issues in a space built for thoughtful participation and community trust.",
  },
  {
    id: "3",
    image: " /images/apps/swairaj/onboarding3.webp".trim(),
    titleLine1: "Be the",
    titleLine2: "Change",
    accentColor: "#1652AC",
    description:
      "Start with confidence on a platform that feels credible, grounded, and made for informed civic action.",
  },
];

export const FEED_CATEGORIES = [
  { id: "for-you", label: "For You" },
  { id: "trending", label: "Trending" },
  { id: "issues", label: "Issues" },
  { id: "local", label: "Local" },
];

export const DEMO_PROFILES = {
  "user-meera": {
    id: "user-meera",
    name: "Meera Sharma",
    username: "@meeracivic",
    role: "Citizen Journalist",
    constituency: "Ludhiana West · Ward 14",
    verified: true,
    impactPoints: 1480,
    followers: 642,
    following: 118,
    bio: "Documenting municipal infrastructure, clean water access, and ward budget transparency.",
    badges: ["Verified Citizen", "Top Reporter", "Water Watch"],
  },
  "user-arjun": {
    id: "user-arjun",
    name: "Arjun Verma",
    username: "@arjun_ekpehal",
    role: "Ward Volunteer",
    constituency: "New Delhi Central · Ward 09",
    verified: true,
    impactPoints: 920,
    followers: 389,
    following: 94,
    bio: "Organizing weekend tree drives and school sanitation audits with local RWAs.",
    badges: ["Green Champion", "Community Builder"],
  },
  "leader-singh": {
    id: "leader-singh",
    name: "Rajinder Singh Gill",
    username: "@rsgill_official",
    role: "Municipal Councillor",
    constituency: "Ludhiana West · Ward 14",
    verified: true,
    userType: "leader",
    impactPoints: 2310,
    followers: 4820,
    following: 65,
    bio: "Official updates on Ward 14 road resurfacing, LED streetlamps, and grievance hearings.",
    badges: ["Public Representative", "Open Townhall"],
  },
};

export const INITIAL_FEED_POSTS = [
  {
    id: "post-1",
    type: "breaking",
    category: "trending",
    badge: "Breaking Update",
    location: "Ludhiana Municipal Corp",
    timeAgo: "28m ago",
    title: "Ward-level Public Budget Dashboard Now Open for Citizen Audit",
    description:
      "Citizens across 95 municipal wards can now inspect sanctioned drainage, streetlight, and park maintenance allocations ahead of Q1 hearings.",
    hashtags: ["#OpenBudget", "#CivicTransparency", "#Swairaj"],
    authorId: "user-meera",
    supportsCount: 342,
    commentsCount: 2,
    repostsCount: 41,
    isSupported: false,
    comments: [
      {
        id: "c-1",
        author: "Arjun Verma",
        text: "Downloaded the Ward 14 PDF — streetlight allocation matches last month's survey.",
        timeAgo: "14m ago",
      },
      {
        id: "c-2",
        author: "Kavita Rao",
        text: "Great step! Hope rural panchayat dashboards follow next.",
        timeAgo: "6m ago",
      },
    ],
  },
  {
    id: "post-2",
    type: "issue",
    category: "issues",
    priority: "high",
    issueStatus: "In Progress",
    location: "Sarabha Nagar Main Market, Ward 14",
    timeAgo: "2h ago",
    title: "Stormwater Drain Desilting Needed Before Monsoon",
    description:
      "Three junction grates near Block C remain clogged after road milling. Residents requested scheduled suction-tanker clearing.",
    image: "/images/apps/swairaj/onboarding1.webp",
    hashtags: ["#Drainage", "#MonsoonPrep", "#Ward14"],
    authorId: "user-meera",
    supportsCount: 186,
    commentsCount: 1,
    repostsCount: 22,
    isSupported: true,
    comments: [
      {
        id: "c-3",
        author: "Rajinder Singh Gill",
        text: "Sanitation team assigned for Thursday 08:00 AM clearing. Ticket #LP-409.",
        timeAgo: "45m ago",
      },
    ],
  },
  {
    id: "post-3",
    type: "poll",
    category: "for-you",
    location: "Ludhiana West Constituency",
    timeAgo: "4h ago",
    title: "Sunday Civic Priority Poll",
    authorId: "user-arjun",
    poll: {
      question: "Which Ward 14 civic upgrade should receive the next discretionary grant?",
      totalVotes: 614,
      userVotedOptionId: null,
      options: [
        { id: "opt-1", text: "Solar LED streetlights on school lanes", votes: 298 },
        { id: "opt-2", text: "Covered pedestrian crossings & ramps", votes: 194 },
        { id: "opt-3", text: "Community library & study room", votes: 122 },
      ],
    },
    supportsCount: 129,
    commentsCount: 1,
    repostsCount: 14,
    isSupported: false,
    comments: [
      {
        id: "c-4",
        author: "Meera Sharma",
        text: "School lane lighting impacts safety for evening coaching students most directly.",
        timeAgo: "2h ago",
      },
    ],
  },
  {
    id: "post-4",
    type: "leader",
    category: "local",
    location: "Ward 14 Office",
    timeAgo: "6h ago",
    title: "Weekly Public Works & Water Quality Status",
    quote:
      "12 out of 14 tubewell chlorination checks passed this week; remaining two pump valves are being replaced by Friday.",
    tags: ["Development Update", "Water Quality"],
    authorId: "leader-singh",
    supportsCount: 215,
    commentsCount: 1,
    repostsCount: 19,
    isSupported: false,
    comments: [
      {
        id: "c-5",
        author: "Harpreet Singh",
        text: "Thanks for sharing the lab test schedule publicly.",
        timeAgo: "3h ago",
      },
    ],
  },
  {
    id: "post-5",
    type: "good_work",
    category: "for-you",
    location: "Model Town Park",
    timeAgo: "1d ago",
    title: "45 Volunteers Planted 120 Native Neem & Amaltas Saplings",
    description:
      "Students, senior citizens, and local shopkeepers joined Ek Pehal volunteers with drip-irrigation guards.",
    image: "/images/apps/swairaj/onboarding2.webp",
    hashtags: ["#GoodWork", "#GreenWard", "#EkPehal"],
    authorId: "user-arjun",
    supportsCount: 412,
    commentsCount: 1,
    repostsCount: 53,
    isSupported: false,
    comments: [
      {
        id: "c-6",
        author: "Meera Sharma",
        text: "Inspiring turnout! Count me in for next Sunday's watering check.",
        timeAgo: "18h ago",
      },
    ],
  },
];

export const GOVERNANCE_AREA_DATA = {
  constituency: "Ludhiana West (Assembly · 064)",
  parliamentary: "Ludhiana Lok Sabha",
  ward: "Ward 14 · Sarabha Nagar",
  population: "~1.94 Lakh Voters",
  representatives: [
    { level: "Municipal", title: "Ward Councillor", name: "Rajinder Singh Gill", party: "Independent Civic Front" },
    { level: "State", title: "MLA · Assembly 064", name: "Gurpreet Bassi (Demo)", party: "State Coalition" },
    { level: "National", title: "MP · Lok Sabha", name: "Amarinder S. Warring (Demo)", party: "Parliamentary" },
  ],
  electionResults: [
    { candidate: "Winner Margin", share: 46, votes: "68,420", color: "#1B365D" },
    { candidate: "Runner-up", share: 38, votes: "56,510", color: "#FF9933" },
    { candidate: "Others", share: 16, votes: "23,790", color: "#138808" },
  ],
};

export const INITIAL_NOTIFICATIONS = [
  {
    id: "n-1",
    title: "Councillor responded to Ward 14 Drain Issue",
    subtitle: "Ticket #LP-409 scheduled for Thursday clearing",
    time: "45m ago",
    unread: true,
    postId: "post-2",
  },
  {
    id: "n-2",
    title: "You earned +25 Impact Points (Demo)",
    subtitle: "For supporting verified civic transparency updates",
    time: "3h ago",
    unread: true,
    postId: "post-1",
  },
  {
    id: "n-3",
    title: "New Poll in Ludhiana West",
    subtitle: "614 citizens have voted on discretionary grant priorities",
    time: "4h ago",
    unread: false,
    postId: "post-3",
  },
];

export const DEMO_WINGS = [
  {
    id: "wing-1",
    name: "Ludhiana Clean Streets Wing",
    members: 312,
    lastMessage: "Meera: Saturday 7 AM sweep outside PAU Gate 2 confirmed.",
    time: "12m",
  },
  {
    id: "wing-2",
    name: "Ward 14 RTI & Budget Watch",
    members: 148,
    lastMessage: "Arjun: Uploaded Q1 municipal expenditure summary.",
    time: "1h",
  },
  {
    id: "wing-3",
    name: "Youth Civic Dialogue",
    members: 520,
    lastMessage: "Poll closes tonight at 9 PM IST.",
    time: "3h",
  },
];
