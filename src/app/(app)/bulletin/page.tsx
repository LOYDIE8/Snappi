'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BulletinFeed } from '@/components/bulletin/BulletinFeed'
import { Image as ImageIcon, Send, X, RefreshCw } from 'lucide-react'

export default function OfficerBulletinPage() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [nextFormation, setNextFormation] = useState<any>(null)
  
  // Post Creation State
  const [content, setContent] = useState('')
  const [imageFiles, setImageFiles] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        
        if (data) {
          setCurrentUser(data)
        }
      }

      const { data: formationData } = await supabase.from('next_formation').select('*').eq('id', 1).single()
      if (formationData) setNextFormation(formationData)

      setLoading(false)
    }
    fetchUser()
  }, [])

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files)
      setImageFiles(prev => [...prev, ...newFiles])
      setImagePreviews(prev => [
        ...prev,
        ...newFiles.map(file => URL.createObjectURL(file))
      ])
    }
  }

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index))
    setImagePreviews(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!content.trim() && imageFiles.length === 0) return
    if (!currentUser) return

    setSubmitting(true)
    setError(null)

    try {
      let imageUrl = null

      // 1. Upload images if exist
      if (imageFiles.length > 0) {
        const uploadedUrls: string[] = []
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i]
          const fileExt = file.name.split('.').pop()
          const fileName = `${currentUser.id}_${Date.now()}_${i}.${fileExt}`
          
          const { error: uploadError } = await supabase.storage
            .from('bulletin-images')
            .upload(fileName, file)

          if (uploadError) throw new Error('Failed to upload image: ' + uploadError.message)
          uploadedUrls.push(fileName)
        }
        imageUrl = uploadedUrls.join(',')
      }

      // 2. Insert Post
      const { error: insertError } = await supabase
        .from('bulletin_posts')
        .insert({
          author_id: currentUser.id,
          content: content.trim(),
          image_url: imageUrl
        })

      if (insertError) throw new Error('Failed to publish post.')

      // Reset form
      setContent('')
      setImageFiles([])
      setImagePreviews([])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="border-b border-border pb-4">
        <h1 className="text-3xl font-playfair font-bold tracking-wider uppercase text-foreground drop-shadow-md">
          Bulletin Board
        </h1>
        <p className="font-buenard text-muted-foreground text-sm mt-1">
          Post announcements and visual updates for the battalion.
        </p>
      </div>

      {/* Next Formation Banner */}
      {nextFormation && (
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-xl border border-white/10 p-6 mb-8 relative overflow-hidden flex items-center justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
          <div>
            <div className="flex items-center gap-2 text-primary/80 font-bold tracking-widest mb-1 uppercase text-[10px] sm:text-xs">
              Upcoming Muster
            </div>
            <h2 className="text-xl sm:text-2xl font-playfair font-bold text-white tracking-wider">
              Formation {nextFormation.formation_number} of 15
            </h2>
            <p className="text-white/60 font-mono text-xs tracking-widest uppercase mt-1">
              Semester: {nextFormation.semester}
            </p>
          </div>
          <div className="text-right">
            <span className="text-lg sm:text-xl font-light tracking-wide text-white/90 block">
              {new Date(nextFormation.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>
      )}

      {/* Create Post Section */}
      <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 p-4 sm:p-6 mb-8 relative overflow-hidden">
        {/* Subtle top inner gradient light */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>

        <h2 className="text-sm font-playfair font-bold tracking-widest uppercase text-primary mb-4 flex items-center gap-2 border-b border-white/10 pb-2 relative z-10">
          New Dispatch
        </h2>

        {error && (
          <div className="bg-destructive/10 border-l-4 border-destructive text-white p-3 text-[10px] font-mono mb-4 relative z-10">
            {error}
          </div>
        )}

        <div className="space-y-4 relative z-10">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What are the orders of the day, Officer?"
            className="w-full bg-black/20 border border-white/10 p-4 text-white focus:outline-none focus:border-primary transition-colors font-buenard text-sm min-h-[120px] resize-y custom-scrollbar rounded-xl"
          />

          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4">
              {imagePreviews.map((preview, idx) => (
                <div key={idx} className="relative inline-block">
                  <img src={preview} alt={`Preview ${idx + 1}`} className="w-full h-32 object-cover border border-border rounded-sm" />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground p-1 rounded-full shadow-md hover:bg-destructive/90 transition-transform hover:scale-105 cursor-pointer z-10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mt-4 border-t border-white/10 pt-4">
            <label className="flex items-center gap-2 text-xs font-playfair tracking-widest uppercase text-white/70 hover:text-primary transition-colors cursor-pointer p-2 bg-black/20 border border-white/10 hover:border-primary rounded-lg">
              <ImageIcon className="w-4 h-4" />
              <span>Attach Image</span>
              <input 
                type="file" 
                accept="image/*" 
                multiple
                onChange={handleImageChange}
                className="hidden" 
              />
            </label>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={(!content.trim() && imageFiles.length === 0) || submitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-2 px-6 text-xs transition-colors disabled:opacity-50 rounded-lg flex items-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {submitting ? 'Transmitting...' : 'Post'}
            </button>
          </div>
        </div>
      </div>

      {/* Feed Section */}
      <BulletinFeed currentUser={currentUser} />
    </div>
  )
}
