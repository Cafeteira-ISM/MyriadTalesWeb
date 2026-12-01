# Diretrizes de Desenvolvimento e Assets: Myriad Tales (Roblox)

## Regra de Ouro para Artes e Sprites Visuais
1. **Zero Assets Locais em Produção**:
   - É estritamente proibido o uso de `rbxasset://...` para artes, pisos, projéteis, personagens ou equipamentos.
   - Qualquer sprite ou textura deve ser enviado imediatamente para a nuvem da Roblox (`Roblox Asset Server`) obtendo seu respectivo `rbxassetid://<ID>`.

2. **Sincronização Obrigatória com o `AssetCatalog`**:
   - Sempre que uma arte nova for criada, editada ou substituída, o módulo `ReplicatedStorage.Source.Modules.AssetCatalog` DEVE ser atualizado automaticamente na mesma etapa.
   - O jogo e todos os controladores de cliente devem consumir assets exclusivamente através de `require(ReplicatedStorage.Source.Modules.AssetCatalog)`.
   - Após a atualização, deve-se salvar o place com `save_place` no Team Create.

3. **Padronização Visual e Reciclagem Modular com 9-Slice**:
   - Todo e qualquer painel, janela, popup, diálogo, menu, caixa de confirmação ou tooltip DEVE reutilizar a moldura `Assets.UI.Window9Slice` com `ScaleType = Enum.ScaleType.Slice` e `SliceCenter = Assets.UI.WindowSliceCenter` (Rect.new(48, 48, 96, 96)).
   - Todos os botões clicáveis da interface DEVEM reutilizar os botões modulares 9-slice:
     - Botões gerais/secundários: `Assets.UI.Button`
     - Botões de destaque/ação primária: `Assets.UI.ButtonAmber`
     - `SliceCenter = Assets.UI.ButtonSliceCenter` (Rect.new(8, 8, 40, 16)).
   - Todos os slots de inventário, equipamentos, forja, consumíveis e habilidades DEVEM reutilizar `Assets.UI.Slot`.
   - É proibido criar frames genéricos pretos/cinzas com bordas padrão quando houver suporte a esse conjunto Dark Pixel modular.

