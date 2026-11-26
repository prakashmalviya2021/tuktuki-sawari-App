export function isValidUpi(v: string) {
  return /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,32}$/.test(v.trim());
}

export function upiLink(upi: string, name: string, amount?: number) {
  const q = new URLSearchParams({ pa: upi.trim(), pn: name || 'Tuktuki Driver', cu: 'INR' });
  if (amount && amount > 0) q.set('am', amount.toFixed(2));
  return `upi://pay?${q.toString()}`;
}
