import { test } from "node:test";
import assert from "node:assert";
import { checkUsername, checkMode, checkPoints, checkSort, checkOrder, parseLimit } from "../lib/validation";

test("username rules", () => {
  assert.equal(checkUsername("alice"), null);
  assert.ok(checkUsername(""));             // empty
  assert.ok(checkUsername("a"));            // too short
  assert.ok(checkUsername("x".repeat(21))); // too long
  assert.ok(checkUsername("has space"));    // bad charset
  assert.ok(checkUsername(42));             // not a string
});

test("mode must be 1, 2 or 3", () => {
  assert.equal(checkMode(1), null);
  assert.equal(checkMode(3), null);
  assert.ok(checkMode(0));
  assert.ok(checkMode(4));
  assert.ok(checkMode("2")); // string is not accepted
});

test("points must be possible for the dice count", () => {
  assert.equal(checkPoints(3, 3), null);  // minimum for 3 dice
  assert.equal(checkPoints(18, 3), null); // maximum for 3 dice
  assert.ok(checkPoints(19, 3));          // impossible -> anti-cheat
  assert.ok(checkPoints(2, 3));           // below minimum
  assert.ok(checkPoints(0, 1));
  assert.ok(checkPoints(3.5, 3));         // not an integer
});

test("sort, order and limit params", () => {
  assert.equal(checkSort("score"), null);
  assert.equal(checkSort("rolls"), null);
  assert.ok(checkSort("hack"));
  assert.equal(checkOrder("desc"), null);
  assert.equal(checkOrder("asc"), null);
  assert.ok(checkOrder("up"));
  assert.equal(parseLimit(undefined), 10); // default
  assert.equal(parseLimit("25"), 25);
  assert.equal(parseLimit("0"), null);
  assert.equal(parseLimit("abc"), null);
  assert.equal(parseLimit("101"), null);
});
