import type { Project, School } from '../types/content'

export const proposedProjects: Project[] = [
  { id: 'door', name: 'Automatic Door System', category: 'Automation', description: 'Explore how sensors trigger controlled movement in an everyday system.', status: 'draft', difficulty: 'Beginner' },
  { id: 'obstacle', name: 'Obstacle-Avoiding Robot', category: 'Robotics', description: 'Learn how distance sensors help a robot detect and avoid obstacles.', status: 'draft', difficulty: 'Intermediate' },
  { id: 'line', name: 'Line-Following Robot', category: 'Robotics', description: 'Understand sensor feedback and motor control through a guided path.', status: 'draft', difficulty: 'Intermediate' },
  { id: 'streetlight', name: 'Automatic Streetlight', category: 'IoT', description: 'Use light sensing and timers to reduce unnecessary energy use.', status: 'draft', difficulty: 'Beginner' },
  { id: 'irrigation', name: 'Smart Irrigation System', category: 'Agriculture', description: 'Monitor soil conditions and explore efficient water management.', status: 'draft', difficulty: 'Intermediate' },
  { id: 'traffic', name: 'Smart Traffic Signal', category: 'Automation', description: 'Model a sensor-informed approach to traffic flow control.', status: 'draft', difficulty: 'Intermediate' },
  { id: 'arm', name: 'Robotic Arm', category: 'Robotics', description: 'Study degrees of freedom, servos and coordinated movement.', status: 'draft', difficulty: 'Advanced' },
  { id: 'dog', name: 'Quadruped Robotic Dog', category: 'Robotics', description: 'Explore balance, gait planning and multi-motor coordination.', status: 'draft', difficulty: 'Advanced' },
  { id: 'temperature', name: 'Temperature Monitoring', category: 'Sensors', description: 'Measure environmental conditions and present sensor readings.', status: 'draft', difficulty: 'Beginner' },
  { id: 'iot', name: 'IoT Monitoring System', category: 'IoT', description: 'Learn how sensors, networks and dashboards work together.', status: 'draft', difficulty: 'Advanced' },
  { id: 'water', name: 'Water-Level Controller', category: 'Automation', description: 'Understand sensing and automated control for water systems.', status: 'draft', difficulty: 'Beginner' },
  { id: 'dustbin', name: 'Smart Dustbin', category: 'Automation', description: 'Demonstrate proximity sensing and responsible motor control.', status: 'draft', difficulty: 'Beginner' },
]

export const curriculum = [
  ['Introduction and student interaction', 15],
  ['Electronics in everyday life', 25],
  ['Fundamentals of embedded systems', 30],
  ['Sensors, controllers and actuators', 30],
  ['Break', 10],
  ['Introduction to robotics', 30],
  ['Live project demonstrations', 40],
  ['Student hands-on activities', 30],
  ['Future technology and career guidance', 15],
  ['Quiz, feedback and closing', 15],
] as const

export const targetSchools: School[] = [
  { id: 't1', name: 'Target School 1', district: 'To be confirmed', mandal: 'To be confirmed', village: 'Andhra Pradesh', status: 'Permission Pending' },
  { id: 't2', name: 'Target School 2', district: 'To be confirmed', mandal: 'To be confirmed', village: 'Andhra Pradesh', status: 'Planned' },
  { id: 't3', name: 'Target School 3', district: 'To be confirmed', mandal: 'To be confirmed', village: 'Andhra Pradesh', status: 'Planned' },
  { id: 't4', name: 'Target School 4', district: 'To be confirmed', mandal: 'To be confirmed', village: 'Andhra Pradesh', status: 'Planned' },
  { id: 't5', name: 'Target School 5', district: 'To be confirmed', mandal: 'To be confirmed', village: 'Andhra Pradesh', status: 'Planned' },
]
