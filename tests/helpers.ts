import { newAccount, placeOrder, type Account, type Order } from '@/lib/portfolio';

export const order = (o: Partial<Order> = {}): Order => ({
  side: 'buy', ticker: 'AAPL', shares: 10, price: 100, reason: 'Sales grew every quarter this year', ...o,
});

let n = 0;
export const place = (account: Account, o: Partial<Order> = {}, benchmarkPrice: number | null = 500) =>
  placeOrder(account, order(o), { id: String(++n), at: n, feedback: [], benchmarkPrice });

export const start = newAccount;
