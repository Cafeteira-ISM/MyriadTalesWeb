import fs from 'fs';
const lua = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeData.lua', 'utf8');

const chunkSize = 6000;
const chunks = [];
for (let i = 0; i < lua.length; i += chunkSize) {
  chunks.push(lua.slice(i, i + chunkSize));
}

for (let i = 0; i < chunks.length; i++) {
  fs.writeFileSync(`c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/passive_chunk_${i}.txt`, chunks[i]);
}
console.log('Written chunk files 0 to', chunks.length - 1);
