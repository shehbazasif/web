export type Role = 'user' | 'admin';
export type SellerStatus = 'none' | 'pending' | 'verified' | 'rejected';
export type OrderStatus = 'paid' | 'shipped' | 'delivered' | 'cancelled';

export const CATEGORIES = ['Electronics', 'Fashion', 'Home & Garden', 'Books', 'Sports', 'Toys', 'Vehicles', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
export type Condition = (typeof CONDITIONS)[number];

export interface User {
	id: string;
	name: string;
	email: string;
	passwordHash: string;
	role: Role;
	emailVerified: boolean;
	emailCode: string | null;
	emailCodeExpires: number | null;
	sellerStatus: SellerStatus;
	createdAt: number;
}
export type PublicUser = Omit<User, 'passwordHash' | 'emailCode' | 'emailCodeExpires'>;
