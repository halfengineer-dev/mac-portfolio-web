import { create } from "zustand";
import {
  DEMO_PROFILES,
  INITIAL_FEED_POSTS,
  INITIAL_NOTIFICATIONS,
} from "../data/swairajDemoData.js";
import { assertPreviewSafeAction } from "../../../services/emulator/previewConfig.js";
import { hapticsAdapter } from "../../../services/emulator/nativeAdapters.js";

export const useSwairajPreviewStore = create((set, get) => ({
  screen: "splash", // 'splash' | 'onboarding' | 'guest-auth' | 'feed' | 'post-detail' | 'search' | 'governance' | 'report' | 'notifications' | 'wings' | 'profile' | 'settings'
  historyStack: [],
  activeTab: "home", // 'home' | 'goodwork' | 'notifications' | 'chats'
  activeCategory: "for-you",
  onboardingIndex: 0,
  isGuestMode: true,
  scheme: "light", // 'light' | 'dark'
  language: "en", // 'en' | 'hi'

  posts: INITIAL_FEED_POSTS,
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
  completeOnboarding: () => set({ screen: "guest-auth", historyStack: [] }),

  enterGuestFeed: () => {
    assertPreviewSafeAction("swairaj", "enter_guest_feed");
    hapticsAdapter.trigger("light");
    set({
      isGuestMode: true,
      screen: "feed",
      activeTab: "home",
      historyStack: [],
      toastNotice: "Exploring Ek Pehal in Guest Demo Mode",
    });
  },

  enterDemoCitizen: () => {
    assertPreviewSafeAction("swairaj", "enter_demo_citizen");
    hapticsAdapter.trigger("light");
    set({
      isGuestMode: false,
      screen: "feed",
      activeTab: "home",
      historyStack: [],
      toastNotice: "Signed in as Demo Citizen (No real OTP sent)",
    });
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

  setActiveCategory: (activeCategory) => set({ activeCategory }),

  toggleSupport: (postId) => {
    hapticsAdapter.trigger("light");
    set((s) => ({
      posts: s.posts.map((p) => {
        if (p.id !== postId) return p;
        const nextSupported = !p.isSupported;
        return {
          ...p,
          isSupported: nextSupported,
          supportsCount: nextSupported ? p.supportsCount + 1 : Math.max(0, p.supportsCount - 1),
        };
      }),
      impactPoints: s.impactPoints + 5,
    }));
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
    set((s) => ({
      posts: s.posts.map((p) => {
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
      }),
      toastNotice: "Demo vote recorded locally",
    }));
  },

  addDemoComment: (postId, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    assertPreviewSafeAction("swairaj", "demo_comment");
    hapticsAdapter.trigger("light");
    set((s) => ({
      posts: s.posts.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          commentsCount: p.commentsCount + 1,
          comments: [
            ...(p.comments || []),
            {
              id: `c-${Date.now()}`,
              author: s.isGuestMode ? "Guest Visitor (Demo)" : "Sourav (Demo Citizen)",
              text: trimmed,
              timeAgo: "Just now",
            },
          ],
        };
      }),
      toastNotice: "Comment added to local demo session",
    }));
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
    };
    set((s) => ({
      posts: [newPost, ...s.posts],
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
      scheme: "light",
      language: "en",
      posts: INITIAL_FEED_POSTS,
      savedPostIds: ["post-1"],
      followingIds: ["user-meera"],
      selectedPostId: null,
      selectedProfileId: "user-meera",
      notifications: INITIAL_NOTIFICATIONS,
      impactPoints: 340,
      toastNotice: null,
    }),
}));
