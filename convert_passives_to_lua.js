import fs from 'fs';
const nodes = JSON.parse(fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/extracted_passives.json', 'utf8'));

let lua = 'local PassiveTreeData = {}\n\nPassiveTreeData.Nodes = {\n';

for (const n of nodes) {
  lua += '    {\n';
  lua += `        id = ${n.id},\n`;
  lua += `        constellation = "${n.constellation}",\n`;
  lua += `        isEntry = ${n.isEntry ? 'true' : 'false'},\n`;
  lua += `        name = "${n.name.replace(/"/g, '\\"')}",\n`;
  lua += `        type = "${n.type}",\n`;
  lua += `        archetype = "${n.archetype || 'strength'}",\n`;
  lua += `        icon = "${n.icon || ''}",\n`;
  lua += `        x = ${n.x},\n`;
  lua += `        y = ${n.y},\n`;
  lua += `        connections = { ${n.connections.join(', ')} },\n`;
  lua += `        description = "${n.description.replace(/"/g, '\\"')}",\n`;
  lua += '        stats = {\n';
  for (const [k, v] of Object.entries(n.stats || {})) {
    lua += `            ["${k}"] = ${v},\n`;
  }
  lua += '        }\n';
  lua += '    },\n';
}

lua += '}\n\nreturn PassiveTreeData\n';

fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeData.lua', lua);
console.log('Written PassiveTreeData.lua, bytes:', lua.length);
