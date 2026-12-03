import { newId, q, tx } from './db';

export interface Verification {
	id: string;
	userId: string;
	fullName: string;
	phone: string;
	idType: 'national_id' | 'passport' | 'driving_license';
	idNumber: string;
	address: string;
	documentFile: string | null;
	status: 'pending' | 'approved' | 'rejected';
	reviewNote: string | null;
	submittedAt: number;
	reviewedAt: number | null;
}

const COLS = `v.id, v.user_id AS userId, v.full_name AS fullName, v.phone, v.id_type AS idType, v.id_number AS idNumber, v.address,
	v.document_file AS documentFile, v.status, v.review_note AS reviewNote, v.submitted_at AS submittedAt, v.reviewed_at AS reviewedAt`;
const WITH_USER = `${COLS}, u.name AS accountName, u.email, u.created_at AS accountCreated`;
type WithUser = Verification & { accountName: string; email: string; accountCreated: number };

export function latestForUser(userId: string) {
	return q<Verification>(`SELECT ${COLS} FROM verifications v WHERE v.user_id = ? ORDER BY v.submitted_at DESC LIMIT 1`).get(userId) ?? null;
}

export function documentOwner(file: string) {
	return q<{ userId: string }>('SELECT user_id AS userId FROM verifications WHERE document_file = ?').get(file)?.userId ?? null;
}

export function submitVerification(userId: string, v: Pick<Verification, 'fullName' | 'phone' | 'idType' | 'idNumber' | 'address' | 'documentFile'>) {
	return tx(() => {
		// Re-check inside the transaction so a double-click can't create two requests.
		const status = q<{ s: string }>('SELECT seller_status AS s FROM users WHERE id = ?').get(userId)?.s;
		if (status === 'pending' || status === 'verified') return 'You already have a verification on file.';
		q(`INSERT INTO verifications (id, user_id, full_name, phone, id_type, id_number, address, document_file, submitted_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(newId('ver'), userId, v.fullName, v.phone, v.idType, v.idNumber, v.address, v.documentFile, Date.now());
		q(`UPDATE users SET seller_status = 'pending' WHERE id = ?`).run(userId);
		return null;
	});
}

export function pendingQueue(limit = 100) {
	return q<WithUser>(`SELECT ${WITH_USER} FROM verifications v JOIN users u ON u.id = v.user_id
		WHERE v.status = 'pending' ORDER BY v.submitted_at ASC LIMIT ?`).all(limit);
}

export function pendingCount() {
	return q<{ n: number }>(`SELECT COUNT(*) AS n FROM verifications WHERE status = 'pending'`).get()!.n;
}

export function recentDecisions(limit = 20) {
	return q<WithUser>(`SELECT ${WITH_USER} FROM verifications v JOIN users u ON u.id = v.user_id
		WHERE v.status != 'pending' ORDER BY v.reviewed_at DESC LIMIT ?`).all(limit);
}

export function decide(id: string, approve: boolean, note: string | null) {
	return tx(() => {
		const v = q<{ userId: string; fullName: string }>(`SELECT user_id AS userId, full_name AS fullName FROM verifications WHERE id = ? AND status = 'pending'`).get(id);
		if (!v) return { error: 'That request was already reviewed.' } as const;
		q('UPDATE verifications SET status = ?, review_note = ?, reviewed_at = ? WHERE id = ?').run(approve ? 'approved' : 'rejected', note, Date.now(), id);
		q('UPDATE users SET seller_status = ? WHERE id = ?').run(approve ? 'verified' : 'rejected', v.userId);
		return { name: v.fullName } as const;
	});
}

export function revoke(id: string) {
	return tx(() => {
		const v = q<{ userId: string; fullName: string }>(`SELECT user_id AS userId, full_name AS fullName FROM verifications WHERE id = ? AND status = 'approved'`).get(id);
		if (!v) return { error: 'Only approved sellers can be revoked.' } as const;
		q(`UPDATE verifications SET status = 'rejected', review_note = 'Verification revoked by an administrator.', reviewed_at = ? WHERE id = ?`).run(Date.now(), id);
		q(`UPDATE users SET seller_status = 'rejected' WHERE id = ?`).run(v.userId);
		return { name: v.fullName } as const;
	});
}
