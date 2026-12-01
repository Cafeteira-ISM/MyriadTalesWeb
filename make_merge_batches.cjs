const fs = require('fs');

function mergeBatches(prefix, total, chunksPerFile, outName) {
  let fileIdx = 0;
  for (let i = 0; i < total; i += chunksPerFile) {
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + (prefix.startsWith('dt') ? 'DestinyTreeData' : 'SkillDatabase') + '_chunks")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + (prefix.startsWith('dt') ? 'DestinyTreeData' : 'SkillDatabase') + '_chunks" holder.Parent = modules end\n';
    
    for (let j = i; j < Math.min(total, i + chunksPerFile); j++) {
      const code = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + prefix + '_c' + j + '.lua', 'utf8');
      const valMatch = code.match(/val\.Value = ([\s\S]*?)\s*val\.Parent/);
      s += 'do local val = Instance.new("StringValue") val.Name = "' + String(j).padStart(4, '0') + '" val.Value = ' + valMatch[1] + ' val.Parent = holder end\n';
    }
    s += 'print("Saved batch ' + fileIdx + ' for ' + prefix + '")\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outName + '_' + fileIdx + '.lua', s);
    console.log(outName + '_' + fileIdx + ' length:', s.length);
    fileIdx++;
  }
}

mergeBatches('dt_fast', 22, 4, 'dt_run');
mergeBatches('sk_fast', 17, 4, 'sk_run');
