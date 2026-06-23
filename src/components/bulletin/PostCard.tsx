'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { MessageSquare, User as UserIcon, Trash2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { CommentSection } from './CommentSection'

type Post = {
  id: string
  content: string
  image_url: string | null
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

export function PostCard({ post, currentUser }: { post: Post, currentUser: any }) {
  const [showComments, setShowComments] = useState(false)
  const [commentCount, setCommentCount] = useState(0)
  const supabase = createClient()

  useEffect(() => {
    async function fetchCommentCount() {
      const { count } = await supabase
        .from('bulletin_comments')
        .select('id', { count: 'exact', head: true })
        .eq('post_id', post.id)
      
      setCommentCount(count || 0)
    }

    fetchCommentCount()

    const channel = supabase
      .channel(`post-comments-count-${post.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'bulletin_comments',
        filter: `post_id=eq.${post.id}`
      }, () => {
        setCommentCount(prev => prev + 1)
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'bulletin_comments',
        filter: `post_id=eq.${post.id}`
      }, () => {
        setCommentCount(prev => Math.max(0, prev - 1))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [post.id])

  const getAvatarUrl = (path: string | null) => {
    if (!path) return null
    return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
  }

  const getPostImageUrl = (path: string | null) => {
    if (!path) return null
    return supabase.storage.from('bulletin-images').getPublicUrl(path).data.publicUrl
  }

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) return
    
    // Delete image from storage if exists
    if (post.image_url) {
      const urls = post.image_url.split(',')
      await supabase.storage.from('bulletin-images').remove(urls)
    }

    // Delete post from DB (cascade will handle comments)
    await supabase.from('bulletin_posts').delete().eq('id', post.id)
  }

  return (
    <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 mb-6 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Subtle top inner gradient light */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
      
      <div className="p-4 sm:p-6 relative z-10">
        {/* Post Header */}
        <div className="flex items-center gap-4 mb-4">
          <div className="shrink-0 w-12 h-12 bg-primary/10 rounded-full border-2 border-primary/20 flex items-center justify-center overflow-hidden">
            {post.user_profiles.avatar_url ? (
              <img src={getAvatarUrl(post.user_profiles.avatar_url)!} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-6 h-6 text-primary" />
            )}
          </div>
          <div>
            <h3 className="font-playfair font-bold text-white text-lg uppercase tracking-wider">
              {post.user_profiles.rank} {post.user_profiles.first_name} {post.user_profiles.last_name}
            </h3>
            <p className="text-xs font-mono text-white/50">
              {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
            </p>
          </div>
          {currentUser?.role === 'officer' && (
            <button 
              onClick={handleDeletePost}
              className="ml-auto text-white/50 hover:text-destructive transition-colors"
              title="Delete Post"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Post Content */}
        <div className="mb-4">
          <p className="text-sm font-buenard text-white/90 whitespace-pre-wrap leading-relaxed">
            {post.content}
          </p>
        </div>

        {/* Post Images */}
        {post.image_url ? (() => {
          const imageUrls = post.image_url.split(',')
          return (
            <div className="mb-4 -mx-4 sm:-mx-6 bg-black/5 border-y border-border/50 p-4">
              <div className={`grid gap-2 ${imageUrls.length > 1 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1'}`}>
                {imageUrls.map((url, idx) => (
                  <div key={idx} className={`w-full bg-black/20 rounded-sm border border-border/50 shadow-sm flex items-center justify-center ${imageUrls.length === 1 ? '' : 'h-48 sm:h-64'}`}>
                    <img 
                      src={getPostImageUrl(url)!} 
                      alt={`Post attachment ${idx + 1}`} 
                      className={`max-w-full max-h-full object-contain ${imageUrls.length === 1 ? 'max-h-[600px]' : ''}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )
        })() : null}

        {/* Post Actions */}
        <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-4">
          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 text-sm font-playfair font-bold tracking-widest uppercase text-white/70 hover:text-primary transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            Comments {commentCount > 0 && <span className="bg-primary/20 text-primary px-2 py-0.5 rounded-full text-xs">{commentCount}</span>}
          </button>
        </div>

        {/* Expandable Comment Section */}
        {showComments && (
          <CommentSection postId={post.id} currentUser={currentUser} />
        )}
      </div>
    </div>
  )
}
