/**
 * ============================================================================
 * REACT AUTHENTICATION CONTEXT & SESSION PROVIDER
 * ============================================================================
 * 
 * --- CONCEPT EXPLANATION FOR BEGINNERS ---
 * 
 * 1. WHAT IS THE REACT CONTEXT API?
 *    In React, data is normally passed top-down from parent components to child components 
 *    using "Props" (properties). If a deep grandchild component needs the logged-in user's details, 
 *    we would have to pass that user prop through every single middle component – a tedious process 
 *    called "Prop Drilling".
 *    The Context API solves this. It creates a global "teleporter" state. Any component in the entire 
 *    application tree can instantly "tune in" to this context and read or update session details 
 *    without props!
 * 
 * 2. REACT HOOKS EXPLAINED:
 *    - `useState`: Allows a functional component to hold "state" (reactive variables). When a state 
 *      variable changes (e.g. `setUser(newUser)`), React automatically re-renders the component and 
 *      its children, updating the UI.
 *    - `useEffect`: Triggers "side effects". It is a lifecycle hook. We use it to run code *after* 
 *      the component renders. If we pass an empty array `[]` as its dependency list, the code runs 
 *      exactly ONCE when the application boots up.
 * 
 * 3. LOCAL STORAGE PERSISTENCE:
 *    When you refresh the browser page, all JavaScript state variables in memory are cleared. 
 *    To keep a user logged in, we save their signed JWT token string inside the browser's persistent 
 *    `localStorage`. On application boot, we read this token and fetch the profile.
 * 
 * 4. WRAPPING THE "fetch" API WITH ASYNC PROMISES:
 *    We build a central helper function `apiCall` that performs asynchronous HTTP requests. 
 *    It automatically appends the JWT bearer token into the headers, freeing individual views from 
 *    handling authentication manually.
 */

import React, { createContext, useState, useEffect, useContext } from 'react';

// 1. Create the Auth Context global data portal with a default value of null
export const AuthContext = createContext(null);

// Pull backend URL from environment variables, or default to current host address
const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * The AuthProvider component acts as a parent wrapper. It wraps our entire application, 
 * injecting global states down into the Context.
 */
export const AuthProvider = ({ children }) => {
  // --- STATE DECLARATIONS (React hooks) ---
  // Hold the logged-in user object (id, name, email, role, etc.)
  const [user, setUser] = useState(null);
  
  // Hold the JWT token (loaded from persistent browser memory if it exists)
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  
  // Hold a loading flag so the app knows to display a spinner during boot profile checks
  const [loading, setLoading] = useState(true);

  // --- BOOT EFFECT CHECK (React lifecycle) ---
  // This side-effect runs exactly once when the component boots up, triggered by changes to the token
  useEffect(() => {
    const loadProfile = async () => {
      if (token) {
        try {
          // Keep local storage in sync with active token state
          localStorage.setItem('token', token);

          // Fetch user details from the backend profile endpoint
          const res = await fetch(`${API_BASE}/api/auth/profile`, {
            headers: {
              'Authorization': `Bearer ${token}`, // Inject bearer authentication
            },
          });
          const json = await res.json();

          if (json.success) {
            // Success: Save user profile details in our reactive state
            setUser(json.data.user);
          } else {
            // Failure: Token is expired or invalid. Log out to reset session
            logout();
          }
        } catch (error) {
          console.error('Boot authorization load failure:', error);
          logout();
        }
      }
      // Finished loading profile check, hide spinner
      setLoading(false);
    };

    loadProfile();
  }, [token]);

  /**
   * Performs an asynchronous login request to the backend.
   * 
   * @param {string} email - Input email address
   * @param {string} password - Input password
   * @returns {Promise<Object>} - Promise resolving to status success object
   */
  const login = async (email, password, role) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await res.json();
      if (data.success) {
        if (role && data.user.role !== role) {
          return { success: false, error: `Unauthorized: User is not registered as a ${role}` };
        }
        setToken(data.token);
        setUser(data.user);
        // Persist token in browser storage
        localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      return { success: false, error: 'Cannot connect to authentication server' };
    }
  };

  /**
   * Performs a registration request.
   */
  const register = async (userData) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      const data = await res.json();
      if (data.success) {
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('token', data.token);
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      return { success: false, error: 'Registration failed due to connection error' };
    }
  };

  /**
   * Resets session states and deletes browser persistent tokens.
   */
  const logout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
  };

  /**
   * Unified API requester wrapper. 
   * It automatically handles HTTP headers, attaches active bearer tokens, 
   * checks for response errors, and parses JSON output.
   * 
   * @param {string} endpoint - The target API route (e.g. '/api/rooms')
   * @param {Object} options - Custom fetch options (method, body, headers, etc.)
   */
  const apiCall = async (endpoint, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Auto-inject JWT bearer signature to outgoing request if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    if (config.body != null && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, config);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Server request failed');
      }
      return data;
    } catch (error) {
      console.error(`API Call failed at ${endpoint}:`, error.message);
      throw error;
    }
  };

  return (
    // Inject global states and functions into the provider value portal 
    // so any wrapped child component can use them instantly.
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, apiCall, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// 3. Custom Hook Export: Allows clean, single-line imports in UI views
// Instead of writing: useContext(AuthContext), we simply call: useAuth()
export const useAuth = () => useContext(AuthContext);
