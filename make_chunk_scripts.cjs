const fs = require('fs');

function makeChunkScript(modName, b64File, maxChunkSize, outPrefix) {
  const b64 = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/public/' + b64File, 'utf8').trim();
  let idx = 0;
  let chunkIdx = 0;
  while (idx < b64.length) {
    const chunk = b64.slice(idx, idx + maxChunkSize);
    let script = 'local rs = game:GetService("ReplicatedStorage")\n';
    script += 'local modules = rs.Source.Modules\n';
    script += 'local holder = modules:FindFirstChild("' + modName + '_chunks")\n';
    script += 'if not holder then\n';
    script += '  holder = Instance.new("Folder")\n';
    script += '  holder.Name = "' + modName + '_chunks"\n';
    script += '  holder.Parent = modules\n';
    script += 'end\n';
    script += 'local val = holder:FindFirstChild("chunk_' + chunkIdx + '")\n';
    script += 'if not val then\n';
    script += '  val = Instance.new("StringValue")\n';
    script += '  val.Name = "chunk_' + chunkIdx + '"\n';
    script += '  val.Parent = holder\n';
    script += 'end\n';
    script += 'val.Value = [==[' + chunk + ']==]\n';
    script += 'print("Saved chunk ' + chunkIdx + ' for ' + modName + '")\n';
    
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_' + chunkIdx + '.lua', script);
    idx += maxChunkSize;
    chunkIdx++;
  }
  
  let fin = 'local rs = game:GetService("ReplicatedStorage")\n';
  fin += 'local modules = rs.Source.Modules\n';
  fin += 'local holder = modules:FindFirstChild("' + modName + '_chunks")\n';
  fin += 'local count = ' + chunkIdx + '\n';
  fin += 'local chunks = {}\n';
  fin += 'for i = 0, count - 1 do\n';
  fin += '  local c = holder:FindFirstChild("chunk_" .. i)\n';
  fin += '  table.insert(chunks, c.Value)\n';
  fin += 'end\n';
  fin += 'local fullB64 = table.concat(chunks, "")\n';
  fin += 'local decoded = buffer.tostring(buffer.frombase64(fullB64))\n';
  fin += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  fin += 'if not mod then\n';
  fin += '  mod = Instance.new("ModuleScript")\n';
  fin += '  mod.Name = "' + modName + '"\n';
  fin += '  mod.Parent = modules\n';
  fin += 'end\n';
  fin += 'mod.Source = decoded\n';
  fin += 'holder:Destroy()\n';
  fin += 'local ok, res = pcall(require, mod)\n';
  fin += 'print("Successfully assembled ' + modName + ' -- require success:", ok, "size:", #decoded)\n';
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_assemble.lua', fin);
  console.log(modName, 'generated', chunkIdx, 'chunk scripts + assemble script');
}

makeChunkScript('PassiveTreeData', 'pt_b64.txt', 4000, 'chunk_pt');
makeChunkScript('DestinyTreeData', 'dt_b64.txt', 4000, 'chunk_dt');
makeChunkScript('SkillDatabase', 'sk_b64.txt', 4000, 'chunk_sk');
