import test from "node:test";import assert from "node:assert/strict";import {csvToJson,jwtInspect,diffLines,srtToVtt,calendarFile,wavBytes} from "../src/studio-engine.mjs";import {toolSearchScore} from "../src/tool-search.mjs";
test("CSV preserves quotes and newlines",()=>{assert.deepEqual(csvToJson('name,n\r\n"a,b",2'),[{name:"a,b",n:"2"}]);assert.throws(()=>csvToJson('x,x\n1,2'));});
test("JWT inspection never verifies",()=>assert.equal(jwtInspect("eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZW1vIn0.").signatureVerified,false));
test("diff identifies changes",()=>assert.equal(diffLines("a\nb","a\nc"),"  a\n- b\n+ c"));
test("SRT timestamps",()=>assert.match(srtToVtt("1\n00:00:01,000 --> 00:00:02,000\nHi"),/00:00:01\.000/));
test("calendar escapes injected newlines",()=>assert.match(calendarFile("One\nTwo","2026-12-25T01:00Z","2026-12-25T02:00Z","test"),/SUMMARY:One\\nTwo/));
test("WAV PCM export",()=>{const b=wavBytes({sampleRate:2,numberOfChannels:1,length:2,getChannelData:()=>new Float32Array([0,1])},0,1);assert.equal(b.byteLength,48);assert.equal(new DataView(b).getInt16(46,true),32767);});
test("search tolerates typo and rejects unrelated query",()=>{const t={name:"Passport photo",description:"Image studio",keywords:["id"],id:"passport"};assert.ok(toolSearchScore(t,"pasport")>0);assert.equal(toolSearchScore(t,"nonexistent-tool-xyz"),0);});
