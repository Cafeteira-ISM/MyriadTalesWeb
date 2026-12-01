import fs from 'fs';
for (let i = 0; i < 3; i++) {
  const content = fs.readFileSync(`c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/passive_chunk_${i}.txt`, 'utf8');
  const b64 = Buffer.from(content, 'utf8').toString('base64');
  fs.writeFileSync(`c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/passive_chunk_${i}.b64`, b64);
}
console.log('Encoded all chunks to b64');
