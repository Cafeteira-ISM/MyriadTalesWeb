const fs = require('fs');

function makeCombinedFiles(prefix, total, outName, perFile = 6) {
  let f = 0;
  for (let i = 0; i < total; i += perFile) {
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + (prefix.startsWith('dt') ? 'DestinyTreeData' : 'SkillDatabase') + '_buf")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + (prefix.startsWith('dt') ? 'DestinyTreeData' : 'SkillDatabase') + '_buf" holder.Parent = modules end\n';
    
    for (let j = i; j < Math.min(total, i + perFile); j++) {
      const code = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + prefix + '_b' + j + '.lua', 'utf8');
      const valMatch = code.match(/val\.Value = ([\s\S]*?)\nval\.Parent/);
      s += 'local v' + j + ' = Instance.new("StringValue") v' + j + '.Name = "' + String(j).padStart(4, '0') + '" v' + j + '.Value = ' + valMatch[1] + ' v' + j + '.Parent = holder\n';
    }
    s += 'print("Saved chunk set ' + f + ' for ' + prefix + '")\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outName + '_' + f + '.lua', s);
    console.log(outName + '_' + f + ' length:', s.length);
    f++;
  }
}

makeCombinedFiles('dt_c', 22, 'dt_set', 6);
makeCombinedFiles('sk_c', 17, 'sk_set', 6);
