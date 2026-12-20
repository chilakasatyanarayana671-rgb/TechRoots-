export type PublicationStatus = 'draft' | 'published' | 'archived'

export interface School {
  id: string
  name: string
  district: string
  mandal: string
  village: string
  status: 'Planned' | 'Permission Pending' | 'Confirmed' | 'Scheduled' | 'In Progress' | 'Completed' | 'Postponed' | 'Cancelled'
  workshopDate?: string
  expectedStudents?: number
  actualStudents?: number
}

export interface Project {
  id: string
  name: string
  category: string
  description: string
  status: PublicationStatus
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
}
