const fs = require('fs');

function makePerNodeFiles(srcFile, modName, outPrefix, batchSize = 10) {
  const code = fs.readFileSync(srcFile, 'utf8');
  const lines = code.split('\n');
  let part = 0;
  for (let i = 0; i < lines.length; i += batchSize) {
    const chunk = lines.slice(i, i + batchSize);
    let s = 'local rs = game:GetService("ReplicatedStorage")\n';
    s += 'local modules = rs.Source.Modules\n';
    s += 'local holder = modules:FindFirstChild("' + modName + '_lines")\n';
    s += 'if not holder then holder = Instance.new("Folder") holder.Name = "' + modName + '_lines" holder.Parent = modules end\n';
    chunk.forEach((l, idx) => {
      const lineNum = i + idx;
      s += 'local v' + idx + ' = Instance.new("StringValue") v' + idx + '.Name = "l_' + String(lineNum).padStart(5, '0') + '" v' + idx + '.Value = ' + JSON.stringify(l) + ' v' + idx + '.Parent = holder\n';
    });
    s += 'print("Appended batch ' + part + ' for ' + modName + '")\n';
    fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_b' + part + '.lua', s);
    part++;
  }
  
  let fin = 'local rs = game:GetService("ReplicatedStorage")\n';
  fin += 'local modules = rs.Source.Modules\n';
  fin += 'local holder = modules:FindFirstChild("' + modName + '_lines")\n';
  fin += 'local children = holder:GetChildren()\n';
  fin += 'table.sort(children, function(a, b) return a.Name < b.Name end)\n';
  fin += 'local lines = {}\n';
  fin += 'for _, c in ipairs(children) do table.insert(lines, c.Value) end\n';
  fin += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  fin += 'if not mod then mod = Instance.new("ModuleScript") mod.Name = "' + modName + '" mod.Parent = modules end\n';
  fin += 'mod.Source = table.concat(lines, "\\n")\n';
  fin += 'holder:Destroy()\n';
  fin += 'local ok, res = pcall(require, mod)\n';
  fin += 'print("Successfully assembled ' + modName + ' -- require:", ok, "size:", #mod.Source)\n';
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + outPrefix + '_fin.lua', fin);
  console.log(modName, 'generated', part, 'batches');
}

makePerNodeFiles('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeDataGen.lua', 'PassiveTreeData', 'pt', 10);
makePerNodeFiles('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'dt', 25);
makePerNodeFiles('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'sk', 20);
