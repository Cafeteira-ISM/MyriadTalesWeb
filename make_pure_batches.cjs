const fs = require('fs');

function makePureBatches(srcFile, modName, outPrefix, charsPerBatch = 3500) {
  const code = fs.readFileSync(srcFile, 'utf8');
  let idx = 0;
  let b = 0;
  while (idx < code.length) {
    const chunk = code.slice(idx, idx + charsPerBatch);
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + modName + '_buf")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + modName + '_buf" holder.Parent = modules end\n';
    s += 'local val = Instance.new("StringValue")\n';
    s += 'val.Name = "' + String(b).padStart(4, '0') + '"\n';
    s += 'val.Value = ' + JSON.stringify(chunk) + '\n';
    s += 'val.Parent = holder\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_b' + b + '.lua', s);
    idx += charsPerBatch;
    b++;
  }
  
  let fin = 'local rs = game:GetService("ReplicatedStorage")\n';
  fin += 'local modules = rs.Source.Modules\n';
  fin += 'local holder = modules:FindFirstChild("' + modName + '_buf")\n';
  fin += 'local items = holder:GetChildren()\n';
  fin += 'table.sort(items, function(a, b) return a.Name < b.Name end)\n';
  fin += 'local parts = {}\n';
  fin += 'for _, it in ipairs(items) do table.insert(parts, it.Value) end\n';
  fin += 'local fullCode = table.concat(parts, "")\n';
  fin += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  fin += 'if mod then mod:Destroy() end\n';
  fin += 'mod = Instance.new("ModuleScript")\n';
  fin += 'mod.Name = "' + modName + '"\n';
  fin += 'mod.Source = fullCode\n';
  fin += 'mod.Parent = modules\n';
  fin += 'holder:Destroy()\n';
  fin += 'local ok, res = pcall(require, mod)\n';
  fin += 'print("Assembled ' + modName + ' -- require success:", ok, "size:", #mod.Source)\n';
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_fin.lua', fin);
  console.log(modName, 'created', b, 'batches');
}

makePureBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'dt_pure', 3500);
makePureBatches('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'sk_pure', 3500);
