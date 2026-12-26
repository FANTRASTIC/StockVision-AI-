import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Genkit loads parts of itself at run time, so it must not be bundled.
  serverExternalPackages: ['genkit', '@genkit-ai/google-genai'],
  // These pages became parts of other ones.
  redirects: async () => [
    { source: '/explore', destination: '/', permanent: false },
    { source: '/charts', destination: '/', permanent: false },
    { source: '/coach', destination: '/learn#ask', permanent: false },
    { source: '/alerts', destination: '/portfolio#alerts', permanent: false },
  ],
};

export default nextConfig;
