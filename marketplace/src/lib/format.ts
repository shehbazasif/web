export function money(cents: number) {
	return 'Rs ' + (cents / 100).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function date(ts: number) {
	return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ago(ts: number) {
	const s = Math.round((Date.now() - ts) / 1000);
	if (s < 60) return 'just now';
	const m = Math.round(s / 60);
	if (m < 60) return `${m} min ago`;
	const h = Math.round(m / 60);
	if (h < 24) return `${h} h ago`;
	const d = Math.round(h / 24);
	if (d < 30) return `${d} d ago`;
	return date(ts);
}

export const STATUS_LABEL: Record<string, string> = {
	paid: 'Paid — awaiting shipment',
	shipped: 'Shipped',
	delivered: 'Delivered',
	cancelled: 'Cancelled'
};
