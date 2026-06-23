'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Send, User as UserIcon, Trash2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

type Comment = {
  id: string
  content: string
  created_at: string
  author_id: string
  user_profiles: {
    first_name: string
    last_name: string
    rank: string
    avatar_url: string
    role: string
  }
}

export function CommentSection({ postId, currentUser }: { postId: string, currentUser: any }) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const supabase = createClient()

  const fetchComments = async () => {
    const { data: commentsData, error: commentsError } = await supabase
      .from('bulletin_comments')
      .select(`
        id,
        content,
        created_at,
        author_id
      `)
      .eq('post_id', postId)
      .order('created_at', { ascending: true })

    if (commentsError || !commentsData || commentsData.length === 0) {
      setLoading(false)
      return
    }

    const authorIds = Array.from(new Set(commentsData.map(c => c.author_id)))

    const { data: profilesData } = await supabase
      .from('user_profiles')
      .select('*')
      .in('id', authorIds)

    const profilesMap = profilesData?.reduce((acc: any, profile: any) => {
      acc[profile.id] = profile
      return acc
    }, {}) || {}

    const enrichedComments = commentsData.map(comment => ({
      ...comment,
      user_profiles: profilesMap[comment.author_id] || {
        first_name: 'Unknown',
        last_name: 'User',
        rank: '',
        avatar_url: null,
        role: 'unknown'
      }
    }))

    setComments(enrichedComments as any)
    setLoading(false)
  }

  const fetchSingleComment = async (commentId: string) => {
    const { data: commentData, error: commentError } = await supabase
      .from('bulletin_comments')
      .select(`
        id,
        content,
        created_at,
        author_id
      `)
      .eq('id', commentId)
      .single()

    if (commentError || !commentData) return

    const { data: profileData } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', commentData.author_id)
      .single()

    const enrichedComment = {
      ...commentData,
      user_profiles: profileData || {
        first_name: 'Unknown',
        last_name: 'User',
        rank: '',
        avatar_url: null,
        role: 'unknown'
      }
    }

    setComments(prev => [...prev.filter(c => c.id !== commentId), enrichedComment as any])
  }

  useEffect(() => {
    fetchComments()
    
    // Set up real-time subscription for new comments
    const channel = supabase
      .channel(`comments-${postId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'bulletin_comments',
        filter: `post_id=eq.${postId}`
      }, (payload) => {
        // Fetch the specific new comment with its author profile
        fetchSingleComment(payload.new.id)
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'bulletin_comments',
        filter: `post_id=eq.${postId}`
      }, (payload) => {
        setComments(prev => prev.filter(c => c.id !== payload.old.id))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [postId])

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !currentUser || submitting) return

    setSubmitting(true)
    const { error } = await supabase
      .from('bulletin_comments')
      .insert({
        post_id: postId,
        author_id: currentUser.id,
        author_type: currentUser.role,
        content: newComment.trim()
      })

    if (!error) {
      setNewComment('')
    }
    setSubmitting(false)
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return
    await supabase.from('bulletin_comments').delete().eq('id', commentId)
  }

  const getAvatarUrl = (path: string | null) => {
    if (!path) return null
    return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
  }

  if (loading) return <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Loading comments...</div>

  return (
    <div className="mt-4 pt-4 border-t border-border/50">
      <div className="space-y-4 mb-4 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
        {comments.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center italic py-2">No comments yet. Be the first!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3 text-sm">
              <div className="shrink-0 w-8 h-8 bg-primary/10 rounded-full border border-primary/20 flex items-center justify-center overflow-hidden">
                {comment.user_profiles.avatar_url ? (
                  <img src={getAvatarUrl(comment.user_profiles.avatar_url)!} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <UserIcon className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="flex-1 bg-black/20 rounded-2xl rounded-tl-none p-3 border border-border/30">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-playfair font-bold text-primary text-xs">
                    {comment.user_profiles.rank} {comment.user_profiles.first_name} {comment.user_profiles.last_name}
                  </span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-2">
                    {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                    {currentUser?.role === 'officer' && (
                      <button 
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        title="Delete Comment"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                </div>
                <p className="text-sm font-buenard text-foreground whitespace-pre-wrap">{comment.content}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              handleSubmit(e as unknown as React.MouseEvent)
            }
          }}
          placeholder="Write a comment..."
          className="flex-1 bg-input/50 border border-border rounded-full px-4 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
          maxLength={500}
        />
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!newComment.trim() || submitting}
          className="shrink-0 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 transition-all cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
