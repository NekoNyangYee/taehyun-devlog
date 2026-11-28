"use client";

import { PropsWithChildren, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@components/lib/supabaseClient";
import { useSessionStore } from "@components/store/sessionStore";
import { BlogApiError } from "@components/lib/blogApi";

function SessionQueries({ children }: PropsWithChildren) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: {
      staleTime: 300_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => count < 1 && !(error instanceof BlogApiError && error.status < 500),
    } },
  }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function ReactQueryProvider({ children }: PropsWithChildren) {
  const userId = useSessionStore(state => state.session?.user.id);
  useEffect(() => {
    localStorage.removeItem("REACT_QUERY_OFFLINE_CACHE");
    localStorage.removeItem("session-storage");
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      useSessionStore.getState().addSession(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <SessionQueries key={userId ?? "public"}>{children}</SessionQueries>;
}
