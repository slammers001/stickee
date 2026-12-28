import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Initialize PostHog
const POSTHOG_API_KEY = import.meta.env.VITE_POSTHOG_API_KEY;
if (POSTHOG_API_KEY) {
  // Use direct PostHog CDN - Vercel rewrites don't support POST proxying properly
  const script = document.createElement('script');
  script.src = 'https://us.i.posthog.com/static/array.js';
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.onload = () => {
    window.posthog?.init(POSTHOG_API_KEY, {
      api_host: 'https://us.i.posthog.com',
      ui_host: 'https://us.posthog.com',
      persistence: 'cookie',
      cookie_domain: '.simicodes.xyz',
      cross_subdomain_cookie: true,
      debug: import.meta.env.DEV
    });
    // Hide conversations widget by default, show it after user logs in
    setTimeout(() => {
      if (window.posthog?.conversations) {
        window.posthog.conversations.hide();
      }
    }, 100);
    console.log('PostHog initialized');
  };
  script.onerror = () => {
    console.error('Failed to load PostHog script');
  };
  document.head.appendChild(script);
} else {
  console.warn('PostHog API key not found in environment variables');
}

// Theme initialization script
const theme = localStorage.getItem('stickee-theme') || 'light';
if (theme === 'dark') {
  document.documentElement.classList.add('dark');
}

const rootElement = document.getElementById("root");
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<App />);
}
