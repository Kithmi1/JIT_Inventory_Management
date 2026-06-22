import '../styles/globals.css';
import { useEffect } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import ChatWidget from '../components/chatbot/ChatWidget';

export default function MyApp({ Component, pageProps }) {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <Component {...pageProps} />
      <ChatWidget />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
          },
        }}
      />
    </ThemeProvider>
  );
}
