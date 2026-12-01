import fs from 'fs';
const ptSrc = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/src/PassiveTree.ts', 'utf8');
const match = ptSrc.match(/const rawNodes: PassiveNode\[\] = (\[[\s\S]*?\n    \];)/);
if (match) {
  let str = match[1].replace(/\];$/, ']');
  const nodes = eval('(' + str + ')');
  console.log('Total nodes count:', nodes.length);
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/extracted_passives.json', JSON.stringify(nodes, null, 2));
} else {
  console.log('Not matched');
}
