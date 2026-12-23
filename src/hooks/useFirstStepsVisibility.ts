import { useState } from 'react'

import { supabase } from '../lib/supabase'
import { useAuth } from './useAuth'

interface FirstStepsVisibility {
  isVisible: boolean
  error: string | null
  /** Shows or hides the card for good; resolves to true when it was saved. */
  setVisible: (isVisible: boolean) => Promise<boolean>
}

/** Whether the account still sees the first steps; stored as `settings.onboarding_completed`. */
export function useFirstStepsVisibility(): FirstStepsVisibility {
  const { user, onboardingCompleted, setOnboardingCompleted } = useAuth()
  const [error, setError] = useState<string | null>(null)

  const setVisible = async (isVisible: boolean): Promise<boolean> => {
    if (!user) return false
    setError(null)
    setOnboardingCompleted(!isVisible)
    const { error: dbError } = await supabase
      .from('settings').update({ onboarding_completed: !isVisible }).eq('id', user.id)
    if (!dbError) return true
    setOnboardingCompleted(isVisible)
    setError('Nije sačuvano. Pokušaj ponovo.')
    return false
  }

  return { isVisible: onboardingCompleted === false, error, setVisible }
}
