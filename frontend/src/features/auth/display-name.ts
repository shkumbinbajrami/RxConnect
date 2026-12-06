import type { CurrentUser } from './types';
import type { Role } from '@/lib/roles';

export const roleNames: Record<Role, string> = { ADMIN: 'Administrator', DOCTOR: 'Doctor', PHARMACY: 'Pharmacy', PATIENT: 'Patient' };

export function profileOf(user: CurrentUser) {
  return user.role === 'DOCTOR' ? user.doctorProfile : user.role === 'PHARMACY' ? user.pharmacyProfile : user.role === 'PATIENT' ? user.patientProfile : null;
}

/** The name people recognise themselves by, falling back to the email address. */
export function displayName(user: CurrentUser) {
  const profile = profileOf(user);
  const name = user.role === 'PHARMACY' ? profile?.pharmacyName : profile?.fullName;
  if (name?.trim()) return user.role === 'DOCTOR' && !/^dr\.?\s/i.test(name) ? `Dr. ${name.trim()}` : name.trim();
  return user.email;
}

export function initials(user: CurrentUser) {
  const name = displayName(user).replace(/^dr\.?\s/i, '');
  if (name.includes('@')) return name.charAt(0).toUpperCase();
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('');
}

/** Profile fields still empty, so we can nudge people to finish their profile. */
export function profileCompletion(user: CurrentUser) {
  const profile = profileOf(user);
  const fields = profile ? Object.entries(profile).filter(([key]) => key !== 'userId') : [];
  const filled = fields.filter(([, value]) => value).length;
  return { filled, total: fields.length, complete: fields.length === 0 || filled === fields.length };
}
