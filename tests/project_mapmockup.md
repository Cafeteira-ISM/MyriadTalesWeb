# PROJECT_MAP_MOCKUP: RotMG Map & Biome Sandbox Architecture

Este documento documenta detalhadamente a arquitetura, constantes, estruturas de dados, algoritmos de geração procedural e referências de linha do arquivo de sandbox:
- **Caminho do Mockup**: [`tests/map_mockup.html`](file:///c:/Users/igorm/OneDrive/Documents/GitHub/MyriadTalesWeb/tests/map_mockup.html)
- **Acesso no Servidor Dev**: `http://localhost:5173/tests/map_mockup.html`

---

## 1. Visão Geral e Propósito

O sandbox do mapa é um ambiente de prototipagem 100% isolado do loop de jogo principal, focado em recriar fielmente a estética procedural e a câmera 2.5D de jogos estilo **Realm of the Mad God (RotMG)**.
Ele permite testar:
1. Geração procedural por ruído pseudo-aleatório com sementes reproduzíveis (Seeds).
2. Transições de biomas para os 3 Atos (24 zonas distintas).
3. Resolução matemática de paredes via autotiling determinístico (North, South, East, West, Corners, T-Junctions, Pillars).
4. Showcase isolado de Prefabs arquiteturais com suporte a rotação em 4 ângulos cardeais (0°, 90°, 180°, 270°).
5. Dispersão orgânica de Doodads e Folhagem (árvores, lápides, rochas, barris).
6. Profundidade visual com ordenação no eixo Y (Y-sorting) para entidades, herói, monstros e props.

---

## 2. Mapa Estrutural do Arquivo (`map_mockup.html`)

Para localização rápida dentro do código-fonte:

| Seção / Módulo | Linhas Aprox. | Descrição das Funções & Elementos |
| :--- | :--- | :--- |
| **HTML Header & CSS Styling** | L1 - L320 | Reset retro, temas escuros, tipografia monospace, grid de canvas, barra de abas e estilização de scrollbars isoladas. |
| **Topbar & Navigation Bars** | L321 - L350 | Botões de Ato (`ACT I-III`), abas `PREFABS SHOWCASE` e `ALL SPRITES & DIRECTIONS`, barra de zonas dinâmicas `#zonesBar`. |
| **Main Layout & Sidebars** | L351 - L400 | Controles de Seed, dimensões de grid, paleta de tiles e painel com scrollbar isolada para Props & Doodads. |
| **Dedicated Prefabs Layout** | L401 - L510 | Editor interativo de Prefabs: Paletas de Chão e Props dedicadas, `EXPORT PREFAB JSON`, `CLEAR CANVAS`, rotação 90° e `COPY CONFIG`. |
| **Dedicated All Sprites Layout** | L511 - L570 | Galeria completa de todos os sprites 16x16/16x24, filtros (Walls/Floors/Props), inspetor de sprite e atribuição direta. |
| **1. Acts & 24 Zones Config** | L571 - L620 | Dicionário `ACTS_DATA` contendo as 24 zonas dos Atos 1, 2 e 3 com nomes, tipos e descrições. |
| **2. Pixel Art Procedural Tilesets**| L621 - L1065 | Geradores programáticos em Canvas (16x16 e 16x24): gramas dithered, pedras, pisos de madeira, água e conjuntos `registerWallSet`. |
| **3. Procedural Map Generator Engine**| L1066 - L1375 | Algoritmo de ruído suave 2D (`smoothNoise2D`, `multiOctaveNoise`), `resolveWallDirection`, `stampPrefab` e `generateZoneMap`. |
| **4. Rendering & Camera Loop** | L1376 - L1495 | Loop principal `render()`, renderização do piso e ordenação por profundidade Y (`renderList.sort`) para props e elementos arquiteturais. |
| **5. Dedicated Prefab Showcase & Editor**| L1496 - L2430 | Estado dos prefabs, arrays dedicados `pTiles` / `pWalls` / `pProps`, pintura interativa ([Shift+Clique]), `exportPrefabLayoutJson`, `clearPrefabGrid` e rotação cardeal. |
| **6. All Sprites & Direction Registry**| L1680 - L1940 | Galeria de sprites, `renderAllSpritesScreen`, `inspectSpriteDetails`, `assignSpriteToDirection` e exportação JSON. |
| **7. User Input, Brushes & Palettes**| L2090 - L2780 | Povoamento visual de paletas (`populatePalettes`, `populatePrefabPalettes`), drag & pan de câmera, zoom e atalhos. |

---

## 3. Nomenclatura Padrão de Paredes (Sistema Enxuto de 4 Direções)

Todas as paredes operam sob o modelo canônico enxuto de **4 Direções Cardeais**:
```text
wall_{act}_{biome}_{direction}
```

### Prefixos de Atos e Biomas:
- **Ato 1 (Forsaken Valley - `fv`)**: `wall_fv_forest_*`, `wall_fv_town_*`, `wall_fv_stone_*`
- **Ato 2 (Sunken Catacombs - `sc`)**: `wall_sc_catacombs_*`, `wall_sc_docks_*`
- **Ato 3 (Molten Bastion - `mb`)**: `wall_mb_forge_*`, `wall_mb_lava_*`

### As 4 Direções Cardeais Essenciais:
- `north`: Topo plano iluminado horizontal (borda norte da sala/construção).
- `south`: Parede frontal com drop de profundidade visível ao sul.
- `west`: Parede lateral esquerda; sombra exterior na borda esquerda.
- `east`: Parede lateral direita; sombra exterior na borda direita.

> **Quinas e Pontas Automáticas**: A sobreposição natural 2.5D (Y-sorting) das paredes laterais (`west`/`east`) sobre o topo e frente dispensa a criação de dezenas de sprites de cantos diagonais, mantendo o visual limpo, retrô e de fácil manutenção.

---

## 4. Algoritmo de Autotiling 4-Direções (`resolveWallDirection`)

```javascript
function resolveWallDirection(wallGrid, x, y, gridSize = GRID_SIZE)
```

### Lógica de Resolução Rápida e Determinística:
1. **Verificação de Limites**: Previne leituras fora do grid retornando falso.
2. **Prioridade Ortogonal de 4 Vias**:
   - `!s` => `south` (face frontal visível ao sul onde o jogador caminha).
   - `!n` => `north` (topo da parede delimitando o norte da sala).
   - `!e` => `east` (parede vertical da borda leste).
   - `!w` => `west` (parede vertical da borda oeste).
   - Default: `south`.
3. **Ciclo de Rotação 90° Puro**:
   $$\text{north} \longrightarrow \text{east} \longrightarrow \text{south} \longrightarrow \text{west} \longrightarrow \text{north}$$

---

## 5. Catálogo de Prefabs e Sistema Multi-Ângulo

Localizado em torno da **Linha 1386** e **Linha 1530**:
A variável `prefabAngle` define 4 orientações (0: Sul / 0°, 1: Leste / 90°, 2: Norte / 180°, 3: Oeste / 270°).

1. **Prefab 1: Square Town House (10x8 / 8x10)**:
   - Dimensões adaptativas dependendo da rotação.
   - Posição da porta móvel (Sul, Leste, Norte, Oeste) com caminho de terra conectado.
2. **Prefab 2: Circular Arena (Raio 6)**:
   - Círculo concêntrico em paralelepípedos com portão de entrada ajustável nos 4 pontos cardeais.
3. **Prefab 3: Wooden Harbor Bridge**:
   - Alternância entre canal de água horizontal com ponte vertical (Norte-Sul) e canal vertical com ponte horizontal (Leste-Oeste).
4. **Prefab 4: Cross Corridor (+)**:
   - Encruzilhada 4-vias simétrica com 4 cantos internos preservados.
5. **Prefab 5: Angular Triangle Bastion (L-Shape)**:
   - O bastião em L se posiciona nos 4 quadrantes (Noroeste, Nordeste, Sudeste, Sudoeste) recalculando as quinas externas e internas.

---

- `W`, `A`, `S`, `D` ou Setas: Mover a câmera pelo mapa.
- `Scroll do Mouse`: Zoom in / Zoom out.
- **Na aba de Prefabs (Editor Livre)**:
  - **Slots Independentes Persistentes (1 a 5)**: Cada número (1. Casa, 2. Arena, 3. Ponte, 4. Cruz, 5. Bastião) possui seu próprio slot de memória em tempo de execução. Ao alternar de um prefab para outro, todas as suas modificações manuais são salvas e restauradas fielmente ao retornar.
  - **Bitmasking Desativado**: As paredes da template inicial são convertidas em sprites discretos estáticos. Ao alterar qualquer tile ou parede, os vizinhos permanecem 100% inalterados.
  - **Sprite Preso ao Mouse (Ghost Preview)**: Ao clicar em qualquer tile de chão, parede ou prop na barra lateral, o sprite selecionado é exibido em 65% de opacidade preso ao cursor no grid 24x24.
  - **Pintura com Clique Esquerdo**: Clique ou arraste com o botão esquerdo para desenhar imediatamente no canvas.
  - **Borracha (ERASER)**: Limpa paredes e doodads e reseta o tile para a grama base.
  - **RESET ACTIVE PREFAB**: Restaura apenas o prefab ativo para o modelo original de fábrica caso queira recomeçar.
  - **Pan da Câmera**: Arraste com o **Botão Direito** (ou `Espaço + Clique Esquerdo`) para mover a visualização sem pintar.
  - `R`: Rotacionar prefab em 90°.
  - `1`, `2`, `3`, `4`, `5`: Alternar templates pré-definidos mantendo o estado de cada um.
  - `EXPORT CURRENT PREFAB`: Exporta o JSON do prefab ativo para a área de transferência.
  - `EXPORT ALL PREFABS (JSON)`: Exporta todos os 5 prefabs editados em um único arquivo/pacote JSON para o Cafe ajustar a geração procedural.
- **Nos Atos 1, 2 e 3 (Mundo)**:
  - `Clique Esquerdo + Arrastar`: Panning manual pelo mundo.
  - `Shift + Clique Esquerdo`: Pintar tile no mapa aberto.
  - `GENERATE SEED`: Gera uma nova arena com seed aleatória.

---

## 7. Repositório de Texturas PNG (`public/textures/maps`)

Todas as sprites geradas pelo sandbox foram exportadas em formato PNG RGBA nativo com dimensões RotMG estritas:

- **Estrutura de Diretórios**:
  - `public/textures/maps/floors/`: 21 texturas de chão 16x16:
    - *Originais*: `grass_light`, `grass_dark`, `dirt_path`, `stone_dungeon`, `stone_circular`, `wood_planks`, `water_deep`, `lava_honeycomb`, `obsidian_ground`.
    - *Ato 1 (Expandidos)*: `mossy_cobblestone` (pedra musgosa), `autumn_leaves` (solo com folhas de outono), `ruined_tiles` (lajotas quebradas de vilarejo), `cemetery_soil` (terra fria de cemitério com fragmentos).
    - *Ato 2 (Expandidos)*: `toxic_mud` (lama pantanosa com bolhas verdes), `sunken_tiles` (lajotas submersas com reflexos cáusticos), `wet_pebbles` (seixos molhados de gruta), `rotted_planks` (tábuas apodrecidas com limo).
    - *Ato 3 (Expandidos)*: `ash_ground` (cinzas vulcânicas com brasas), `metal_grate` (grades industriais sobre magma), `sulfur_crust` (crosta de enxofre amarelo-esverdeado), `molten_cracks` (basalto com veios incandescentes de lava).
  - `public/textures/maps/props/`: 17 doodads decorativos:
    - *Originais*: `prop_tree_pine` (16x24), `prop_tree_dead` (16x24), `prop_rock_gray` (16x16), `prop_cross_grave` (16x16), `prop_barrel` (16x16).
    - *Ato 1 (Expandidos)*: `prop_torch_post` (16x24, poste com tocha), `prop_crate_wood` (16x16, caixote reforçado), `prop_hay_bale` (16x16, fardo de feno), `prop_shrine_stone` (16x24, altar/obelisco com runa).
    - *Ato 2 (Expandidos)*: `prop_dock_bollard` (16x16, poste de amarração de cais), `prop_urn_sunken` (16x16, urna antiga com cracas), `prop_toxic_mushroom` (16x16, cogumelos bioluminescentes tóxicos), `prop_ribcage_bones` (16x16, arcada costelar de criatura).
    - *Ato 3 (Expandidos)*: `prop_anvil_iron` (16x16, bigorna de ferro forjado), `prop_lava_geyser` (16x16, respiradouro vulcânico com magma), `prop_crystal_sulfur` (16x16, aglomerado de cristais de enxofre), `prop_chain_spire` (16x24, pilar de ferro com correntes pesadas).
  - `public/textures/maps/walls/`:
    - `act1/`: 30 paredes 16x24 (10 direções para os biomas `forest`, `town`, `stone`).
    - `act2/`: 20 paredes 16x24 (10 direções para os biomas `catacombs`, `docks`).
    - `act3/`: 20 paredes 16x24 (10 direções para os biomas `forge`, `lava`).
  - `public/textures/maps/maps_manifest.json`: Manifesto catalogando as 108 sprites com IDs, dimensões e caminhos relativos.

---

## 8. Integração dos Prefabs Manuais na Geração Procedural

Com os 5 prefabs exportados manualmente pelo usuário:
1. **Casa Retangular Urbana (10x9)**: Alinhamento perfeito de quinas e paredes frontais com entrada central.
2. **Arena Circular / Santuário (13x13)**: Geometria circular concêntrica autotilada com portão de entrada ao sul e piso de cobblestone.
3. **Ponte do Porto de Madeira (24x11)**: Passarela com piso de tábuas e parapeito vertical sobre águas profundas.
4. **Encruzilhada em Cruz (+) (18x18)**: Interseção ortogonal de corredores de masmorra.
5. **Bastião em L (12x12)**: Estrutura defensiva fortificada com quinas 90°.

Esses prefabs formam a biblioteca `PREFAB_BLUEPRINTS` do gerador de mapa em tempo real (`tests/map_mockup.html`).

---

## 9. Sistema de Rotação e Recorte de Bordas Transparentes

### 9.1 Rotação Cardeal (0°, 90°, 180°, 270°)
- **Transformação de Matriz e Sprites**:
  - A rotação opera tanto sobre blueprints quanto sobre grids customizados (`isPrefabCustomMode`), transformando as coordenadas `(y, x) -> (x, h - 1 - y)`.
  - A função `rotateWallDirection` reorienta semanticamente as paredes:
    - Paredes retas: `north -> east -> south -> west -> north`.
    - Quinas de canto: `corner_nw -> corner_ne -> corner_se -> corner_sw -> corner_nw`.
- **Geração Procedural com Rotação**:
  - `stampPrefab` aceita o argumento `angle` (0 a 3) e invoca `rotatePrefabBlueprint`, permitindo que vilarejos e arenas de chefes apareçam orientados em qualquer um dos 4 ângulos cardeais de forma procedural por seed.

### 9.2 Bordas Externas Transparentes (Recorte Vazio)
- **Células Null**: A borracha `ERASER (CLEAR TILE)` define o chão como `null`.
- **Visualizador Xadrez**: As células vazias/transparentes são desenhadas com padrão xadrez `#111827 / #1e293b`.
- **Preservação do Terreno Mundial**: Na geração com `stampPrefab`, células com valor `null` ou `empty` são ignoradas, preservando o terreno natural submerso, rios de lava ou caminhos de terra que estiverem no mapa abaixo do prefab.

### 9.3 Seletor PREFAB BIOME THEME
- Ao clicar nos botões do painel `PREFAB BIOME THEME` (`ACT 1: TOWN/FOREST`, `ACT 2: CATACOMBS/DOCKS`, `ACT 3: FORGE/LAVA`), a função `setPrefabBiome` itera instantaneamente sobre todas as paredes presentes no canvas do editor e adapta seus sprites via `adaptWallToBiome`, atualizando a visualização em tempo real.

### 9.4 Calibração de Densidade de Doodads (50% Density)
- As probabilidades de clumping e dispersão pseudo-aleatória de doodads em `generateZoneMap` foram reduzidas em 50% em todos os 7 biomas para desobstruir corredores de combate e garantir legibilidade visual para projéteis e movimentação.

### 9.5 Sub-Abas de Cidades Fixas (64x64 Grid)
- **Modo CIDADES (ATOS 1-3)** no seletor de topo do layout de prefabs.
- Ao selecionar uma das 3 cidades (Oakhaven Town, Port of Shadows, Iron Bastion):
  - A grade ativa (`getActiveGridSize()`) expande de 24x24 para o mapa completo de 64x64 tiles (1024x1024 px).
  - O zoom da câmera se ajusta para `1.0x` centralizado em `(512, 512)`.
  - Permite gerar o rascunho base procedural (`GERAR BASE PROCEDURAL DA CIDADE`), pintar e esculpir construções, e persistir tanto no navegador (`SALVAR NO NAVEGADOR`) quanto em JSON (`EXPORTAR CIDADE ATIVA (JSON)`).
- Os arquivos canônicos residem em `public/data/towns/` (`town_act1.json`, `town_act2.json`, `town_act3.json`) e são consumidos diretamente por `ProceduralMapEngine.ts` para renderização permanente no jogo principal.

