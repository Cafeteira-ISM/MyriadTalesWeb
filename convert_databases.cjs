const fs = require('fs');

function toLua(val, indent = '') {
  if (val === null || val === undefined) return 'nil';
  if (typeof val === 'string') return JSON.stringify(val);
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    return '{ ' + val.map(v => toLua(v, indent)).join(', ') + ' }';
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val).map(([k, v]) => `["${k}"] = ${toLua(v, indent)}`);
    return '{ ' + entries.join(', ') + ' }';
  }
}

// 1. Convert PassiveTree.ts
const ptText = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/PassiveTree.ts', 'utf8');
const matchPt = ptText.match(/const rawNodes: PassiveNode\[\] = (\[[\s\S]*?\n    \];)/);
const ptNodes = eval(matchPt[1].replace(/\/\/.*/g, '').replace(/,\s*([\]}])/g, '$1'));

let ptLua = 'local PassiveTreeData = {\n  nodes = {\n';
ptNodes.forEach(n => {
  ptLua += `    [${n.id}] = ${toLua(n)},\n`;
});
ptLua += '  },\n}\n\nreturn PassiveTreeData\n';
fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeDataGen.lua', ptLua);
console.log('PassiveTreeData converted, length:', ptLua.length);

// 2. Convert DestinyTreeData.ts
const dtText = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/DestinyTreeData.ts', 'utf8');
const matchDt = dtText.match(/export const DESTINY_TREES: Record<string, DestinyPerk\[\]> = (\{[\s\S]*?\n\};)/);
let dtClean = matchDt[1].replace(/\/\/.*/g, '');
dtClean = dtClean.trim();
if (dtClean.endsWith(';')) dtClean = dtClean.slice(0, -1);
dtClean = dtClean.replace(/,\s*([\]}])/g, '$1');
const dtTrees = eval('(' + dtClean + ')');

let dtLua = 'local DestinyTreeData = {\n  trees = {\n';
for (const [treeKey, perks] of Object.entries(dtTrees)) {
  dtLua += `    ["${treeKey}"] = {\n`;
  perks.forEach(p => {
    dtLua += `      ${toLua(p)},\n`;
  });
  dtLua += '    },\n';
}
dtLua += '  },\n}\n\nreturn DestinyTreeData\n';
fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', dtLua);
console.log('DestinyTreeData converted, length:', dtLua.length);

// 3. Convert SkillDatabase.ts
const skText = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/SkillDatabase.ts', 'utf8');
const matchSk = skText.match(/export const SKILL_DATABASE: Record<string, ActiveSkillDefinition\[\]> = (\{[\s\S]*?\n\};)/);
let skClean = matchSk[1].replace(/\/\/.*/g, '');
skClean = skClean.trim();
if (skClean.endsWith(';')) skClean = skClean.slice(0, -1);
skClean = skClean.replace(/,\s*([\]}])/g, '$1');
const skDb = eval('(' + skClean + ')');

let skLua = 'local SkillDatabase = {\n  classes = {\n';
for (const [classKey, skills] of Object.entries(skDb)) {
  skLua += `    ["${classKey}"] = {\n`;
  skills.forEach(s => {
    skLua += `      ${toLua(s)},\n`;
  });
  skLua += '    },\n';
}
skLua += '  },\n}\n\nreturn SkillDatabase\n';
fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', skLua);
console.log('SkillDatabase converted, length:', skLua.length);
