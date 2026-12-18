const md=require("../source/tiddlers/markdown.js"); const assert=require("assert");
let n=0; const t=(name,f)=>{try{f();n++;console.log("ok  ",name)}catch(e){console.log("FAIL",name,"\n",e.message);process.exitCode=1}};
const W=`! Title
Some ''bold'' and //italic// and ~~gone~~ with [[Project X]] and [[a link|https://x.com]] and [[alias|Other Note]] and \`''code''\`.
* one
** nested
*# ordered under bullet
* two
# first
# second
> quote
---
|!H1|!H2|
|a|b|
\`\`\`js
let a = ''x'';
\`\`\``;
const m=md.wikiToMd(W); console.log(m);
t("heading",()=>assert(/^# Title/.test(m)));
t("bold/italic",()=>assert(m.includes("**bold**")&&m.includes("*italic*")));
t("code protected",()=>assert(m.includes("`''code''`")&&m.includes("let a = ''x'';")));
t("links",()=>assert(m.includes("[a link](https://x.com)")&&m.includes("[[Other Note|alias]]")&&m.includes("[[Project X]]")));
t("lists",()=>assert(m.includes("- one\n  - nested")&&m.includes("1. first")));
t("table",()=>assert(m.includes("| H1 | H2 |\n| --- | --- |\n| a | b |")));
const back=md.mdToWiki(m); console.log(back);
t("roundtrip bold",()=>assert(back.includes("''bold''")&&back.includes("//italic//")));
t("roundtrip links",()=>assert(back.includes("[[a link|https://x.com]]")&&back.includes("[[alias|Other Note]]")&&back.includes("[[Project X]]")));
t("roundtrip lists",()=>assert(/^\* one\n\*\* nested\n\*# ordered/m.test(back)||/^\* one\n\*\* nested/m.test(back)));
t("roundtrip table",()=>assert(back.includes("|!H1|!H2|h\n|a|b|")));
t("roundtrip fence",()=>assert(back.includes("```js\nlet a = ''x'';\n```")));
t("snake_case untouched",()=>assert.strictEqual(md.mdToWiki("use my_var_name here"),"use my_var_name here"));
t("url // untouched",()=>assert.strictEqual(md.wikiToMd("see http://a.com/x//y ok"),"see http://a.com/x//y ok"));
const doc=md.renderDoc({title:"Fix: bug",kind:"task",tags:["a b","c"],fields:{project:"Web",due:"2026-12-01",priority:"1",status:"todo"},body:"Do ''it''\n* x"});
console.log(doc);
const p=md.parseDoc(doc);
t("doc title",()=>assert.strictEqual(p.title,"Fix: bug"));
t("doc kind/fields",()=>assert(p.kind==="task"&&p.fields.project==="Web"&&p.fields.due==="2026-12-01"&&p.fields.priority==="1"));
t("doc tags",()=>assert.deepStrictEqual(p.tags,["a b","c"]));
t("doc body",()=>assert.strictEqual(p.body,"Do ''it''\n\n* x"));
const ext=md.parseDoc("# Plan\n\n- [ ] Write spec 📅 2026-12-02\n- [x] Done thing\ntext\n","plan.md",{checklist:true});
t("checklist",()=>assert(ext.tasks.length===2&&ext.tasks[0].due==="2026-12-02"&&ext.tasks[1].done&&ext.body==="text"));
const plain=md.parseDoc("Hello **world**\n","my-file.md");
t("filename title",()=>assert(plain.title==="my-file"&&plain.kind==="note"));
const b=md.splitBundle(md.bundle([doc,md.renderDoc({title:"N",kind:"note",tags:[],fields:{},body:"hi"})]));
t("bundle",()=>assert.strictEqual(b.length,2));
const fm=md.parseFrontMatter("---\ntitle: X\ntags:\n  - a\n  - b\nstatus: 'In Progress'\n---\nbody");
t("yaml list",()=>assert.deepStrictEqual(fm.meta.tags,["a","b"]));
t("status alias",()=>assert.strictEqual(md.parseDoc("---\nstatus: In Progress\ndue: 2026-01-01\n---\nx","a.md").fields.status,"doing"));
const blk=md.mdToWiki("Intro line\n- a\n- b\nafter list\n1. x\n```bash\ncmd\n```\ntext after\n# Head\npara\n| h |\n| --- |\n| c |\nend");
t("list interrupts paragraph",()=>assert(/Intro line\n\n\* a\n\* b\n\nafter list/.test(blk)));
t("fence interrupts paragraph",()=>assert(/# x\n\n```bash\ncmd\n```\n\ntext after/.test(blk)));
t("heading and table spacing",()=>assert(/! Head\npara\n\n\|!h\|h\n\|c\|\n\nend/.test(blk)));
t("indented continuation trimmed",()=>assert.strictEqual(md.mdToWiki("1. one\n\n   continued text"),"# one\n\ncontinued text"));

/* ---- tendfile compatibility ---- */
const tp=md.parseTaskText("(A) Send logo files @dana due:2026-11-23 #launch +site start:2026-11-20");
t("tendfile inline task",()=>assert.deepStrictEqual([tp.title,tp.due,tp.start,tp.priority,tp.tags,tp.people,tp.project],["Send logo files","2026-11-23","2026-11-20","1",["launch"],["dana"],"site"]));
const ot=md.parseTaskText("Pay rent ⏫ 📅 2026-12-01 [start:: 2026-11-25]");
t("obsidian/dataview task",()=>assert.deepStrictEqual([ot.title,ot.due,ot.start,ot.priority],["Pay rent","2026-12-01","2026-11-25","1"]));
t("dataview due",()=>assert.strictEqual(md.parseTaskText("x [due:: 2026-01-02]").due,"2026-01-02"));
const tf=md.parseDoc("---\ntitle: K\ntype: meeting\nproject: [site, kitchen]\npriority: B\nattendees: [dana, sam]\n---\nx","k.md");
t("project list takes first",()=>assert.strictEqual(tf.fields.project,"site"));
t("letter priority",()=>assert.strictEqual(tf.fields.priority,"2"));
t("attendees to people",()=>assert.strictEqual(tf.fields.people,"dana, sam"));
t("meeting type is a note",()=>assert.strictEqual(md.parseDoc("---\ntype: meeting\ndate: 2026-11-17\n---\nx","m.md").kind,"note"));
t("empty project ignored",()=>assert.strictEqual(md.parseDoc("---\ntitle: A\nproject:\ntags: []\n---\nx","a.md").fields.project,undefined));
const pj=md.parseDoc("---\ntype: project\nactive: false\n---\nx","projects/tax/index.md");
t("index.md title is folder",()=>assert.strictEqual(pj.title,"tax"));
t("active:false archives",()=>assert.strictEqual(pj.fields.status,"archived"));
t("links resolve to titles",()=>assert.strictEqual(md.resolveLinks("[[a-b]] [[x|a-b]] [[people/a-b]] [[Other]] `[[a-b]]`",x=>x.replace(/^.*\//,"")==="a-b"?"A B":null),"[[A B]] [[x|A B]] [[A B]] [[Other]] `[[a-b]]`"));
const out=md.renderDoc({title:"T",kind:"task",tags:[],fields:{priority:"1",people:"dana, sam",status:"todo"},body:"b"});
t("export priority is a letter",()=>assert(/priority: A\n/.test(out)&&/people: \[dana, sam\]/.test(out)));
t("export project has active",()=>assert(/active: true/.test(md.renderDoc({title:"P",kind:"project",tags:[],fields:{status:"active"},body:""}))));
const zip=require("../source/tiddlers/zip.js"), zb=zip.zip([{path:"a/é.md",text:"hi 📅"}]);
t("zip signature",()=>assert(zb[0]===0x50&&zb[1]===0x4b&&zb.length>40));

/* ---- lossless front matter ---- */
const src2="---\ntitle: K\ntype: meeting\ndate: 2026-11-17\naliases: [Kick, \"K call\"]\nsortOrder: 3\nproject: [site, kitchen]\ndue: next friday\ncustom:\n  nested: yes\n  list:\n    - a\n    - b\n---\nBody";
const px=md.parseDoc(src2,"k.md"), rx=md.renderDoc({extra:px.extra,title:px.title,kind:px.kind,tags:px.tags,fields:px.fields,body:px.body});
t("unknown keys kept",()=>assert(/aliases: \[Kick, "K call"\]/.test(rx)&&/sortOrder: 3/.test(rx)&&/date: 2026-11-17/.test(rx)));
t("nested yaml kept",()=>assert(/custom:\n  nested: yes\n  list:\n    - a\n    - b/.test(rx)));
t("custom type kept",()=>assert(/\ntype: meeting\n/.test(rx)&&!/type: note/.test(rx)));
t("rejected value kept",()=>assert(/due: next friday/.test(rx)));
t("project list kept",()=>assert(/project: \[site, kitchen\]/.test(rx)&&!/\nproject: site\n/.test(rx)));
t("round trip stable",()=>assert.strictEqual(md.parseDoc(rx,"k.md").extra,px.extra));
const ed=md.renderDoc({extra:px.extra,title:"K",kind:"note",tags:[],fields:{project:"other"},body:""});
t("edited project wins",()=>assert(/project: other/.test(ed)&&!/kitchen/.test(ed)));
console.log(n,"passed");
