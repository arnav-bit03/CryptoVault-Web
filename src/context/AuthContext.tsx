import { createContext, useContext } from 'react';
import type { Session } from '@supabase/supabase-js';

type AuthContextValue = {
  session: Session | null;
};

const AuthContext = createContext<AuthContextValue>({
  session: null,
});

export const AuthProvider = AuthContext.Provider;

export const useAuth = () => useContext(AuthContext);

