import { expect, it } from 'vitest';
import { signedMoney, signedPercent, tone } from '@/lib/utils';

it('gives zero no sign and no color, also after rounding', () => {
  expect([signedMoney(0), signedMoney(-0.001), signedMoney(3.2), signedMoney(-3.2)]).toEqual(['$0.00', '$0.00', '+$3.20', '-$3.20']);
  expect([signedPercent(0.00001, 1), signedPercent(-0.00001, 1), signedPercent(-0.013, 1)]).toEqual(['0.0%', '0.0%', '-1.3%']);
  expect(['$0.00', '+$3.20', '-$3.20'].map(tone)).toEqual([undefined, 'text-up', 'text-down']);
});
