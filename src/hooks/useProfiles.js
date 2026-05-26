import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useProfiles() {
  const [profiles, setProfiles] = useState([])

  useEffect(() => {
    supabase
      .from('responsaveis')
      .select('id, nome')
      .eq('ativo', true)
      .order('nome')
      .then(({ data }) => setProfiles(data ?? []))
  }, [])

  return profiles
}
