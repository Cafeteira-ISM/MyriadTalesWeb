const fs = require('fs');

function makeChunkBatches(srcFile, modName, outPrefix, chunkSize = 1500) {
  const code = fs.readFileSync(srcFile, 'utf8');
  let idx = 0;
  let b = 0;
  while (idx < code.length) {
    const chunk = code.slice(idx, idx + chunkSize);
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + modName + '_buf")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + modName + '_buf" holder.Parent = modules end\n';
    s += 'local val = Instance.new("StringValue")\n';
    s += 'val.Name = "' + String(b).padStart(4, '0') + '"\n';
    s += 'val.Value = ' + JSON.stringify(chunk) + '\n';
    s += 'val.Parent = holder\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_b' + b + '.lua', s);
    idx += chunkSize;
    b++;
  }
  console.log(modName, 'created', b, 'chunks of size', chunkSize);
}

makeChunkBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'dt_c', 1500);
makeChunkBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'sk_c', 1500);
