require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const rawUrl = process.env.SUPABASE_URL;
const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const isValidUrl = rawUrl && /^https?:\/\//i.test(rawUrl);
const supabaseUrl = isValidUrl ? rawUrl : 'https://placeholder.supabase.co';
const supabaseServiceRoleKey = (rawKey && rawKey.trim()) ? rawKey : 'placeholder-service-role-key';

if (!isValidUrl || !rawKey || rawUrl.includes('YOUR_SUPABASE')) {
  console.warn('⚠️  Please configure valid SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env');
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

module.exports = { supabase };
