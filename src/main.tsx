import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// PostHog initialization is now handled in AuthContext.tsx
// to ensure it only loads when user is signed in
console.log('PostHog initialization deferred to AuthContext');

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
