import assert from "node:assert/strict";
import { test } from "node:test";
import { assertNoReservationWait } from "#contexts/loans/domain/loan-policy.js";

const now = new Date("2026-01-10T12:00:00Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

test("allows the first reservation", () => {
  assert.doesNotThrow(() => assertNoReservationWait([], now));
});

test("waits 15 minutes after the first one, then allows it", () => {
  assert.throws(() => assertNoReservationWait([minutesAgo(1)], now), /again in 14 minutes$/);
  assert.doesNotThrow(() => assertNoReservationWait([minutesAgo(15)], now));
});

test("waits longer each time, counting from the latest one", () => {
  const old = minutesAgo(5000);
  assert.throws(() => assertNoReservationWait([old, minutesAgo(0)], now), /again in 1 hour$/);
  assert.throws(() => assertNoReservationWait([minutesAgo(0), old, old], now), /again in 6 hours$/);
});

test("never waits more than a day", () => {
  const closedAt = Array.from({ length: 9 }, () => minutesAgo(0));
  assert.throws(() => assertNoReservationWait(closedAt, now), /again in 24 hours$/);
});
