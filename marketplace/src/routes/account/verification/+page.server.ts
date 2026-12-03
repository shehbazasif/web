import { fail } from '@sveltejs/kit';
import { requireUser, requireVerifiedEmail } from '$lib/server/auth';
import { storeUpload } from '$lib/server/uploads';
import { latestForUser, submitVerification, type Verification } from '$lib/server/verifications';

const ID_TYPES = ['national_id', 'passport', 'driving_license'] as const;

export function load(event) {
	const user = requireUser(event);
	return { emailVerified: user.emailVerified, sellerStatus: user.sellerStatus, latest: latestForUser(user.id), name: user.name };
}

export const actions = {
	submit: async (event) => {
		const user = requireVerifiedEmail(event);
		const form = await event.request.formData();
		const values = {
			fullName: String(form.get('fullName') ?? '').trim().slice(0, 120),
			phone: String(form.get('phone') ?? '').trim(),
			idType: String(form.get('idType') ?? ''),
			idNumber: String(form.get('idNumber') ?? '').trim().slice(0, 60),
			address: String(form.get('address') ?? '').trim().slice(0, 500)
		};
		const bad = (error: string) => fail(400, { ...values, error });

		if (user.sellerStatus === 'pending' || user.sellerStatus === 'verified') return bad('You already have a verification on file.');
		if (values.fullName.length < 3) return bad('Enter your full legal name as it appears on your ID.');
		if (!/^\+?[0-9 ()-]{7,20}$/.test(values.phone)) return bad('Enter a valid phone number.');
		if (!ID_TYPES.includes(values.idType as (typeof ID_TYPES)[number])) return bad('Choose an ID type.');
		if (values.idNumber.length < 5) return bad('Enter your ID number.');
		if (values.address.length < 10) return bad('Enter your full address.');
		if (form.get('consent') !== 'on') return bad('Please confirm the details are accurate.');

		const upload = await storeUpload(form.get('document'), true);
		if (!upload.ok) return bad(upload.error);
		if (!upload.name) return bad('Upload a photo or scan of your ID.');

		const problem = submitVerification(user.id, { ...values, idType: values.idType as Verification['idType'], documentFile: upload.name });
		if (problem) return bad(problem);
		return { submitted: true };
	}
};
