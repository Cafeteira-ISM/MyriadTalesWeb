const fs = require('fs');

function makeBatches(srcFile, modName, outPrefix, batchLines = 8) {
  const code = fs.readFileSync(srcFile, 'utf8');
  const lines = code.split('\n');
  let b = 0;
  for (let i = 0; i < lines.length; i += batchLines) {
    const slice = lines.slice(i, i + batchLines);
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + modName + '_buf")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + modName + '_buf" holder.Parent = modules end\n';
    slice.forEach((l, idx) => {
      const idxStr = String(i + idx).padStart(5, '0');
      s += 'local val = Instance.new("StringValue") val.Name = "' + idxStr + '" val.Value = ' + JSON.stringify(l) + ' val.Parent = holder\n';
    });
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_b' + b + '.lua', s);
    b++;
  }
  
  let fin = 'local rs = game:GetService("ReplicatedStorage")\n';
  fin += 'local modules = rs.Source.Modules\n';
  fin += 'local holder = modules:FindFirstChild("' + modName + '_buf")\n';
  fin += 'local items = holder:GetChildren()\n';
  fin += 'table.sort(items, function(a, b) return a.Name < b.Name end)\n';
  fin += 'local lines = {}\n';
  fin += 'for _, it in ipairs(items) do table.insert(lines, it.Value) end\n';
  fin += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  fin += 'if mod then mod:Destroy() end\n';
  fin += 'mod = Instance.new("ModuleScript")\n';
  fin += 'mod.Name = "' + modName + '"\n';
  fin += 'mod.Source = table.concat(lines, "\\n")\n';
  fin += 'mod.Parent = modules\n';
  fin += 'holder:Destroy()\n';
  fin += 'local ok, res = pcall(require, mod)\n';
  fin += 'print("Assembled ' + modName + ' -- require success:", ok, "size:", #mod.Source)\n';
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_fin.lua', fin);
  console.log(modName, 'generated', b, 'batches');
}

makeBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeDataGen.lua', 'PassiveTreeData', 'pt', 8);
makeBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'dt', 16);
makeBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'sk', 12);
