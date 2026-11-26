import { describe, expect, it } from 'vitest';
import { isValidUpi, upiLink } from '@/lib/upi';

describe('upi', () => {
  it('accepts a normal UPI ID', () => expect(isValidUpi('9826012345@ybl')).toBe(true));
  it('rejects text without @', () => expect(isValidUpi('9826012345')).toBe(false));
  it('builds a pay link with amount', () => expect(upiLink('a@ybl', 'Ram', 100)).toBe('upi://pay?pa=a%40ybl&pn=Ram&cu=INR&am=100.00'));
});
