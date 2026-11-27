import test from "node:test"
import assert from "node:assert/strict"
import { createResumeRefresh } from "../lib/resume-refresh"
const wait = () => new Promise(resolve => setTimeout(resolve, 140))

test("resume: focus and visibility in separate tasks produce one refresh; later resume remains possible", async () => {
  let calls = 0
  const resume = createResumeRefresh(() => { calls++ }, () => false)
  resume.signal(); await new Promise(resolve => setTimeout(resolve, 30)); resume.signal()
  await wait(); assert.equal(calls, 1)
  resume.signal(); await wait(); assert.equal(calls, 2)
  resume.dispose()
})
test("resume: pending reads are not aborted or restarted", async () => {
  let calls = 0, pending = true
  const resume = createResumeRefresh(() => { calls++ }, () => pending)
  resume.signal(); await wait(); assert.equal(calls, 0)
  pending = false; resume.signal(); pending = true
  await wait(); assert.equal(calls, 0)
  resume.dispose()
})
test("explicit invalidation cancels scheduled resume; unmount cancels all future signals", async () => {
  let calls = 0
  const resume = createResumeRefresh(() => { calls++ }, () => false)
  resume.signal(); resume.cancel(); await wait(); assert.equal(calls, 0)
  resume.signal(); resume.dispose(); resume.signal(); await wait(); assert.equal(calls, 0)
})
