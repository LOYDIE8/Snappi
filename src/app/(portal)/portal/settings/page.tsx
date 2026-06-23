'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { motion } from 'framer-motion'
import { ArrowLeft, User, Key, Home, Upload, CheckCircle2, AlertCircle, RefreshCw, Camera } from 'lucide-react'

export default function SettingsPage() {
  const [cadet, setCadet] = useState<any>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form states
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarLoading, setAvatarLoading] = useState(false)
  const [avatarSuccess, setAvatarSuccess] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [showAvatarUpload, setShowAvatarUpload] = useState(false)

  const [barangay, setBarangay] = useState('')
  const [infoLoading, setInfoLoading] = useState(false)
  const [infoSuccess, setInfoSuccess] = useState(false)
  const [infoError, setInfoError] = useState<string | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passLoading, setPassLoading] = useState(false)
  const [passSuccess, setPassSuccess] = useState(false)
  const [passError, setPassError] = useState<string | null>(null)

  const router = useRouter()
  const supabase = createClient()

  const loadCadetProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('No active session. Please log in again.')
        setLoading(false)
        return
      }

      const { data, error: cadetErr } = await supabase
        .from('cadets')
        .select('*')
        .eq('auth_user_id', user.id)
        .single()

      if (cadetErr || !data) {
        setError('Could not retrieve your cadet profile record.')
        setLoading(false)
        return
      }

      setCadet(data)
      setBarangay(data.barangay || '')

      if (data.avatar_url) {
        const { data: linkRes } = supabase.storage.from('avatars').getPublicUrl(data.avatar_url)
        setAvatarUrl(linkRes.publicUrl)
      }

      setLoading(false)
    } catch (err) {
      console.error(err)
      setError('An error occurred loading your profile settings.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCadetProfile()
  }, [supabase])

  const handleAvatarUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!avatarFile || !cadet) return

    setAvatarLoading(true)
    setAvatarError(null)
    setAvatarSuccess(false)

    try {
      const fileExt = avatarFile.name.split('.').pop()
      const fileName = `${cadet.id}_${Date.now()}.${fileExt}`

      // 1. Upload to storage
      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(fileName, avatarFile)

      if (uploadErr) throw new Error('Upload failed: ' + uploadErr.message)

      // 2. Delete old avatar if exists
      if (cadet.avatar_url) {
        await supabase.storage.from('avatars').remove([cadet.avatar_url])
      }

      // 3. Update cadet record
      const { error: updateErr } = await supabase
        .from('cadets')
        .update({ avatar_url: fileName })
        .eq('id', cadet.id)

      if (updateErr) throw new Error('Update failed: ' + updateErr.message)

      setAvatarSuccess(true)
      setAvatarFile(null)
      await loadCadetProfile()
      router.refresh()
    } catch (err: any) {
      setAvatarError(err.message || 'Failed to upload profile picture.')
    } finally {
      setAvatarLoading(false)
    }
  }

  const handleInfoUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cadet || !barangay.trim()) return

    setInfoLoading(true)
    setInfoError(null)
    setInfoSuccess(false)

    try {
      const { error: updateErr } = await supabase
        .from('cadets')
        .update({ barangay: barangay.trim() })
        .eq('id', cadet.id)

      if (updateErr) throw new Error(updateErr.message)

      setInfoSuccess(true)
      await loadCadetProfile()
      router.refresh()
    } catch (err: any) {
      setInfoError(err.message || 'Failed to update contact info.')
    } finally {
      setInfoLoading(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword || !confirmPassword) return

    if (newPassword.length < 8) {
      setPassError('Password must be at least 8 characters long.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPassError('Passwords do not match.')
      return
    }

    setPassLoading(true)
    setPassError(null)
    setPassSuccess(false)

    try {
      const { error: passErr } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (passErr) throw new Error(passErr.message)

      setPassSuccess(true)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPassError(err.message || 'Failed to change password.')
    } finally {
      setPassLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="font-playfair tracking-widest text-xs uppercase text-muted-foreground">Loading configurations...</p>
      </div>
    )
  }

  if (error || !cadet) {
    return (
      <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-6 font-mono text-sm max-w-xl mx-auto mt-12">
        <p className="font-bold text-destructive mb-2">SYSTEM ERROR</p>
        <p>{error || 'Access denied.'}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back button */}
      <div>
        <Link href="/portal" className="inline-flex items-center text-sm font-playfair tracking-widest text-muted-foreground hover:text-foreground transition-colors uppercase">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Link>
      </div>

      <div className="border-b border-border pb-4">
        <h1 className="text-3xl font-playfair font-bold tracking-wider uppercase text-foreground">
          Portal Settings
        </h1>
        <p className="font-buenard text-muted-foreground text-sm mt-1">
          Manage your credentials, profile pictures, and contact details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left column: Profile details and Avatar changes */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-card border border-border p-6 rounded-none shadow-md flex flex-col items-center text-center">
            <div className="relative group mb-4">
              {avatarUrl ? (
                <img 
                  src={avatarUrl} 
                  alt="Cadet Avatar" 
                  className="w-32 h-32 rounded-full border-2 border-primary object-cover"
                />
              ) : (
                <div className="w-32 h-32 bg-primary/15 border border-primary/20 flex items-center justify-center rounded-full">
                  <User className="w-16 h-16 text-primary" />
                </div>
              )}
              
              <button 
                onClick={() => setShowAvatarUpload(!showAvatarUpload)}
                className="absolute bottom-0 right-0 bg-primary text-primary-foreground p-2 rounded-full shadow-lg hover:bg-primary/90 transition-transform hover:scale-105 cursor-pointer"
                title="Change Profile Picture"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            
            <h3 className="font-playfair font-semibold text-lg text-foreground truncate w-full">
              {cadet.first_name} {cadet.last_name}
            </h3>
            <p className="text-xs font-mono text-primary bg-primary/10 px-2 py-0.5 border border-primary/20 mt-1 uppercase tracking-wider">
              {cadet.rank} • {cadet.student_id}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              {cadet.company} Company • {cadet.platoon}
            </p>

            {/* Expandable Avatar Upload Form */}
            {showAvatarUpload && (
              <div className="w-full mt-6 pt-6 border-t border-border/40 animate-in fade-in slide-in-from-top-4 duration-300">
                {avatarSuccess && (
                  <div className="bg-primary/10 border-l-4 border-primary text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5 text-left">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>AVATAR UPLOAD COMPLETED</span>
                  </div>
                )}

                {avatarError && (
                  <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5 text-left">
                    <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                    <span>{avatarError}</span>
                  </div>
                )}

                <form onSubmit={handleAvatarUpload} className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-center w-full">
                      <label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-border hover:border-primary cursor-pointer transition-colors bg-input">
                        <div className="flex flex-col items-center justify-center pt-2 pb-2 px-2 text-center">
                          <Upload className="w-5 h-5 text-muted-foreground mb-1" />
                          <p className="text-[10px] text-muted-foreground font-buenard truncate max-w-[200px]">
                            {avatarFile ? avatarFile.name : 'Choose image file'}
                          </p>
                        </div>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setAvatarFile(e.target.files[0])
                            }
                          }}
                          className="hidden" 
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={avatarLoading || !avatarFile}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-2 text-xs transition-colors disabled:opacity-50 rounded-none flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {avatarLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <span>Upload Image</span>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Right columns: Contact details and Password updates */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Change Info Form */}
          <div className="bg-card border border-border p-6 rounded-none shadow-md">
            <h4 className="text-xs font-playfair tracking-widest uppercase text-muted-foreground mb-4 flex items-center gap-2 border-b border-border pb-2">
              <Home className="w-3.5 h-3.5 text-primary" /> Contact Details
            </h4>

            {infoSuccess && (
              <div className="bg-primary/10 border-l-4 border-primary text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>PROFILE DETAILS SYNCD</span>
              </div>
            )}

            {infoError && (
              <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                <span>{infoError}</span>
              </div>
            )}

            <form onSubmit={handleInfoUpdate} className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-playfair tracking-widest uppercase text-muted-foreground">
                  Barangay (Residence)
                </label>
                <input
                  type="text"
                  value={barangay}
                  onChange={(e) => setBarangay(e.target.value)}
                  className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-xs rounded-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={infoLoading || barangay.trim() === cadet.barangay}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-2 px-6 text-xs transition-colors disabled:opacity-50 rounded-none flex items-center gap-1.5 cursor-pointer"
              >
                {infoLoading ? 'Saving...' : 'Update Details'}
              </button>
            </form>
          </div>

          {/* Change Password Form */}
          <div className="bg-card border border-border p-6 rounded-none shadow-md">
            <h4 className="text-xs font-playfair tracking-widest uppercase text-muted-foreground mb-4 flex items-center gap-2 border-b border-border pb-2">
              <Key className="w-3.5 h-3.5 text-primary" /> Security passkey
            </h4>

            {passSuccess && (
              <div className="bg-primary/10 border-l-4 border-primary text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>PASSKEY CREDENTIALS UPDATED</span>
              </div>
            )}

            {passError && (
              <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-[10px] font-mono mb-3 flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                <span>{passError}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-playfair tracking-widest uppercase text-muted-foreground">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-xs rounded-none"
                    placeholder="Min 8 characters"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-playfair tracking-widest uppercase text-muted-foreground">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-xs rounded-none"
                    placeholder="Match new password"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={passLoading || !newPassword}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-2 px-6 text-xs transition-colors disabled:opacity-50 rounded-none flex items-center gap-1.5 cursor-pointer"
              >
                {passLoading ? 'Updating Passkey...' : 'Commit New Passkey'}
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  )
}
