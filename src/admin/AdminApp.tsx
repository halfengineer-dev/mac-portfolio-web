import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { fetchAdminState, fetchAuthStatus } from "../services/cmsClient";
import type {
  AdminUser,
  CmsPortfolioPayload,
  DashboardOverview,
  ResumeVersion,
} from "../types/cms";
import AdminLogin from "./components/AdminLogin";
import AdminShell from "./components/AdminShell";

export default function AdminApp() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [stateData, setStateData] = useState<{
    draft: CmsPortfolioPayload;
    resumes: ResumeVersion[];
    overview: DashboardOverview;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetchAdminState();
      setStateData({
        draft: res.draft,
        resumes: res.resumes,
        overview: res.overview,
      });
    } catch (err) {
      const e = err as Error & { statusCode?: number };
      if (e.statusCode === 401) {
        setUser(null);
      } else {
        setLoadError(e.message);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const status = await fetchAuthStatus();
        if (!active) return;
        setInitialized(status.initialized);
        if (status.authenticated && status.user) {
          setUser(status.user);
          await loadState();
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Failed to connect to CMS backend.");
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadState]);

  if (checkingAuth) {
    return (
      <div className="h-dvh overflow-y-auto flex items-center justify-center bg-[#13151c] text-white gap-2 text-[13px]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Verifying admin session...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <AdminLogin
        initialized={initialized}
        onAuthenticated={async (loggedInUser) => {
          setInitialized(true);
          setUser(loggedInUser);
          await loadState();
        }}
      />
    );
  }

  if (loadError) {
    return (
      <div className="h-dvh overflow-y-auto flex flex-col items-center justify-center p-6 bg-[#13151c] text-white text-center space-y-3">
        <h2 className="text-[18px] font-bold">Unable to Load Portfolio CMS</h2>
        <p className="text-[13px] text-white/70 max-w-md">{loadError}</p>
        <button
          type="button"
          onClick={loadState}
          className="px-4 py-2 rounded-[10px] bg-[#0a84ff] text-white text-[13px] font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!stateData) {
    return (
      <div className="h-dvh overflow-y-auto flex items-center justify-center bg-[#13151c] text-white gap-2 text-[13px]">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading CMS workspace...</span>
      </div>
    );
  }

  return (
    <AdminShell
      user={user}
      draft={stateData.draft}
      resumes={stateData.resumes}
      overview={stateData.overview}
      onReload={loadState}
      onLoggedOut={() => {
        setUser(null);
        setStateData(null);
      }}
    />
  );
}
