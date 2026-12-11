import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLocalHost, shouldApplyUpdate } from '../js/platform/sw-register.js';

test('isLocalHost', () => {
  for (const h of ['localhost', '127.0.0.1', '::1', '[::1]']) assert.equal(isLocalHost(h), true, h);
  for (const h of ['matcrostrat.github.io', '192.168.1.5', 'example.com', '']) assert.equal(isLocalHost(h), false, h);
});

test('shouldApplyUpdate only when waiting, controlled and allowed', () => {
  for (const hasWaiting of [true, false])
    for (const hadController of [true, false])
      for (const canApply of [true, false])
        assert.equal(
          shouldApplyUpdate({ hasWaiting, hadController, canApply }),
          hasWaiting && hadController && canApply
        );
});
