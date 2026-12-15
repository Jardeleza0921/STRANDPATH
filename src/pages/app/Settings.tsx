import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CameraIcon,
  CheckCircle2Icon,
  DownloadIcon,
  MailWarningIcon,
  PaletteIcon,
  ShieldCheckIcon,
  Trash2Icon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { api, errorMessage } from '../../lib/api';
import { Alert, Card, Field, PageHeader, Select, TextArea, TextInput } from '../../components/ui/Primitives';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { PasswordInput, PasswordStrength } from '../../components/auth/PasswordInput';
import { ThemeSwitcher } from '../../components/ui/ThemeSwitcher';
import { AuthConfig, Profile, ThemeName, User } from '../../types/api';
import { useAuthConfig } from '../../hooks/useAuthConfig';
import { isStaticMode, STATIC_STORAGE_NOTICE } from '../../lib/mode';

interface ProfileForm {
  name: string;
  gradeLevel: string;
  school: string;
  city: string;
  interests: string;
  strengths: string;
  goals: string;
  learningPreference: string;
  careerInterest: string;
}

const EMPTY_FORM: ProfileForm = {
  name: '',
  gradeLevel: '',
  school: '',
  city: '',
  interests: '',
  strengths: '',
  goals: '',
  learningPreference: '',
  careerInterest: ''
};

function formFrom(user: User | null, profile: Profile | null): ProfileForm {
  return {
    name: user?.name ?? '',
    gradeLevel: profile?.gradeLevel ?? '',
    school: profile?.school ?? '',
    city: profile?.city ?? '',
    interests: profile?.interests ?? '',
    strengths: profile?.strengths ?? '',
    goals: profile?.goals ?? '',
    learningPreference: profile?.learningPreference ?? '',
    careerInterest: profile?.careerInterest ?? ''
  };
}

const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const AVATAR_MAX_BYTES = 300 * 1024;

/**
 * Student settings. Profile information is edited here, while the Profile page
 * stays read-only. Account security and privacy controls live on the same page
 * in clearly separate sections.
 */
export function Settings() {
  const { user, profile, logout, refresh, setProfile } = useAuth();
  const { theme } = useTheme();
  const { config } = useAuthConfig();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSection = searchParams.get('section');

  /* --------------------------------------------------------- profile form */
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [savedForm, setSavedForm] = useState<ProfileForm>(EMPTY_FORM);
  // undefined means "no change"; null means "remove the picture".
  const [avatarDraft, setAvatarDraft] = useState<string | null | undefined>(undefined);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const next = formFrom(user, profile);
    setForm(next);
    setSavedForm(next);
    setAvatarDraft(undefined);
  }, [user, profile]);

  useEffect(() => {
    if (!requestedSection) return;
    const target = document.getElementById(`settings-${requestedSection}`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [requestedSection]);

  const dirty = useMemo(
    () => avatarDraft !== undefined || JSON.stringify(form) !== JSON.stringify(savedForm),
    [form, savedForm, avatarDraft]
  );

  const update = (key: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setProfileMessage(null);
    setProfileError(null);
  };

  const pickAvatar = (file: File | null) => {
    setProfileError(null);
    setProfileMessage(null);
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      setProfileError('Choose a PNG, JPEG or WebP image for your profile picture.');
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setProfileError('Profile pictures must be 300 KB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarDraft(reader.result);
      else setProfileError('The picture could not be read. Choose it again.');
    };
    reader.onerror = () => setProfileError('The picture could not be read. Choose it again.');
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileBusy(true);
    setProfileMessage(null);
    setProfileError(null);
    if (form.name.trim().length < 2) {
      setProfileError('Enter your full name (at least 2 characters).');
      setProfileBusy(false);
      return;
    }
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        school: form.school,
        city: form.city,
        interests: form.interests,
        strengths: form.strengths,
        goals: form.goals,
        learningPreference: form.learningPreference,
        careerInterest: form.careerInterest
      };
      if (form.gradeLevel) payload.gradeLevel = form.gradeLevel;
      if (avatarDraft !== undefined) payload.avatar = avatarDraft;
      const data = await api.put<{ user: User; profile: Profile }>('/profile', payload);
      setProfile(data.profile);
      await refresh();
      setAvatarDraft(undefined);
      setProfileMessage('Profile saved. Your Profile page, dashboard and guidance assistant now use these details.');
    } catch (err) {
      setProfileError(errorMessage(err));
    } finally {
      setProfileBusy(false);
    }
  };

  const cancelProfile = () => {
    setForm(savedForm);
    setAvatarDraft(undefined);
    setProfileError(null);
    setProfileMessage(null);
  };

  const exportData = async () => {
    setProfileError(null);
    try {
      const data = await api.get<Record<string, unknown>>('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `strandpath-records-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setExportMessage('Your records were exported as a JSON file.');
    } catch (err) {
      setProfileError(errorMessage(err));
    }
  };

  /* ------------------------------------------------------------- security */
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [emailStatus, setEmailStatus] = useState<AuthConfig['email'] | null>(null);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setEmailStatus(config?.email ?? null);
  }, [config]);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/password', { currentPassword, newPassword });
      setPasswordMessage('Password changed. Other devices have been signed out.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resendVerification = async () => {
    setVerifyBusy(true);
    setVerifyMessage(null);
    try {
      const result = await api.post<{ verification: { emailSent: boolean; emailDelivery: string } }>(
        '/auth/resend-verification'
      );
      setVerifyMessage(
        result.verification.emailSent || result.verification.emailDelivery === 'test'
          ? 'A new confirmation email is on its way.'
          : 'The server cannot send email right now. Ask your administrator to configure SMTP.'
      );
      await refresh();
    } catch (err) {
      setVerifyMessage(errorMessage(err));
    } finally {
      setVerifyBusy(false);
    }
  };

  const deleteAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setDeleteError(null);
    if (deleteConfirm !== 'DELETE') {
      setDeleteError('Type DELETE to confirm.');
      return;
    }
    if (!window.confirm('This permanently deletes your account, assessments, plan and support requests. Continue?')) return;
    setDeleting(true);
    try {
      await api.del('/account', { password: deletePassword });
      await logout().catch(() => undefined);
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const avatarPreview = avatarDraft !== undefined ? avatarDraft : profile?.avatarData ?? null;

  return (
    <div className="mx-auto max-w-[860px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader
        eyebrow="Account"
        title="Profile settings"
        description="Edit your profile information, profile picture, account security and privacy controls. Your Profile page shows this information in read-only form."
      />

      {profileMessage && <div className="mt-4"><Alert tone="success">{profileMessage}</Alert></div>}
      {profileError && <div className="mt-4"><Alert tone="danger">{profileError}</Alert></div>}

      <form onSubmit={saveProfile} className="mt-6 space-y-5">
        <div id="settings-profile" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">1. Personal information</h2>
          <p className="mt-1 text-[12px] text-muted">Your name appears on your dashboard, profile and certificates.</p>
          <div className="mt-4">
            <Field label="Full name" htmlFor="profile-name" required>
              <TextInput
                id="profile-name"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
              />
            </Field>
          </div>
        </Card>

        <div id="settings-school" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">2. School and grade information</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Grade level" htmlFor="profile-grade" hint="Grades move forward one level at a time. Grade 9 is the final supported grade.">
              <Select id="profile-grade" value={form.gradeLevel} onChange={(e) => update('gradeLevel', e.target.value)}>
                <option value="">Not set</option>
                <option>Grade 6</option>
                <option>Grade 7</option>
                <option>Grade 8</option>
                <option>Grade 9</option>
              </Select>
            </Field>
            <Field label="School" htmlFor="profile-school">
              <TextInput id="profile-school" value={form.school} onChange={(e) => update('school', e.target.value)} maxLength={120} />
            </Field>
            <Field label="City or municipality" htmlFor="profile-city">
              <TextInput id="profile-city" value={form.city} onChange={(e) => update('city', e.target.value)} maxLength={120} />
            </Field>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
            Account role, selected strand, consent record and administrator records are protected. Students cannot change them here.
          </p>
        </Card>

        <div id="settings-interests" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">3. Interests and strengths</h2>
          <div className="mt-4 space-y-4">
            <Field label="Interests" htmlFor="profile-interests" hint="Subjects, activities or topics you return to.">
              <TextArea id="profile-interests" value={form.interests} onChange={(e) => update('interests', e.target.value)} maxLength={500} className="min-h-[80px]" />
            </Field>
            <Field label="Strengths you notice in yourself" htmlFor="profile-strengths">
              <TextArea id="profile-strengths" value={form.strengths} onChange={(e) => update('strengths', e.target.value)} maxLength={500} className="min-h-[80px]" />
            </Field>
          </div>
        </Card>

        <div id="settings-learning" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">4. Learning preferences</h2>
          <div className="mt-4">
            <Field label="How you prefer to learn" htmlFor="profile-learning" hint="For example: hands-on, with examples, with a partner.">
              <TextInput id="profile-learning" value={form.learningPreference} onChange={(e) => update('learningPreference', e.target.value)} maxLength={120} />
            </Field>
          </div>
        </Card>

        <div id="settings-career" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">5. Career interests and goals</h2>
          <div className="mt-4 space-y-4">
            <Field label="Career interest" htmlFor="profile-career">
              <TextInput id="profile-career" value={form.careerInterest} onChange={(e) => update('careerInterest', e.target.value)} maxLength={200} />
            </Field>
            <Field label="Goals for the next two years" htmlFor="profile-goals">
              <TextArea id="profile-goals" value={form.goals} onChange={(e) => update('goals', e.target.value)} maxLength={500} className="min-h-[80px]" />
            </Field>
          </div>
        </Card>

        <div id="settings-picture" />
        <Card className="p-6">
          <h2 className="text-[15px] font-semibold text-ink">6. Profile picture</h2>
          <p className="mt-1 text-[12px] text-muted">PNG, JPEG or WebP, up to 300 KB. Only you and the account owner see it in the app.</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Avatar name={user?.name ?? 'Student'} src={avatarPreview} size="lg" />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={avatarInput}
                id="profile-avatar"
                type="file"
                accept={AVATAR_TYPES.join(',')}
                className="sr-only"
                onChange={(e) => pickAvatar(e.target.files?.[0] ?? null)}
              />
              <Button type="button" variant="secondary" size="sm" onClick={() => avatarInput.current?.click()}>
                <CameraIcon className="h-4 w-4" aria-hidden /> Choose picture
              </Button>
              {avatarPreview && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setAvatarDraft(null)}>
                  <Trash2Icon className="h-4 w-4" aria-hidden /> Remove picture
                </Button>
              )}
            </div>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
            The picture is stored with your own profile. {isStaticMode() ? 'In this static build it stays in this browser.' : 'It is never included in administrator reports.'}
          </p>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="secondary" onClick={cancelProfile} disabled={!dirty || profileBusy}>
            Cancel changes
          </Button>
          <Button type="submit" disabled={profileBusy || !dirty}>
            {profileBusy ? 'Saving…' : 'Save profile settings'}
          </Button>
        </div>
      </form>

      <div id="settings-appearance" />
      <Card className="mt-5 p-6">
        <div className="flex items-center gap-2">
          <PaletteIcon className="h-4 w-4 text-brand" aria-hidden />
          <h2 className="text-[15px] font-semibold text-ink">7. Account and security</h2>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
          Colour theme. <span className="capitalize text-ink">{theme as ThemeName}</span> is active.{' '}
          {isStaticMode() ? 'Your choice is saved in this browser.' : 'Your choice is saved to your account and follows you to other devices.'}
        </p>
        <div className="mt-3">
          <ThemeSwitcher variant="full" />
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <div className="flex items-center gap-2">
            {user?.emailVerified ? (
              <CheckCircle2Icon className="h-4 w-4 text-success" aria-hidden />
            ) : (
              <MailWarningIcon className="h-4 w-4 text-warn" aria-hidden />
            )}
            <h3 className="text-[14px] font-semibold text-ink">Email confirmation</h3>
          </div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            {isStaticMode()
              ? 'This build has no email service and no email confirmation step. Your local account is active immediately, but a forgotten password cannot be reset by email.'
              : user?.emailVerified
                ? `${user.email} is confirmed. Password reset and security notices will reach this address.`
                : `${user?.email} is not confirmed yet. You can still use STRANDPATH, but password recovery depends on a confirmed address.`}
          </p>
          {verifyMessage && <div className="mt-3"><Alert tone="info">{verifyMessage}</Alert></div>}
          {!isStaticMode() && !user?.emailVerified && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button onClick={resendVerification} disabled={verifyBusy} size="sm">
                {verifyBusy ? 'Sending…' : 'Resend confirmation email'}
              </Button>
              <Button to="/verify-email" variant="secondary" size="sm">I have a code</Button>
            </div>
          )}
          {!isStaticMode() && emailStatus && !emailStatus.configured && (
            <p className="mt-3 text-[11.5px] leading-relaxed text-faint">Server email status: {emailStatus.note}</p>
          )}
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <h3 className="text-[14px] font-semibold text-ink">Change password</h3>
          <p className="mt-1 text-[12.5px] text-muted">Signed in as {user?.email}. Changing your password signs out other devices.</p>
          <form onSubmit={changePassword} className="mt-4 space-y-4">
            {passwordMessage && <Alert tone="success">{passwordMessage}</Alert>}
            {passwordError && <Alert tone="danger">{passwordError}</Alert>}
            <Field label="Current password" htmlFor="current-password" required>
              <PasswordInput id="current-password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password" htmlFor="new-password" required>
                <PasswordInput id="new-password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" minLength={8} required />
                <PasswordStrength password={newPassword} />
              </Field>
              <Field label="Confirm new password" htmlFor="confirm-password" required>
                <PasswordInput id="confirm-password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" minLength={8} required />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={busy}>{busy ? 'Updating…' : 'Change password'}</Button>
            </div>
          </form>
        </div>
      </Card>

      <div id="settings-privacy" />
      <Card className="mt-5 p-6">
        <div className="flex items-center gap-2">
          <ShieldCheckIcon className="h-4 w-4 text-brand" aria-hidden />
          <h2 className="text-[15px] font-semibold text-ink">8. Privacy and data controls</h2>
        </div>
        {isStaticMode() ? (
          <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-muted">
            <li>• {STATIC_STORAGE_NOTICE}</li>
            <li>• The guidance assistant runs in this browser. No question or answer is sent to an AI service.</li>
            <li>• Passwords are stored as salted PBKDF2 hashes, never as plain text, but local browser storage is not a secure multi-user authentication system.</li>
            <li>• You can export a JSON copy of your records at any time.</li>
            <li>• Deleting your account removes its records from this browser.</li>
          </ul>
        ) : (
          <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-muted">
            <li>• Your profile, answers, scores, activity submissions, plan and support requests are stored in the school&apos;s STRANDPATH database.</li>
            <li>• Only you can read your own answers, scores, submissions, certificates and personal profile. Administrators receive aggregate counts only.</li>
            <li>• The guidance assistant runs inside STRANDPATH. No question is sent to an outside AI service.</li>
            <li>• You can export a copy of your records at any time.</li>
            <li>• Grade 9 accounts expire on 30 April of the following year, after which they can no longer sign in.</li>
          </ul>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={exportData}>
            <DownloadIcon className="h-4 w-4" aria-hidden /> Export my records
          </Button>
          {exportMessage && <span className="text-[12px] text-success">{exportMessage}</span>}
        </div>

        <div className="mt-6 rounded-lg border border-danger/30 p-4">
          <h3 className="text-[14px] font-semibold text-danger">Delete my account</h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
            This permanently removes {isStaticMode() ? 'this account and its records from this browser' : 'your account and all associated assessment, activity, progress and support records'}. It cannot be undone. Export your records first.
          </p>
          <form onSubmit={deleteAccount} className="mt-4 space-y-3">
            {deleteError && <Alert tone="danger">{deleteError}</Alert>}
            <Field label="Password" htmlFor="delete-password" required>
              <PasswordInput id="delete-password" value={deletePassword} onChange={setDeletePassword} required />
            </Field>
            <Field label="Type DELETE to confirm" htmlFor="delete-confirm" required>
              <TextInput id="delete-confirm" value={deleteConfirm} onChange={(event) => setDeleteConfirm(event.target.value)} required />
            </Field>
            <Button type="submit" variant="secondary" disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete account permanently'}
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
