import { create } from "zustand";
import type { Session } from "@supabase/supabase-js";

interface SessionStore {
  session: Session | null;
  isLoading: boolean;
  addSession: (session: Session | null) => void;
}
export const useSessionStore = create<SessionStore>((set) => ({
  session: null,
  isLoading: true,
  addSession: session => set({ session, isLoading: false }),
}));
