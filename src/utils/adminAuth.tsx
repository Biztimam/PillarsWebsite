import React from 'react';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './supabase/info';

// Create Supabase client for frontend auth
const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

export interface Admin {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'editor' | 'moderator';
  lastLogin?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  admin: Admin | null;
  loading: boolean;
}

class AdminAuthService {
  private listeners: ((state: AuthState) => void)[] = [];
  private currentState: AuthState = {
    isAuthenticated: false,
    admin: null,
    loading: true
  };

  constructor() {
    this.checkExistingSession();
    // Listen for auth state changes
    this.setupAuthListener();
  }

  // Set up Supabase auth state listener
  private setupAuthListener() {
    supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event);
      
      if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
        this.updateState({ isAuthenticated: false, admin: null, loading: false });
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        if (session?.access_token) {
          await this.verifyAdminWithBackend(session.access_token);
        }
      } else if (event === 'INITIAL_SESSION') {
        if (session?.access_token) {
          await this.verifyAdminWithBackend(session.access_token);
        } else {
          this.updateState({ isAuthenticated: false, admin: null, loading: false });
        }
      }
    });
  }

  // Subscribe to auth state changes
  subscribe(listener: (state: AuthState) => void) {
    this.listeners.push(listener);
    // Immediately call with current state
    listener(this.currentState);
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  // Notify all listeners of state changes
  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.currentState));
  }

  // Update auth state
  private updateState(update: Partial<AuthState>) {
    this.currentState = { ...this.currentState, ...update };
    this.notifyListeners();
  }

  // Check for existing session on initialization
  private async checkExistingSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error || !session?.access_token) {
        this.updateState({ isAuthenticated: false, admin: null, loading: false });
        return;
      }

      // Verify admin status with backend
      await this.verifyAdminWithBackend(session.access_token);
    } catch (error) {
      console.error('Error checking existing session:', error);
      this.updateState({ isAuthenticated: false, admin: null, loading: false });
    }
  }

  // Verify admin status with backend
  private async verifyAdminWithBackend(accessToken: string) {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-a5af6191/admin/verify`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.updateState({
          isAuthenticated: true,
          admin: data.admin,
          loading: false
        });
      } else {
        // Not an admin or invalid token
        await this.signOut();
      }
    } catch (error) {
      console.error('Error verifying admin status:', error);
      this.updateState({ isAuthenticated: false, admin: null, loading: false });
    }
  }

  // Sign in with email and password
  async signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      this.updateState({ loading: true });

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        this.updateState({ isAuthenticated: false, admin: null, loading: false });
        return { success: false, error: error.message };
      }

      if (!data.session?.access_token) {
        this.updateState({ isAuthenticated: false, admin: null, loading: false });
        return { success: false, error: 'No session created' };
      }

      // Verify admin status
      await this.verifyAdminWithBackend(data.session.access_token);

      if (this.currentState.isAuthenticated) {
        return { success: true };
      } else {
        return { success: false, error: 'Account does not have admin privileges' };
      }
    } catch (error) {
      console.error('Sign in error:', error);
      this.updateState({ isAuthenticated: false, admin: null, loading: false });
      return { success: false, error: 'An unexpected error occurred' };
    }
  }

  // Sign out
  async signOut() {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      this.updateState({ isAuthenticated: false, admin: null, loading: false });
    }
  }

  // Get current admin info
  getCurrentAdmin(): Admin | null {
    return this.currentState.admin;
  }

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return this.currentState.isAuthenticated;
  }

  // Check if user has specific role or higher
  hasRole(requiredRole: 'super_admin' | 'editor' | 'moderator'): boolean {
    if (!this.currentState.admin) return false;

    const roleHierarchy = {
      'moderator': 1,
      'editor': 2,
      'super_admin': 3
    };

    const userRole = roleHierarchy[this.currentState.admin.role];
    const required = roleHierarchy[requiredRole];

    return userRole >= required;
  }

  // Get access token for API calls
  async getAccessToken(): Promise<string | null> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error getting access token:', error);
        return null;
      }
      
      return session?.access_token || null;
    } catch (error) {
      // Handle AbortError gracefully (happens when component unmounts during fetch)
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('Access token request was cancelled (component unmounted)');
        return null;
      }
      console.error('Error getting access token:', error);
      return null;
    }
  }

  // Get current auth state
  getState(): AuthState {
    return this.currentState;
  }
}

// Create singleton instance
export const adminAuthService = new AdminAuthService();

// React hook for using admin auth
export function useAdminAuth() {
  const [authState, setAuthState] = React.useState<AuthState>(adminAuthService.getState());

  React.useEffect(() => {
    const unsubscribe = adminAuthService.subscribe(setAuthState);
    return unsubscribe;
  }, []);

  return {
    ...authState,
    signIn: adminAuthService.signIn.bind(adminAuthService),
    signOut: adminAuthService.signOut.bind(adminAuthService),
    hasRole: adminAuthService.hasRole.bind(adminAuthService),
    getAccessToken: adminAuthService.getAccessToken.bind(adminAuthService)
  };
}

// For non-React usage
export { adminAuthService as default };