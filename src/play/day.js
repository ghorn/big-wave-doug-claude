const KEY = 'ride-year-1';
export function createYear(shop, now) {
  return {
    get total() {
      try {
        const store = shop(), data = store?.getItem(KEY);
        const year = data ? JSON.parse(data) : JSON.parse(store?.getItem('ride-records-1') || '{}')?.year;
        return year?.of === now().getFullYear() && Number.isSafeInteger(year.n) && year.n > 0 ? year.n : 0;
      } catch { return 0; }
    },
    add(n) {
      if (!Number.isSafeInteger(n) || n <= 0) return;
      const year = { of: now().getFullYear(), n: this.total + n };
      try { shop()?.setItem(KEY, JSON.stringify(year)); } catch { /* Storage is optional. */ }
    }
  };
}
