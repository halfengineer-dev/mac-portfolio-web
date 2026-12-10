import { create } from "zustand";
import {
  DEMO_PROFILES,
  INITIAL_FEED_POSTS,
  INITIAL_NOTIFICATIONS,
} from "../data/swairajDemoData.js";
import { fetchEkPehalPublicFeed } from "../services/ekPehalApi.js";
import { assertPreviewSafeAction } from "../../../services/emulator/previewConfig.js";
import { hapticsAdapter } from "../../../services/emulator/nativeAdapters.js";

const DEFAULT_DEMO_USER = {
  name: "Sourav (Demo Citizen)",
  phone: "9876543210",
  email: "demo@ekpehal.org",
  role: "volunteer",
};

export const useSwairajPreviewStore = create((set, get) => ({
  screen: "splash", // 'splash' | 'onboarding' | 'guest-auth' | 'signup' | 'otp' | 'feed' | 'post-detail' | 'search' | 'governance' | 'report' | 'notifications' | 'wings' | 'profile' | 'settings'
  historyStack: [],
  activeTab: "home", // 'home' | 'goodwork' | 'notifications' | 'chats'
  activeCategory: "for-you",
  onboardingIndex: 0,
  isGuestMode: true,
  heroBannerDismissed: false,
  scheme: "light", // 'light' | 'dark'
  language: "en", // 'en' | 'hi'

  demoUser: DEFAULT_DEMO_USER,
  pendingAuth: null, // { mode: 'login' | 'signup', method: 'phone' | 'email', phone?: string, email?: string, fullName?: string, role?: 'volunteer' | 'leader' }

  posts: INITIAL_FEED_POSTS,
  liveFeedByCategory: {}, // { [categoryId]: Post[] }
  feedLoading: false,
  feedError: null,
  feedSource: "demo", // 'demo' | 'live'

  savedPostIds: ["post-1"],
  followingIds: ["user-meera"],
  selectedPostId: null,
  selectedProfileId: "user-meera",
  notifications: INITIAL_NOTIFICATIONS,
  impactPoints: 340,
  toastNotice: null,

  showNotice: (msg) => {
    set({ toastNotice: msg });
    setTimeout(() => {
      if (get().toastNotice === msg) set({ toastNotice: null });
    }, 2600);
  },

  navigate: (nextScreen, extra = {}) => {
    const curr = get().screen;
    set((s) => ({
      screen: nextScreen,
      historyStack: curr === nextScreen ? s.historyStack : [...s.historyStack, curr].slice(-12),
      ...extra,
    }));
  },

  goBack: () => {
    const stack = get().historyStack;
    if (stack.length === 0) return false;
    const prev = stack[stack.length - 1];
    set({ screen: prev, historyStack: stack.slice(0, -1) });
    return true;
  },

  goHome: () => {
    set({ screen: "feed", activeTab: "home", historyStack: [] });
  },

  setOnboardingIndex: (idx) => set({ onboardingIndex: idx }),
  completeOnboarding: () =>
    set({
      isGuestMode: true,
      screen: "feed",
      activeTab: "home",
      activeCategory: "for-you",
      historyStack: [],
    }),
  dismissHeroBanner: () => set({ heroBannerDismissed: true }),

  enterGuestFeed: () => {
    assertPreviewSafeAction("swairaj", "enter_guest_feed");
    hapticsAdapter.trigger("light");
    set({
      isGuestMode: true,
      screen: "feed",
      activeTab: "home",
      historyStack: [],
      toastNotice: "Exploring Ek Pehal in Guest Mode",
    });
  },

  enterDemoCitizen: (customUser = {}) => {
    assertPreviewSafeAction("swairaj", "enter_demo_citizen");
    hapticsAdapter.trigger("light");
    set((s) => ({
      isGuestMode: false,
      demoUser: {
        ...s.demoUser,
        ...customUser,
      },
      pendingAuth: null,
      screen: "feed",
      activeTab: "home",
      historyStack: [],
      toastNotice: customUser?.name
        ? `Signed in as ${customUser.name}`
        : "Signed in as Demo Citizen",
    }));
  },

  startDemoOtpFlow: (pendingAuth) => {
    assertPreviewSafeAction("swairaj", "demo_otp_flow");
    hapticsAdapter.trigger("light");
    set((s) => ({
      pendingAuth,
      screen: "otp",
      historyStack: [...s.historyStack, s.screen].slice(-12),
    }));
  },

  completeDemoOtp: () => {
    const pending = get().pendingAuth;
    const displayName =
      pending?.fullName?.trim() ||
      (pending?.role === "leader" ? "Aarav Sharma (Leader)" : "Aarav Sharma");
    get().enterDemoCitizen({
      name: displayName,
      phone: pending?.phone || "9876543210",
      email: pending?.email || "demo@ekpehal.org",
      role: pending?.role || "volunteer",
    });
  },

  fetchLiveFeed: async (category = get().activeCategory, { force = false } = {}) => {
    const state = get();
    if (!force && state.liveFeedByCategory[category]?.length > 0) {
      return state.liveFeedByCategory[category];
    }

    set({ feedLoading: true, feedError: null });
    try {
      const livePosts = await fetchEkPehalPublicFeed({
        category,
        page: 1,
        size: 20,
      });

      if (livePosts.length > 0) {
        set((s) => {
          const localOnlyPosts = s.posts.filter((p) => !p.isLiveApiPost && p.isLocalDemoReport);
          const mergedByCategory = {
            ...s.liveFeedByCategory,
            [category]: livePosts,
          };

          // Rebuild combined posts preserving local demo reports + fetched live posts
          const seen = new Set();
          const combined = [];
          for (const lp of localOnlyPosts) {
            if (!seen.has(lp.id)) {
              seen.add(lp.id);
              combined.push(lp);
            }
          }
          for (const catList of Object.values(mergedByCategory)) {
            for (const post of catList) {
              if (!seen.has(post.id)) {
                seen.add(post.id);
                combined.push(post);
              }
            }
          }

          return {
            liveFeedByCategory: mergedByCategory,
            posts: combined.length > 0 ? combined : s.posts,
            feedLoading: false,
            feedError: null,
            feedSource: "live",
          };
        });
      } else {
        set({ feedLoading: false });
      }
      return livePosts;
    } catch (err) {
      set({
        feedLoading: false,
        feedError: err?.message || "Unable to reach Ek Pehal API",
      });
      return [];
    }
  },

  setActiveTab: (tabId) => {
    if (tabId === "notifications") {
      set({ activeTab: tabId, screen: "notifications" });
    } else if (tabId === "chats") {
      set({ activeTab: tabId, screen: "wings" });
    } else {
      set({ activeTab: tabId, screen: "feed" });
    }
  },

  setActiveCategory: (activeCategory) => {
    set({ activeCategory });
    get().fetchLiveFeed(activeCategory);
  },

  toggleSupport: (postId) => {
    hapticsAdapter.trigger("light");
    const updatePost = (p) => {
      if (p.id !== postId) return p;
      const nextSupported = !p.isSupported;
      return {
        ...p,
        isSupported: nextSupported,
        supportsCount: nextSupported ? p.supportsCount + 1 : Math.max(0, p.supportsCount - 1),
      };
    };

    set((s) => {
      const nextByCat = {};
      for (const [k, list] of Object.entries(s.liveFeedByCategory)) {
        nextByCat[k] = list.map(updatePost);
      }
      return {
        posts: s.posts.map(updatePost),
        liveFeedByCategory: nextByCat,
        impactPoints: s.impactPoints + 5,
      };
    });
  },

  toggleSavePost: (postId) => {
    set((s) => {
      const exists = s.savedPostIds.includes(postId);
      return {
        savedPostIds: exists
          ? s.savedPostIds.filter((id) => id !== postId)
          : [...s.savedPostIds, postId],
        toastNotice: exists ? "Removed from Saved Issues" : "Saved to Civic Bookmarks",
      };
    });
  },

  voteInPoll: (postId, optionId) => {
    assertPreviewSafeAction("swairaj", "demo_poll_vote");
    hapticsAdapter.trigger("light");
    const updatePoll = (p) => {
      if (p.id !== postId || !p.poll || p.poll.userVotedOptionId) return p;
      return {
        ...p,
        poll: {
          ...p.poll,
          userVotedOptionId: optionId,
          totalVotes: p.poll.totalVotes + 1,
          options: p.poll.options.map((opt) =>
            opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
          ),
        },
      };
    };

    set((s) => {
      const nextByCat = {};
      for (const [k, list] of Object.entries(s.liveFeedByCategory)) {
        nextByCat[k] = list.map(updatePoll);
      }
      return {
        posts: s.posts.map(updatePoll),
        liveFeedByCategory: nextByCat,
        toastNotice: "Demo vote recorded locally",
      };
    });
  },

  addDemoComment: (postId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    assertPreviewSafeAction("swairaj", "demo_comment");
    hapticsAdapter.trigger("light");

    set((s) => {
      const authorLabel = s.isGuestMode
        ? "Guest Visitor (Demo)"
        : s.demoUser?.name || "Sourav (Demo Citizen)";
      const addComment = (p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          commentsCount: p.commentsCount + 1,
          comments: [
            ...(p.comments || []),
            {
              id: `c-${Date.now()}`,
              author: authorLabel,
              text: trimmed,
              timeAgo: "Just now",
            },
          ],
        };
      };
      const nextByCat = {};
      for (const [k, list] of Object.entries(s.liveFeedByCategory)) {
        nextByCat[k] = list.map(addComment);
      }
      return {
        posts: s.posts.map(addComment),
        liveFeedByCategory: nextByCat,
        toastNotice: "Comment added to local demo session",
      };
    });
  },

  submitDemoReport: ({ title, description, location, category, priority, reportType }) => {
    assertPreviewSafeAction("swairaj", "submit_demo_civic_report");
    hapticsAdapter.trigger("medium");
    const newPost = {
      id: `post-${Date.now()}`,
      type: reportType === "corruption" ? "breaking" : "issue",
      category: "issues",
      badge: reportType === "corruption" ? "Integrity Alert (Demo)" : undefined,
      priority: priority || "medium",
      issueStatus: "Demo Logged",
      location: location || "Ward 14 · Demo Locality",
      timeAgo: "Just now",
      title,
      description,
      hashtags: [category ? `#${category.replace(/\s+/g, "")}` : "#CivicIssue", "#DemoPreview"],
      authorId: "user-meera",
      supportsCount: 1,
      commentsCount: 0,
      repostsCount: 0,
      isSupported: true,
      comments: [],
      isLocalDemoReport: true,
    };
    set((s) => ({
      posts: [newPost, ...s.posts],
      liveFeedByCategory: s.liveFeedByCategory.issues
        ? {
            ...s.liveFeedByCategory,
            issues: [newPost, ...s.liveFeedByCategory.issues],
          }
        : s.liveFeedByCategory,
      activeCategory: "issues",
      activeTab: "home",
      screen: "feed",
      impactPoints: s.impactPoints + 25,
      toastNotice: "Demo report preview added locally (not sent to production)",
    }));
  },

  toggleFollowProfile: (profileId) => {
    if (!DEMO_PROFILES[profileId]) return;
    set((s) => {
      const following = s.followingIds.includes(profileId);
      return {
        followingIds: following
          ? s.followingIds.filter((id) => id !== profileId)
          : [...s.followingIds, profileId],
        toastNotice: following ? "Unfollowed (Demo)" : "Following citizen profile (Demo)",
      };
    });
  },

  markNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, unread: false })),
    })),

  toggleScheme: () =>
    set((s) => ({ scheme: s.scheme === "light" ? "dark" : "light" })),

  setLanguage: (language) => set({ language }),

  resetAll: () =>
    set({
      screen: "splash",
      historyStack: [],
      activeTab: "home",
      activeCategory: "for-you",
      onboardingIndex: 0,
      isGuestMode: true,
      heroBannerDismissed: false,
      scheme: "light",
      language: "en",
      demoUser: DEFAULT_DEMO_USER,
      pendingAuth: null,
      posts: INITIAL_FEED_POSTS,
      liveFeedByCategory: {},
      feedLoading: false,
      feedError: null,
      feedSource: "demo",
      savedPostIds: ["post-1"],
      followingIds: ["user-meera"],
      selectedPostId: null,
      selectedProfileId: "user-meera",
      notifications: INITIAL_NOTIFICATIONS,
      impactPoints: 340,
      toastNotice: null,
    }),
}));
