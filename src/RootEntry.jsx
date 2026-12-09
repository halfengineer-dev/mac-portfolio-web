import { lazy, Suspense } from "react";
import App from "./App.jsx";

const AdminApp = lazy(() => import("./admin/AdminApp.tsx"));

export default function RootEntry() {
  const isAdminRoute =
    typeof window !== "undefined" &&
    (window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/"));

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-dvh flex items-center justify-center bg-[#13151c] text-white text-[13px]">
            Loading Portfolio Admin...
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }

  return <App />;
}
