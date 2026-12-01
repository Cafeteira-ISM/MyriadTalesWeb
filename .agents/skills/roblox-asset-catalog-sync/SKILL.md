---
name: roblox-asset-catalog-sync
description: >-
  Regra obrigatória e automatizada para Myriad Tales no Roblox: sempre que uma nova arte,
  sprite, textura, ícone ou prop for criada ou atualizada, ela deve ser imediatamente enviada
  para a nuvem da Roblox (Roblox Asset Server) obtendo seu rbxassetid:// e atualizada no
  ReplicatedStorage.Source.Modules.AssetCatalog.
---

# Fluxo Automatizado de Criação de Arte & AssetCatalog

Sempre que uma nova arte, textura, sprite de personagem, projétil, arma ou piso for gerada ou alterada para o projeto Myriad Tales:

1. **Nunca usar caminhos locais (`rbxasset://`) em produção**:
   - Caminhos `rbxasset://` funcionam somente na máquina local do Studio e quebram no cliente publicado do jogo Roblox.
   - Todo e qualquer recurso visual DEVE possuir um ID universal da nuvem: `rbxassetid://<ID>`.

2. **Upload Imediato para a Nuvem da Roblox**:
   - Assim que o arquivo de imagem (.png) for gerado ou atualizado, realizar o upload imediatamente utilizando a ferramenta `upload_image` do MCP Roblox Studio conectado ao Studio ativo.

3. **Atualização Automática do `AssetCatalog`**:
   - Imediatamente após obter o `rbxassetid://`, atualizar o módulo `ReplicatedStorage.Source.Modules.AssetCatalog` na categoria correspondente (`Floors`, `Weapons`, `Projectiles`, `Props`, `Shadows`, `Hero9thDawn`, `Monsters`).
   - Salvar o place (`save_place`) para que a alteração seja sincronizada no Team Create.

4. **Integridade de Execução**:
   - Nenhum script de cliente (`World2DRenderer`, `InventoryController`, etc.) deve referenciar IDs brutos hardcoded ou caminhos temporários; sempre consumir via `Assets = require(ReplicatedStorage.Source.Modules.AssetCatalog)`.
