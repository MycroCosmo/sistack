import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildIndex} from '../lib/indexer/index.mjs';
import {deriveCoverage,coverageSummary} from '../lib/unit/coverage.mjs';
import {extractPrograms} from '../lib/docs/extract.mjs';

async function project(t,files){
  const root=await mkdtemp(path.join(os.tmpdir(),'sistack-validation-fix-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const [file,text]of Object.entries(files)){await mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeFile(path.join(root,file),text);}
  return root;
}
const mapper='src/main/resources/ItemMapper.xml';

test('wildcard DTO import는 실제 선언 패키지로 테스트 입력 타입을 도출한다',async t=>{
  const files={
    'src/main/java/demo/dto/Query.java':'package demo.dto;\npublic class Query {}',
    'src/main/java/demo/mapper/ItemMapper.java':'package demo.mapper;\nimport demo.dto.*;\npublic interface ItemMapper {\n int find(Query query);\n}',
    [mapper]:'<mapper namespace="demo.mapper.ItemMapper"><select id="find"><if test="name != null">SELECT ID FROM ITEM</if></select></mapper>'
  };
  const root=await project(t,files),index=await buildIndex(root),plan=deriveCoverage(index,files);
  assert.ok(plan.items.length>0);
  assert.ok(plan.items.every(i=>i.input_type==='demo.dto.Query'));
  assert.equal(plan.classes.find(c=>c.name==='demo.mapper.ItemMapper').methods[0].parameters[0].type,'demo.dto.Query');
});

test('명시 import한 외부 타입의 중첩 DTO는 import된 소유 타입을 유지한다',async t=>{
  const root=await project(t,{
    'src/main/java/demo/dto/Request.java':'package demo.dto;\npublic class Request { public static class Save {} }',
    'src/main/java/demo/mapper/ItemMapper.java':'package demo.mapper;\nimport demo.dto.Request;\npublic interface ItemMapper {\n int save(Request.Save request);\n}'
  });
  const index=await buildIndex(root),method=index.nodes.find(n=>n.name==='demo.mapper.ItemMapper#save');
  assert.equal(method.details.parameters[0].type,'demo.dto.Request.Save');
});

test('동명 wildcard 후보는 임의 패키지로 확정하지 않고 미해결로 남긴다',async t=>{
  const root=await project(t,{
    'a/Query.java':'package a; public class Query {}','b/Query.java':'package b; public class Query {}',
    'Mapper.java':'package demo;\nimport a.*;\nimport b.*;\npublic interface Mapper {\n int find(Query query);\n}'
  });
  const index=await buildIndex(root),method=index.nodes.find(n=>n.name==='demo.Mapper#find');
  assert.equal(method.details.parameters[0].type,'Query');
  assert.ok(index.skipped.some(s=>s.pattern==='java-type-ambiguous'));
});

test('Eclipse bin 산출물은 프로그램 목록에서 제외하고 실제 업무 bin 경로는 보존한다',async t=>{
  const root=await project(t,{
    [mapper]:'<mapper namespace="demo.Mapper"><select id="find">SELECT ID FROM ITEM</select></mapper>',
    'bin/main/mapper/ItemMapper.xml':'<mapper namespace="old.Mapper"><select id="stale">SELECT ID FROM OLD_ITEM</select></mapper>',
    'src/main/resources/bin/BusinessMapper.xml':'<mapper namespace="demo.Business"><select id="live">SELECT ID FROM LIVE_ITEM</select></mapper>'
  });
  const before=await readFile(path.join(root,'bin/main/mapper/ItemMapper.xml'),'utf8');
  const doc=await extractPrograms(root);
  assert.equal(doc.rows.filter(r=>r.values.program_type==='SQL').length,2);
  assert.ok(doc.rows.every(r=>r.evidence.every(e=>!e.file.startsWith('bin/'))));
  assert.ok(doc.rows.some(r=>r.evidence.some(e=>e.file==='src/main/resources/bin/BusinessMapper.xml')));
  assert.equal(await readFile(path.join(root,'bin/main/mapper/ItemMapper.xml'),'utf8'),before);
});

test('include 안의 foreach는 계획 분모와 원본 위치를 유지하고 자동 성공으로 세지 않는다',async t=>{
  const files={
    [mapper]:'<mapper namespace="demo.Mapper">\n<sql id="ids">\n<foreach collection="list" item="id" open="(" close=")" separator=",">#{id}</foreach>\n</sql>\n<select id="find">SELECT ID FROM ITEM WHERE ID IN <include refid="ids"/></select>\n</mapper>'
  };
  const root=await project(t,files),index=await buildIndex(root),plan=deriveCoverage(index,files);
  assert.equal(plan.items.length,1);
  assert.equal(plan.items[0].file,mapper);assert.equal(plan.items[0].line,3);
  assert.match(plan.items[0].unresolved,/foreach/);
  assert.deepEqual(coverageSummary(plan,[]),{planned:1,generated:0,executed:0,passed:0,unresolved:1});
});
