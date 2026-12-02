import { fail } from '@sveltejs/kit';
import { requireUser, requireVerifiedEmail } from '$lib/server/auth';
import { db, id, save, type VerificationRequest } from '$lib/server/db';
import { storeUpload } from '$lib/server/uploads';

const ID_TYPES = ['national_id', 'passport', 'driving_license'] as const;

export function load(event) {
	const user = requireUser(event);
	const latest = db.verifications.filter((v) => v.userId === user.id).sort((a, b) => b.submittedAt - a.submittedAt)[0] ?? null;
	return { emailVerified: user.emailVerified, sellerStatus: user.sellerStatus, latest, name: user.name };
}

export const actions = {
	submit: async (event) => {
		const user = requireVerifiedEmail(event);
		if (user.sellerStatus === 'pending' || user.sellerStatus === 'verified') {
			return fail(400, { error: 'You already have a verification on file.', fullName: '', phone: '', idType: '', idNumber: '', address: '' });
		}
		const form = await event.request.formData();
		const values = {
			fullName: String(form.get('fullName') ?? '').trim(),
			phone: String(form.get('phone') ?? '').trim(),
			idType: String(form.get('idType') ?? ''),
			idNumber: String(form.get('idNumber') ?? '').trim(),
			address: String(form.get('address') ?? '').trim()
		};
		const bad = (error: string) => fail(400, { ...values, error });

		if (values.fullName.length < 3) return bad('Enter your full legal name as it appears on your ID.');
		if (!/^\+?[0-9 ()-]{7,20}$/.test(values.phone)) return bad('Enter a valid phone number.');
		if (!ID_TYPES.includes(values.idType as (typeof ID_TYPES)[number])) return bad('Choose an ID type.');
		if (values.idNumber.length < 5) return bad('Enter your ID number.');
		if (values.address.length < 10) return bad('Enter your full address.');
		if (form.get('consent') !== 'on') return bad('Please confirm the details are accurate.');

		const upload = await storeUpload(form.get('document'), true);
		if (!upload.ok) return bad(upload.error);
		if (!upload.name) return bad('Upload a photo or scan of your ID.');

		const request: VerificationRequest = {
			id: id('ver'),
			userId: user.id,
			fullName: values.fullName,
			phone: values.phone,
			idType: values.idType as VerificationRequest['idType'],
			idNumber: values.idNumber,
			address: values.address,
			documentFile: upload.name,
			status: 'pending',
			reviewNote: null,
			submittedAt: Date.now(),
			reviewedAt: null
		};
		db.verifications.push(request);
		user.sellerStatus = 'pending';
		save();
		return { submitted: true };
	}
};
