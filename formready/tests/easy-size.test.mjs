import test from "node:test";
import assert from "node:assert/strict";
import {dimensions,validSize,fitSize} from "../assets/easy-size-v1.mjs";
test("screenshot dimensions exceed the limit and are fitted proportionally",()=>{
  assert.deepEqual(dimensions(18.288,32.512,"cm",300),[2160,3840]);
  assert.equal(validSize(2160,3840),false);
  const [w,h]=fitSize(2160,3840);
  assert.ok(validSize(w,h)); assert.ok(Math.abs(w/h-2160/3840)<.001);
});
test("safe sizes, extremes and invalid inputs",()=>{
  assert.deepEqual(fitSize(1080,1920),[1080,1920]);
  assert.deepEqual(fitSize(20000,10000),[4000,2000]);
  for(const [w,h] of [[0,1],[-1,10],[NaN,2],[Infinity,1]]) assert.equal(fitSize(w,h),null);
  assert.equal(validSize(8193,1),false); assert.equal(validSize(8000,1000),true);
});
