import test from 'node:test'
import assert from 'node:assert/strict'
import { validateReleaseEnv } from '../release-env.js'

const valid = {
  VITE_API_URL: 'https://tecfast-api-5n76.onrender.com',
  VITE_GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com',
}

test('accepts public production configuration', () => {
  assert.doesNotThrow(() => validateReleaseEnv(valid))
})

test('rejects missing, insecure, or credential-bearing API origins', () => {
  for (const value of [undefined, 'http://api.example.com', 'https://api.example.com/path',
    'https://api.example.com?key=secret', 'https://user:password@api.example.com']) {
    assert.throws(() => validateReleaseEnv({ ...valid, VITE_API_URL: value }), /VITE_API_URL/)
  }
})

test('requires the Google client ID', () => {
  assert.throws(() => validateReleaseEnv({ ...valid, VITE_GOOGLE_CLIENT_ID: '' }), /VITE_GOOGLE_CLIENT_ID/)
})
