/*\
title: $:/prod/zip.js
type: application/javascript
module-type: library

Minimal ZIP writer (stored, no compression) so a whole vault of .md files downloads as one file.
Pure functions, no dependencies; unit tested in node.
\*/
(function(){
"use strict";

var TABLE=(function(){ var t=[],c,n,k; for(n=0;n<256;n++){ c=n; for(k=0;k<8;k++) c=c&1?(0xEDB88320^(c>>>1)):(c>>>1); t[n]=c>>>0; } return t; })();
function crc32(b){ var c=0xFFFFFFFF; for(var i=0;i<b.length;i++) c=TABLE[(c^b[i])&0xFF]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
function utf8(s){
	if(typeof TextEncoder!=="undefined") return new TextEncoder().encode(s);
	return new Uint8Array(Buffer.from(s,"utf8"));
}
function u16(a,v){ a.push(v&255,(v>>>8)&255); }
function u32(a,v){ a.push(v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255); }

/* files: [{path:"a/b.md", text:"..."}]  ->  Uint8Array */
function zip(files){
	var out=[], central=[], offset=0, dosTime=0, dosDate=((2026-1980)<<9)|(1<<5)|1;
	files.forEach(function(f){
		var name=utf8(f.path), data=utf8(f.text), crc=crc32(data), head=[];
		u32(head,0x04034b50); u16(head,20); u16(head,0x0800); u16(head,0); u16(head,dosTime); u16(head,dosDate);
		u32(head,crc); u32(head,data.length); u32(head,data.length); u16(head,name.length); u16(head,0);
		var c=[];
		u32(c,0x02014b50); u16(c,20); u16(c,20); u16(c,0x0800); u16(c,0); u16(c,dosTime); u16(c,dosDate);
		u32(c,crc); u32(c,data.length); u32(c,data.length); u16(c,name.length); u16(c,0); u16(c,0); u16(c,0); u16(c,0); u32(c,0); u32(c,offset);
		central.push(c.concat(Array.prototype.slice.call(name)));
		out.push(head,Array.prototype.slice.call(name),data);
		offset+=head.length+name.length+data.length;
	});
	var cd=[], i; central.forEach(function(c){ cd.push(c); });
	var cdLen=0; cd.forEach(function(c){ cdLen+=c.length; });
	var end=[]; u32(end,0x06054b50); u16(end,0); u16(end,0); u16(end,files.length); u16(end,files.length); u32(end,cdLen); u32(end,offset); u16(end,0);
	var total=offset+cdLen+end.length, buf=new Uint8Array(total), p=0;
	out.forEach(function(x){ buf.set(x,p); p+=x.length; });
	cd.forEach(function(x){ buf.set(x,p); p+=x.length; });
	buf.set(end,p);
	return buf;
}
var api={zip:zip,crc32:crc32};
if(typeof exports!=="undefined") for(var k in api) exports[k]=api[k];
})();
