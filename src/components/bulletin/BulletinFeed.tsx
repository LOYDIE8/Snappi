'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PostCard } from './PostCard'
import { AlertCircle } from 'lucide-react'

export function BulletinFeed({ currentUser }: { currentUser: any }) {
  const [posts, setPosts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  const fetchPosts = async () => {
    try {
      // Fetch posts first
      const { data: postsData, error: postsError } = await supabase
        .from('bulletin_posts')
        .select(`
          id,
          content,
          image_url,
          created_at,
          author_id
        `)
        .order('created_at', { ascending: false })

      if (postsError) throw postsError

      if (!postsData || postsData.length === 0) {
        setPosts([])
        return
      }

      // Extract unique author IDs
      const authorIds = Array.from(new Set(postsData.map(post => post.author_id)))

      // Fetch user profiles for these authors
      const { data: profilesData, error: profilesError } = await supabase
        .from('user_profiles')
        .select('*')
        .in('id', authorIds)

      if (profilesError) throw profilesError

      // Create a map for quick lookup
      const profilesMap = profilesData?.reduce((acc: any, profile: any) => {
        acc[profile.id] = profile
        return acc
      }, {}) || {}

      // Combine posts with their author profiles
      const enrichedPosts = postsData.map(post => ({
        ...post,
        user_profiles: profilesMap[post.author_id] || {
          first_name: 'Unknown',
          last_name: 'User',
          rank: '',
          avatar_url: null,
          role: 'unknown'
        }
      }))

      setPosts(enrichedPosts)
    } catch (err: any) {
      console.error('Error fetching posts:', err)
      setError(err.message || 'Could not load bulletin feed.')
    } finally {
      setLoading(false)
    }
  }

  const fetchSinglePost = async (postId: string) => {
    try {
      const { data: postData, error: postError } = await supabase
        .from('bulletin_posts')
        .select(`
          id,
          content,
          image_url,
          created_at,
          author_id
        `)
        .eq('id', postId)
        .single()

      if (postError || !postData) return

      const { data: profileData, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', postData.author_id)
        .single()

      if (profileError) return

      const enrichedPost = {
        ...postData,
        user_profiles: profileData
      }

      setPosts(prev => [enrichedPost, ...prev])
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    fetchPosts()
    
    const channel = supabase
      .channel('public:bulletin_posts')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'bulletin_posts'
      }, (payload) => {
        fetchSinglePost(payload.new.id)
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'bulletin_posts'
      }, (payload) => {
        setPosts(prev => prev.filter(p => p.id !== payload.old.id))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="font-playfair tracking-widest text-xs uppercase text-muted-foreground">Syncing feed...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-6 font-mono text-sm">
        <AlertCircle className="w-6 h-6 text-destructive mb-2" />
        <p className="font-bold text-destructive mb-2">FEED ERROR</p>
        <p>{error}</p>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="text-center py-12 bg-card border border-border shadow-md">
        <p className="font-playfair text-muted-foreground tracking-widest uppercase">No announcements yet.</p>
        <p className="text-xs font-buenard text-muted-foreground mt-2">The bulletin board is clear.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {posts.map(post => (
        <PostCard key={post.id} post={post} currentUser={currentUser} />
      ))}
    </div>
  )
}
