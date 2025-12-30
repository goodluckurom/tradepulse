import type { NavItem, TickerItem } from "./types";

export const NAV_ITEMS: NavItem[] = [
  { label: 'Platform', href: '#platform' },
  { label: 'Live Data', href: '#live-data' },
  { label: 'Alerts', href: '#alerts' },
  { label: 'Pricing', href: '#pricing' },
];

export const MOCK_TICKER_DATA: TickerItem[] = [
  { symbol: 'BTC/USDT', price: '98,421.50', change: '+2.4%', isUp: true },
  { symbol: 'ETH/USDT', price: '3,842.12', change: '+1.1%', isUp: true },
  { symbol: 'SOL/USDT', price: '142.80', change: '-0.5%', isUp: false },
  { symbol: 'BNB/USDT', price: '612.45', change: '+0.2%', isUp: true },
  { symbol: 'XRP/USDT', price: '1.12', change: '-1.2%', isUp: false },
  { symbol: 'ADA/USDT', price: '0.78', change: '+3.4%', isUp: true },
  { symbol: 'DOGE/USDT', price: '0.14', change: '+5.1%', isUp: true },
  { symbol: 'DOT/USDT', price: '9.21', change: '-0.8%', isUp: false },
  { symbol: 'AVAX/USDT', price: '34.20', change: '+1.8%', isUp: true },
  { symbol: 'LINK/USDT', price: '18.45', change: '-0.3%', isUp: false },
];