const fs = require('fs');
const code = fs.readFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/UIUnifiedController.lua', 'utf8');

let s = 'local playerScripts = game:GetService("StarterPlayer").StarterPlayerScripts\n';
s += 'local uiCtrl = playerScripts:FindFirstChild("UIController")\n';
s += 'if not uiCtrl then uiCtrl = Instance.new("LocalScript") uiCtrl.Name = "UIController" uiCtrl.Parent = playerScripts end\n';
s += 'uiCtrl.Source = [====[' + code + ']====]\n';
s += 'print("UIController installed in StarterPlayerScripts!")\n';
fs.writeFileSync('c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/install_ui_ctrl.lua', s);
console.log('Saved install_ui_ctrl.lua, size:', s.length);
