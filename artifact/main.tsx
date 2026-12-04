import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import HomePage from "@/app/page";
import NotFound from "@/app/not-found";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { DashboardScreen } from "@/components/dashboard/DashboardScreen";
import { PlayScreen } from "@/components/play/PlayScreen";
import { AppProviders } from "@/components/providers/AppProviders";
import { BRAND_NAME } from "@/lib/config";
import { RouterProvider, useRouterContext } from "./router";

const TITLES: Record<string, string> = {
  "/": `${BRAND_NAME}: classroom team games on one screen`,
  "/login": `Log in | ${BRAND_NAME}`,
  "/signup": `Create your account | ${BRAND_NAME}`,
  "/dashboard": `Dashboard | ${BRAND_NAME}`,
};

function Routes() {
  const { loc } = useRouterContext();
  const path = loc.path.replace(/\/+$/, "") || "/";

  useEffect(() => {
    document.title = TITLES[path] ?? (path.startsWith("/play/") ? `Play | ${BRAND_NAME}` : BRAND_NAME);
  }, [path]);

  if (path === "/") return <HomePage />;
  if (path === "/login") return <AuthScreen key="login" mode="login" />;
  if (path === "/signup") return <AuthScreen key="signup" mode="signup" />;
  if (path === "/dashboard") return <DashboardScreen />;
  const play = path.match(/^\/play\/([^/]+)$/);
  if (play) return <PlayScreen key={path + loc.search} setId={decodeURIComponent(play[1])} />;
  return <NotFound />;
}

function App() {
  return (
    <RouterProvider>
      <AppProviders>
        <Routes />
      </AppProviders>
    </RouterProvider>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
