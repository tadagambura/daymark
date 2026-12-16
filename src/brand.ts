import type { Brand } from '@/kit/theme';

export const brand: Brand = {
  slug: 'daymark',
  name: 'Daymark',
  tagline: 'Countdown to anything, and never miss a birthday.',
  fonts: { display: 'Righteous_400Regular' },
  defaultTheme: 'magenta',
  radius: 18,
  light: { bg: '#FDF4FC', surface: '#FFFFFF', surfaceAlt: '#F7E0F5', text: '#221021', textMuted: '#664A64', border: '#EBCBE8', primary: '#8E1287', primaryText: '#FFFFFF', accent: '#7A5C00', accentText: '#FFFFFF', success: '#1B7A35', warning: '#8A5300', danger: '#B3261E', focus: '#8E1287' },
  dark: { bg: '#150A14', surface: '#211020', surfaceAlt: '#31192F', text: '#FAEAF9', textMuted: '#CBA8C8', border: '#442441', primary: '#F48FEC', primaryText: '#2B0528', accent: '#FFD54F', accentText: '#2A1F00', success: '#7FD99A', warning: '#F3B44C', danger: '#FF8A80', focus: '#F48FEC' },
  premiumPerks: ['Unlimited countdowns (free has 3)', 'Unlimited people (free has 5)', 'No ads, ever'],
  privacyUrl: 'https://kaoticchainz.com/privacy',
  termsUrl: 'https://kaoticchainz.com/terms',
  supportEmail: 'hello@kaoticchainz.com',
};
