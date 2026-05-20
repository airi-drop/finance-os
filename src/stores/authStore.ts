import { create } from 'zustand'
import { createClient } from '@/lib/supabase'
import { UserProfile } from '@/types'
import { User } from '@supabase/supabase-js'

interface AuthState {
  user: User | null
  profile: UserProfile | null
  isLoading: boolean
  initialize: () => Promise<void>
  signOut: () => Promise<void>
  setProfile: (profile: UserProfile) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,

  initialize: async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        set({ user, profile, isLoading: false })
      } else {
        set({ user: null, profile: null, isLoading: false })
      }
    } catch (error) {
      console.error('[AuthStore] initialization error:', error)
      set({ user: null, profile: null, isLoading: false })
    }
  },

  signOut: async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    set({ user: null, profile: null })
  },

  setProfile: (profile) => set({ profile }),
}))
