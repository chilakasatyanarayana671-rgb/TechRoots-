import { getSupabaseClient } from './supabase'

export interface LabCategoryRecord {
  id: string
  slug: string
  title: string
  description: string | null
  display_order: number
}

export interface LabExperimentRecord {
  id: string
  slug: string
  title: string
  description: string | null
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  estimated_minutes: number | null
  learning_objectives: string[]
  category_id: string | null
  display_order: number
  theory?: string | null
  required_components?: string[]
  instructions?: unknown
  expected_observations?: string | null
  common_mistakes?: string | null
  safety_information?: string | null
  real_world_applications?: string[]
}

export async function getPublishedLabCategories(): Promise<LabCategoryRecord[]> {
  const supabase=await getSupabaseClient()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('lab_categories')
    .select('id,slug,title,description,display_order')
    .eq('publication_status', 'published')
    .order('display_order')
  if (error) throw new Error(`Could not load published lab categories: ${error.message}`)
  return data as LabCategoryRecord[]
}

export async function getPublishedLabExperiments(): Promise<LabExperimentRecord[]> {
  const supabase=await getSupabaseClient()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('lab_experiments')
    .select('id,slug,title,description,difficulty,estimated_minutes,learning_objectives,category_id,display_order')
    .eq('publication_status', 'published')
    .is('deleted_at', null)
    .order('display_order')
  if (error) throw new Error(`Could not load published lab experiments: ${error.message}`)
  return data as LabExperimentRecord[]
}

export async function getPublishedLabExperiment(slug: string): Promise<LabExperimentRecord | null> {
  const supabase=await getSupabaseClient()
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('lab_experiments')
    .select('id,slug,title,description,difficulty,estimated_minutes,learning_objectives,category_id,display_order,theory,required_components,instructions,expected_observations,common_mistakes,safety_information,real_world_applications')
    .eq('slug', slug)
    .eq('publication_status', 'published')
    .is('deleted_at', null)
    .maybeSingle()
  if (error) throw new Error(`Could not load this published lab experiment: ${error.message}`)
  return data as LabExperimentRecord | null
}
