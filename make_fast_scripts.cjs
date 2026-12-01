const fs = require('fs');
const dt = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'utf8');
const sk = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'utf8');

function makeHolderScript(srcText, modName, outPrefix, chunkSize = 1500) {
  let idx = 0;
  let part = 0;
  while (idx < srcText.length) {
    const chunk = srcText.slice(idx, idx + chunkSize);
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + modName + '_chunks")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + modName + '_chunks" holder.Parent = modules end\n';
    s += 'local val = Instance.new("StringValue") val.Name = "' + String(part).padStart(4, '0') + '" val.Value = ' + JSON.stringify(chunk) + ' val.Parent = holder\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_c' + part + '.lua', s);
    idx += chunkSize;
    part++;
  }
  
  let group = 0;
  for (let i = 0; i < part; i += 6) {
    let grp = '';
    for (let j = i; j < Math.min(part, i + 6); j++) {
      grp += fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_c' + j + '.lua', 'utf8') + '\n';
    }
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_grp' + group + '.lua', grp);
    group++;
  }
  
  let fin = 'local rs = game:GetService("ReplicatedStorage")\n';
  fin += 'local modules = rs.Source.Modules\n';
  fin += 'local holder = modules:FindFirstChild("' + modName + '_chunks")\n';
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
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_assemble.lua', fin);
  console.log(modName, 'created', part, 'chunks across', group, 'groups');
}

makeHolderScript(dt, 'DestinyTreeData', 'dt_fast', 1500);
makeHolderScript(sk, 'SkillDatabase', 'sk_fast', 1500);
