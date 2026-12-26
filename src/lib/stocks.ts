export type Stock = {
  ticker: string;
  name: string;
  sector: string;
  /** One plain sentence on how the company makes its money. */
  about: string;
};

/** The S&P 500 fund that portfolios are compared with. */
export const BENCHMARK = 'SPY';
export const FUND_SECTOR = 'Index fund';

export const STOCKS: Stock[] = [
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF', sector: FUND_SECTOR, about: 'One fund that holds a slice of about 500 large US companies.' },
  { ticker: 'AAPL', name: 'Apple', sector: 'Technology', about: 'Sells iPhones, Macs and services like the App Store.' },
  { ticker: 'MSFT', name: 'Microsoft', sector: 'Technology', about: 'Sells Windows, Office and Azure cloud computing.' },
  { ticker: 'NVDA', name: 'NVIDIA', sector: 'Technology', about: 'Designs the chips used for games and AI.' },
  { ticker: 'AMD', name: 'AMD', sector: 'Technology', about: 'Designs processors for PCs, consoles and data centers.' },
  { ticker: 'GOOGL', name: 'Alphabet', sector: 'Communication', about: 'Owns Google and YouTube, and earns mostly from ads.' },
  { ticker: 'META', name: 'Meta Platforms', sector: 'Communication', about: 'Owns Facebook, Instagram and WhatsApp, and earns mostly from ads.' },
  { ticker: 'NFLX', name: 'Netflix', sector: 'Communication', about: 'Sells monthly streaming subscriptions.' },
  { ticker: 'DIS', name: 'Walt Disney', sector: 'Communication', about: 'Runs film studios, streaming services and theme parks.' },
  { ticker: 'AMZN', name: 'Amazon', sector: 'Consumer', about: 'Runs an online store and the AWS cloud business.' },
  { ticker: 'TSLA', name: 'Tesla', sector: 'Consumer', about: 'Makes electric cars and batteries.' },
  { ticker: 'MCD', name: "McDonald's", sector: 'Consumer', about: 'Earns fees and rent from restaurants that others run.' },
  { ticker: 'NKE', name: 'Nike', sector: 'Consumer', about: 'Sells sports shoes and clothing.' },
  { ticker: 'WMT', name: 'Walmart', sector: 'Everyday goods', about: 'Sells groceries and household goods at low prices.' },
  { ticker: 'COST', name: 'Costco', sector: 'Everyday goods', about: 'Sells in bulk to shoppers who pay a yearly membership.' },
  { ticker: 'KO', name: 'Coca-Cola', sector: 'Everyday goods', about: 'Sells soft drinks, water and juice worldwide.' },
  { ticker: 'PG', name: 'Procter & Gamble', sector: 'Everyday goods', about: 'Makes brands like Tide, Pampers and Gillette.' },
  { ticker: 'JPM', name: 'JPMorgan Chase', sector: 'Finance', about: 'The largest US bank, with loans, cards and trading.' },
  { ticker: 'V', name: 'Visa', sector: 'Finance', about: 'Takes a small fee when people pay by card.' },
  { ticker: 'JNJ', name: 'Johnson & Johnson', sector: 'Health care', about: 'Makes medicines and medical devices.' },
  { ticker: 'UNH', name: 'UnitedHealth', sector: 'Health care', about: 'Sells health insurance and runs clinics.' },
  { ticker: 'XOM', name: 'Exxon Mobil', sector: 'Energy', about: 'Finds, refines and sells oil and gas.' },
  { ticker: 'CAT', name: 'Caterpillar', sector: 'Industrial', about: 'Makes construction and mining machines.' },
  { ticker: 'BA', name: 'Boeing', sector: 'Industrial', about: 'Builds passenger jets and defense aircraft.' },
];

const byTicker = new Map(STOCKS.map((s) => [s.ticker, s]));

export const getStock = (ticker: string) => byTicker.get(ticker.toUpperCase());

export function searchStocks(query: string): Stock[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return STOCKS.filter(
    (s) => s.ticker.toLowerCase().startsWith(q) || s.name.toLowerCase().includes(q),
  );
}

export type GroupId = 'brands' | 'tech' | 'everyday' | 'money' | 'industry' | 'fund';

export type StockGroup = { id: GroupId; label: string; tickers: string[] };

const inSectors = (...sectors: string[]) => STOCKS.filter((s) => sectors.includes(s.sector)).map((s) => s.ticker);

/** Ways to browse. A stock can be in more than one, because people look in different places. */
export const GROUPS: StockGroup[] = [
  { id: 'brands', label: 'Brands you know', tickers: ['AAPL', 'MCD', 'NFLX', 'NKE', 'DIS', 'KO', 'AMZN', 'TSLA'] },
  { id: 'fund', label: 'Whole market', tickers: inSectors(FUND_SECTOR) },
  { id: 'tech', label: 'Tech and media', tickers: inSectors('Technology', 'Communication') },
  { id: 'everyday', label: 'Food and shopping', tickers: ['MCD', 'AMZN', 'NKE', ...inSectors('Everyday goods')] },
  { id: 'money', label: 'Money and health', tickers: inSectors('Finance', 'Health care') },
  { id: 'industry', label: 'Energy and machines', tickers: ['TSLA', ...inSectors('Energy', 'Industrial')] },
];

export type SuitId = Exclude<GroupId, 'brands'> | 'health';

/** The mark on a stock's card: one shape for each kind of business, like a suit. */
export function suitOf(stock: Stock): SuitId {
  switch (stock.sector) {
    case FUND_SECTOR: return 'fund';
    case 'Technology':
    case 'Communication': return 'tech';
    case 'Finance': return 'money';
    case 'Health care': return 'health';
    case 'Energy':
    case 'Industrial': return 'industry';
    default: return 'everyday';
  }
}
