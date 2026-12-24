import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, CircleAlert, LoaderCircle, Save, Trash2, Upload } from 'lucide-react';
import { UserAvatar } from '@/components/user-avatar';
import { ApiError, apiDelete, apiRequest } from '@/services/api';
import { useAuth } from './auth-context';
import './profile-page.css';

const maxUploadBytes = 4 * 1024 * 1024;
async function compressProfileImage(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Choose an image smaller than 12 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) { bitmap.close(); throw new Error('Could not prepare this image.'); }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const toBlob = (type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob('image/webp', 0.84);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg', 0.82);
  if (!blob) throw new Error('Could not compress this image.');
  if (blob.size > maxUploadBytes) blob = await toBlob(blob.type, 0.65);
  if (!blob || blob.size > maxUploadBytes) throw new Error('Image is still too large after compression. Choose a smaller image.');
  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], `restrovia-profile.${extension}`, { type: blob.type });
}

export function ProfilePage() {
  const { user, updateProfile, reloadProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => setName(user?.name ?? ''), [user?.name]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  if (!user) return null;

  const chooseImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setError(''); setNotice(''); setSelectedFile(file);
    setPreviewUrl((previous) => { if (previous) URL.revokeObjectURL(previous); return URL.createObjectURL(file); });
    event.target.value = '';
  };
  const saveName = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { await updateProfile(name.trim()); setNotice('Your profile name was updated.'); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not update your profile.'); }
    finally { setBusy(false); }
  };
  const saveImage = async () => {
    if (!selectedFile) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const compressed = await compressProfileImage(selectedFile);
      await apiRequest('/auth/me/avatar', { method: 'POST', headers: { 'content-type': compressed.type }, body: compressed });
      await reloadProfile(); setSelectedFile(null); setPreviewUrl(''); setNotice('Your profile photo was updated.');
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : 'Could not upload your profile photo.'); }
    finally { setBusy(false); }
  };
  const removeImage = async () => {
    if (selectedFile) { setSelectedFile(null); setPreviewUrl(''); return; }
    setBusy(true); setError(''); setNotice('');
    try { await apiDelete('/auth/me/avatar'); await reloadProfile(); setNotice('Your profile photo was removed.'); }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not remove your profile photo.'); }
    finally { setBusy(false); }
  };

  return <main className="management-page profile-page"><div className="management-heading"><div><span className="management-eyebrow">ACCOUNT SETTINGS</span><h1>My profile</h1><p>Update your personal details and the photo shown in your workspace.</p></div></div>
    {error && <div className="form-error page-error profile-feedback" role="alert"><CircleAlert size={16}/>{error}</div>}{notice && <div className="form-notice profile-feedback" role="status"><Check size={16}/>{notice}</div>}
    <section className="management-panel profile-card"><div className="profile-card-heading"><div><span className="management-eyebrow">PERSONAL INFORMATION</span><h2>Profile details</h2><p>Your profile is used across your restaurant workspaces.</p></div></div>
      <div className="profile-photo-row"><div className="profile-photo-preview"><UserAvatar name={name || user.name} imageUrl={previewUrl || user.profileImageUrl} size="large"/><span className="profile-camera-mark"><Camera size={15}/></span></div><div className="profile-photo-copy"><b>Profile photo</b><span>JPEG, PNG, or WebP. Images are resized and compressed before upload.</span><div className="profile-photo-actions"><label className="secondary-action profile-upload-button"><Upload size={15}/>{selectedFile ? 'Choose a different photo' : user.profileImageUrl ? 'Replace photo' : 'Upload photo'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage}/></label>{(selectedFile || user.profileImageUrl) && <button className="text-button danger-text" disabled={busy} onClick={() => void removeImage()}><Trash2 size={14}/>{selectedFile ? 'Discard' : 'Remove photo'}</button>}{selectedFile && <button className="primary-action profile-save-photo" disabled={busy} onClick={() => void saveImage()}>{busy ? <LoaderCircle className="profile-spin" size={15}/> : <Check size={15}/>}Save photo</button>}</div>{selectedFile && <small className="profile-file-name">Selected: {selectedFile.name}</small>}</div></div>
      <form className="profile-details-form" onSubmit={saveName}><label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} autoComplete="name" required/></label><label>Email address<input value={user.email} readOnly aria-readonly="true"/><small>Email changes require account verification and are not available here.</small></label><button className="primary-action" disabled={busy || name.trim() === user.name}>{busy ? <LoaderCircle className="profile-spin" size={16}/> : <Save size={16}/>}Save profile</button></form>
    </section>
  </main>;
}
