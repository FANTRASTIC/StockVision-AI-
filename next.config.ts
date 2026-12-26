import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Genkit loads parts of itself at run time, so it must not be bundled.
  serverExternalPackages: ['genkit', '@genkit-ai/google-genai'],
};

export default nextConfig;
