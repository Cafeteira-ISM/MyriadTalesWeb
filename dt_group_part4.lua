local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "DestinyTreeData_buf" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "00128" val.Value = "      { [\"id\"] = \"trickster_soul_drinker\", [\"name\"] = \"Soul Drinker\", [\"desc\"] = \"+120 Energy Shield, +15 Movement Speed, and +20% Chaos Damage.\", [\"stats\"] = { [\"flat_energy_shield\"] = 120, [\"move_speed\"] = 15, [\"inc_chaos_damage\"] = 20 }, [\"col\"] = 0, [\"row\"] = 2, [\"requires\"] = { \"trickster_escape_artist\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00129" val.Value = "      { [\"id\"] = \"trickster_polymath\", [\"name\"] = \"Polymath\", [\"desc\"] = \"+100 Max Life, +100 Max Mana, and +30 Flat Damage.\", [\"stats\"] = { [\"max_life\"] = 100, [\"maxMana\"] = 100, [\"damage\"] = 30 }, [\"col\"] = 1, [\"row\"] = 2, [\"requires\"] = { \"trickster_patient_reaper\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00130" val.Value = "      { [\"id\"] = \"trickster_prolonged_pain\", [\"name\"] = \"Prolonged Pain\", [\"desc\"] = \"+35% Increased Chaos & Cold Damage and +15% Chaos Resistance.\", [\"stats\"] = { [\"inc_chaos_damage\"] = 35, [\"inc_cold_damage\"] = 35, [\"chaos_res\"] = 15 }, [\"col\"] = 2, [\"row\"] = 2, [\"requires\"] = { \"trickster_swift_killer\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00131" val.Value = "      { [\"id\"] = \"trickster_spellbreaker\", [\"name\"] = \"Spellbreaker\", [\"desc\"] = \"+160 Energy Shield and +15% All Elemental Resistances.\", [\"stats\"] = { [\"flat_energy_shield\"] = 160, [\"fire_res\"] = 15, [\"cold_res\"] = 15, [\"lightning_res\"] = 15 }, [\"col\"] = 0, [\"row\"] = 3, [\"requires\"] = { \"trickster_soul_drinker\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00132" val.Value = "      { [\"id\"] = \"trickster_harness_the_void\", [\"name\"] = \"Harness The Void\", [\"desc\"] = \"+50 Flat Chaos Damage and +15% Action Speed.\", [\"stats\"] = { [\"damage\"] = 50, [\"action_speed\"] = 15 }, [\"col\"] = 1, [\"row\"] = 3, [\"requires\"] = { \"trickster_polymath\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00133" val.Value = "    }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00134" val.Value = "    [\"bloodweaver\"] = {" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00135" val.Value = "      { [\"id\"] = \"blood_crimson_touch\", [\"name\"] = \"Crimson Touch\", [\"desc\"] = \"+80 Max Life and +15 Flat Physical Damage.\", [\"stats\"] = { [\"max_life\"] = 80, [\"damage\"] = 15 }, [\"col\"] = 0, [\"row\"] = 0 }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00136" val.Value = "      { [\"id\"] = \"blood_vampiric_rite\", [\"name\"] = \"Vampiric Rite\", [\"desc\"] = \"+4.0 Life Regen and +40 Base Armor.\", [\"stats\"] = { [\"lifeRegen\"] = 4, [\"baseArmor\"] = 40 }, [\"col\"] = 1, [\"row\"] = 0 }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00137" val.Value = "      { [\"id\"] = \"blood_hemorrhage\", [\"name\"] = \"Hemorrhage\", [\"desc\"] = \"+25% Increased Physical Damage and +10 Movement Speed.\", [\"stats\"] = { [\"inc_physical_damage\"] = 25, [\"move_speed\"] = 10 }, [\"col\"] = 0, [\"row\"] = 1, [\"requires\"] = { \"blood_crimson_touch\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00138" val.Value = "      { [\"id\"] = \"blood_sanguine_veil\", [\"name\"] = \"Sanguine Veil\", [\"desc\"] = \"+120 Max Life, +5.0 Life Regen, and +50 Base Armor.\", [\"stats\"] = { [\"max_life\"] = 120, [\"lifeRegen\"] = 5, [\"baseArmor\"] = 50 }, [\"col\"] = 1, [\"row\"] = 1, [\"requires\"] = { \"blood_crimson_touch\", \"blood_vampiric_rite\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00139" val.Value = "      { [\"id\"] = \"blood_cruor_slash\", [\"name\"] = \"Cruor Slash\", [\"desc\"] = \"+8% Critical Strike Chance and +25% Critical Multiplier.\", [\"stats\"] = { [\"crit_chance\"] = 8, [\"crit_multi\"] = 25 }, [\"col\"] = 2, [\"row\"] = 1, [\"requires\"] = { \"blood_vampiric_rite\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00140" val.Value = "      { [\"id\"] = \"blood_blood_tithe\", [\"name\"] = \"Blood Tithe\", [\"desc\"] = \"+35 Flat Physical Damage and +15% Attack Speed.\", [\"stats\"] = { [\"damage\"] = 35, [\"action_speed\"] = 15 }, [\"col\"] = 0, [\"row\"] = 2, [\"requires\"] = { \"blood_hemorrhage\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00141" val.Value = "      { [\"id\"] = \"blood_transfusion\", [\"name\"] = \"Transfusion\", [\"desc\"] = \"+180 Max Life and +8.0 Life Regen.\", [\"stats\"] = { [\"max_life\"] = 180, [\"lifeRegen\"] = 8 }, [\"col\"] = 1, [\"row\"] = 2, [\"requires\"] = { \"blood_sanguine_veil\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00142" val.Value = "      { [\"id\"] = \"blood_coagulation\", [\"name\"] = \"Coagulation\", [\"desc\"] = \"+100 Base Armor, +8% Block Chance, and +15% Chaos Resistance.\", [\"stats\"] = { [\"baseArmor\"] = 100, [\"block\"] = 8, [\"chaos_res\"] = 15 }, [\"col\"] = 2, [\"row\"] = 2, [\"requires\"] = { \"blood_cruor_slash\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00143" val.Value = "      { [\"id\"] = \"blood_crimson_feast\", [\"name\"] = \"Crimson Feast\", [\"desc\"] = \"+50 Flat Physical Damage and +10.0 Life Regen.\", [\"stats\"] = { [\"damage\"] = 50, [\"lifeRegen\"] = 10 }, [\"col\"] = 0, [\"row\"] = 3, [\"requires\"] = { \"blood_blood_tithe\" } }," val.Parent = holder

local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_buf")
if not holder then holder = Instance.new("Folder") holder.Name = "DestinyTreeData_buf" holder.Parent = modules end
local val = Instance.new("StringValue") val.Name = "00144" val.Value = "      { [\"id\"] = \"blood_apex_siphon\", [\"name\"] = \"Apex Siphon\", [\"desc\"] = \"+250 Max Life, +80 Base Armor, and +30 Flat Physical Damage.\", [\"stats\"] = { [\"max_life\"] = 250, [\"baseArmor\"] = 80, [\"damage\"] = 30 }, [\"col\"] = 1, [\"row\"] = 3, [\"requires\"] = { \"blood_transfusion\" } }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00145" val.Value = "    }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00146" val.Value = "  }," val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00147" val.Value = "}" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00148" val.Value = "" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00149" val.Value = "return DestinyTreeData" val.Parent = holder
local val = Instance.new("StringValue") val.Name = "00150" val.Value = "" val.Parent = holder

local rs = game:GetService("ReplicatedStorage")
local modules = rs.Source.Modules
local holder = modules:FindFirstChild("DestinyTreeData_buf")
local items = holder:GetChildren()
table.sort(items, function(a, b) return a.Name < b.Name end)
local lines = {}
for _, it in ipairs(items) do table.insert(lines, it.Value) end
local mod = modules:FindFirstChild("DestinyTreeData")
if mod then mod:Destroy() end
mod = Instance.new("ModuleScript")
mod.Name = "DestinyTreeData"
mod.Source = table.concat(lines, "\n")
mod.Parent = modules
holder:Destroy()
local ok, res = pcall(require, mod)
print("Assembled DestinyTreeData -- require success:", ok, "size:", #mod.Source)

