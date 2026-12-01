const fs = require('fs');

function makePerNodeInstaller(srcFile, modName, outFile) {
  const code = fs.readFileSync(srcFile, 'utf8');
  const lines = code.split('\n');
  let script = 'local rs = game:GetService("ReplicatedStorage")\n';
  script += 'local modules = rs.Source.Modules\n';
  script += 'local mod = modules:FindFirstChild("' + modName + '")\n';
  script += 'if not mod then mod = Instance.new("ModuleScript") mod.Name = "' + modName + '" mod.Parent = modules end\n';
  script += 'local s = {}\n';
  lines.forEach((l) => {
    script += 'table.insert(s, ' + JSON.stringify(l) + ')\n';
  });
  script += 'mod.Source = table.concat(s, "\\n")\n';
  script += 'local ok, res = pcall(require, mod)\n';
  script += 'print("Installed ' + modName + ' -- require success:", ok, "size:", #mod.Source)\n';
  fs.writeFileSync(outFile, script);
  console.log('Saved', outFile, 'size:', script.length);
}

makePerNodeInstaller('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/PassiveTreeDataGen.lua', 'PassiveTreeData', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_pt_direct.lua');
makePerNodeInstaller('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/DestinyTreeDataGen.lua', 'DestinyTreeData', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_dt_direct.lua');
makePerNodeInstaller('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/SkillDatabaseGen.lua', 'SkillDatabase', 'c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_sk_direct.lua');
