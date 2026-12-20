export interface LabExperiment {
  slug: string
  title: string
  category: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  minutes: number
  objective: string
  description: string
}

export const experiments: LabExperiment[] = [
  { slug: 'ohms-law', title: "Ohm's Law", category: 'Electronics', difficulty: 'Beginner', minutes: 8, objective: 'Relate voltage, current and resistance.', description: 'Change voltage and resistance, then observe current and power calculated with V = I × R.' },
  { slug: 'led-resistor', title: 'LED with a resistor', category: 'Electronics', difficulty: 'Beginner', minutes: 10, objective: 'Protect an LED by limiting current.', description: 'Adjust the supply and resistor and observe the estimated LED current.' },
  { slug: 'series-parallel', title: 'Series and parallel resistors', category: 'Electronics', difficulty: 'Beginner', minutes: 10, objective: 'Compare equivalent resistance.', description: 'Compare resistor networks using the standard series and parallel equations.' },
  { slug: 'voltage-divider', title: 'Voltage divider', category: 'Electronics', difficulty: 'Intermediate', minutes: 8, objective: 'Predict a divided output voltage.', description: 'Explore how the ratio of two resistors sets the output voltage.' },
  { slug: 'logic-gates', title: 'Logic gates', category: 'Digital Electronics', difficulty: 'Beginner', minutes: 10, objective: 'Connect binary inputs to logic outputs.', description: 'Toggle inputs, compare gate outputs and read the generated truth table.' },
  { slug: 'ldr-streetlight', title: 'Light sensor streetlight', category: 'Sensors & Automation', difficulty: 'Beginner', minutes: 8, objective: 'Use sensor input to control an output.', description: 'Adjust ambient light and see how a simple controller responds.' },
  { slug: 'robot-obstacle-course', title: 'Obstacle course robot', category: 'Robotics', difficulty: 'Intermediate', minutes: 12, objective: 'Explore movement, sensing and collision.', description: 'Drive a two-wheel robot through a small 2D course.' },
]

export const labCategories = [
  { path: '/virtual-lab/electronics', title: 'Electronics', description: 'Ohm’s law, LED circuits, resistors and voltage dividers.' },
  { path: '/virtual-lab/circuit-builder', title: 'Circuit builder', description: 'Build and simulate a supported single-loop LED circuit.' },
  { path: '/virtual-lab/digital-electronics', title: 'Digital electronics', description: 'Explore seven logic gates with live inputs and truth tables.' },
  { path: '/virtual-lab/sensors', title: 'Sensors', description: 'Adjust a simulated environment and observe sensor outputs.' },
  { path: '/virtual-lab/microcontrollers', title: 'Microcontrollers', description: 'Try a safe, predefined Arduino-style blink demonstration.' },
  { path: '/virtual-lab/robotics', title: 'Robotics', description: 'Drive a lightweight two-wheel robot through a 2D course.' },
  { path: '/virtual-lab/automation', title: 'Automation', description: 'Change conditions and follow Sense → Think → Act.' },
  { path: '/virtual-lab/challenges', title: 'Challenges', description: 'Apply the supported models to short learning challenges.' },
]
