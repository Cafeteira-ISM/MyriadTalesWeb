const fs = require('fs');

function makeInstaller(moduleName, prefix, count, parentPath) {
  let chunksLua = 'local chunks = {\n';
  for (let i = 0; i < count; i++) {
    const data = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/' + prefix + '_part' + i + '.txt', 'utf8').trim();
    chunksLua += '  [==[' + data + ']==],\n';
  }
  chunksLua += '}\n';

  let script = 'local parent = ' + parentPath + '\n';
  script += chunksLua;
  script += 'local b64 = table.concat(chunks, "")\n';
  script += 'local raw = buffer.tostring(buffer.frombase64(b64))\n';
  script += 'local mod = parent:FindFirstChild("' + moduleName + '")\n';
  script += 'if not mod then\n';
  script += '  mod = Instance.new("ModuleScript")\n';
  script += '  mod.Name = "' + moduleName + '"\n';
  script += '  mod.Parent = parent\n';
  script += 'end\n';
  script += 'mod.Source = raw\n';
  script += 'print("Successfully installed " .. "' + moduleName + '" .. ", size: " .. #raw)\n';
  
  fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_' + moduleName + '.lua', script);
  console.log('Created install_' + moduleName + '.lua');
}

makeInstaller('PassiveTreeData', 'pt_b64', 3, 'game:GetService("ReplicatedStorage").Source.Modules');
makeInstaller('DestinyTreeData', 'dt_b64', 7, 'game:GetService("ReplicatedStorage").Source.Modules');
makeInstaller('SkillDatabase', 'sk_b64', 5, 'game:GetService("ReplicatedStorage").Source.Modules');
