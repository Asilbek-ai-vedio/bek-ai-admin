import type { CapacitorConfig } from '@capacitor/cli';

const sub = 'bek-ai-admin';
const config: CapacitorConfig = {
  appId: 'uz.bekai.admin',
  appName: 'BEK AI Admin',
  webDir: 'dist',
  server: {
    url: `https://${sub}.vercel.app`,
    cleartext: true,
    androidScheme: 'https',
  },
};

export default config;
