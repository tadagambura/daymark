import type { Repeat } from '@/domain/countdowns';

export type Quick = { label: string; name: string; emoji: string; date?: string; repeat: Repeat; list?: 'trip' | 'move' };

/** One-tap starts. Christmas needs no date, so it's the quickest first win. */
export const QUICK: Quick[] = [
  { label: '🎄 Christmas', name: 'Christmas Day', emoji: '🎄', date: '25 Dec', repeat: 'yearly' },
  { label: '🏖️ Holiday', name: 'Holiday', emoji: '🏖️', repeat: 'none', list: 'trip' },
  { label: '💷 Payday', name: 'Payday', emoji: '💷', repeat: 'monthly' },
  { label: '📦 Moving day', name: 'Moving day', emoji: '📦', repeat: 'none', list: 'move' },
  { label: '🗑️ Bin day', name: 'Bin day', emoji: '🗑️', repeat: 'fortnightly' },
];

export const LISTS: Record<'trip' | 'move', { label: string; tasks: string[] }> = {
  trip: {
    label: 'Packing list',
    tasks: ['Passport, and check when it runs out', 'Tickets and bookings', 'Travel insurance', 'Bank card and some cash', 'Chargers and plug adaptor', 'Medicines', 'Underwear and socks', 'Outfits', 'Toothbrush and toiletries', 'Something to read'],
  },
  move: {
    label: 'House move list',
    tasks: ['Book a van or movers', 'Tell the council, for council tax', 'Update your TV Licence address', 'Update your driving licence and vehicle log book', 'Take meter readings at the old place', 'Take meter readings at the new place', 'Tell your bank and employer', 'Move your broadband', 'Set up post redirection', 'Register to vote at the new address', 'Pack a first-night box: kettle, loo roll, chargers'],
  },
};

export const EMOJI = ['🎉', '🎄', '🏖️', '✈️', '💷', '🎓', '🎤', '💍', '👶', '🏠', '📦', '🗑️', '🏃', '❤️'];
export const FACES = ['🙂', '👩', '👨', '🧑', '👧', '👦', '👶', '👵', '👴', '❤️', '🐶', '🐱'];
