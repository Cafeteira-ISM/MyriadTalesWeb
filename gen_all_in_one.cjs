const fs = require('fs');

function makeAllInOne(srcFile, modName, outFile) {
  const code = fs.readFileSync(srcFile, 'utf8');
  let script = 'local rs = game:GetService("ReplicatedStorage")\n';
  script += 'local modules = rs.Source.Modules\n';
  script += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  script += 'if mod then mod:Destroy() end\n';
  script += 'mod = Instance.new("ModuleScript")\n';
  script += 'mod.Name = "' + modName + '"\n';
  script += 'mod.Source = [====[' + code + ']====]\n';
  script += 'mod.Parent = modules\n';
  script += 'local ok, res = pcall(require, mod)\n';
  script += 'print("Created and required ' + modName + ':", ok, "size:", #mod.Source)\n';
  fs.writeFileSync(outFile, script);
  console.log('Saved', outFile, 'size:', script.length);
}

makeAllInOne('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeDataGen.lua', 'PassiveTreeData', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_pt_all.lua');
makeAllInOne('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_dt_all.lua');
makeAllInOne('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_sk_all.lua');
