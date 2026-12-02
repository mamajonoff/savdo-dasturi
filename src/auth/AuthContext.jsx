import { createContext, useContext } from 'react';

export const AuthContext = createContext({ user: null, cloud: false, signOut: () => {} });
export const useAuth = () => useContext(AuthContext);
