import { createContext } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
export const StudentId = createContext<string | null>(null)
export async function loadProgress(
  client: SupabaseClient,
  student: string | null,
): Promise<Record<string, LocalTopicProgress>> {
  if (!student) return readStudentProgress()
  const result = await client
    .from('portal_learning_progress')
    .select('topic_id,completed,last_accessed_at,completed_at,quiz_score,quiz_total')
    .eq('user_id', student)
  if (result.error) throw new Error(result.error.message)
  return Object.fromEntries((result.data ?? []).map((row) => [row.topic_id, row]))
}
export type LocalTopicProgress = {
  quiz_score?: number | null
  quiz_total?: number | null
  completed: boolean
  last_accessed_at: string
  completed_at: string | null
}

const progressStorageKey = 'techroots.student-progress.v1'

export function readStudentProgress(): Record<string, LocalTopicProgress> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(progressStorageKey) ?? '{}')
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {}
    return stored as Record<string, LocalTopicProgress>
  } catch {
    return {}
  }
}

export function touchStudentTopic(topicId: string, completed = false): LocalTopicProgress {
  const progress = readStudentProgress()
  const previous = progress[topicId]
  const now = new Date().toISOString()
  const next: LocalTopicProgress = {
    completed: Boolean(previous?.completed || completed),
    last_accessed_at: now,
    completed_at: previous?.completed_at ?? (completed ? now : null),
  }
  progress[topicId] = next
  try {
    localStorage.setItem(progressStorageKey, JSON.stringify(progress))
  } catch {
    // Progress remains available for the current page even if storage is blocked.
  }
  return next
}
