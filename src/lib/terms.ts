export function payments(price: number, percent: number, months: number) {
  if (!Number.isInteger(months) || months < 1 || percent < 0 || percent > 100)
    throw RangeError();
  const total = Math.round(price * 100),
    deposit = Math.round((total * percent) / 100);
  const balance = total - deposit,
    monthly = Math.floor(balance / months);
  return {
    deposit: deposit / 100,
    balance: balance / 100,
    monthly: monthly / 100,
    last: (balance - monthly * (months - 1)) / 100,
  };
}
