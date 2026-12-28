import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';

export const defaultSettings = {
  shop_name: 'Lambodhara Fashions',
  location: 'Vempalli, Andhra Pradesh',
  contact_number: '+918374253673',
  tagline: 'Thoughtful style, right here in Vempalli.',
  address: 'Vempalli, Andhra Pradesh',
  business_hours: 'Open daily · 10:00 AM – 8:00 PM',
  instagram_url: '',
  announcement_text: '',
  hero_title: 'Good things\nlook good on you.',
  hero_subtitle: 'Pieces to love, wear, and make your own. Find your next favourite at Lambodhara Fashions.',
  whatsapp_number: '+918374253673',
  whatsapp_message_template: "Hi! I'm interested in {product_name} ({price}). {url}",
};

// Fields where an empty string intentionally hides UI (announcement bar / Instagram link).
const optionalEmptyFields = new Set(['announcement_text', 'instagram_url']);

export function normalizeSettings(row) {
  const normalized = { ...defaultSettings };
  for (const key of Object.keys(defaultSettings)) {
    const value = row?.[key];
    if (typeof value === 'string') {
      if (optionalEmptyFields.has(key)) normalized[key] = value.trim();
      else if (value.trim()) normalized[key] = value.trim();
    }
  }
  return normalized;
}

function friendlySettingsError(error) {
  const message = error?.message || 'Could not save settings.';
  if (error?.code === '42703' || /column .* does not exist/i.test(message)) {
    return 'New settings columns are not in Supabase yet. Run supabase-settings-upgrade.sql in Supabase → SQL Editor, then click Save settings again.';
  }
  if (error?.code === '42501' || /permission denied|row-level security/i.test(message)) {
    return `Permission denied by Supabase. Make sure supabase-setup.sql policies are applied (and you are signed in as admin). Details: ${message}`;
  }
  return message;
}

const SettingsContext = createContext({
  settings: defaultSettings,
  loading: true,
  settingsError: '',
  refreshSettings: async () => defaultSettings,
  saveSettings: async () => defaultSettings,
});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [settingsError, setSettingsError] = useState('');

  const fetchSettings = useCallback(async () => {
    const { data, error } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle();
    if (error) {
      setSettingsError(error.message);
      setLoading(false);
      return defaultSettings;
    }
    const next = data ? normalizeSettings(data) : defaultSettings;
    setSettings(next);
    setSettingsError('');
    setLoading(false);
    return next;
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const saveSettings = useCallback(async (fields) => {
    const cleanFields = normalizeSettings(fields);
    const { data, error } = await supabase.from('settings')
      .upsert({ id: 1, ...cleanFields })
      .select('*')
      .single();
    if (error) throw new Error(friendlySettingsError(error));
    const next = data ? normalizeSettings(data) : cleanFields;
    setSettings(next);
    setSettingsError('');
    return next;
  }, []);

  const value = useMemo(
    () => ({ settings, loading, settingsError, refreshSettings: fetchSettings, saveSettings }),
    [settings, loading, settingsError, fetchSettings, saveSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
