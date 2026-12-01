import fs from 'fs';
const lua = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeData.lua', 'utf8');

// Split into 3 chunks
const chunkSize = 6000;
const chunks = [];
for (let i = 0; i < lua.length; i += chunkSize) {
  chunks.push(lua.slice(i, i + chunkSize));
}

let script = `
const chunks = ${JSON.stringify(chunks)};
export default chunks;
`;
fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/passive_chunks.js', script);
console.log('Split into', chunks.length, 'chunks');
