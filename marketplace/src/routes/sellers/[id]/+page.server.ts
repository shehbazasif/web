import { error } from '@sveltejs/kit';
import { sellerListings } from '$lib/server/listings';
import { reviewsForSeller, sellerSummary } from '$lib/server/users';

export function load({ params }) {
	const seller = sellerSummary(params.id);
	if (!seller) error(404, 'Seller not found');
	return { seller, listings: sellerListings(params.id), reviews: reviewsForSeller(params.id) };
}
