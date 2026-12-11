module.exports = ({ config }) => {
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (key && /EXPO_PUBLIC_[A-Z0-9_]+\s*=/.test(key)) {
    throw new Error("The Supabase publishable key contains another environment assignment. Put each .env setting on its own line.");
  }
  return config;
};
