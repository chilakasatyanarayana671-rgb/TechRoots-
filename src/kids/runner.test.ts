import { it, expect } from 'vitest'
import { lessons } from './experiments'
import { body, runLoop, sketch } from './runner'
const idle = { a: false, b: false, reading: 0 }
it('runs all fifteen sketches in both languages', () => {
  expect(lessons).toHaveLength(15)
  for (const e of lessons) {
    expect(sketch(e, body(e))).toContain('void loop()')
    for (const te of [false, true])
      for (const state of [idle, { a: true, b: true, reading: 1023 }]) {
        const frames = runLoop(e, body(e), state, te)
        expect(frames.length).toBeGreaterThan(0)
        for (const frame of frames) expect(frame.ms).toBeGreaterThan(0)
      }
  }
})
it('changes the timing and checks the light order', () => {
  expect(runLoop(lessons[0], body(lessons[0]).replace('500', '750'), idle)[0].ms).toBe(750)
  expect(
    runLoop(lessons[1], body(lessons[1]), idle).map((f) => Object.keys(f.outputs).find((p) => f.outputs[+p])),
  ).toEqual(['9', '11', '10'])
})
it('responds to buttons, knob and sensors', () => {
  const led = (i: number, a: boolean, b: boolean, reading = 0) =>
    runLoop(lessons[i], body(lessons[i]), { a, b, reading })[0].outputs[9]
  expect(led(7, true, false)).toBe(255)
  expect(led(8, true, false)).toBe(0)
  expect(led(9, true, false)).toBe(0)
  expect(led(10, true, false)).toBe(255)
  expect(led(11, false, false, 1023)).toBe(255)
  expect(led(12, false, false, 401)).toBe(0)
  expect(led(13, false, false, 299)).toBe(255)
})
it('rejects unsupported code and wrong pins', () => {
  for (const s of ['delay(0);', 'while(true){}', 'digitalWrite(3,HIGH);\ndelay(500);', 'analogWrite(9,256);'])
    expect(() => runLoop(lessons[0], s, idle)).toThrow()
})
