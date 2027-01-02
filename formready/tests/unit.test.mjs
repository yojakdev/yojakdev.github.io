import test from "node:test";
import assert from "node:assert/strict";
import {MIN_KB,MAX_KB,STEPS,kbToPosition,positionToKb,nextKb} from "../assets/kb-range.mjs";
import {parseRanges,displayPoint} from "../assets/pdf-tools-v1.mjs";

test("logarithmic bounds, monotonicity and precision",()=>{
  assert.equal(kbToPosition(MIN_KB),0);
  assert.equal(kbToPosition(MAX_KB),STEPS);
  assert.equal(positionToKb(0),MIN_KB);
  assert.equal(positionToKb(STEPS),MAX_KB);
  assert.ok(kbToPosition(10)>200 && kbToPosition(10)<300);
  let previous=0;
  for(let p=0;p<=STEPS;p++){const n=positionToKb(p);assert.ok(n>=previous);previous=n;}
  for(let n=MIN_KB;n<=MAX_KB;n++){
    const roundTrip=positionToKb(kbToPosition(n));
    assert.ok(Math.abs(roundTrip-n)<=24, n+" -> "+roundTrip);
  }
});
test("keyboard steps stay within limits",()=>{
  assert.equal(nextKb(1,-1),1);assert.equal(nextKb(5120,1),5120);
  assert.equal(nextKb(10,1),11);assert.equal(nextKb(1000,1,true),1100);
});
test("split ranges are ordered, bounded and non-overlapping",()=>{
  assert.deepEqual(parseRanges("1-3, 5, 7-8",8),[[0,1,2],[4],[6,7]]);
  for(const s of ["","0","3-2","1-9","1,1","1-3,3-4","a","1,"])
    assert.throws(()=>parseRanges(s,8));
});
test("display coordinates account for PDF rotation",()=>{
  assert.deepEqual(displayPoint(10,20,400,600,0),{x:10,y:20});
  assert.deepEqual(displayPoint(10,20,400,600,90),{x:380,y:10});
  assert.deepEqual(displayPoint(10,20,400,600,180),{x:390,y:580});
  assert.deepEqual(displayPoint(10,20,400,600,270),{x:20,y:590});
});
